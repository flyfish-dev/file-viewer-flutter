# 平台配置

六个平台使用同一套 Dart API。下文列出各端的运行环境、配置方式和实测版本。

## 共用配置

先完成[快速开始](quickstart.zh-CN.md)，在应用根目录预览并应用宿主配置：

```sh
dart run file_viewer_flutter:setup --project . --check
dart run file_viewer_flutter:setup --project . --apply
```

该命令只处理应用中已有的平台目录。新增平台后重新执行。可以用 `--platform android,ios,macos` 选择平台；`web` 不属于此命令的参数。

## Android

- 初始目标为 Android API 24+，使用系统 Android WebView。
- 配置命令补充 Internet 权限，以及限定到 loopback 的本地 HTTP 资源访问配置；已有自定义配置会被保留或报告需要处理的冲突。
- 无需运行独立 Android Service，无需额外申请永久后台或前台服务权限。
- 修改宿主配置后重新构建 APK。请在实际目标设备与其 WebView 版本上验证。

0.1.0 使用 Android 16 ARM64 模拟器和 WebView 133.0.6943.137 验证。小米 12 Pro（API 35、WebView 131）的实测记录来自早期版本。

## iOS

- 初始目标为 iOS 15+，使用系统 WKWebView；在 macOS 上使用 Xcode 与 Flutter iOS 工具链构建。
- 配置命令处理本地资源访问所需的 Info.plist 设置。应用的原有网络规则保持其原有意义。
- 系统可能挂起或回收后台进程，恢复行为见[预热与生命周期](runtime.zh-CN.md)。

0.1.0 在 iPhone 17 Pro 和 iPad Air 11 英寸（M4）模拟器上使用 WKWebView 验证，系统版本为 26.4.1。建议在目标设备上测试实际文件的内存占用和滚动表现。

## Web

- 使用浏览器 DOM 与同源静态资源，不需要原生 setup 修改。
- 保留 Flutter 输出的整个 `build/web/`，包括 `assets/packages/` 与 CanvasKit/Skwasm 资源。
- 原生文件路径在浏览器不可用；文件选择器读取后使用 `FileViewerSource.bytes`。
- 带鉴权的跨域 URL 仍受浏览器 CORS 限制。

```sh
flutter build web --no-web-resources-cdn
```

已有证据：Chrome 156，JavaScript 与 Dart WASM 构建，自有五格式样例，阻断外部 HTTP 后的 Worker/WASM 实际执行。移动浏览器需要单独验证。

## macOS

- 初始目标为 macOS 12+，使用 WKWebView；使用 Xcode 与 Flutter macOS 工具链构建。
- 配置命令补充本地资源服务所需的 Info.plist 与 sandbox 网络 entitlement，保留其他设置。
- 保留 WKWebView 与文档会话时，每次 Flutter 挂载使用新的原生容器，避免同一个 View 同时挂到多个 Widget。

已通过 Apple Silicon / macOS 27.0.1 和 Intel / macOS 26.7.1 实机验证，另有 macOS 15 ARM64 CI 覆盖。两种实机架构均通过 6 个文档样例、9 组 PPTX/Excel 视图适配、Worker/WASM 执行和 5 次重开复用检查，重开无需重复解析。PPTX 适配横屏、竖屏和小视口；小表格保留原始大小，调整窗口时保留手动缩放。具体环境与复现步骤见[兼容性矩阵](https://github.com/flyfish-dev/file-viewer-flutter/blob/main/docs/qualification.md)。发行应用还需要按自身分发方式完成签名、公证等流程。

## Windows

- 初始目标为 Windows 10+，使用随应用打包、带校验锁的 WebView2 Fixed Version Runtime。
- 使用 Flutter 支持的 Windows / Visual Studio C++ 构建环境；保留完整 release 输出目录与其中的浏览器运行时。
- 构建时准备固定引擎归档，应用运行时不下载安装引擎。

已有证据：Windows 2025 x64、Windows 11 ARM64 CI，真实预览与 Microsoft 运行时签名验证。其他版本仍需在目标环境验收。

## Linux

- 使用随应用打包、带校验锁的 CEF，自有适配器保留 sandbox。
- 常见构建依赖包括 clang、CMake、Ninja、pkg-config、GTK 3、ALSA、NSS、XSS 和 GBM；具体包名以目标发行版为准。
- 配置命令补充 Linux runner 的 CEF 子进程初始化与退出顺序，并设置构建连接。
- 支持非特权 user namespace 的系统可使用该 sandbox 路径；限制它的发行版需要正常的安装器为随包 `chrome-sandbox` 设置官方要求的 root 所有权与 `4755` 模式。不要在应用中静默提权或关闭 sandbox。

已有证据：Ubuntu 24.04 x64 / ARM64 CI。其他发行版、显示服务器与真实桌面视觉效果需单独验证。

## 确认你的目标环境

[兼容性矩阵](https://github.com/flyfish-dev/file-viewer-flutter/blob/main/docs/qualification.md)列出了测试文件和各平台的实测范围。接入时请用自己的文件核对目标系统和 WebView 版本。
