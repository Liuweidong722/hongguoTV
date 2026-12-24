// SPDX-License-Identifier: GPL-3.0-only
package com.hongguotv.desktop

import com.hongguotv.core.CatalogPage
import com.hongguotv.core.Detail
import com.hongguotv.core.Series
import org.json.JSONArray
import org.json.JSONObject

/** 把 core 的数据类转成前端直接消费的 JSON。 */
internal fun Series.toJson(): JSONObject = JSONObject()
    .put("id", id)
    .put("title", title)
    .put("cover", cover)
    .put("description", description)
    .put("badge", badge)
    .put("tags", tags)

internal fun CatalogPage.toJson(): JSONObject {
    val arr = JSONArray()
    items.forEach { s ->
        val o = s.toJson()
        val pos = ranking?.positions?.get(s.id)
        if (pos != null) {
            pos.rank?.let { o.put("rank", it) }
            if (pos.heat.isNotBlank()) o.put("heat", pos.heat)
        }
        arr.put(o)
    }
    val out = JSONObject().put("items", arr).put("hasMore", hasMore)
    ranking?.let {
        out.put("updatedText", it.updatedText)
        out.put("totalPages", it.totalPages)
    }
    return out
}

internal fun Detail.toJson(): JSONObject = JSONObject()
    .put("series", series.toJson())
    .put("episodes", JSONArray(episodes))
    .put("related", JSONArray().also { a -> related.forEach { a.put(it.toJson()) } })
    .put("sameName", JSONArray().also { a -> sameName.forEach { a.put(it.toJson()) } })
    .put(
        "social",
        JSONObject()
            .put("rating", social.rating)
            .put("ratingCount", social.ratingCount)
            .put("favoriteText", social.favoriteText)
            .put("heatText", social.heatText)
            .put("likeText", social.likeText),
    )
