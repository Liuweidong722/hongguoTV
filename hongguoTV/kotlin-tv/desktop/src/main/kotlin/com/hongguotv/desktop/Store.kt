// SPDX-License-Identifier: GPL-3.0-only
package com.hongguotv.desktop

import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.nio.file.Files
import java.nio.file.StandardCopyOption

/**
 * 本机观看历史与收藏，落在用户数据目录的 library.json。
 * 电脑端不接账号云端，所有记录只保存在本机。
 */
class Store(private val file: File) {
    private val lock = Any()
    private val favorites = JSONArray()
    private val history = JSONArray()
    private val maxHistory = 120

    init {
        synchronized(lock) { loadLocked() }
    }

    private fun loadLocked() {
        if (!file.isFile) return
        runCatching {
            val root = JSONObject(file.readText(Charsets.UTF_8))
            copyInto(favorites, root.optJSONArray("favorites"))
            copyInto(history, root.optJSONArray("history"))
        }
    }

    private fun copyInto(dst: JSONArray, src: JSONArray?) {
        if (src == null) return
        for (i in 0 until src.length()) src.optJSONObject(i)?.let { dst.put(it) }
    }

    private fun saveLocked() {
        runCatching {
            file.parentFile?.mkdirs()
            val root = JSONObject().put("favorites", favorites).put("history", history)
            val tmp = File(file.parentFile, file.name + ".tmp")
            tmp.writeText(root.toString(), Charsets.UTF_8)
            Files.move(tmp.toPath(), file.toPath(), StandardCopyOption.REPLACE_EXISTING)
        }
    }

    private fun finite(value: Double): Double = if (value.isNaN() || value.isInfinite()) 0.0 else value

    fun library(): JSONObject = synchronized(lock) {
        JSONObject().put("favorites", JSONArray(favorites.toString())).put("history", JSONArray(history.toString()))
    }

    fun recordHistory(body: JSONObject) {
        val seriesId = body.optString("seriesId").trim()
        if (seriesId.isEmpty()) return
        synchronized(lock) {
            val entry = JSONObject()
                .put("seriesId", seriesId)
                .put("title", body.optString("title"))
                .put("cover", body.optString("cover"))
                .put("badge", body.optString("badge"))
                .put("tags", body.optString("tags"))
                .put("episodeIndex", body.optInt("episodeIndex", 0).coerceAtLeast(0))
                .put("episodeId", body.optString("episodeId"))
                .put("position", finite(body.optDouble("position", 0.0)).coerceAtLeast(0.0))
                .put("duration", finite(body.optDouble("duration", 0.0)).coerceAtLeast(0.0))
                .put("updatedAt", System.currentTimeMillis())
            removeLocked(history, "seriesId", seriesId)
            history.put(entry)
            // 保持最新在前：把刚写入的一条挪到最前面，并裁掉超出的旧记录
            val ordered = ArrayList<JSONObject>()
            ordered += entry
            for (i in 0 until history.length()) {
                val o = history.optJSONObject(i) ?: continue
                if (o === entry) continue
                ordered += o
            }
            while (history.length() > 0) history.remove(0)
            ordered.take(maxHistory).forEach { history.put(it) }
            saveLocked()
        }
    }

    fun removeHistory(seriesId: String) {
        if (seriesId.isEmpty()) return
        synchronized(lock) {
            removeLocked(history, "seriesId", seriesId)
            saveLocked()
        }
    }

    fun addFavorite(body: JSONObject) {
        val id = body.optString("id").trim()
        if (id.isEmpty()) return
        synchronized(lock) {
            removeLocked(favorites, "id", id)
            val entry = JSONObject()
                .put("id", id)
                .put("title", body.optString("title"))
                .put("cover", body.optString("cover"))
                .put("badge", body.optString("badge"))
                .put("tags", body.optString("tags"))
                .put("addedAt", System.currentTimeMillis())
            val ordered = ArrayList<JSONObject>()
            ordered += entry
            for (i in 0 until favorites.length()) favorites.optJSONObject(i)?.let { ordered += it }
            while (favorites.length() > 0) favorites.remove(0)
            ordered.forEach { favorites.put(it) }
            saveLocked()
        }
    }

    fun removeFavorite(id: String) {
        if (id.isEmpty()) return
        synchronized(lock) {
            removeLocked(favorites, "id", id)
            saveLocked()
        }
    }

    private fun removeLocked(array: JSONArray, key: String, value: String) {
        for (i in array.length() - 1 downTo 0) {
            if (array.optJSONObject(i)?.optString(key) == value) array.remove(i)
        }
    }
}
