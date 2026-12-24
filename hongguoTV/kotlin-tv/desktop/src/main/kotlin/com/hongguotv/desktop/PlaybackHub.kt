// SPDX-License-Identifier: GPL-3.0-only
package com.hongguotv.desktop

import com.hongguotv.core.ContentRepository
import com.hongguotv.core.EmptyPlaybackResponseException
import com.hongguotv.core.PlaybackRateLimitedException
import com.hongguotv.core.PlaybackThrottledException
import com.hongguotv.core.RemoteVideo
import com.hongguotv.core.StreamInfo
import com.hongguotv.core.UnplayableVideoException
import com.hongguotv.core.VendorConstants
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.Closeable
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

class PlaybackException(message: String) : Exception(message)

/** 对播放源的最小抽象：按绝对偏移读取已解密的字节，方便单测替换成假实现。 */
interface VideoSource : Closeable {
    val total: Long
    fun read(start: Long, length: Int): ByteArray
}

private class RemoteVideoSource(private val video: RemoteVideo) : VideoSource {
    override val total: Long get() = video.total
    override fun read(start: Long, length: Int): ByteArray = video.read(start, length)
    override fun close() = video.close()
}

/**
 * 播放会话管理：调用 core 的取址 + 解密链路（与电视端同一套 [RemoteVideo] / MediaCrypto），
 * 把解密后的 MP4 通过本机 HTTP 的 /play/{token} 交给 Chromium 的 <video> 播放。
 *
 * 官方取址接口返回空响应 / 限流 / 只有 bytevc2 时，自动降级到官网播放器自己的
 * fallback-play-info 接口取普通 MP4 直链（官网自有服务，不受官方取址风控冷却影响）。
 */
class PlaybackHub(private val repo: ContentRepository) : Closeable {
    internal class Session(
        val token: String,
        val source: VideoSource,
        val info: StreamInfo,
        val tiers: List<StreamInfo>,
    ) {
        @Volatile var lastAccess: Long = System.currentTimeMillis()
    }

    private val sessions = ConcurrentHashMap<String, Session>()
    @Volatile private var currentToken: String? = null
    private val cleaner = Executors.newSingleThreadScheduledExecutor { r ->
        Thread(r, "playback-cleaner").apply { isDaemon = true }
    }

    init {
        cleaner.scheduleAtFixedRate({ cleanup() }, 60, 60, TimeUnit.SECONDS)
    }

    /** 取一集的播放地址并创建本机会话，返回清晰度阶梯和 /play/ 地址。 */
    fun open(episodeId: String, maxQuality: Int): JSONObject {
        if (!episodeId.matches(Regex("[0-9A-Za-z_\\-]{1,64}"))) throw PlaybackException("剧集编号不合法")

        var primaryError: Throwable? = null
        var tiers: List<StreamInfo> = emptyList()
        try {
            tiers = repo.ladder(episodeId)
        } catch (e: Throwable) {
            primaryError = e
        }
        var normal = tiers.filter { it.codec.lowercase() !in setOf("bytevc2", "bvc2") }
        var fallbackUsed = false
        if (normal.isEmpty()) {
            val web = fetchWebFallback(episodeId)
            if (web != null) {
                normal = listOf(web)
                fallbackUsed = true
            } else {
                throw mapError(primaryError ?: UnplayableVideoException("本集只有 bytevc2 编码片源，电脑端暂不支持，请换一集或在电视端观看"))
            }
        }
        var chosen = pick(normal, maxQuality)

        // 先准备新流，成功后再释放旧会话，失败时不影响正在播放的旧会话
        var prepared = prepareVideo(chosen)
        if (prepared == null && !fallbackUsed) {
            // 官方直链准备失败（403 / 容器异常等）时也尝试官网备用线路
            val web = fetchWebFallback(episodeId)
            if (web != null) {
                val retry = prepareVideo(web)
                if (retry != null) {
                    prepared = retry
                    chosen = web
                    normal = listOf(web)
                    fallbackUsed = true
                }
            }
        }
        val video = prepared ?: throw PlaybackException("视频流加载失败：${friendly(primaryError)}")

        currentToken?.let { old -> sessions.remove(old)?.let { s -> runCatching { s.source.close() } } }
        val source = RemoteVideoSource(video)
        val token = UUID.randomUUID().toString().replace("-", "")
        sessions[token] = Session(token, source, chosen, normal)
        currentToken = token

        val tierArr = JSONArray()
        normal.forEach { t -> tierArr.put(JSONObject().put("qNum", t.qNum).put("quality", t.quality).put("codec", t.codec)) }
        return JSONObject()
            .put("token", token)
            .put("playUrl", "/play/$token")
            .put("quality", chosen.quality)
            .put("qNum", chosen.qNum)
            .put("codec", chosen.codec)
            .put("total", source.total)
            .put("tiers", tierArr)
            .put("fallback", fallbackUsed)
    }

    private fun prepareVideo(info: StreamInfo): RemoteVideo? {
        val video = RemoteVideo(repo.http, info)
        return try {
            video.prepare()
            video
        } catch (e: Throwable) {
            runCatching { video.close() }
            null
        }
    }

    /**
     * 官网播放器自有取链接口：返回普通 MP4 直链（不加密，key = null）。
     * 该服务不受官方取址接口的匿名设备额度与风控冷却影响，作为限流时的备用线路。
     */
    private fun fetchWebFallback(episodeId: String): StreamInfo? {
        if (!episodeId.matches(Regex("[0-9A-Za-z_\\-]{1,64}"))) return null
        return runCatching {
            val payload = JSONObject().put("item_id", episodeId).put("force_refresh", false).toString()
            val request = Request.Builder()
                .url("https://hongguoduanju.com/api/video/protected/fallback-play-info?aid=8662")
                .header("User-Agent", VendorConstants.VIDEO_UA)
                .header("Accept-Language", "zh-CN,zh;q=0.9")
                .post(payload.toRequestBody("application/json; charset=utf-8".toMediaType()))
                .build()
            repo.http.newCall(request).execute().use { response ->
                if (!response.isSuccessful) return@runCatching null
                val text = response.body?.string().orEmpty()
                if (text.isBlank()) return@runCatching null
                val json = JSONObject(text)
                val ok = json.optJSONObject("base_resp")?.optInt("StatusCode", -1) == 0
                val url = cleanWebUrl(json.optString("main_url"))
                if (!ok || !url.startsWith("https://")) return@runCatching null
                StreamInfo(url, null, "官网线路", "h264", 360)
            }
        }.getOrNull()
    }

    private fun cleanWebUrl(value: String): String = value
        .replace("\\/", "/")
        .replace("\\u002F", "/", ignoreCase = true)
        .replace("\\u0026", "&")
        .replace("&amp;", "&")

    /** 优先选 H.264 档位（Chromium 兼容性最好），在不超过 maxQuality 的档位里取最高。 */
    fun pick(tiers: List<StreamInfo>, maxQuality: Int): StreamInfo {
        val h264 = tiers.filter { val c = it.codec.lowercase(); c.contains("264") || c.contains("avc") }
        val pool = h264.ifEmpty { tiers }
        return pool.lastOrNull { it.qNum in 1..maxQuality } ?: pool.lastOrNull() ?: tiers.last()
    }

    internal fun session(token: String): Session? = sessions[token]?.also { it.lastAccess = System.currentTimeMillis() }

    internal fun registerForTest(token: String, source: VideoSource) {
        sessions[token] = Session(token, source, StreamInfo("", null, "测试", "h264", 0), emptyList())
    }

    private fun cleanup() {
        val now = System.currentTimeMillis()
        sessions.entries.filter { now - it.value.lastAccess > 5 * 60_000L }.forEach { (key, value) ->
            if (sessions.remove(key, value)) runCatching { value.source.close() }
        }
    }

    override fun close() {
        cleaner.shutdownNow()
        sessions.values.forEach { runCatching { it.source.close() } }
        sessions.clear()
    }

    private fun mapError(e: Throwable): PlaybackException = PlaybackException(
        when (e) {
            is PlaybackThrottledException -> {
                val seconds = ((e.remainingMs + 999) / 1000).coerceAtLeast(1)
                "官方播放接口限流中（约 $seconds 秒后恢复），官网备用线路也未能取到片源，请稍后重试"
            }
            is EmptyPlaybackResponseException -> "官方播放接口暂时返回空响应，官网备用线路也未能取到片源，请稍后重试"
            is PlaybackRateLimitedException -> "请求过于频繁，请稍后重试"
            is UnplayableVideoException -> e.message?.takeIf { it.isNotBlank() } ?: "本集片源暂不可用"
            else -> friendly(e)
        },
    )

    private fun friendly(e: Throwable?): String = when (e) {
        null -> "未知错误"
        is PlaybackThrottledException -> "官方播放接口限流中，请稍后重试"
        is EmptyPlaybackResponseException -> "官方播放接口暂时返回空响应（可能被限流或当前网络环境受限），请稍后重试"
        is PlaybackRateLimitedException -> "请求过于频繁，请稍后重试"
        is UnplayableVideoException -> e.message?.takeIf { it.isNotBlank() } ?: "本集片源暂不可用"
        else -> e.message?.takeIf { it.isNotBlank() } ?: "未知错误"
    }
}
