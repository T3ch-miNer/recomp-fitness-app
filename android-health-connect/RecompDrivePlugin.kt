// v3.24 Google Drive backups for the APK. Uses Google's Authorization API with
// the narrow drive.file scope: Recomp can only see files it created itself,
// never the rest of your Drive. Access tokens stay inside this plugin.
// Needs a one-time Android OAuth client in Google Cloud for
// com.t3chminer.recomp.beta + the fixed signing key's SHA-1.
package com.recomp.health

import android.app.Activity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.AuthorizationResult
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.common.api.Scope
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

@CapacitorPlugin(name = "RecompDrive")
class RecompDrivePlugin : Plugin() {
    private val scope = Scope("https://www.googleapis.com/auth/drive.file")
    private val folderName = "Recomp backups"
    private val prefs by lazy { context.getSharedPreferences("recomp_drive", 0) }
    private var launcher: ActivityResultLauncher<IntentSenderRequest>? = null
    private var waiting: PluginCall? = null

    override fun load() {
        launcher = activity.activityResultRegistry.register("recomp-drive-auth", ActivityResultContracts.StartIntentSenderForResult()) { res ->
            val call = waiting ?: return@register
            waiting = null
            if (res.resultCode != Activity.RESULT_OK) { call.reject("Google Drive wasn't connected."); return@register }
            try {
                val result = Identity.getAuthorizationClient(activity).getAuthorizationResultFromIntent(res.data)
                onToken(call, result.accessToken)
            } catch (e: ApiException) { call.reject(explain(e)) }
        }
    }

    private fun explain(e: Exception): String {
        val code = (e as? ApiException)?.statusCode
        return when (code) {
            10 -> "Google Drive isn't set up for this app yet. Finish the Google Cloud step in the guide (package name and SHA-1)."
            7 -> "No internet connection."
            else -> "Google Drive couldn't connect" + (code?.let { " (code $it)" } ?: "") + "."
        }
    }

    private fun request() = AuthorizationRequest.builder().setRequestedScopes(listOf(scope)).build()

    // interactive=false never shows a screen; it fails if consent is needed.
    private fun authorize(call: PluginCall, interactive: Boolean, then: (String) -> Unit) {
        Identity.getAuthorizationClient(activity).authorize(request())
            .addOnSuccessListener { result: AuthorizationResult ->
                if (result.hasResolution()) {
                    if (!interactive) { call.reject("Reconnect Google Drive in Settings > Data."); return@addOnSuccessListener }
                    val sender = result.pendingIntent?.intentSender
                    if (sender == null) { call.reject("Google Drive couldn't open."); return@addOnSuccessListener }
                    pendingThen = then
                    waiting = call
                    launcher?.launch(IntentSenderRequest.Builder(sender).build())
                } else {
                    val token = result.accessToken
                    if (token.isNullOrEmpty()) call.reject("Google Drive gave no access.") else then(token)
                }
            }
            .addOnFailureListener { call.reject(explain(it)) }
    }
    private var pendingThen: ((String) -> Unit)? = null
    private fun onToken(call: PluginCall, token: String?) {
        val then = pendingThen; pendingThen = null
        if (token.isNullOrEmpty() || then == null) { call.reject("Google Drive gave no access."); return }
        then(token)
    }

    // ---------- Drive REST (v3) ----------
    private fun http(method: String, url: String, token: String, body: ByteArray? = null, type: String? = null): Pair<Int, String> {
        val c = URL(url).openConnection() as HttpURLConnection
        c.requestMethod = method
        c.connectTimeout = 20000; c.readTimeout = 60000
        c.setRequestProperty("Authorization", "Bearer $token")
        if (body != null) {
            c.doOutput = true
            c.setRequestProperty("Content-Type", type ?: "application/json; charset=UTF-8")
            c.setFixedLengthStreamingMode(body.size)
            c.outputStream.use { it.write(body) }
        }
        val code = c.responseCode
        val text = (if (code in 200..299) c.inputStream else c.errorStream)?.bufferedReader()?.use { it.readText() } ?: ""
        c.disconnect()
        return code to text
    }
    private fun q(s: String) = URLEncoder.encode(s, "UTF-8")
    private val api = "https://www.googleapis.com/drive/v3/files"

    private fun folderId(token: String): String {
        prefs.getString("folder", null)?.let { id ->
            val (code, text) = http("GET", "$api/$id?fields=id,trashed", token)
            if (code == 200 && !JSONObject(text).optBoolean("trashed")) return id
        }
        val query = "name = '$folderName' and mimeType = 'application/vnd.google-apps.folder' and trashed = false"
        val (code, text) = http("GET", "$api?q=${q(query)}&fields=files(id)&spaces=drive", token)
        if (code == 401) throw IllegalStateException("auth")
        JSONObject(text).optJSONArray("files")?.optJSONObject(0)?.optString("id")?.takeIf { code == 200 && it.isNotEmpty() }?.let {
            prefs.edit().putString("folder", it).apply(); return it
        }
        val meta = JSONObject().put("name", folderName).put("mimeType", "application/vnd.google-apps.folder")
        val (c2, t2) = http("POST", "$api?fields=id", token, meta.toString().toByteArray())
        if (c2 !in 200..299) throw IllegalStateException("Couldn't create the Recomp backups folder ($c2).")
        val id = JSONObject(t2).getString("id")
        prefs.edit().putString("folder", id).apply()
        return id
    }

    private fun upload(token: String, name: String, text: String, keep: Int): JSObject {
        val folder = folderId(token)
        // Replace today's file if it exists, so a day never has two copies.
        val sameDay = "name = '${name.replace("'", "")}' and '$folder' in parents and trashed = false"
        val (_, existing) = http("GET", "$api?q=${q(sameDay)}&fields=files(id)", token)
        val existingId = JSONObject(existing.ifEmpty { "{}" }).optJSONArray("files")?.optJSONObject(0)?.optString("id")
        val boundary = "recomp" + System.nanoTime()
        val meta = if (existingId.isNullOrEmpty()) JSONObject().put("name", name).put("parents", JSONArray().put(folder)).put("mimeType", "application/json")
                   else JSONObject().put("name", name)
        val out = ByteArrayOutputStream()
        out.write("--$boundary\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n$meta\r\n--$boundary\r\nContent-Type: application/json\r\n\r\n".toByteArray())
        out.write(text.toByteArray(Charsets.UTF_8))
        out.write("\r\n--$boundary--".toByteArray())
        val url = if (existingId.isNullOrEmpty()) "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name"
                  else "https://www.googleapis.com/upload/drive/v3/files/$existingId?uploadType=multipart&fields=id,name"
        val (code, body) = http(if (existingId.isNullOrEmpty()) "POST" else "PATCH", url, token, out.toByteArray(), "multipart/related; boundary=$boundary")
        if (code == 401) throw IllegalStateException("auth")
        if (code !in 200..299) throw IllegalStateException("Drive upload failed ($code).")
        // Keep only the newest `keep` Recomp backups in the folder.
        val listQ = "'$folder' in parents and trashed = false and name contains 'recomp-'"
        val (lc, lt) = http("GET", "$api?q=${q(listQ)}&orderBy=name desc&fields=files(id,name)&pageSize=100", token)
        var kept = 1
        if (lc == 200) {
            val files = JSONObject(lt).optJSONArray("files") ?: JSONArray()
            kept = minOf(files.length(), keep)
            for (i in keep until files.length()) {
                files.optJSONObject(i)?.optString("id")?.let { http("DELETE", "$api/$it", token) }
            }
        }
        prefs.edit().putLong("lastUpload", System.currentTimeMillis()).putBoolean("connected", true).apply()
        return JSObject().put("id", JSONObject(body).optString("id")).put("folder", folderName).put("kept", kept)
    }

    @PluginMethod
    fun status(call: PluginCall) {
        call.resolve(JSObject().put("connected", prefs.getBoolean("connected", false)).put("lastUpload", prefs.getLong("lastUpload", 0L)).put("folder", folderName))
    }

    @PluginMethod
    fun connect(call: PluginCall) {
        authorize(call, true) { token ->
            Thread {
                try { folderId(token); prefs.edit().putBoolean("connected", true).apply(); call.resolve(JSObject().put("connected", true).put("folder", folderName)) }
                catch (e: Exception) { call.reject(e.message ?: "Couldn't reach Google Drive.") }
            }.start()
        }
    }

    @PluginMethod
    fun upload(call: PluginCall) {
        val name = call.getString("name") ?: run { call.reject("No file name."); return }
        val text = call.getString("text") ?: run { call.reject("Nothing to back up."); return }
        val keep = (call.getInt("keep") ?: 5).coerceIn(1, 30)
        val interactive = call.getBoolean("interactive", false) == true
        authorize(call, interactive) { token ->
            Thread {
                try { call.resolve(upload(token, name, text, keep)) }
                catch (e: Exception) {
                    if (e.message == "auth") call.reject("Reconnect Google Drive in Settings > Data.")
                    else call.reject(e.message ?: "Drive upload failed.")
                }
            }.start()
        }
    }

    @PluginMethod
    fun disconnect(call: PluginCall) {
        prefs.edit().clear().apply()
        try {
            Identity.getAuthorizationClient(activity).authorize(request()).addOnSuccessListener { r ->
                val token = r.accessToken
                if (!r.hasResolution() && !token.isNullOrEmpty()) Thread {
                    try { http("POST", "https://oauth2.googleapis.com/revoke?token=${q(token)}", token, ByteArray(0), "application/x-www-form-urlencoded") } catch (_: Exception) {}
                }.start()
            }
        } catch (_: Exception) {}
        call.resolve()
    }
}
