// SPDX-License-Identifier: GPL-3.0-only
package com.hongguotv.desktop

import com.hongguotv.core.ContentRepository
import com.hongguotv.core.ContentType
import com.hongguotv.core.Genre
import com.hongguotv.core.RankBoard
import com.hongguotv.core.SearchSessionExpiredException
import com.sun.net.httpserver.HttpExchange
import com.sun.net.httpserver.HttpServer
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.net.InetSocketAddress
import java.net.URLDecoder
import java.nio.charset.StandardCharsets
import java.util.concurrent.Executors

class ApiException(message: String) : Exception(message)

internal data class ByteRange(val start: Long, val end: Long)

/**
 * 解析单段 Range 头。
 * 返回 null = 没有 Range 头（按整段处理）；start < 0 = 越界（应回 416）。
 */
internal fun parseRange(header: String?, total: Long): ByteRange? {
    if (header == null) return null
    val match = Regex("^bytes=(\\d*)-(\\d*)$").matchEntire(header.trim()) ?: return null
    val (a, b) = match.destructured
    if (a.isEmpty() && b.isEmpty()) return null
    if (total <= 0) return ByteRange(-1, -1)
    if (a.isEmpty()) {
        val suffix = b.toLongOrNull() ?: return null
        if (suffix <= 0) return ByteRange(-1, -1)
        return ByteRange(maxOf(0L, total - suffix), total - 1)
    }
    val start = a.toLongOrNull() ?: return null
    if (start >= total) return ByteRange(-1, -1)
    val end = if (b.isEmpty()) total - 1 else minOf(b.toLongOrNull() ?: (total - 1), total - 1)
    if (end < start) return ByteRange(-1, -1)
    return ByteRange(start, end)
}

/** 本机 REST API + /play 流媒体服务，只监听 127.0.0.1。 */
class ApiServer(
    private val repo: ContentRepository,
    private val store: Store,
    private val playback: PlaybackHub,
    private val account: AccountHub,
    private val version: String = "1.1.0",
) {
    private var server: HttpServer? = null

    fun start(port: Int): Int {
        val http = HttpServer.create(InetSocketAddress("127.0.0.1", port), 64)
        http.executor = Executors.newCachedThreadPool { r -> Thread(r, "honggo-http").apply { isDaemon = true } }
        http.createContext("/") { ex -> handle(ex) }
        http.start()
        server = http
        return http.address.port
    }

    fun stop() {
        runCatching { server?.stop(0) }
    }

    private fun handle(ex: HttpExchange) {
        try {
            val path = ex.requestURI.rawPath ?: "/"
            val q = query(ex.requestURI.rawQuery)
            val method = ex.requestMethod
            if (method == "OPTIONS") {
                cors(ex)
                ex.sendResponseHeaders(204, -1)
                return
            }
            when {
                path == "/api/health" -> sendJson(ex, 200, JSONObject().put("ok", true).put("name", "hongguo-desktop").put("version", version))
                path == "/api/home" -> sendJson(ex, 200, home(q))
                path == "/api/genres" -> sendJson(ex, 200, genres(q))
                path == "/api/rank" -> sendJson(ex, 200, rank(q))
                path == "/api/search" -> sendJson(ex, 200, search(q))
                path == "/api/suggest" -> sendJson(ex, 200, JSONObject().put("items", JSONArray(repo.searchSuggest(q["q"].orEmpty()))))
                path == "/api/detail" -> sendJson(ex, 200, repo.detail(q["id"] ?: throw ApiException("缺少剧集编号")).toJson())
                path == "/api/play" -> sendJson(ex, 200, playback.open(q["id"] ?: throw ApiException("缺少剧集编号"), q["quality"]?.toIntOrNull() ?: 1080))
                path == "/api/library" -> sendJson(ex, 200, store.library())
                // 红果账号：扫码登录、云端历史 / 收藏、本机记录同步
                path == "/api/account" -> sendJson(ex, 200, account.status())
                path == "/api/account/qr" && method == "POST" -> sendJson(ex, 200, account.startQr())
                path == "/api/account/qr/poll" -> sendJson(ex, 200, account.pollQr(q["session"].orEmpty()))
                path == "/api/account/logout" && method == "POST" -> sendJson(ex, 200, account.logout())
                path == "/api/account/refresh" && method == "POST" -> sendJson(ex, 200, account.refresh())
                path == "/api/account/history" -> sendJson(ex, 200, account.cloudHistory(force = q["refresh"] == "1"))
                path == "/api/account/favorites" -> sendJson(ex, 200, account.cloudFavorites(force = q["refresh"] == "1"))
                path == "/api/account/sync" && method == "POST" -> {
                    val what = readJson(ex).optString("what", "history")
                    sendJson(ex, 200, account.sync(if (what == "favorites") "favorites" else "history"))
                }
                path == "/api/history" && method == "POST" -> {
                    store.recordHistory(readJson(ex))
                    sendJson(ex, 200, JSONObject().put("ok", true))
                }
                path == "/api/history" && method == "DELETE" -> {
                    store.removeHistory(q["seriesId"].orEmpty())
                    sendJson(ex, 200, JSONObject().put("ok", true))
                }
                path == "/api/favorite" && method == "POST" -> {
                    store.addFavorite(readJson(ex))
                    sendJson(ex, 200, JSONObject().put("ok", true))
                }
                path == "/api/favorite" && method == "DELETE" -> {
                    store.removeFavorite(q["id"].orEmpty())
                    sendJson(ex, 200, JSONObject().put("ok", true))
                }
                path.startsWith("/play/") -> servePlay(ex, path.removePrefix("/play/"))
                else -> sendJson(ex, 404, JSONObject().put("error", "接口不存在"))
            }
        } catch (e: ApiException) {
            runCatching { sendJson(ex, 400, JSONObject().put("error", e.message ?: "请求错误")) }
        } catch (e: PlaybackException) {
            runCatching { sendJson(ex, 502, JSONObject().put("error", e.message ?: "播放失败")) }
        } catch (e: SearchSessionExpiredException) {
            runCatching { sendJson(ex, 409, JSONObject().put("error", "搜索结果已过期，请重新搜索")) }
        } catch (e: Throwable) {
            System.err.println("[api] ${ex.requestURI} -> ${e.javaClass.simpleName}: ${e.message}")
            runCatching { sendJson(ex, 500, JSONObject().put("error", e.message?.takeIf { it.isNotBlank() } ?: "服务暂时不可用，请稍后重试")) }
        } finally {
            runCatching { ex.close() }
        }
    }

    private fun typeOf(value: String?): ContentType = when (value?.lowercase()) {
        "comic" -> ContentType.COMIC
        "ai" -> ContentType.AI
        else -> ContentType.SHORT
    }

    private fun findGenre(type: ContentType, slug: String): Genre =
        repo.genres(type).firstOrNull { it.slug == slug } ?: throw ApiException("题材不存在或已下线")

    private fun home(q: Map<String, String>): JSONObject {
        val type = (q["type"] ?: "short").lowercase()
        val page = (q["page"]?.toIntOrNull() ?: 1).coerceIn(1, 100)
        val genre = q["genre"]?.takeIf { it.isNotBlank() }
        val result = when (type) {
            "real" -> if (genre == null) repo.realDrama(page) else repo.home(page, ContentType.SHORT, findGenre(ContentType.SHORT, genre))
            "comic" -> repo.home(page, ContentType.COMIC, genre?.let { findGenre(ContentType.COMIC, it) })
            "ai" -> repo.home(page, ContentType.AI, genre?.let { findGenre(ContentType.AI, it) })
            else -> repo.home(page, ContentType.SHORT, genre?.let { findGenre(ContentType.SHORT, it) })
        }
        return result.toJson()
    }

    private fun genres(q: Map<String, String>): JSONObject {
        val type = typeOf(q["type"])
        val arr = JSONArray()
        repo.genres(type).forEach { arr.put(JSONObject().put("slug", it.slug).put("name", it.name)) }
        return JSONObject().put("items", arr)
    }

    private fun rank(q: Map<String, String>): JSONObject {
        val board = when (q["board"]?.lowercase()) {
            "comic" -> RankBoard.COMIC
            "ai" -> RankBoard.AI
            else -> RankBoard.REAL
        }
        val page = (q["page"]?.toIntOrNull() ?: 1).coerceIn(1, 100)
        return repo.ranking(board, page).toJson()
    }

    private fun search(q: Map<String, String>): JSONObject {
        val keyword = q["q"]?.trim().orEmpty()
        if (keyword.isEmpty()) return JSONObject().put("items", JSONArray()).put("hasMore", false)
        val page = (q["page"]?.toIntOrNull() ?: 1).coerceIn(1, 100)
        val type = if (q["type"]?.lowercase() in setOf("comic", "ai")) ContentType.COMIC else ContentType.SHORT
        return repo.search(keyword, page, type).toJson()
    }

    private fun readJson(ex: HttpExchange): JSONObject {
        val bytes = ex.requestBody.use { input ->
            val out = java.io.ByteArrayOutputStream()
            val buf = ByteArray(8192)
            while (out.size() < 1024 * 1024) {
                val n = input.read(buf)
                if (n < 0) break
                out.write(buf, 0, n)
            }
            out.toByteArray()
        }
        if (bytes.isEmpty()) return JSONObject()
        return runCatching { JSONObject(String(bytes, StandardCharsets.UTF_8)) }.getOrElse { throw ApiException("请求内容不是合法的 JSON") }
    }

    private fun query(raw: String?): Map<String, String> {
        if (raw.isNullOrEmpty()) return emptyMap()
        val result = LinkedHashMap<String, String>()
        raw.split('&').forEach { pair ->
            if (pair.isEmpty()) return@forEach
            val idx = pair.indexOf('=')
            val key = if (idx < 0) pair else pair.substring(0, idx)
            val value = if (idx < 0) "" else pair.substring(idx + 1)
            runCatching { result[URLDecoder.decode(key, "UTF-8")] = URLDecoder.decode(value, "UTF-8") }
        }
        return result
    }

    private fun cors(ex: HttpExchange) {
        ex.responseHeaders.set("Access-Control-Allow-Origin", "*")
        ex.responseHeaders.set("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS")
        ex.responseHeaders.set("Access-Control-Allow-Headers", "Content-Type")
        ex.responseHeaders.set("Access-Control-Max-Age", "86400")
    }

    private fun sendJson(ex: HttpExchange, status: Int, body: JSONObject) {
        val bytes = body.toString().toByteArray(StandardCharsets.UTF_8)
        cors(ex)
        ex.responseHeaders.set("Content-Type", "application/json; charset=utf-8")
        ex.responseHeaders.set("Cache-Control", "no-store")
        ex.sendResponseHeaders(status, bytes.size.toLong())
        ex.responseBody.use { it.write(bytes) }
    }

    /** 把解密后的视频字节按 Range 吐给 <video>，支持拖动进度条（任意偏移读取）。 */
    private fun servePlay(ex: HttpExchange, token: String) {
        val session = playback.session(token)
        if (session == null) {
            sendJson(ex, 404, JSONObject().put("error", "播放会话已失效，请重新打开"))
            return
        }
        val total = session.source.total
        if (total <= 0) {
            sendJson(ex, 503, JSONObject().put("error", "视频长度未知"))
            return
        }
        cors(ex)
        ex.responseHeaders.set("Content-Type", "video/mp4")
        ex.responseHeaders.set("Accept-Ranges", "bytes")
        ex.responseHeaders.set("Cache-Control", "no-store")
        val range = parseRange(ex.requestHeaders.getFirst("Range"), total)
        if (range != null && range.start < 0) {
            ex.responseHeaders.set("Content-Range", "bytes */$total")
            ex.sendResponseHeaders(416, -1)
            return
        }
        val start = range?.start ?: 0L
        val end = range?.end ?: (total - 1)
        val length = end - start + 1
        if (range != null) ex.responseHeaders.set("Content-Range", "bytes $start-$end/$total")
        if (ex.requestMethod == "HEAD") {
            ex.sendResponseHeaders(if (range != null) 206 else 200, -1)
            return
        }
        ex.sendResponseHeaders(if (range != null) 206 else 200, length)
        val out = ex.responseBody
        var pos = start
        val bufferSize = 256 * 1024
        try {
            while (pos <= end) {
                val want = minOf(bufferSize.toLong(), end - pos + 1).toInt()
                val chunk = session.source.read(pos, want)
                if (chunk.isEmpty()) break
                out.write(chunk)
                pos += chunk.size
            }
            out.flush()
        } catch (_: IOException) {
            // 客户端主动断开（拖动进度条、切集、关闭播放器）属于正常情况
        }
    }
}
