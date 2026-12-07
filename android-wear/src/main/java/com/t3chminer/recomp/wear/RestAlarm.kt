package com.t3chminer.recomp.wear

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

/**
 * v3.23: the watch buzzes when rest ends even if its screen is off or the
 * Recomp watch app is closed. Every new snapshot from the phone reschedules
 * (or cancels) one alarm. When it fires, the watch vibrates and shows the
 * next set with a Done button that marks it done on the phone.
 */
object RestAlarm {
    private const val CHANNEL = "recomp-rest"
    private const val NOTIFICATION_ID = 7301
    @Volatile private var lastBuzzedFor = 0L

    /** Vibrate once per rest, whichever of the screen or the alarm gets there first. */
    fun buzzOnce(context: Context, endsAt: Long) {
        if (endsAt != 0L && endsAt == lastBuzzedFor) return
        lastBuzzedFor = endsAt
        buzz(context)
    }

    private fun pending(context: Context, state: WearState?): PendingIntent {
        val c = state?.workout?.current
        val intent = Intent(context, RestOverReceiver::class.java)
            .putExtra("endsAt", state?.workout?.rest?.endsAt ?: 0L)
            .putExtra("name", c?.name ?: "")
            .putExtra("line", listOfNotNull(c?.progress?.takeIf { it.isNotEmpty() }, c?.detail?.takeIf { it.isNotEmpty() }).joinToString(" · "))
            .putExtra("ex", c?.ex ?: -1)
            .putExtra("set", c?.set ?: -1)
        return PendingIntent.getBroadcast(context, 1, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    fun sync(context: Context, state: WearState?) {
        val alarms = context.getSystemService(AlarmManager::class.java) ?: return
        val rest = state?.workout?.rest
        val now = System.currentTimeMillis()
        if (rest == null || rest.paused || rest.endsAt <= now) {
            alarms.cancel(pending(context, null))
            if (state?.workout == null || rest != null) NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
            return
        }
        NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
        val pi = pending(context, state)
        try {
            if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, rest.endsAt, pi)
            else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, rest.endsAt, pi)
        } catch (_: SecurityException) {
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, rest.endsAt, pi)
        }
    }

    fun showNext(context: Context, name: String, line: String, ex: Int, set: Int) {
        val nm = context.getSystemService(NotificationManager::class.java)
        if (nm.getNotificationChannel(CHANNEL) == null) {
            nm.createNotificationChannel(NotificationChannel(CHANNEL, "Rest over", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "Buzzes when your rest ends and shows the next set."
                enableVibration(false) // RestAlarm vibrates itself, once
            })
        }
        val open = PendingIntent.getActivity(context, 2, Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val builder = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(if (name.isNotEmpty()) "Rest over · $name" else "Rest over")
            .setContentText(line.ifEmpty { "Time for your next set" })
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(open)
        if (ex >= 0 && set >= 0) {
            val done = PendingIntent.getBroadcast(context, 3,
                Intent(context, SetDoneReceiver::class.java).putExtra("ex", ex).putExtra("set", set),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            builder.addAction(0, "Done", done)
        }
        try { NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, builder.build()) } catch (_: SecurityException) {}
    }

    fun clearNext(context: Context) = NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
}

class RestOverReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val endsAt = intent.getLongExtra("endsAt", 0L)
        // A stale alarm for a rest that was skipped or extended does nothing.
        val current = StateStore.state.value?.workout?.rest
        if (current != null && current.endsAt != endsAt) return
        RestAlarm.buzzOnce(context, endsAt)
        RestAlarm.showNext(context, intent.getStringExtra("name") ?: "", intent.getStringExtra("line") ?: "",
            intent.getIntExtra("ex", -1), intent.getIntExtra("set", -1))
    }
}

class SetDoneReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        PhoneLink.action(context, "complete-set", intent.getIntExtra("ex", -1), intent.getIntExtra("set", -1))
        RestAlarm.clearNext(context)
    }
}
