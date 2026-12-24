// SPDX-License-Identifier: GPL-3.0-only
package com.hongguotv.desktop

import com.hongguotv.core.ContentRepository
import org.json.JSONObject
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.nio.file.Files

class DesktopBackendTest {
    private class FakeSource(private val data: ByteArray) : VideoSource {
        override val total: Long get() = data.size.toLong()
        override fun read(start: Long, length: Int): ByteArray {
            if (start >= data.size) return ByteArray(0)
            val end = minOf(data.size.toLong(), start + length).toInt()
            return data.copyOfRange(start.toInt(), end)
        }
        override fun close() {}
    }

    @Test
    fun rangeParsing() {
        assertEquals(ByteRange(0, 99), parseRange("bytes=0-99", 1000))
        assertEquals(ByteRange(900, 999), parseRange("bytes=-100", 1000))
        assertEquals(ByteRange(500, 999), parseRange("bytes=500-", 1000))
        assertEquals(ByteRange(0, 999), parseRange("bytes=0-5000", 1000))
        assertNull(parseRange(null, 1000))
        assertEquals(-1L, parseRange("bytes=1000-", 1000)!!.start)
    }

    @Test
    fun playEndpointServesRanges() {
        val payload = ByteArray(300_000) { (it % 251).toByte() }
        val dataDir = Files.createTempDirectory("hg-desktop-test").toFile()
        val repo = ContentRepository()
        val hub = PlaybackHub(repo)
        hub.registerForTest("tok123", FakeSource(payload))
        val store = Store(File(dataDir, "library.json"))
        val account = AccountHub(File(dataDir, "account.json"), store)
        val server = ApiServer(repo, store, hub, account)
        val port = server.start(0)
        try {
            var con = URL("http://127.0.0.1:$port/play/tok123").openConnection() as HttpURLConnection
            con.setRequestProperty("Range", "bytes=0-999")
            assertEquals(206, con.responseCode)
            assertEquals("bytes 0-999/${payload.size}", con.getHeaderField("Content-Range"))
            val first = con.inputStream.readBytes()
            assertEquals(1000, first.size)
            assertArrayEquals(payload.copyOfRange(0, 1000), first)

            con = URL("http://127.0.0.1:$port/play/tok123").openConnection() as HttpURLConnection
            con.setRequestProperty("Range", "bytes=150000-150099")
            assertEquals(206, con.responseCode)
            assertArrayEquals(payload.copyOfRange(150000, 150100), con.inputStream.readBytes())

            con = URL("http://127.0.0.1:$port/play/tok123").openConnection() as HttpURLConnection
            con.setRequestProperty("Range", "bytes=299000-")
            assertEquals(206, con.responseCode)
            assertEquals(1000, con.inputStream.readBytes().size)

            con = URL("http://127.0.0.1:$port/play/nope").openConnection() as HttpURLConnection
            assertEquals(404, con.responseCode)

            con = URL("http://127.0.0.1:$port/api/account").openConnection() as HttpURLConnection
            assertEquals(200, con.responseCode)
            val status = JSONObject(con.inputStream.readBytes().toString(Charsets.UTF_8))
            assertEquals(false, status.getBoolean("signedIn"))
            assertEquals("未登录", status.getString("statusText"))
        } finally {
            server.stop()
            hub.close()
            account.close()
            repo.http.connectionPool.evictAll()
        }
    }

    @Test
    fun accountRequiresLoginForCloudData() {
        val dir = Files.createTempDirectory("hg-account-test").toFile()
        val store = Store(File(dir, "library.json"))
        val account = AccountHub(File(dir, "account.json"), store)
        try {
            val status = account.status()
            assertEquals(false, status.getBoolean("signedIn"))
            val error = runCatching { account.cloudHistory() }.exceptionOrNull()
            assertEquals("请先登录红果账号", error?.message)
            val syncError = runCatching { account.sync("history") }.exceptionOrNull()
            assertEquals("请先登录红果账号", syncError?.message)
        } finally {
            account.close()
        }
    }

    @Test
    fun storeKeepsHistoryAndFavorites() {
        val dir = Files.createTempDirectory("hg-store-test").toFile()
        val file = File(dir, "library.json")
        val store = Store(file)
        store.recordHistory(JSONObject().put("seriesId", "s1").put("title", "剧一").put("episodeIndex", 2).put("episodeId", "e3").put("position", 12.5).put("duration", 90.0))
        store.recordHistory(JSONObject().put("seriesId", "s2").put("title", "剧二").put("episodeIndex", 0).put("episodeId", "e1").put("position", 1.0).put("duration", 80.0))
        store.recordHistory(JSONObject().put("seriesId", "s1").put("title", "剧一").put("episodeIndex", 3).put("episodeId", "e4").put("position", 30.0).put("duration", 90.0))
        store.addFavorite(JSONObject().put("id", "s1").put("title", "剧一"))
        val reloaded = Store(file).library()
        val history = reloaded.getJSONArray("history")
        assertEquals(2, history.length())
        assertEquals("s1", history.getJSONObject(0).getString("seriesId"))
        assertEquals(3, history.getJSONObject(0).getInt("episodeIndex"))
        assertEquals("s2", history.getJSONObject(1).getString("seriesId"))
        assertEquals(1, reloaded.getJSONArray("favorites").length())

        val store2 = Store(file)
        store2.removeHistory("s2")
        store2.removeFavorite("s1")
        val after = store2.library()
        assertEquals(1, after.getJSONArray("history").length())
        assertEquals(0, after.getJSONArray("favorites").length())
    }
}
