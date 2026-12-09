package com.recomp.health

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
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
