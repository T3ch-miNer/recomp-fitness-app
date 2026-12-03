package com.recomp.health

import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.google.android.gms.wearable.MessageClient
import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable

// Phone side of the Recomp Wear OS link (v3.17).
// publishState writes one small JSON snapshot to the Wearable Data Layer at
// /recomp/state. The watch app sends actions back as messages on /recomp/...,
// which reach JavaScript as "watchMessage" events. Only workout progress and
// today's totals are shared, and only with the paired watch.
@CapacitorPlugin(name = "RecompWear")
class RecompWearPlugin : Plugin(), MessageClient.OnMessageReceivedListener {

    override fun load() {
        try { Wearable.getMessageClient(context).addListener(this) } catch (_: Exception) { }
    }

    override fun handleOnDestroy() {
        try { Wearable.getMessageClient(context).removeListener(this) } catch (_: Exception) { }
        super.handleOnDestroy()
    }

    @PluginMethod
    fun publishState(call: PluginCall) {
        val json = call.getString("json")
        if (json.isNullOrEmpty()) { call.reject("json is required"); return }
        try {
            val request = PutDataMapRequest.create("/recomp/state").apply {
                dataMap.putString("json", json)
                dataMap.putLong("ts", System.currentTimeMillis())
            }.asPutDataRequest().setUrgent()
            Wearable.getDataClient(context).putDataItem(request)
                .addOnSuccessListener { call.resolve() }
                .addOnFailureListener { call.reject(it.message ?: "Could not reach the watch") }
        } catch (e: Exception) {
            call.reject(e.message ?: "Wear OS is not available on this phone")
        }
    }

    @PluginMethod
    fun status(call: PluginCall) {
        try {
            Wearable.getNodeClient(context).connectedNodes
                .addOnSuccessListener { nodes ->
                    val names = JSArray()
                    nodes.forEach { names.put(it.displayName) }
                    call.resolve(JSObject().put("connected", nodes.isNotEmpty()).put("count", nodes.size).put("names", names))
                }
                .addOnFailureListener { call.resolve(JSObject().put("connected", false).put("count", 0)) }
        } catch (_: Exception) {
            call.resolve(JSObject().put("connected", false).put("count", 0))
        }
    }

    override fun onMessageReceived(event: MessageEvent) {
        if (!event.path.startsWith("/recomp/")) return
        val payload = try { JSObject(String(event.data, Charsets.UTF_8)) } catch (_: Exception) { JSObject() }
        payload.put("path", event.path)
        notifyListeners("watchMessage", payload, true)
    }
}
