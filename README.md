# 红果TV · 电视端短剧客户端（自编译版）

把红果短剧搬上电视大屏的 Android TV 客户端：遥控器操作、扫码登录同步进度、选集 / 倍速 / 清晰度 / 比例 / 定时停止 / 跨集连播，一个 2.9 MB 的 APK 直接装到电视上。

> 本项目基于开源项目 [jycao2/hongguoTV](https://github.com/jycao2/hongguoTV)（GPL-3.0，0.37.7 版源码 `e9e1db6`）在本地重新编译，并用自生成的密钥签名发布。**与红果官方无关**，是第三方客户端。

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
├── output/
│   ├── 红果TV-0.37.7-tv.apk    # 已签名发布包
│   ├── 安装说明.md
│   └── 公众号推文.md / .html   # 介绍文章
├── LICENSE                    # GPL-3.0
└── NOTICE.md                  # 上游声明
```

签名密钥保存在本地 `signing/`（已加入 `.gitignore`，不公开）。

## 自行构建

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
