package com.t3chminer.recomp.wear

import android.content.Context
import androidx.wear.tiles.TileService
import com.google.android.gms.wearable.Wearable
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import org.json.JSONObject

data class WatchTimer(val endsAt: Long, val paused: Boolean, val remainingSec: Int, val totalSec: Int) {
    fun leftMs(now: Long): Long = if (paused) remainingSec * 1000L else maxOf(0L, endsAt - now)
    fun fraction(now: Long): Float = (leftMs(now) / 1000f / maxOf(1, totalSec)).coerceIn(0f, 1f)
}

data class CurrentSet(
    val ex: Int, val set: Int, val ref: String, val name: String,
    val detail: String, val progress: String, val timedSeconds: Int,
)

data class Workout(
    val name: String, val done: Int, val total: Int,
    val current: CurrentSet?, val nextName: String,
    val rest: WatchTimer?, val hold: WatchTimer?,
)

data class Today(
    val steps: Int, val stepsGoal: Int, val kcal: Int, val kcalGoal: Int,
    val protein: Int, val proteinGoal: Int,
)

data class WearState(val workout: Workout?, val today: Today, val accent: String, val receivedAt: Long)

private fun JSONObject.timer(key: String): WatchTimer? {
    val t = optJSONObject(key) ?: return null
    return WatchTimer(t.optLong("endsAt"), t.optBoolean("paused"), t.optInt("remainingSec"), t.optInt("totalSec", 60))
}

fun parseWearState(json: String, now: Long = System.currentTimeMillis()): WearState? = try {
    val o = JSONObject(json)
    val w = o.optJSONObject("workout")
    val workout = w?.let {
        val c = it.optJSONObject("current")
        Workout(
            name = it.optString("name"),
            done = it.optInt("done"),
            total = it.optInt("total"),
            current = c?.let { s ->
                CurrentSet(
                    s.optInt("ex"), s.optInt("set"), s.optString("ref"), s.optString("name"),
                    s.optString("detail"), s.optString("progress"), s.optInt("timedSeconds"),
                )
            },
            nextName = it.optString("nextName"),
            rest = it.timer("rest"),
            hold = it.timer("hold"),
        )
    }
    val t = o.optJSONObject("today") ?: JSONObject()
    WearState(
        workout,
        Today(
            t.optInt("steps"), t.optInt("stepsGoal"), t.optInt("kcal"), t.optInt("kcalGoal"),
            t.optInt("protein"), t.optInt("proteinGoal"),
        ),
        o.optString("accent"),
        now,
    )
} catch (_: Exception) {
    null
}

/** Latest snapshot from the phone, kept in memory and on disk for the tile. */
object StateStore {
    private const val PREFS = "recomp_wear"
    private val _state = MutableStateFlow<WearState?>(null)
    val state: StateFlow<WearState?> = _state

    fun load(context: Context) {
        if (_state.value != null) return
        val json = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("state", null) ?: return
        _state.value = parseWearState(json)
        try { RestAlarm.sync(context, _state.value) } catch (_: Exception) { }
    }

    fun update(context: Context, json: String) {
        val parsed = parseWearState(json) ?: return
        _state.value = parsed
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("state", json).apply()
        try { RestAlarm.sync(context, parsed) } catch (_: Exception) { }
        try { TileService.getUpdater(context).requestUpdate(RecompTileService::class.java) } catch (_: Exception) { }
    }
}

/** Sends small JSON messages to the paired phone running Recomp. */
object PhoneLink {
    fun send(context: Context, path: String, body: JSONObject) {
        val bytes = body.toString().toByteArray(Charsets.UTF_8)
        Wearable.getNodeClient(context).connectedNodes.addOnSuccessListener { nodes ->
            nodes.forEach { node -> Wearable.getMessageClient(context).sendMessage(node.id, path, bytes) }
        }
    }

    fun action(context: Context, type: String, ex: Int? = null, set: Int? = null) {
        val body = JSONObject().put("type", type)
        if (ex != null) body.put("ex", ex)
        if (set != null) body.put("set", set)
        send(context, "/recomp/action", body)
    }
}
