// SPDX-License-Identifier: GPL-3.0-only
package com.hongguotv.desktop

import com.hongguotv.core.AccountCredentials
import com.hongguotv.core.CloudAccountClient
import com.hongguotv.core.CloudFavorite
import com.hongguotv.core.CloudProfile
import com.hongguotv.core.CloudProgress
import com.hongguotv.core.Series
import com.hongguotv.core.WebLogin
import okhttp3.OkHttpClient
import org.json.JSONArray
import org.json.JSONObject
import java.io.Closeable
import java.io.File
import java.io.IOException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import java.util.Base64
import java.util.UUID
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/**
 * 电脑版红果账号：扫码登录、登录态本地保存、云端历史 / 收藏只读拉取、本机记录与收藏手动同步。
 * 登录与云端协议复用 core 的 [WebLogin] / [CloudAccountClient]，与电视端同一套接口。
 * 本机记录与云端记录相互独立：云端只读展示，不覆盖本机；同步由用户手动触发。
 */
class AccountHub(private val file: File, private val store: Store) : Closeable {
    private val http = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(20, TimeUnit.SECONDS)
        .callTimeout(30, TimeUnit.SECONDS)
        .followRedirects(false)
        .followSslRedirects(false)
        .build()
    private val client = CloudAccountClient(http)
    private val worker = Executors.newSingleThreadExecutor { r ->
        Thread(r, "honggo-account").apply { isDaemon = true }
    }

    private val stateLock = Any()
    private val qrLock = Any()
    private val cloudLock = Any()

    @Volatile private var credentials: AccountCredentials? = null
    @Volatile private var profile: CloudProfile? = null
    @Volatile private var statusText: String = "未登录"
    @Volatile private var validating = false
    @Volatile private var cloudHistory: List<CloudProgress> = emptyList()
    @Volatile private var cloudFavorites: List<CloudFavorite> = emptyList()
    @Volatile private var historyLoaded = false
    @Volatile private var favoritesLoaded = false
    @Volatile private var generation = 0
    private var qr: QrSession? = null

    private class QrSession(val id: String, val login: WebLogin, val deadline: Long)

    init {
        val saved = runCatching {
            if (file.isFile) AccountCredentials.fromJson(file.readText(Charsets.UTF_8)) else null
        }.getOrNull()
        if (saved != null) {
            credentials = saved
            statusText = "正在验证登录态…"
            validateAsync(saved)
        }
    }

    private fun validateAsync(cred: AccountCredentials) {
        val token = generation
        validating = true
        worker.execute {
            val result = runCatching { client.profile(cred) }
            if (token != generation) { validating = false; return@execute }
            result.onSuccess { user ->
                validating = false
                if (token != generation) return@execute
                profile = user
                statusText = "已登录"
                refreshCloudQuietly()
            }.onFailure {
                validating = false
                if (token != generation) return@execute
                if (credentials?.cookie != cred.cookie) return@execute
                credentials = null
                profile = null
                runCatching { file.delete() }
                statusText = "登录态已过期，请重新登录"
            }
        }
    }

    private fun refreshCloudQuietly() {
        val cred = credentials ?: return
        worker.execute {
            runCatching { loadHistory(cred) }
            runCatching { loadFavorites(cred) }
        }
    }

    private fun profileJson(p: CloudProfile): JSONObject =
        JSONObject().put("id", p.id).put("nickname", p.nickname).put("avatarUrl", p.avatarUrl)

    fun status(): JSONObject {
        val cred = credentials
        val p = profile
        val out = JSONObject()
            .put("signedIn", cred != null && p != null)
            .put("statusText", statusText)
            .put("validating", validating)
            .put("historyCount", cloudHistory.count { it.position > 0 })
            .put("favoritesCount", cloudFavorites.size)
            .put("historyLoaded", historyLoaded)
            .put("favoritesLoaded", favoritesLoaded)
        p?.let { out.put("profile", profileJson(it)) }
        return out
    }

    /* ---------------- 扫码登录 ---------------- */

    /** 生成官网登录二维码，返回 data:image/png;base64 与有效期（秒）。 */
    fun startQr(): JSONObject {
        synchronized(qrLock) {
            qr?.let { runCatching { it.login.cancel() } }
            qr = null
        }
        val login = WebLogin(http)
        val code = try {
            login.qr()
        } catch (e: Exception) {
            throw ApiException("获取登录二维码失败：${friendly(e)}")
        }
        val id = UUID.randomUUID().toString()
        val ttl = code.expiresIn.coerceIn(30, 600)
        synchronized(qrLock) {
            qr = QrSession(id, login, System.currentTimeMillis() + ttl * 1000L)
        }
        return JSONObject()
            .put("session", id)
            .put("image", "data:image/png;base64," + Base64.getEncoder().encodeToString(code.image))
            .put("expiresIn", ttl)
    }

    /**
     * 轮询扫码状态。返回 state：waiting 等待扫码/确认；confirmed 已登录（带 profile）；
     * expired 二维码过期或会话失效；error 登录过程出错（带 error 文案）。
     */
    fun pollQr(sessionId: String): JSONObject {
        if (sessionId.isBlank()) return JSONObject().put("state", "expired").put("error", "缺少二维码会话")
        val session = synchronized(qrLock) { qr?.takeIf { it.id == sessionId } }
            ?: return JSONObject().put("state", "expired").put("error", "二维码已失效，请点击刷新")
        if (System.currentTimeMillis() > session.deadline) {
            synchronized(qrLock) { if (qr === session) qr = null }
            runCatching { session.login.cancel() }
            return JSONObject().put("state", "expired").put("error", "二维码已过期，请点击刷新")
        }
        return try {
            if (!session.login.poll()) {
                JSONObject().put("state", "waiting")
            } else {
                synchronized(qrLock) { if (qr === session) qr = null }
                val web = session.login.credentials()
                // 设备必须在登录会话下注册并与账号绑定，后续写接口与个性化接口才认这个身份
                val device = client.registerDevice(web.cookie)
                    ?: throw IOException("账号设备初始化失败，请重新扫码")
                val next = web.copy(
                    deviceId = device.deviceId,
                    installId = device.installId,
                    deviceCookie = device.cookies,
                    deviceBound = true,
                )
                val user = client.profile(next)
                accept(next, user)
                JSONObject().put("state", "confirmed").put("profile", profileJson(user))
            }
        } catch (e: Exception) {
            synchronized(qrLock) { if (qr === session) qr = null }
            runCatching { session.login.cancel() }
            JSONObject().put("state", "error").put("error", friendly(e))
        }
    }

    private fun accept(next: AccountCredentials, user: CloudProfile) {
        synchronized(stateLock) {
            generation++
            credentials = next
            profile = user
            statusText = "已登录"
            validating = false
            cloudHistory = emptyList()
            cloudFavorites = emptyList()
            historyLoaded = false
            favoritesLoaded = false
        }
        save(next)
        refreshCloudQuietly()
    }

    fun logout(): JSONObject {
        synchronized(stateLock) {
            generation++
            credentials = null
            profile = null
            statusText = "已退出账号"
            validating = false
            cloudHistory = emptyList()
            cloudFavorites = emptyList()
            historyLoaded = false
            favoritesLoaded = false
        }
        synchronized(qrLock) {
            qr?.let { runCatching { it.login.cancel() } }
            qr = null
        }
        runCatching { file.delete() }
        http.dispatcher.cancelAll()
        return JSONObject().put("ok", true)
    }

    /** 重新验证登录态并刷新云端历史与收藏。 */
    fun refresh(): JSONObject {
        val cred = requireCred()
        try {
            profile = client.profile(cred)
            statusText = "已登录"
        } catch (e: Exception) {
            if (isAuthFailure(e)) {
                synchronized(stateLock) {
                    generation++
                    credentials = null
                    profile = null
                    cloudHistory = emptyList()
                    cloudFavorites = emptyList()
                    historyLoaded = false
                    favoritesLoaded = false
                    statusText = "登录态已过期，请重新登录"
                }
                runCatching { file.delete() }
                throw ApiException("登录态已过期，请重新登录")
            }
            throw ApiException(friendly(e))
        }
        try {
            loadHistory(cred)
            loadFavorites(cred)
        } catch (e: Exception) {
            throw ApiException(friendly(e))
        }
        return status()
    }

    /* ---------------- 云端历史 / 收藏（只读） ---------------- */

    private fun requireCred(): AccountCredentials =
        credentials?.takeIf { profile != null } ?: throw ApiException("请先登录红果账号")

    private fun loadHistory(cred: AccountCredentials): List<CloudProgress> = synchronized(cloudLock) {
        val rows = client.history(cred).distinctBy { it.series.id }.sortedByDescending { it.updatedAt }
        cloudHistory = rows
        historyLoaded = true
        statusText = "已读取 ${rows.size} 部云端观看记录"
        rows
    }

    private fun loadFavorites(cred: AccountCredentials): List<CloudFavorite> = synchronized(cloudLock) {
        val rows = client.favorites(cred)
        cloudFavorites = rows
        favoritesLoaded = true
        statusText = "已读取 ${rows.size} 部云端收藏"
        rows
    }

    fun cloudHistory(force: Boolean = false): JSONObject {
        val cred = requireCred()
        val rows = try {
            if (force || !historyLoaded) loadHistory(cred) else cloudHistory
        } catch (e: Exception) {
            throw ApiException(friendly(e))
        }
        val arr = JSONArray()
        rows.filter { it.position > 0 }.forEach { p ->
            arr.put(
                JSONObject()
                    .put("seriesId", p.series.id)
                    .put("title", p.series.title)
                    .put("cover", p.series.cover)
                    .put("badge", p.series.badge)
                    .put("tags", p.series.tags)
                    .put("episodeId", p.episodeId)
                    .put("episodeIndex", p.episodeIndex)
                    .put("position", p.position)
                    .put("duration", p.duration)
                    .put("updatedAt", p.updatedAt)
                    .put("episodeCount", p.episodeCount),
            )
        }
        return JSONObject().put("items", arr)
    }

    fun cloudFavorites(force: Boolean = false): JSONObject {
        val cred = requireCred()
        val rows = try {
            if (force || !favoritesLoaded) loadFavorites(cred) else cloudFavorites
        } catch (e: Exception) {
            throw ApiException(friendly(e))
        }
        val arr = JSONArray()
        rows.forEach { f ->
            arr.put(
                JSONObject()
                    .put("id", f.series.id)
                    .put("title", f.series.title)
                    .put("cover", f.series.cover)
                    .put("badge", f.series.badge)
                    .put("tags", f.series.tags)
                    .put("collectedAt", f.collectedAt),
            )
        }
        return JSONObject().put("items", arr)
    }

    /* ---------------- 本机记录 / 收藏同步到云端 ---------------- */

    fun sync(what: String): JSONObject {
        val cred = requireCred()
        return when (what) {
            "favorites" -> syncFavorites(cred)
            else -> syncHistory(cred)
        }
    }

    private fun syncHistory(cred: AccountCredentials): JSONObject {
        val cloud = try {
            if (!historyLoaded) loadHistory(cred) else cloudHistory
        } catch (e: Exception) {
            throw ApiException("读取云端记录失败：${friendly(e)}")
        }
        val bySeries = cloud.associateBy { it.series.id }
        val local = store.library().optJSONArray("history") ?: JSONArray()
        var pushed = 0
        var skipped = 0
        var failed = 0
        val uploaded = ArrayList<CloudProgress>()
        for (i in 0 until local.length()) {
            val h = local.optJSONObject(i) ?: continue
            val seriesId = h.optString("seriesId")
            val episodeId = h.optString("episodeId")
            val position = h.optDouble("position", 0.0)
            if (position <= 0.0) continue
            if (!seriesId.matches(Regex("[0-9]{1,30}")) || !episodeId.matches(Regex("[0-9]{1,30}"))) { skipped++; continue }
            val updatedAt = h.optLong("updatedAt", 0L)
            val existing = bySeries[seriesId]
            if (existing != null && existing.updatedAt >= updatedAt) { skipped++; continue }
            val episodeIndex = h.optInt("episodeIndex", 0).coerceAtLeast(0)
            val badge = h.optString("badge")
            val total = CloudAccountClient.episodeTotal(badge).takeIf { it > 0 } ?: (episodeIndex + 1)
            val series = Series(seriesId, h.optString("title"), h.optString("cover"), "", badge, h.optString("tags"))
            val row = CloudProgress(series, episodeId, episodeIndex, position.toLong(), h.optDouble("duration", 0.0).toLong(), updatedAt, total)
            val ok = runCatching { client.upload(cred, row, total) }.isSuccess
            if (ok) { pushed++; uploaded += row } else failed++
        }
        if (uploaded.isNotEmpty()) {
            runCatching {
                val merged = cloudHistory.associateBy { it.series.id }.toMutableMap()
                uploaded.forEach { merged[it.series.id] = it }
                cloudHistory = merged.values.sortedByDescending { it.updatedAt }
            }
            runCatching { loadHistory(cred) }
        }
        return JSONObject().put("what", "history").put("pushed", pushed).put("skipped", skipped).put("failed", failed)
    }

    private fun syncFavorites(cred: AccountCredentials): JSONObject {
        val cloud = try {
            if (!favoritesLoaded) loadFavorites(cred) else cloudFavorites
        } catch (e: Exception) {
            throw ApiException("读取云端收藏失败：${friendly(e)}")
        }
        val cloudIds = cloud.mapTo(HashSet()) { it.series.id }
        val local = store.library().optJSONArray("favorites") ?: JSONArray()
        var pushed = 0
        var skipped = 0
        var failed = 0
        for (i in 0 until local.length()) {
            val f = local.optJSONObject(i) ?: continue
            val id = f.optString("id")
            if (!id.matches(Regex("[0-9]{1,30}"))) { skipped++; continue }
            if (id in cloudIds) { skipped++; continue }
            val ok = runCatching { client.setFavorite(cred, id, true) }.isSuccess
            if (ok) pushed++ else failed++
        }
        if (pushed > 0) runCatching { loadFavorites(cred) }
        return JSONObject().put("what", "favorites").put("pushed", pushed).put("skipped", skipped).put("failed", failed)
    }

    /* ---------------- 持久化 ---------------- */

    private fun save(cred: AccountCredentials) {
        runCatching {
            file.parentFile?.mkdirs()
            val tmp = File(file.parentFile, file.name + ".tmp")
            tmp.writeText(cred.toJson(), Charsets.UTF_8)
            runCatching {
                tmp.setReadable(false, false)
                tmp.setReadable(true, true)
                tmp.setWritable(false, false)
                tmp.setWritable(true, true)
            }
            java.nio.file.Files.move(tmp.toPath(), file.toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING)
        }
    }

    private fun isAuthFailure(e: Throwable): Boolean {
        val msg = e.message.orEmpty()
        return msg.contains("登录态") || msg.contains("重新登录") || msg.contains("错误码 401") || msg.contains("错误码 10008")
    }

    private fun friendly(e: Throwable): String = when (e) {
        is SocketTimeoutException -> "账号接口连接超时，请稍后重试"
        is UnknownHostException -> "无法连接账号接口，请检查网络"
        is ApiException -> e.message ?: "账号操作失败"
        else -> e.message.orEmpty().replace(Regex("https?://\\S+"), "[地址]").take(160).ifBlank { "账号操作失败" }
    }

    override fun close() {
        synchronized(qrLock) {
            qr?.let { runCatching { it.login.cancel() } }
            qr = null
        }
        http.dispatcher.cancelAll()
        worker.execute {
            runCatching { http.connectionPool.evictAll() }
            runCatching { http.dispatcher.executorService.shutdown() }
        }
        worker.shutdown()
    }
}
