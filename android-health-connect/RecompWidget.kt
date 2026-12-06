package com.recomp.health

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.widget.RemoteViews
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.t3chminer.recomp.R
import org.json.JSONObject

// "Recomp today" home-screen widget (v3.19). The app writes a small JSON
// snapshot whenever today's numbers change; the widget only reads it.
private const val PREFS = "recomp_widget"

class RecompTodayWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { manager.updateAppWidget(it, views(context)) }
    }

    companion object {
        fun refreshAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(ComponentName(context, RecompTodayWidget::class.java))
            ids.forEach { manager.updateAppWidget(it, views(context)) }
        }

        private fun pct(value: Int, goal: Int) = if (goal > 0) ((value * 100) / goal).coerceIn(0, 100) else 0

        private fun views(context: Context): RemoteViews {
            val json = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("today", null)
            val o = try { JSONObject(json ?: "{}") } catch (_: Exception) { JSONObject() }
            val v = RemoteViews(context.packageName, R.layout.recomp_widget_today)
            v.setTextViewText(R.id.widget_title, o.optString("title", "Open Recomp to start your day"))
            v.setTextViewText(R.id.widget_subtitle, o.optString("subtitle", ""))
            fun stat(valueId: Int, barId: Int, value: Int, goal: Int, unit: String) {
                v.setTextViewText(valueId, if (goal > 0) "%,d%s".format(value, unit) else "%,d%s".format(value, unit))
                v.setProgressBar(barId, 100, pct(value, goal), false)
            }
            stat(R.id.widget_steps, R.id.widget_steps_bar, o.optInt("steps"), o.optInt("stepsGoal"), "")
            stat(R.id.widget_kcal, R.id.widget_kcal_bar, o.optInt("kcal"), o.optInt("kcalGoal"), "")
            stat(R.id.widget_protein, R.id.widget_protein_bar, o.optInt("protein"), o.optInt("proteinGoal"), " g")
            context.packageManager.getLaunchIntentForPackage(context.packageName)?.let { launch ->
                val pending = PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                v.setOnClickPendingIntent(R.id.widget_root, pending)
            }
            return v
        }
    }
}

@CapacitorPlugin(name = "RecompWidget")
class RecompWidgetPlugin : Plugin() {
    @PluginMethod
    fun updateToday(call: PluginCall) {
        val json = call.getString("json")
        if (json.isNullOrEmpty()) { call.reject("json is required"); return }
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("today", json).apply()
        try { RecompTodayWidget.refreshAll(context) } catch (_: Exception) { }
        call.resolve()
    }
}
