# 红果TV · 电视端 + 电脑端短剧客户端（自编译版）

把红果短剧搬上电视和电脑大屏：电视端是 2.9 MB 的 Android TV APK（遥控器操作、选集 / 倍速 / 清晰度 / 跨集连播）；电脑端是 Windows 桌面客户端（独立窗口、大屏刷剧、进度自动记忆、一键安装）。

> 本项目基于开源项目 [jycao2/hongguoTV](https://github.com/jycao2/hongguoTV)（GPL-3.0，0.37.7 版源码 `e9e1db6`）重新编译并扩展，电视版用自生成密钥签名发布，电脑版复用其 `core` 模块新增了桌面外壳。**与红果官方无关**，是第三方客户端。

## 电脑版（Windows）

![电脑版首页](output/screenshots/01-首页.jpg)

| 项目 | 内容 |
| --- | --- |
| 安装包 | [`output/HongguoTV-Setup-1.1.0.exe`](output/HongguoTV-Setup-1.1.0.exe)（约 148 MB，NSIS 安装程序） |
| 系统要求 | Windows 10 / 11 64 位，无需另装 Java 或浏览器 |
| 版本 | 1.1.0（Electron 45 + Kotlin/JVM 后端，复用 `:core`） |
| SHA-256 | `8326b40e0962e0cc4d976c9e4cf97c1d45ba60636484cb320a5a89ce2452ba0b` |

**安装**：双击 `HongguoTV-Setup-1.1.0.exe` → 选择目录 → 安装，自动创建桌面与开始菜单快捷方式。首次运行如遇 SmartScreen 提示，点「更多信息 → 仍要运行」。已装旧版请先完全退出红果TV 再覆盖安装。

**功能**：首页（今日热门 / 接着看横幅 + 推荐流）、真人剧 / 漫剧 / AI 剧分类与题材筛选、榜单、搜索（短剧 / 漫剧）、详情页（评分热度、完整选集、相关推荐）、播放器（H.264 清晰度切换、0.5x~2x 倍速、选集抽屉、自动连播、进度自动保存续播、全屏、快捷键；官方取址限流时自动切换「官网线路」备用直链）、**红果账号**（侧边栏入口 + 「我的」页扫码登录、云端观看记录 / 收藏只读查看、本机记录与收藏手动同步到云端）、我的、设置。

| 详情页 | 播放器（官网备用线路实播） |
| --- | --- |
| ![详情页](output/screenshots/02-详情页.jpg) | ![播放器](output/screenshots/03-播放器.jpg) |

| 扫码登录 | 我的与云端记录 |
| --- | --- |
| ![扫码登录](output/screenshots/04-扫码登录.jpg) | ![我的与云端记录](output/screenshots/05-我的与云端记录.jpg) |

详细功能、快捷键、数据目录、常见问题见 [`output/电脑版安装说明.md`](output/电脑版安装说明.md)。

> 说明：1.1.0 实测通过安装/卸载、全部页面、二维码生成与轮询、备用线路取流与真实播放（播放器实播 01:57 剧集成功）。**真实手机扫码确认登录**因无可用手机未在开发环境完整走通，登录成功后的界面以模拟数据验证渲染；官方解密直链在开发网络下仍返回空响应，由官网备用线路兜底播放。

## 电视版（Android TV）

## 直接下载安装

| 项目 | 内容 |
| --- | --- |
| 安装包 | [`output/红果TV-0.37.7-tv.apk`](output/红果TV-0.37.7-tv.apk)（2.9 MB） |
| 应用名 / 包名 | 红果TV / `com.hongguotv.nativeapp` |
| 版本 | 0.37.7（build 77，versionCode 999999） |
| 系统要求 | Android 5.0+（minSdk 21），纯 Kotlin / Java 无 JNI，ARM / x86 通用 |
| 签名 | 自签名证书，v1 + v2 签名方案 |
| APK SHA-256 | `5cecd9ee09dbbed618e1f250b0f756e18bbfb2bc02683cf369fd43b8a6fdcdf2` |
| 证书 SHA-256 | `e512a0a4c6e807581b0114665389d57429d85ab02b604e79d889488130d61add` |

**安装方法**：APK 拷到 FAT32 格式 U 盘根目录 → 插电视 USB 口 → 电视文件管理里找到并安装 → 如提示禁止未知来源，按提示到设置里打开开关后再装一次。也可用 `adb install -r 红果TV-0.37.7-tv.apk`。

详细步骤、权限说明和常见问题见 [`output/安装说明.md`](output/安装说明.md)。

> 如果电视上已装过上游官方签名的 hongguoTV，需要先卸载再装这个包，否则会因签名不同提示冲突。

## 功能

- 首页：短剧、真人剧、漫剧、AI 剧分类 + 榜单，顶部搜索，全程遥控器四向键操作
- 「我的」页：扫码登录红果账号，收藏与观看进度云端同步，本机记录与账号记录分开保存
- 播放页：选集、倍速、清晰度（360P / 720P / 1080P 等）、画面比例、定时停止、跨集连播
- 设置：界面语言（简体 / 繁体 / English）、默认清晰度、本地备份与恢复、手机遥控、本地库（WebDAV / NAS）等
- 0.37.7 重点修复：详情只显示前 3 集、收藏 / 历史入口拿不到分集、播放提示「官方接口限流」、闪退自动记录日志

## 仓库结构

```
.
├── hongguoTV/                 # 上游 0.37.7 完整源码（Kotlin + Media3，GPL-3.0）
│   └── kotlin-tv/desktop/     # 新增：电脑版 Kotlin 后端（本地 HTTP API + 解密播放流）
├── hongguo-desktop/           # 新增：电脑版 Electron 外壳（主进程 / 预加载 / 原生 JS 界面 / 图标）
├── output/
│   ├── HongguoTV-Setup-1.1.0.exe  # 电脑版安装包
│   ├── 电脑版安装说明.md
│   ├── screenshots/           # 电脑版界面截图（首页 / 详情 / 播放器 / 扫码登录 / 云端记录）
│   ├── 红果TV-0.37.7-tv.apk    # 已签名电视版发布包
│   ├── 安装说明.md
│   └── 公众号推文.md / .html   # 介绍文章
├── LICENSE                    # GPL-3.0
└── NOTICE.md                  # 上游声明
```

签名密钥保存在本地 `signing/`（已加入 `.gitignore`，不公开）。`hongguo-desktop/node_modules`、`dist`、`backend` 为依赖与构建产物，同样不入库。

## 自行构建电脑版

```bash
# 1. 编译并测试 Kotlin 后端（需要 JDK 17）
gradle -p hongguoTV/kotlin-tv :desktop:test :desktop:installDist
cp -r hongguoTV/kotlin-tv/desktop/build/install/desktop/lib hongguo-desktop/backend/lib

# 2. 生成精简 Java 运行时（jlink，约 34 MB）
jlink --add-modules java.base,java.logging,java.xml,java.naming,java.net.http,jdk.crypto.ec,jdk.crypto.cryptoki,jdk.unsupported,jdk.httpserver,jdk.zipfs,jdk.charsets,java.management \
      --strip-debug --no-man-pages --no-header-files --compress=2 \
      --output hongguo-desktop/backend/runtime

# 3. 安装依赖并打包 NSIS 安装程序
cd hongguo-desktop
npm install
npm run dist        # 产物：dist/HongguoTV-Setup-1.1.0.exe
```

调试：`npx electron .` 直接运行；`npx electron . --smoke-test --no-sandbox` 自动校验后端健康与首页渲染后退出。

## 自行构建电视版

环境：JDK 17、Android SDK（`platforms;android-36`、`build-tools;36.0.0`）、Gradle 8.14.3。

```bash
export JAVA_HOME=<JDK 17 路径>
export ANDROID_HOME=<Android SDK 路径>
export HONGGUOTV_KEYSTORE=<你的 keystore 路径>
export HONGGUOTV_STORE_PASSWORD=<密钥库密码>
export HONGGUOTV_KEY_ALIAS=<别名>
export HONGGUOTV_KEY_PASSWORD=<密钥密码>
export HONGGUOTV_VERSION_CODE=999999
export HONGGUOTV_VERSION_NAME=0.37.7+77
gradle -p hongguoTV/kotlin-tv :app:assembleRelease
# 产物：hongguoTV/kotlin-tv/app/build/outputs/apk/release/app-release.apk
```

验证：

```bash
aapt2 dump badging app-release.apk        # 包名 / 版本 / minSdk
apksigner verify --verbose --print-certs app-release.apk
gradle -p hongguoTV/kotlin-tv :core:test  # 518 项单元测试
```

说明：`versionCode` 特意设得比上游（10676）高，避免应用内自动更新去下载上游签名的 APK 后因签名不一致安装失败。

## 免责声明

- 本项目为第三方开源客户端，与红果短剧官方无任何关系，不提供任何片源，仅调用平台公开接口。
- 剧集内容与版权归平台所有；接口随时可能调整导致部分功能失效。
- 请仅用于个人学习、研究与测试，下载后请在 24 小时内删除；不要用于商业用途或二次分发。
- 代码遵循 GPL-3.0 协议，转载请注明上游作者与协议。
