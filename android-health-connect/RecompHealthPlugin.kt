// Optional native Android source for a future Capacitor wrapper.
// Not compiled by the PWA GitHub Pages build. Android Studio device testing required.
// Register RecompHealthPlugin in your Capacitor BridgeActivity and add the Health Connect SDK.
// Read-only; uses aggregated steps to avoid double counting devices, and also
// reports each contributing app's own total so the web layer can detect when
// Health Connect's combined figure has added two step counters together.
package com.recomp.health

import android.content.Intent
import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.RestingHeartRateRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.request.ReadRecordsRequest
import java.time.Instant
import androidx.health.connect.client.records.metadata.DataOrigin
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.time.LocalDate
import java.time.ZoneId
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@CapacitorPlugin(name = "RecompHealth")
class RecompHealthPlugin : Plugin() {
    private val io = CoroutineScope(Dispatchers.IO)
    private val requiredPermissions = setOf(
        HealthPermission.getReadPermission(StepsRecord::class),
        HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class)
    )
    // v3.30: optional extras. Asked for alongside steps, but Recomp works
    // without them, so "connected" still only needs the two above.
    private val optionalPermissions = setOf(
        HealthPermission.getReadPermission(WeightRecord::class),
        HealthPermission.getReadPermission(HeartRateRecord::class),
        HealthPermission.getReadPermission(RestingHeartRateRecord::class),
        HealthPermission.getReadPermission(ExerciseSessionRecord::class),
        HealthPermission.getReadPermission(SleepSessionRecord::class)
    )
    private val askPermissions = requiredPermissions + optionalPermissions

    // v3.23 Connected apps: status, connect without reading, manage, disconnect.
    @PluginMethod
    fun status(call: PluginCall) {
        val sdk = HealthConnectClient.getSdkStatus(context)
        val result = JSObject().put("available", sdk == HealthConnectClient.SDK_AVAILABLE)
            .put("needsUpdate", sdk == HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED)
        if (sdk != HealthConnectClient.SDK_AVAILABLE) { call.resolve(result.put("granted", JSArray())); return }
        io.launch {
            try {
                val granted = HealthConnectClient.getOrCreate(context).permissionController.getGrantedPermissions()
                val list = JSArray()
                if (granted.contains(HealthPermission.getReadPermission(StepsRecord::class))) list.put("steps")
                if (granted.contains(HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class))) list.put("activeCalories")
                if (granted.contains(HealthPermission.getReadPermission(WeightRecord::class))) list.put("weight")
                if (granted.contains(HealthPermission.getReadPermission(HeartRateRecord::class))) list.put("heartRate")
                if (granted.contains(HealthPermission.getReadPermission(RestingHeartRateRecord::class))) list.put("restingHeartRate")
                if (granted.contains(HealthPermission.getReadPermission(ExerciseSessionRecord::class))) list.put("workouts")
                if (granted.contains(HealthPermission.getReadPermission(SleepSessionRecord::class))) list.put("sleep")
                call.resolve(result.put("granted", list).put("connected", granted.containsAll(requiredPermissions)))
            } catch (e: Exception) { call.resolve(result.put("granted", JSArray()).put("connected", false)) }
        }
    }

    @PluginMethod
    fun connect(call: PluginCall) {
        when (HealthConnectClient.getSdkStatus(context)) {
            HealthConnectClient.SDK_AVAILABLE -> {}
            HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> {
                try {
                    activity.startActivity(Intent(Intent.ACTION_VIEW, android.net.Uri.parse("market://details?id=com.google.android.apps.healthdata&url=healthconnect%3A%2F%2Fonboarding")))
                } catch (_: Exception) {}
                call.reject("Update Health Connect from the Play Store, then come back."); return
            }
            else -> { call.reject("Health Connect isn't available on this phone."); return }
        }
        io.launch {
            try {
                val granted = HealthConnectClient.getOrCreate(context).permissionController.getGrantedPermissions()
                if (granted.containsAll(askPermissions)) { call.resolve(JSObject().put("connected", true)); return@launch }
                withContext(Dispatchers.Main) {
                    val intent = PermissionController.createRequestPermissionResultContract().createIntent(context, askPermissions)
                    startActivityForResult(call, intent, "connectResult")
                }
            } catch (e: Exception) { call.reject("Health Connect could not open: " + (e.message ?: "unknown error")) }
        }
    }

    @ActivityCallback
    private fun connectResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val granted = PermissionController.createRequestPermissionResultContract().parseResult(result.resultCode, result.data)
        call.resolve(JSObject().put("connected", granted.containsAll(requiredPermissions)))
    }

    @PluginMethod
    fun openSettings(call: PluginCall) {
        val intents = listOf(
            Intent("androidx.health.ACTION_HEALTH_CONNECT_SETTINGS"),
            Intent("android.health.connect.action.HEALTH_HOME_SETTINGS"),
            Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, android.net.Uri.parse("package:com.google.android.apps.healthdata"))
        )
        for (i in intents) { try { activity.startActivity(i); call.resolve(); return } catch (_: Exception) {} }
        call.reject("Couldn't open Health Connect.")
    }

    @PluginMethod
    fun disconnect(call: PluginCall) {
        if (HealthConnectClient.getSdkStatus(context) != HealthConnectClient.SDK_AVAILABLE) { call.resolve(); return }
        io.launch {
            try { HealthConnectClient.getOrCreate(context).permissionController.revokeAllPermissions(); call.resolve() }
            catch (e: Exception) { call.reject("Couldn't disconnect: " + (e.message ?: "unknown error")) }
        }
    }

    @PluginMethod
    fun readDailyActivity(call: PluginCall) {
        val date = try { LocalDate.parse(call.getString("date") ?: "") }
            catch (_: Exception) { call.reject("Choose a valid date."); return }
        val now = LocalDate.now(ZoneId.systemDefault())
        if (date.isAfter(now) || date.isBefore(now.minusDays(29))) {
            call.reject("Select a date within the last 30 days."); return
        }
        if (HealthConnectClient.getSdkStatus(context) != HealthConnectClient.SDK_AVAILABLE) {
            call.reject("Health Connect is unavailable. Install or update it on this phone."); return
        }
        io.launch {
            try {
                val client = HealthConnectClient.getOrCreate(context)
                val granted = client.permissionController.getGrantedPermissions()
                if (!granted.containsAll(requiredPermissions)) {
                    withContext(Dispatchers.Main) {
                        val contract = PermissionController.createRequestPermissionResultContract()
                        val intent: Intent = contract.createIntent(context, askPermissions)
                        startActivityForResult(call, intent, "permissionsResult")
                    }
                } else {
                    readAggregate(call, client, date)
                }
            } catch (e: Exception) {
                call.reject("Health Connect could not open: " + (e.message ?: "unknown error"))
            }
        }
    }

    @ActivityCallback
    private fun permissionsResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val granted = PermissionController.createRequestPermissionResultContract()
            .parseResult(result.resultCode, result.data)
        if (!granted.containsAll(requiredPermissions)) {
            call.reject("Step and active-calorie read permissions were not granted."); return
        }
        // The user has explicitly approved both read permissions.
        val date = try { LocalDate.parse(call.getString("date") ?: "") }
            catch (_: Exception) { call.reject("Invalid date."); return }
        io.launch {
            try { readAggregate(call, HealthConnectClient.getOrCreate(context), date) }
            catch (e: Exception) { call.reject("Unable to read Health Connect activity: " + (e.message ?: "unknown error")) }
        }
    }

    // v3.30: weigh-ins and workouts from the last N days, and today's heart rate.
    // Each part is read only if its permission was granted; nothing is written.
    @PluginMethod
    fun readExtras(call: PluginCall) {
        val days = (call.getInt("days") ?: 14).coerceIn(1, 30).toLong()
        if (HealthConnectClient.getSdkStatus(context) != HealthConnectClient.SDK_AVAILABLE) {
            call.reject("Health Connect is unavailable."); return
        }
        io.launch {
            try {
                val client = HealthConnectClient.getOrCreate(context)
                val granted = client.permissionController.getGrantedPermissions()
                val zone = ZoneId.systemDefault()
                val today = LocalDate.now(zone)
                val from = today.minusDays(days - 1).atStartOfDay(zone).toInstant()
                val now = Instant.now()
                val out = JSObject().put("today", today.toString())
                val pm = context.packageName
                if (granted.contains(HealthPermission.getReadPermission(WeightRecord::class))) {
                    val list = JSArray()
                    val res = client.readRecords(ReadRecordsRequest(WeightRecord::class, TimeRangeFilter.between(from, now), pageSize = 200))
                    for (r in res.records) {
                        list.put(JSObject().put("date", r.time.atZone(zone).toLocalDate().toString())
                            .put("time", r.time.toEpochMilli()).put("kg", r.weight.inKilograms)
                            .put("app", r.metadata.dataOrigin.packageName))
                    }
                    out.put("weights", list)
                }
                if (granted.contains(HealthPermission.getReadPermission(HeartRateRecord::class))) {
                    val start = today.atStartOfDay(zone).toInstant()
                    val agg = client.aggregate(AggregateRequest(
                        metrics = setOf(HeartRateRecord.BPM_AVG, HeartRateRecord.BPM_MIN, HeartRateRecord.BPM_MAX),
                        timeRangeFilter = TimeRangeFilter.between(start, now)))
                    val hr = JSObject()
                    agg[HeartRateRecord.BPM_AVG]?.let { hr.put("avg", it) }
                    agg[HeartRateRecord.BPM_MIN]?.let { hr.put("min", it) }
                    agg[HeartRateRecord.BPM_MAX]?.let { hr.put("max", it) }
                    if (granted.contains(HealthPermission.getReadPermission(RestingHeartRateRecord::class))) {
                        val rest = client.readRecords(ReadRecordsRequest(RestingHeartRateRecord::class,
                            TimeRangeFilter.between(today.minusDays(2).atStartOfDay(zone).toInstant(), now), pageSize = 20))
                        rest.records.maxByOrNull { it.time }?.let { hr.put("resting", it.beatsPerMinute) }
                    }
                    out.put("heartRate", hr)
                }
                if (granted.contains(HealthPermission.getReadPermission(ExerciseSessionRecord::class))) {
                    val list = JSArray()
                    val res = client.readRecords(ReadRecordsRequest(ExerciseSessionRecord::class, TimeRangeFilter.between(from, now), pageSize = 100))
                    for (r in res.records) {
                        val app = r.metadata.dataOrigin.packageName
                        if (app == pm) continue
                        list.put(JSObject().put("id", r.metadata.id).put("start", r.startTime.toEpochMilli())
                            .put("end", r.endTime.toEpochMilli()).put("type", r.exerciseType)
                            .put("title", r.title ?: "").put("app", app))
                    }
                    out.put("workouts", list)
                }
                // v3.31: sleep sessions (start and end only; stages stay on the phone).
                if (granted.contains(HealthPermission.getReadPermission(SleepSessionRecord::class))) {
                    val list = JSArray()
                    val res = client.readRecords(ReadRecordsRequest(SleepSessionRecord::class,
                        TimeRangeFilter.between(from.minusSeconds(12 * 3600), now), pageSize = 100))
                    for (r in res.records) {
                        list.put(JSObject().put("start", r.startTime.toEpochMilli()).put("end", r.endTime.toEpochMilli())
                            .put("app", r.metadata.dataOrigin.packageName))
                    }
                    out.put("sleep", list)
                }
                withContext(Dispatchers.Main) { call.resolve(out) }
            } catch (e: Exception) {
                withContext(Dispatchers.Main) { call.reject("Couldn't read Health Connect: " + (e.message ?: "unknown error")) }
            }
        }
    }

    private suspend fun readAggregate(call: PluginCall, client: HealthConnectClient, date: LocalDate) {
        try {
            val zone = ZoneId.systemDefault()
            val from = date.atStartOfDay(zone).toInstant()
            val to = date.plusDays(1).atStartOfDay(zone).toInstant()
            val response = client.aggregate(
                AggregateRequest(
                    metrics = setOf(StepsRecord.COUNT_TOTAL, ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL),
                    timeRangeFilter = TimeRangeFilter.between(from, to)
                )
            )
            val steps = response[StepsRecord.COUNT_TOTAL] ?: 0L
            val calories = response[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.inKilocalories ?: 0.0
            // One aggregate per contributing app. Each is that app's own
            // de-duplicated total for the day.
            val sources = JSArray()
            for (origin in response.dataOrigins) {
                val own = client.aggregate(
                    AggregateRequest(
                        metrics = setOf(StepsRecord.COUNT_TOTAL, ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL),
                        timeRangeFilter = TimeRangeFilter.between(from, to),
                        dataOriginFilter = setOf(DataOrigin(origin.packageName))
                    )
                )
                sources.put(JSObject().apply {
                    put("app", origin.packageName)
                    put("steps", own[StepsRecord.COUNT_TOTAL] ?: 0L)
                    put("activeCalories", own[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.inKilocalories ?: 0.0)
                })
            }
            val result = JSObject().apply {
                put("date", date.toString());put("steps", steps)
                put("activeCalories", calories)
                put("sources", sources)
            }
            withContext(Dispatchers.Main) { call.resolve(result) }
        } catch (e: Exception) {
            withContext(Dispatchers.Main) { call.reject("Unable to read Health Connect activity: " + (e.message ?: "unknown error")) }
        }
    }
}
