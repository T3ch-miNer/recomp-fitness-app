// v3.23 Recomp system bridge for the APK:
//  - permission status for the first-launch setup and Settings > Permissions
//  - the pinned workout notification with a live rest countdown and
//    Skip rest / +30s buttons that work from the lock screen
//  - recent gallery photos for the in-app meal camera
// Nothing here leaves the phone.
package com.recomp.health

import android.Manifest
import android.app.AlarmManager
import android.app.AppOpsManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.Process
import android.provider.MediaStore
import android.provider.Settings
import android.util.Base64
import android.util.Size
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import java.io.ByteArrayOutputStream
import kotlin.math.max

@CapacitorPlugin(
    name = "RecompSystem",
    permissions = [
        Permission(alias = "notifications", strings = [Manifest.permission.POST_NOTIFICATIONS]),
        Permission(alias = "camera", strings = [Manifest.permission.CAMERA]),
        Permission(alias = "photos", strings = [Manifest.permission.READ_MEDIA_IMAGES]),
        Permission(alias = "photosLegacy", strings = [Manifest.permission.READ_EXTERNAL_STORAGE])
    ]
)
class RecompSystemPlugin : Plugin() {

    companion object {
        const val CHANNEL = "recomp-workout"
        const val NOTIFICATION_ID = 4107
        const val ACTION = "com.recomp.health.WORKOUT_ACTION"
        @Volatile var instance: RecompSystemPlugin? = null
        // The last workout notification, so it can be shown again if swiped
        // away during a workout (Android 14+ lets people dismiss ongoing ones).
        @Volatile var last: JSObject? = null
        private val main = Handler(Looper.getMainLooper())
        private var restOver: Runnable? = null

        fun deliver(context: Context, action: String) {
            val plugin = instance
            if (plugin != null) {
                plugin.notifyListeners("workoutAction", JSObject().put("action", action), true)
            }
            if (action == "dismissed") last?.let { show(context, it) }
        }

        fun ensureChannel(context: Context) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
            val nm = context.getSystemService(NotificationManager::class.java)
            if (nm.getNotificationChannel(CHANNEL) != null) return
            val channel = NotificationChannel(CHANNEL, "Workout in progress", NotificationManager.IMPORTANCE_LOW).apply {
                description = "Your current exercise and rest countdown while a workout is running."
                setShowBadge(false)
                lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
            }
            nm.createNotificationChannel(channel)
        }

        private fun actionIntent(context: Context, action: String, code: Int): PendingIntent {
            val intent = Intent(context, RecompWorkoutActionReceiver::class.java).setAction(ACTION).putExtra("action", action)
            return PendingIntent.getBroadcast(context, code, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        }

        fun show(context: Context, spec: JSObject) {
            if (!NotificationManagerCompat.from(context).areNotificationsEnabled()) return
            ensureChannel(context)
            val title = spec.getString("title") ?: "Workout in progress"
            val text = spec.getString("text") ?: ""
            val restEndsAt = spec.optLong("restEndsAt", 0L)
            val resting = restEndsAt > System.currentTimeMillis()
            val icon = context.resources.getIdentifier("ic_stat_recomp", "drawable", context.packageName)
                .takeIf { it != 0 } ?: android.R.drawable.ic_media_play
            val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
                ?.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
            val open = launch?.let { PendingIntent.getActivity(context, 1, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE) }
            val builder = NotificationCompat.Builder(context, CHANNEL)
                .setSmallIcon(icon)
                .setContentTitle(if (resting) "Rest · $title" else title)
                .setContentText(text)
                .setStyle(NotificationCompat.BigTextStyle().bigText(text))
                .setOngoing(true)
                .setAutoCancel(false)
                .setOnlyAlertOnce(true)
                .setSilent(true)
                .setCategory(NotificationCompat.CATEGORY_PROGRESS)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setDeleteIntent(actionIntent(context, "dismissed", 9))
            if (open != null) builder.setContentIntent(open)
            if (resting) {
                builder.setUsesChronometer(true).setChronometerCountDown(true).setWhen(restEndsAt).setShowWhen(true)
                builder.addAction(0, "Skip rest", actionIntent(context, "skip-rest", 2))
                builder.addAction(0, "+30s", actionIntent(context, "add-30", 3))
            } else {
                builder.setUsesChronometer(false).setShowWhen(false)
                if (spec.optBoolean("canCompleteSet", false)) builder.addAction(0, "Set done", actionIntent(context, "set-done", 4))
            }
            try { NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, builder.build()) } catch (_: SecurityException) {}
            // When the countdown ends, swap to the "next set" view even if the
            // web page is paused in the background.
            restOver?.let { main.removeCallbacks(it) }
            if (resting) {
                val next = JSObject(spec.toString()).put("restEndsAt", 0L)
                next.put("text", spec.getString("nextText") ?: text)
                val r = Runnable { if (last != null) { last = next; show(context, next) }; try { RecompMoreWidgets.refreshAll(context) } catch (_: Exception) {} }
                restOver = r
                main.postDelayed(r, max(0L, restEndsAt - System.currentTimeMillis()) + 300L)
            }
        }

        fun clear(context: Context) {
            last = null
            restOver?.let { main.removeCallbacks(it) }
            restOver = null
            NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
        }
    }

    override fun load() { instance = this }
    override fun handleOnDestroy() { if (instance === this) instance = null }

    // ---------- Permission status ----------
    private fun hasUsageAccess(): Boolean {
        val ops = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        return ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName) == AppOpsManager.MODE_ALLOWED
    }
    private fun exactAlarmsAllowed(): Boolean =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) (context.getSystemService(AlarmManager::class.java)).canScheduleExactAlarms() else true
    private fun granted(permission: String) =
        ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED
    private fun photosAllowed(): Boolean = when {
        Build.VERSION.SDK_INT >= 34 -> granted(Manifest.permission.READ_MEDIA_IMAGES) || granted("android.permission.READ_MEDIA_VISUAL_USER_SELECTED")
        Build.VERSION.SDK_INT >= 33 -> granted(Manifest.permission.READ_MEDIA_IMAGES)
        else -> granted(Manifest.permission.READ_EXTERNAL_STORAGE)
    }

    @PluginMethod
    fun status(call: PluginCall) {
        val result = JSObject()
        result.put("notifications", NotificationManagerCompat.from(context).areNotificationsEnabled())
        result.put("exactAlarms", exactAlarmsAllowed())
        result.put("usageAccess", hasUsageAccess())
        result.put("camera", granted(Manifest.permission.CAMERA))
        result.put("photos", photosAllowed())
        result.put("sdk", Build.VERSION.SDK_INT)
        call.resolve(result)
    }

    @PluginMethod
    fun requestNotifications(call: PluginCall) {
        if (Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED) {
            call.resolve(JSObject().put("granted", NotificationManagerCompat.from(context).areNotificationsEnabled())); return
        }
        requestPermissionForAlias("notifications", call, "notificationsResult")
    }
    @PermissionCallback
    private fun notificationsResult(call: PluginCall) {
        call.resolve(JSObject().put("granted", NotificationManagerCompat.from(context).areNotificationsEnabled()))
    }

    @PluginMethod
    fun requestCamera(call: PluginCall) {
        if (granted(Manifest.permission.CAMERA)) { call.resolve(JSObject().put("granted", true)); return }
        requestPermissionForAlias("camera", call, "cameraResult")
    }
    @PermissionCallback
    private fun cameraResult(call: PluginCall) { call.resolve(JSObject().put("granted", granted(Manifest.permission.CAMERA))) }

    @PluginMethod
    fun requestPhotos(call: PluginCall) {
        if (photosAllowed()) { call.resolve(JSObject().put("granted", true)); return }
        requestPermissionForAlias(if (Build.VERSION.SDK_INT >= 33) "photos" else "photosLegacy", call, "photosResult")
    }
    @PermissionCallback
    private fun photosResult(call: PluginCall) { call.resolve(JSObject().put("granted", photosAllowed())) }

    private fun open(intent: Intent, fallback: Intent? = null): Boolean {
        return try { activity.startActivity(intent); true } catch (_: Exception) {
            if (fallback == null) false else try { activity.startActivity(fallback); true } catch (_: Exception) { false }
        }
    }
    private fun appDetails() = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + context.packageName))

    // Opens the Android settings screen for one item. kind: notifications,
    // exactAlarms, usageAccess, app.
    @PluginMethod
    fun openSettings(call: PluginCall) {
        val kind = call.getString("kind") ?: "app"
        val ok = when (kind) {
            "notifications" -> open(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName), appDetails())
            "exactAlarms" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S)
                open(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + context.packageName)), appDetails()) else true
            "usageAccess" -> open(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).setData(Uri.parse("package:" + context.packageName)), Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
            else -> open(appDetails())
        }
        if (ok) call.resolve() else call.reject("Couldn't open Android settings.")
    }

    // ---------- Workout notification ----------
    @PluginMethod
    fun showWorkout(call: PluginCall) {
        val spec = JSObject()
        spec.put("title", call.getString("title") ?: "Workout in progress")
        spec.put("text", call.getString("text") ?: "")
        spec.put("nextText", call.getString("nextText") ?: (call.getString("text") ?: ""))
        spec.put("restEndsAt", call.getLong("restEndsAt") ?: 0L)
        spec.put("canCompleteSet", call.getBoolean("canCompleteSet", false) == true)
        last = spec
        show(context, spec)
        call.resolve()
    }

    @PluginMethod
    fun clearWorkout(call: PluginCall) { clear(context); call.resolve() }

    // ---------- Recent photos for the meal camera ----------
    private fun thumb(uri: Uri, edge: Int): String? = try {
        val bmp: Bitmap = if (Build.VERSION.SDK_INT >= 29) context.contentResolver.loadThumbnail(uri, Size(edge, edge), null)
        else ImageDecoder.decodeBitmap(ImageDecoder.createSource(context.contentResolver, uri)) { d, info, _ ->
            val s = edge.toFloat() / max(info.size.width, info.size.height); d.setTargetSize(max(1, (info.size.width * s).toInt()), max(1, (info.size.height * s).toInt()))
        }
        val out = ByteArrayOutputStream(); bmp.compress(Bitmap.CompressFormat.JPEG, 80, out)
        "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
    } catch (_: Exception) { null }

    @PluginMethod
    fun recentPhotos(call: PluginCall) {
        if (!photosAllowed()) { call.resolve(JSObject().put("allowed", false).put("photos", JSArray())); return }
        val limit = (call.getInt("limit") ?: 24).coerceIn(1, 60)
        Thread {
            val list = JSArray()
            try {
                val collection = MediaStore.Images.Media.EXTERNAL_CONTENT_URI
                context.contentResolver.query(collection, arrayOf(MediaStore.Images.Media._ID), null, null,
                    MediaStore.Images.Media.DATE_ADDED + " DESC")?.use { c ->
                    val idCol = c.getColumnIndexOrThrow(MediaStore.Images.Media._ID)
                    while (c.moveToNext() && list.length() < limit) {
                        val id = c.getLong(idCol)
                        val data = thumb(ContentUris.withAppendedId(collection, id), 240) ?: continue
                        list.put(JSObject().put("id", id.toString()).put("thumb", data))
                    }
                }
                call.resolve(JSObject().put("allowed", true).put("photos", list))
            } catch (e: Exception) { call.reject("Couldn't read recent photos.") }
        }.start()
    }

    @PluginMethod
    fun photoData(call: PluginCall) {
        val id = call.getString("id")?.toLongOrNull() ?: run { call.reject("Choose a photo."); return }
        Thread {
            val uri = ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id)
            val data = thumb(uri, 1600)
            if (data == null) call.reject("Couldn't open that photo.") else call.resolve(JSObject().put("dataUrl", data))
        }.start()
    }
}

// Skip rest, +30s, Set done, and re-showing after a swipe.
class RecompWorkoutActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.getStringExtra("action") ?: return
        RecompSystemPlugin.deliver(context.applicationContext, action)
    }
}
