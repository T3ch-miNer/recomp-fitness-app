package com.t3chminer.recomp.wear

import androidx.wear.protolayout.ActionBuilders
import androidx.wear.protolayout.ColorBuilders.argb
import androidx.wear.protolayout.DimensionBuilders.dp
import androidx.wear.protolayout.DimensionBuilders.expand
import androidx.wear.protolayout.DimensionBuilders.sp
import androidx.wear.protolayout.LayoutElementBuilders
import androidx.wear.protolayout.ModifiersBuilders
import androidx.wear.protolayout.ResourceBuilders
import androidx.wear.protolayout.TimelineBuilders
import androidx.wear.tiles.RequestBuilders
import androidx.wear.tiles.TileBuilders
import androidx.wear.tiles.TileService
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture

/** "Recomp today" tile: steps, calories and protein against your goals. */
class RecompTileService : TileService() {
    private val version = "1"

    override fun onTileRequest(requestParams: RequestBuilders.TileRequest): ListenableFuture<TileBuilders.Tile> {
        StateStore.load(this)
        val state = StateStore.state.value
        val column = LayoutElementBuilders.Column.Builder()
            .setHorizontalAlignment(LayoutElementBuilders.HORIZONTAL_ALIGN_CENTER)
            .addContent(text("Recomp today", 13f, 0xFFB8B8C8.toInt()))
            .addContent(spacer(6f))
        val w = state?.workout
        if (w != null) {
            column.addContent(text("Workout running", 15f, 0xFF88F9C0.toInt(), bold = true))
            column.addContent(text("${w.done}/${w.total} sets", 13f, 0xFFFFFFFF.toInt()))
            column.addContent(spacer(6f))
        }
        val t = state?.today
        if (t == null) {
            column.addContent(text("Open Recomp on your phone", 13f, 0xFFFFFFFF.toInt()))
        } else {
            column.addContent(line("Steps", t.steps, t.stepsGoal, ""))
            column.addContent(line("Calories", t.kcal, t.kcalGoal, " kcal"))
            column.addContent(line("Protein", t.protein, t.proteinGoal, " g"))
        }
        val open = ModifiersBuilders.Clickable.Builder()
            .setId("open")
            .setOnClick(
                ActionBuilders.LaunchAction.Builder()
                    .setAndroidActivity(
                        ActionBuilders.AndroidActivity.Builder()
                            .setPackageName(packageName)
                            .setClassName(MainActivity::class.java.name)
                            .build()
                    ).build()
            ).build()
        val root = LayoutElementBuilders.Box.Builder()
            .setWidth(expand()).setHeight(expand())
            .setModifiers(ModifiersBuilders.Modifiers.Builder().setClickable(open).build())
            .addContent(column.build())
            .build()
        val tile = TileBuilders.Tile.Builder()
            .setResourcesVersion(version)
            .setFreshnessIntervalMillis(15 * 60 * 1000L)
            .setTileTimeline(TimelineBuilders.Timeline.fromLayoutElement(root))
            .build()
        return Futures.immediateFuture(tile)
    }

    override fun onTileResourcesRequest(requestParams: RequestBuilders.ResourcesRequest): ListenableFuture<ResourceBuilders.Resources> =
        Futures.immediateFuture(ResourceBuilders.Resources.Builder().setVersion(version).build())

    private fun line(label: String, value: Int, goal: Int, unit: String): LayoutElementBuilders.LayoutElement {
        val body = if (goal > 0) "%,d / %,d%s".format(value, goal, unit) else "%,d%s".format(value, unit)
        val colour = if (goal > 0 && value >= goal) 0xFF88F9C0.toInt() else 0xFFFFFFFF.toInt()
        return text("$label  $body", 14f, colour)
    }

    private fun spacer(height: Float) = LayoutElementBuilders.Spacer.Builder().setHeight(dp(height)).build()

    private fun text(value: String, size: Float, colour: Int, bold: Boolean = false): LayoutElementBuilders.LayoutElement =
        LayoutElementBuilders.Text.Builder()
            .setText(value)
            .setFontStyle(
                LayoutElementBuilders.FontStyle.Builder()
                    .setSize(sp(size))
                    .setColor(argb(colour))
                    .setWeight(if (bold) LayoutElementBuilders.FONT_WEIGHT_BOLD else LayoutElementBuilders.FONT_WEIGHT_NORMAL)
                    .build()
            )
            .build()
}
