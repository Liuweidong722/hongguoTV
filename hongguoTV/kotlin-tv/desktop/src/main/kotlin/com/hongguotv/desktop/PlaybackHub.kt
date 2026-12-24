// SPDX-License-Identifier: GPL-3.0-only
package com.hongguotv.desktop

import com.hongguotv.core.ContentRepository
import com.hongguotv.core.EmptyPlaybackResponseException
import com.hongguotv.core.PlaybackRateLimitedException
import com.hongguotv.core.PlaybackThrottledException
import com.hongguotv.core.RemoteVideo
import com.hongguotv.core.StreamInfo
import com.hongguotv.core.UnplayableVideoException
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
        val tiers = try {
            repo.ladder(episodeId)
        } catch (e: PlaybackThrottledException) {
            val seconds = ((e.remainingMs + 999) / 1000).coerceAtLeast(1)
            throw PlaybackException("官方播放接口限流中，约 $seconds 秒后恢复，请稍后重试")
        } catch (e: Exception) {
            throw PlaybackException(friendly(e))
        }
        val normal = tiers.filter { it.codec.lowercase() !in setOf("bytevc2", "bvc2") }
        if (normal.isEmpty()) throw PlaybackException("本集只有 bytevc2 编码片源，电脑端暂不支持，请换一集或在电视端观看")
        val chosen = pick(normal, maxQuality)

        // 同一时间只保留一个播放会话，切换剧集/清晰度时释放旧会话的下载线程
        currentToken?.let { old -> sessions.remove(old)?.let { s -> runCatching { s.source.close() } } }
        val video = RemoteVideo(repo.http, chosen)
        val source = RemoteVideoSource(video)
        try {
            video.prepare()
        } catch (e: Exception) {
            runCatching { video.close() }
            throw PlaybackException("视频流加载失败：${friendly(e)}")
        }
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
    }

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

    private fun friendly(e: Throwable): String = when (e) {
        is PlaybackThrottledException -> "官方播放接口限流中，请稍后重试"
        is EmptyPlaybackResponseException -> "官方播放接口暂时返回空响应（可能被限流或当前网络环境受限），请稍后重试"
        is PlaybackRateLimitedException -> "请求过于频繁，请稍后重试"
        is UnplayableVideoException -> e.message?.takeIf { it.isNotBlank() } ?: "本集片源暂不可用"
        else -> e.message?.takeIf { it.isNotBlank() } ?: "未知错误"
    }
}
