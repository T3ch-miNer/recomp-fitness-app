package com.recomp.health

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.t3chminer.recomp.R
import org.json.JSONArray
import org.json.JSONObject

// "Recomp today" home-screen widget. The app writes a small JSON snapshot
// whenever today's numbers change; the widget reads it.
// v3.28: new look, plus Start workout, + Food and a water button. Water taps
// are saved here and handed to the app the next time it opens, because only
// the app can write to your records.
private const val PREFS = "recomp_widget"
const val WIDGET_ACTION_EXTRA = "recompWidgetAction"
private const val ACTION_WATER = "com.recomp.health.WIDGET_WATER"

class RecompTodayWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { manager.updateAppWidget(it, views(context)) }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action != ACTION_WATER) return
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val today = try { JSONObject(prefs.getString("today", null) ?: "{}") } catch (_: Exception) { JSONObject() }
        val ml = today.optInt("waterStep", 250).coerceIn(1, 5000)
        val pending = try { JSONArray(prefs.getString("pendingWater", null) ?: "[]") } catch (_: Exception) { JSONArray() }
        pending.put(JSONObject().put("ml", ml).put("at", System.currentTimeMillis()))
        // Show it straight away on the widget; the app adds it to your diary on open.
        today.put("water", today.optInt("water") + ml)
        prefs.edit().putString("pendingWater", pending.toString()).putString("today", today.toString()).apply()
        refreshAll(context)
        RecompWidgetPlugin.instance?.waterTapped(ml)
    }

    companion object {
        fun refreshAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(ComponentName(context, RecompTodayWidget::class.java))
            ids.forEach { manager.updateAppWidget(it, views(context)) }
            // v3.30: the four smaller widgets read the same snapshot.
            RecompMoreWidgets.refreshAll(context)
        }

        private fun pct(value: Int, goal: Int) = if (goal > 0) ((value.toLong() * 100) / goal).toInt().coerceIn(0, 100) else 0

        private fun openApp(context: Context, action: String?, code: Int): PendingIntent? {
            val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
            launch.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            if (action != null) launch.putExtra(WIDGET_ACTION_EXTRA, action)
            return PendingIntent.getActivity(context, code, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        }

        private fun views(context: Context): RemoteViews {
            val json = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("today", null)
            val o = try { JSONObject(json ?: "{}") } catch (_: Exception) { JSONObject() }
            val v = RemoteViews(context.packageName, R.layout.recomp_widget_today)
            v.setTextViewText(R.id.widget_kicker, o.optString("kicker", "TODAY · UP NEXT"))
            v.setTextViewText(R.id.widget_title, o.optString("title", "Open Recomp to start your day"))
            v.setTextViewText(R.id.widget_subtitle, o.optString("subtitle", ""))

            val steps = o.optInt("steps"); val stepsGoal = o.optInt("stepsGoal")
            v.setTextViewText(R.id.widget_steps, "%,d".format(steps))
            v.setProgressBar(R.id.widget_steps_bar, 100, pct(steps, stepsGoal), false)

            val kcal = o.optInt("kcal"); val kcalGoal = o.optInt("kcalGoal")
            if (kcalGoal > 0) {
                val left = kcalGoal - kcal
                v.setTextViewText(R.id.widget_kcal, "%,d".format(kotlin.math.abs(left)))
                v.setTextViewText(R.id.widget_kcal_label, if (left >= 0) "kcal left" else "kcal over")
            } else {
                v.setTextViewText(R.id.widget_kcal, "%,d".format(kcal))
                v.setTextViewText(R.id.widget_kcal_label, "kcal")
            }
            v.setProgressBar(R.id.widget_kcal_bar, 100, pct(kcal, kcalGoal), false)

            val protein = o.optInt("protein"); val proteinGoal = o.optInt("proteinGoal")
            v.setTextViewText(R.id.widget_protein, "%,d".format(protein))
            v.setTextViewText(R.id.widget_protein_goal, if (proteinGoal > 0) "/ %,d g".format(proteinGoal) else "g protein")
            v.setProgressBar(R.id.widget_protein_bar, 100, pct(protein, proteinGoal), false)

            val water = o.optInt("water"); val waterGoal = o.optInt("waterGoal"); val step = o.optInt("waterStep", 250)
            v.setTextViewText(R.id.widget_water, if (waterGoal > 0) "%,d / %,d ml".format(water, waterGoal) else "%,d ml".format(water))
            v.setProgressBar(R.id.widget_water_bar, 100, pct(water, waterGoal), false)
            v.setTextViewText(R.id.widget_btn_water, "+%,d ml".format(step))
            v.setTextViewText(R.id.widget_btn_start, o.optString("startLabel", "Start workout"))

            openApp(context, null, 0)?.let { v.setOnClickPendingIntent(R.id.widget_root, it) }
            openApp(context, "start-workout", 11)?.let { v.setOnClickPendingIntent(R.id.widget_btn_start, it) }
            openApp(context, "log-food", 12)?.let { v.setOnClickPendingIntent(R.id.widget_btn_food, it) }
            val waterTap = Intent(context, RecompTodayWidget::class.java).setAction(ACTION_WATER)
            v.setOnClickPendingIntent(R.id.widget_btn_water,
                PendingIntent.getBroadcast(context, 13, waterTap, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
            return v
        }
    }
}

@CapacitorPlugin(name = "RecompWidget")
class RecompWidgetPlugin : Plugin() {
    companion object { @Volatile var instance: RecompWidgetPlugin? = null }
    private var pendingAction: String? = null

    override fun load() {
        instance = this
        pendingAction = activity?.intent?.getStringExtra(WIDGET_ACTION_EXTRA)
        activity?.intent?.removeExtra(WIDGET_ACTION_EXTRA)
    }
    override fun handleOnDestroy() { if (instance === this) instance = null }

    // Called by the widget when water is tapped while the app is open.
    fun waterTapped(ml: Int) { notifyListeners("widgetWater", JSObject().put("ml", ml), true) }

    override fun handleOnNewIntent(intent: Intent) {
        super.handleOnNewIntent(intent)
        val action = intent.getStringExtra(WIDGET_ACTION_EXTRA) ?: return
        intent.removeExtra(WIDGET_ACTION_EXTRA)
        pendingAction = action
        notifyListeners("widgetAction", JSObject().put("action", action), true)
    }

    @PluginMethod
    fun updateToday(call: PluginCall) {
        val json = call.getString("json")
        if (json.isNullOrEmpty()) { call.reject("json is required"); return }
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        // Water tapped on the widget but not yet taken into the app stays visible.
        val waiting = try { JSONArray(prefs.getString("pendingWater", null) ?: "[]") } catch (_: Exception) { JSONArray() }
        var extra = 0
        for (i in 0 until waiting.length()) extra += waiting.optJSONObject(i)?.optInt("ml") ?: 0
        val out = try { JSONObject(json).also { if (extra > 0) it.put("water", it.optInt("water") + extra) }.toString() } catch (_: Exception) { json }
        prefs.edit().putString("today", out).apply()
        try { RecompTodayWidget.refreshAll(context) } catch (_: Exception) { }
        call.resolve()
    }

    // The app takes the water taps into the diary, then they're cleared here.
    @PluginMethod
    fun takePendingWater(call: PluginCall) {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val waiting = try { JSONArray(prefs.getString("pendingWater", null) ?: "[]") } catch (_: Exception) { JSONArray() }
        prefs.edit().remove("pendingWater").apply()
        val list = JSArray()
        for (i in 0 until waiting.length()) waiting.optJSONObject(i)?.let { list.put(JSObject().put("ml", it.optInt("ml")).put("at", it.optLong("at"))) }
        call.resolve(JSObject().put("entries", list))
    }

    @PluginMethod
    fun takeAction(call: PluginCall) {
        val action = pendingAction
        pendingAction = null
        call.resolve(JSObject().put("action", action ?: ""))
    }
}

// ---------- v3.30: Calories, Next workout, Quick log and Workout widgets ----------
internal object RecompMoreWidgets {
    fun snapshot(context: Context): JSONObject =
        try { JSONObject(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("today", null) ?: "{}") } catch (_: Exception) { JSONObject() }

    fun openApp(context: Context, action: String?, code: Int): PendingIntent? {
        val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
        launch.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        if (action != null) launch.putExtra(WIDGET_ACTION_EXTRA, action)
        return PendingIntent.getActivity(context, code, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    fun water(context: Context, code: Int): PendingIntent {
        val tap = Intent(context, RecompTodayWidget::class.java).setAction(ACTION_WATER)
        return PendingIntent.getBroadcast(context, code, tap, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    // Same buttons as the pinned workout notification.
    fun workoutAction(context: Context, action: String, code: Int): PendingIntent {
        val intent = Intent(context, RecompWorkoutActionReceiver::class.java).setAction(RecompSystemPlugin.ACTION).putExtra("action", action)
        return PendingIntent.getBroadcast(context, code, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    private fun pct(value: Int, goal: Int) = if (goal > 0) ((value.toLong() * 100) / goal).toInt().coerceIn(0, 100) else 0

    fun calories(context: Context): RemoteViews {
        val o = snapshot(context)
        val v = RemoteViews(context.packageName, R.layout.recomp_widget_calories)
        val kcal = o.optInt("kcal"); val goal = o.optInt("kcalGoal")
        if (goal > 0) {
            val left = goal - kcal
            v.setTextViewText(R.id.w2_kcal, "%,d".format(kotlin.math.abs(left)))
            v.setTextViewText(R.id.w2_kcal_label, if (left >= 0) "kcal left" else "kcal over")
        } else {
            v.setTextViewText(R.id.w2_kcal, "%,d".format(kcal)); v.setTextViewText(R.id.w2_kcal_label, "kcal")
        }
        v.setProgressBar(R.id.w2_ring, 100, pct(kcal, goal), false)
        val p = o.optInt("protein"); val pg = o.optInt("proteinGoal")
        v.setTextViewText(R.id.w2_protein, if (pg > 0) "Protein %,d / %,d g".format(p, pg) else "Protein %,d g".format(p))
        openApp(context, "log-food", 21)?.let { v.setOnClickPendingIntent(R.id.w2_root, it) }
        return v
    }

    fun next(context: Context): RemoteViews {
        val o = snapshot(context)
        val v = RemoteViews(context.packageName, R.layout.recomp_widget_next)
        val live = o.optJSONObject("live")
        val plan = o.optJSONObject("next")
        if (live != null) {
            v.setTextViewText(R.id.w3_kicker, "IN PROGRESS")
            v.setTextViewText(R.id.w3_title, live.optString("name", "Workout"))
            v.setTextViewText(R.id.w3_meta, "%d of %d sets done".format(live.optInt("done"), live.optInt("total")))
            v.setTextViewText(R.id.w3_start, "Continue")
        } else {
            v.setTextViewText(R.id.w3_kicker, "UP NEXT")
            v.setTextViewText(R.id.w3_title, plan?.optString("name") ?: "Open Recomp to pick a plan")
            v.setTextViewText(R.id.w3_meta, plan?.optString("meta") ?: "")
            v.setTextViewText(R.id.w3_start, "Start")
        }
        openApp(context, "start-workout", 31)?.let { v.setOnClickPendingIntent(R.id.w3_start, it); v.setOnClickPendingIntent(R.id.w3_root, it) }
        return v
    }

    fun quick(context: Context): RemoteViews {
        val o = snapshot(context)
        val v = RemoteViews(context.packageName, R.layout.recomp_widget_quick)
        v.setTextViewText(R.id.w4_water_label, "+%,d ml".format(o.optInt("waterStep", 250)))
        v.setTextViewText(R.id.w4_workout_label, if (o.optJSONObject("live") != null) "Continue" else "Workout")
        v.setOnClickPendingIntent(R.id.w4_water, water(context, 41))
        openApp(context, "log-food", 42)?.let { v.setOnClickPendingIntent(R.id.w4_food, it) }
        openApp(context, "photo-meal", 43)?.let { v.setOnClickPendingIntent(R.id.w4_photo, it) }
        openApp(context, "start-workout", 44)?.let { v.setOnClickPendingIntent(R.id.w4_workout, it) }
        return v
    }

    fun live(context: Context): RemoteViews {
        val o = snapshot(context)
        val v = RemoteViews(context.packageName, R.layout.recomp_widget_live)
        val live = o.optJSONObject("live")
        if (live == null) {
            v.setViewVisibility(R.id.w5_live, View.GONE); v.setViewVisibility(R.id.w5_idle, View.VISIBLE)
            val plan = o.optJSONObject("next")
            v.setTextViewText(R.id.w5_plan, plan?.optString("name") ?: "Open Recomp to pick a plan")
            v.setTextViewText(R.id.w5_plan_meta, listOfNotNull(plan?.optString("meta"), plan?.optString("last")?.takeIf { it.isNotEmpty() }).joinToString(" · "))
            openApp(context, "start-workout", 51)?.let { v.setOnClickPendingIntent(R.id.w5_start, it); v.setOnClickPendingIntent(R.id.w5_root, it) }
            return v
        }
        v.setViewVisibility(R.id.w5_live, View.VISIBLE); v.setViewVisibility(R.id.w5_idle, View.GONE)
        val endsAt = live.optLong("restEndsAt", 0L)
        val left = endsAt - System.currentTimeMillis()
        val resting = left > 0
        v.setTextViewText(R.id.w5_kicker, if (resting) "RESTING · " + live.optString("name").uppercase() else live.optString("name").uppercase())
        v.setTextViewText(R.id.w5_exercise, (if (resting) "Next: " else "") + live.optString("exercise"))
        v.setTextViewText(R.id.w5_text, live.optString("text"))
        if (resting) {
            v.setViewVisibility(R.id.w5_timer, View.VISIBLE)
            v.setChronometer(R.id.w5_timer, SystemClock.elapsedRealtime() + left, null, true)
            if (android.os.Build.VERSION.SDK_INT >= 24) v.setChronometerCountDown(R.id.w5_timer, true)
        } else {
            v.setChronometer(R.id.w5_timer, SystemClock.elapsedRealtime(), null, false)
            v.setViewVisibility(R.id.w5_timer, View.GONE)
        }
        v.setViewVisibility(R.id.w5_plus, if (resting) View.VISIBLE else View.GONE)
        v.setViewVisibility(R.id.w5_skip, if (resting) View.VISIBLE else View.GONE)
        v.setViewVisibility(R.id.w5_done, if (!resting && live.optBoolean("canCompleteSet")) View.VISIBLE else View.GONE)
        v.setOnClickPendingIntent(R.id.w5_plus, workoutAction(context, "add-30", 52))
        v.setOnClickPendingIntent(R.id.w5_skip, workoutAction(context, "skip-rest", 53))
        v.setOnClickPendingIntent(R.id.w5_done, workoutAction(context, "set-done", 54))
        openApp(context, "start-workout", 55)?.let { v.setOnClickPendingIntent(R.id.w5_root, it) }
        return v
    }

    private fun update(context: Context, cls: Class<*>, build: (Context) -> RemoteViews) {
        val manager = AppWidgetManager.getInstance(context)
        manager.getAppWidgetIds(ComponentName(context, cls)).forEach { manager.updateAppWidget(it, build(context)) }
    }

    fun refreshAll(context: Context) {
        try {
            update(context, RecompCaloriesWidget::class.java, ::calories)
            update(context, RecompNextWidget::class.java, ::next)
            update(context, RecompQuickWidget::class.java, ::quick)
            update(context, RecompLiveWidget::class.java, ::live)
        } catch (_: Exception) { }
    }
}

class RecompCaloriesWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { manager.updateAppWidget(it, RecompMoreWidgets.calories(context)) } }
}
class RecompNextWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { manager.updateAppWidget(it, RecompMoreWidgets.next(context)) } }
}
class RecompQuickWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { manager.updateAppWidget(it, RecompMoreWidgets.quick(context)) } }
}
class RecompLiveWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { manager.updateAppWidget(it, RecompMoreWidgets.live(context)) } }
}
