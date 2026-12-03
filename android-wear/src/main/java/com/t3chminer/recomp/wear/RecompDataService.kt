package com.t3chminer.recomp.wear

import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.WearableListenerService

/** Receives the phone's snapshot even when the watch app is closed, so the tile stays fresh. */
class RecompDataService : WearableListenerService() {
    override fun onDataChanged(events: DataEventBuffer) {
        for (event in events) {
            if (event.type != DataEvent.TYPE_CHANGED) continue
            val item = event.dataItem
            if (item.uri.path != "/recomp/state") continue
            val json = DataMapItem.fromDataItem(item).dataMap.getString("json") ?: continue
            StateStore.update(applicationContext, json)
        }
    }
}
