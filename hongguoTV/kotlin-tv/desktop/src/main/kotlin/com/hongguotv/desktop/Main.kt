// SPDX-License-Identifier: GPL-3.0-only
package com.hongguotv.desktop

import com.hongguotv.core.ContentRepository
import java.io.File
import java.util.concurrent.CountDownLatch

/**
 * 电脑版后端入口：由 Electron 主进程拉起，监听 127.0.0.1 的随机端口，
 * 就绪后在标准输出打印 `HONGGO_READY port=<端口>`。
 */
fun main(args: Array<String>) {
    var port = 0
    var dataDir = File(System.getProperty("user.home"), ".hongguotv-desktop")
    var i = 0
    while (i < args.size) {
        when (args[i]) {
            "--port" -> {
                port = args.getOrNull(i + 1)?.toIntOrNull() ?: 0
                i++
            }
            "--data-dir" -> {
                args.getOrNull(i + 1)?.takeIf { it.isNotBlank() }?.let { dataDir = File(it) }
                i++
            }
        }
        i++
    }
    dataDir.mkdirs()

    val repo = ContentRepository()
    val store = Store(File(dataDir, "library.json"))
    val playback = PlaybackHub(repo)
    val account = AccountHub(File(dataDir, "account.json"), store)
    val server = ApiServer(repo, store, playback, account)
    val bound = server.start(port)

    println("HONGGO_READY port=$bound")
    System.out.flush()

    val latch = CountDownLatch(1)
    Runtime.getRuntime().addShutdownHook(Thread {
        runCatching { server.stop() }
        runCatching { playback.close() }
        runCatching { account.close() }
        runCatching { repo.http.connectionPool.evictAll() }
        latch.countDown()
    })
    latch.await()
}
