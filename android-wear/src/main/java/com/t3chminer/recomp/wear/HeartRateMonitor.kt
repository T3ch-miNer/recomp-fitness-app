package com.t3chminer.recomp.wear

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager

/** Reads the watch's heart-rate sensor while a workout is running. */
class HeartRateMonitor(context: Context, private val onBpm: (Int) -> Unit) : SensorEventListener {
    private val sensors = context.getSystemService(Context.SENSOR_SERVICE) as SensorManager
    private var running = false

    fun start(): Boolean {
        if (running) return true
        val sensor = sensors.getDefaultSensor(Sensor.TYPE_HEART_RATE) ?: return false
        running = sensors.registerListener(this, sensor, SensorManager.SENSOR_DELAY_NORMAL)
        return running
    }

    fun stop() {
        if (!running) return
        sensors.unregisterListener(this)
        running = false
    }

    override fun onSensorChanged(event: SensorEvent) {
        val bpm = event.values.firstOrNull()?.toInt() ?: return
        if (bpm in 30..230) onBpm(bpm)
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
}
