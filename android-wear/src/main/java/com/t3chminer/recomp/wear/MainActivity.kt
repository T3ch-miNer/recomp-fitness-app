package com.t3chminer.recomp.wear

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.wear.compose.foundation.lazy.ScalingLazyColumn
import androidx.wear.compose.material.Chip
import androidx.wear.compose.material.ChipDefaults
import androidx.wear.compose.material.CircularProgressIndicator
import androidx.wear.compose.material.Colors
import androidx.wear.compose.material.CompactChip
import androidx.wear.compose.material.MaterialTheme
import androidx.wear.compose.material.Scaffold
import androidx.wear.compose.material.Text
import androidx.wear.compose.material.TimeText
import com.google.android.gms.wearable.DataClient
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.Wearable
import kotlinx.coroutines.delay
import org.json.JSONObject

private val Indigo = Color(0xFF6331FB)
private val Mint = Color(0xFF88F9C0)
private val Heart = Color(0xFFFF5A7A)

class MainActivity : ComponentActivity() {
    private val bpm = mutableIntStateOf(0)
    private var lastSent = 0L
    private var heart: HeartRateMonitor? = null
    private val permission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        if (ok) startHeart()
    }
    private val notifyPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { }
    private val dataListener = DataClient.OnDataChangedListener { events ->
        for (event in events) {
            if (event.type == DataEvent.TYPE_CHANGED && event.dataItem.uri.path == "/recomp/state") {
                DataMapItem.fromDataItem(event.dataItem).dataMap.getString("json")?.let { StateStore.update(this, it) }
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        StateStore.load(this)
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            notifyPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
        setContent {
            val state by StateStore.state.collectAsState()
            val active = state?.workout != null
            LaunchedEffect(active) { onWorkoutActive(active) }
            RecompWatch(state, bpm.intValue) { type, ex, set -> PhoneLink.action(this, type, ex, set) }
        }
    }

    override fun onResume() {
        super.onResume()
        Wearable.getDataClient(this).addListener(dataListener)
        // Pick up the latest snapshot the phone already sent.
        Wearable.getDataClient(this).dataItems.addOnSuccessListener { items ->
            for (item in items) {
                if (item.uri.path == "/recomp/state") {
                    DataMapItem.fromDataItem(item).dataMap.getString("json")?.let { StateStore.update(this, it) }
                }
            }
            items.release()
        }
    }

    override fun onPause() {
        Wearable.getDataClient(this).removeListener(dataListener)
        super.onPause()
    }

    override fun onDestroy() {
        heart?.stop()
        super.onDestroy()
    }

    private fun onWorkoutActive(active: Boolean) {
        if (active) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.BODY_SENSORS) == PackageManager.PERMISSION_GRANTED) startHeart()
            else permission.launch(Manifest.permission.BODY_SENSORS)
        } else {
            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            heart?.stop()
            bpm.intValue = 0
        }
    }

    private fun startHeart() {
        val monitor = heart ?: HeartRateMonitor(this) { value ->
            bpm.intValue = value
            val now = System.currentTimeMillis()
            if (now - lastSent >= 5000) {
                lastSent = now
                PhoneLink.send(this, "/recomp/hr", JSONObject().put("bpm", value))
            }
        }.also { heart = it }
        monitor.start()
    }
}

fun buzz(context: Context) {
    val vibrator: Vibrator = if (Build.VERSION.SDK_INT >= 31)
        context.getSystemService(VibratorManager::class.java).defaultVibrator
    else @Suppress("DEPRECATION") (context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator)
    vibrator.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 350, 150, 350, 150, 600), -1))
}

private fun clock(ms: Long): String {
    val s = ((ms + 999) / 1000).toInt()
    return "%d:%02d".format(s / 60, s % 60)
}

private fun accentOf(state: WearState?): Color = try {
    val hex = state?.accent?.trim().orEmpty()
    if (hex.matches(Regex("#[0-9a-fA-F]{6}"))) Color(android.graphics.Color.parseColor(hex)) else Indigo
} catch (_: Exception) { Indigo }

@Composable
fun RecompWatch(state: WearState?, bpm: Int, act: (String, Int?, Int?) -> Unit) {
    val accent = accentOf(state)
    MaterialTheme(colors = Colors(primary = accent, onPrimary = Color.White, secondary = Mint, onSecondary = Color.Black)) {
        Scaffold(timeText = { TimeText() }) {
            val w = state?.workout
            when {
                w == null -> IdleScreen(state?.today)
                w.rest != null -> TimerScreen("Rest", w.rest, accent, w.current?.let { "Next: ${it.name}" } ?: "",
                    first = "+30 s" to { act("rest-plus-30", null, null) }, second = "Skip" to { act("rest-skip", null, null) },
                    detail = w.current?.let { listOf(it.progress, it.detail).filter { s -> s.isNotEmpty() }.joinToString(" · ") } ?: "")
                w.hold != null -> TimerScreen("Hold", w.hold, Mint, w.current?.name ?: "",
                    first = null, second = "Stop" to { act("hold-stop", null, null) })
                else -> WorkoutScreen(w, bpm, act)
            }
        }
    }
}

@Composable
private fun IdleScreen(today: Today?) {
    ScalingLazyColumn(modifier = Modifier.fillMaxSize(), horizontalAlignment = Alignment.CenterHorizontally) {
        item { Text("Recomp", fontSize = 20.sp, fontWeight = FontWeight.Bold) }
        item { Text("Start a workout on your phone and it appears here.", fontSize = 13.sp, textAlign = TextAlign.Center, color = Color(0xFFB8B8C8), modifier = Modifier.padding(horizontal = 12.dp)) }
        if (today != null) {
            item { StatRow("Steps", today.steps, today.stepsGoal, "") }
            item { StatRow("Calories", today.kcal, today.kcalGoal, " kcal") }
            item { StatRow("Protein", today.protein, today.proteinGoal, " g") }
        }
    }
}

@Composable
private fun StatRow(label: String, value: Int, goal: Int, unit: String) {
    Chip(
        onClick = {},
        label = { Text(label) },
        secondaryLabel = { Text(if (goal > 0) "%,d / %,d$unit".format(value, goal) else "%,d$unit".format(value)) },
        colors = ChipDefaults.secondaryChipColors(),
        modifier = Modifier.fillMaxWidth(),
    )
}

@Composable
private fun WorkoutScreen(w: Workout, bpm: Int, act: (String, Int?, Int?) -> Unit) {
    val c = w.current
    ScalingLazyColumn(modifier = Modifier.fillMaxSize(), horizontalAlignment = Alignment.CenterHorizontally) {
        item { Text(listOfNotNull(c?.progress?.takeIf { it.isNotEmpty() }, "${w.done}/${w.total} sets").joinToString(" · "), fontSize = 12.sp, color = Color(0xFFB8B8C8)) }
        if (c == null) {
            item { Text("All sets done. Finish on your phone.", textAlign = TextAlign.Center, modifier = Modifier.padding(8.dp)) }
        } else {
            item {
                Text(
                    listOf(c.ref, c.name).filter { it.isNotEmpty() }.joinToString(" · "),
                    fontSize = 17.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center,
                    maxLines = 3, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(horizontal = 10.dp),
                )
            }
            if (c.detail.isNotEmpty()) item { Text(c.detail, fontSize = 15.sp) }
            if (bpm > 0) item { Text("♥ $bpm bpm", color = Heart, fontSize = 14.sp, fontWeight = FontWeight.Bold) }
            item {
                if (c.timedSeconds > 0) {
                    Chip(onClick = { act("hold-start", c.ex, c.set) }, label = { Text("Start ${c.timedSeconds} s") },
                        colors = ChipDefaults.primaryChipColors(), modifier = Modifier.fillMaxWidth())
                } else {
                    Chip(onClick = { act("complete-set", c.ex, c.set) }, label = { Text("Complete set") },
                        colors = ChipDefaults.primaryChipColors(), modifier = Modifier.fillMaxWidth())
                }
            }
            if (c.timedSeconds > 0) item {
                CompactChip(onClick = { act("complete-set", c.ex, c.set) }, label = { Text("Mark done") }, colors = ChipDefaults.secondaryChipColors())
            }
            if (w.nextName.isNotEmpty()) item { Text("Next: ${w.nextName}", fontSize = 12.sp, color = Color(0xFFB8B8C8), textAlign = TextAlign.Center) }
        }
    }
}

@Composable
private fun TimerScreen(
    label: String, timer: WatchTimer, color: Color, caption: String,
    first: Pair<String, () -> Unit>?, second: Pair<String, () -> Unit>,
    detail: String = "",
) {
    val context = androidx.compose.ui.platform.LocalContext.current
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    var buzzed by remember(timer.endsAt, timer.paused) { mutableIntStateOf(0) }
    LaunchedEffect(timer.endsAt, timer.paused) {
        while (true) {
            now = System.currentTimeMillis()
            if (!timer.paused && timer.leftMs(now) <= 0L && buzzed == 0) { buzzed = 1; RestAlarm.buzzOnce(context, timer.endsAt) }
            delay(250)
        }
    }
    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        CircularProgressIndicator(
            progress = timer.fraction(now), modifier = Modifier.fillMaxSize().padding(4.dp),
            strokeWidth = 8.dp, indicatorColor = color, trackColor = Color(0x33FFFFFF),
        )
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
            Text(label.uppercase(), fontSize = 12.sp, color = Color(0xFFB8B8C8), letterSpacing = 1.5.sp)
            Text(clock(timer.leftMs(now)), fontSize = 40.sp, fontWeight = FontWeight.Bold)
            if (caption.isNotEmpty()) Text(caption, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(horizontal = 28.dp))
            if (detail.isNotEmpty()) Text(detail, fontSize = 11.sp, color = Color(0xFFB8B8C8), maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(horizontal = 30.dp))
            Spacer(Modifier.height(6.dp))
            Row(horizontalArrangement = Arrangement.Center) {
                if (first != null) {
                    CompactChip(onClick = first.second, label = { Text(first.first) }, colors = ChipDefaults.secondaryChipColors())
                    Spacer(Modifier.width(6.dp))
                }
                CompactChip(onClick = second.second, label = { Text(second.first) }, colors = ChipDefaults.primaryChipColors())
            }
        }
    }
}
