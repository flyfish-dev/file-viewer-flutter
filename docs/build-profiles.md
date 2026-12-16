# Offline build profiles / 离线构建配置

## Choose formats / 自选格式

自选格式与 uni-app 一起锁定 File Viewer `3.4.1`，覆盖 47 个渲染器、306 个扩展名。默认发行包和旧的 Office + media 预设保持 `3.4.0`。从仓库根目录运行。应用端只依赖生成的 Flutter SDK。Node.js 和完整的 npm 构建依赖仅在制作 SDK 时使用。

```sh
npm ci --prefix runtime/formats --ignore-scripts --no-audit
python3 tool/bundle-sdk.py --formats=pdf,docx,xlsx,pptx
```

同一份 JSON 可以给 uni-app 和 Flutter 使用。例如把下方内容保存为 `file-viewer.config.json`，然后运行 `python3 tool/bundle-sdk.py --config file-viewer.config.json`。

```json
{ "formats": ["office", "pdf", "zip", "txt"] }
```

| 需求 / Use case | `--formats` |
| --- | --- |
| 只预览 PDF / PDF only | `pdf` |
| 电子表格与 CSV / Spreadsheets | `xlsx,csv` |
| Office 与音视频 / Office and media | `office,media` |
| 工程文件 / Engineering | `engineering` |
| 文本、图片与压缩包 / Text, images and archives | `txt,@image,@archive` |
| 所有注册格式，含实验性支持 / All including experimental | `all` |

选择一个扩展名时只放行该后缀。相近格式可能共用解析器。使用 `@渲染器ID` 选中一组，也可以组合 `lite`、`standard`、`office`、`engineering` 和 `media`。压缩包里的文档需要另外选中。各端可用后缀以对应 File Viewer 版本和 SDK 清单为准。媒体的解码能力取决于系统。

使用命令最后显示的 `.release/*-formats-*-sdk.tar.gz`，按下方路径依赖方式接入。检查 `SDK-MANIFEST.json` 中的 `formats` 和 `JS-DEPENDENCIES.json` 中的 `rendererAssetGroups`。应用中可以用 `fileViewerIncludedFormats` 配置文件选择器。默认和旧版预设返回 `null`，表示没有按后缀筛选。自选 SDK 只预热外壳，在首次打开相应文件时加载解析器。若首页不展示预览，使用 `FileViewerHost(warmUpOnStart: false, child: app)`，延迟创建预览视图。

Custom builds use File Viewer `3.4.1` with 47 renderers and 306 extensions. The hosted and Office + media builds keep `3.4.0`. Run the commands above at the repository root. Use the generated archive as a path dependency. The formats can be extensions, presets or `@renderer-id` groups. Select archive contents explicitly. The manifest records the effective selection and dependency graph. Use `fileViewerIncludedFormats` for a picker in custom builds. Parsers load when the corresponding file opens. Set `warmUpOnStart: false` to defer the shell as well. Host codecs and platform constraints still apply.

## Existing distributions / 原有发行方式

**Full** (default): the existing pub.dev dependency and offline SDK keep their normal format coverage. **Office + media** is a separate, build-time SDK: Office renderers, audio/video, text and archive previews are packaged locally. CAD, Draw.io, Typst, 3D, Adobe design and PDF are not included. No first-open download, runtime toggle or CDN is needed.

**全量版**保持原来的依赖和格式。**Office + 媒体版**在构建时只打包办公文档、音视频、文本和压缩包所需的资源。不是隐藏按钮：CAD、Draw.io、Typst、3D、Adobe 设计格式和 PDF 的引擎均不随应用安装，首次打开不下载引擎。

## Use / 接入

Unpack the Office + media SDK under your project's `vendor/viewer/` so `vendor/viewer/pubspec.yaml` exists. Change just the dependency, then run `flutter pub get`. Keep the same `file_viewer_flutter` imports, `FileViewerHost`, widget and controllers. To revert, restore your original dependency.

将精简 SDK 解压到项目的 `vendor/viewer/`（该目录下应直接有 `pubspec.yaml`），替换下面这一处依赖，再运行 `flutter pub get`。原来的导入、组件、初始化和控制器都不变；改回原依赖即可恢复全量。

```yaml
dependencies:
  file_viewer_flutter:
    path: vendor/viewer
```

**Build from source / 从源码生成：**

```sh
npm ci --prefix runtime --ignore-scripts --no-audit
python3 tool/bundle-sdk.py --profile office-media
```

Output: `.release/file_viewer_flutter-<version>-office-media-sdk.tar.gz` and its SHA-256 file. This is not a new hosted pub.dev package. Do not also add the full resource packages or point the generated SDK at a hosted base asset package.

输出为带 SHA-256 的离线 SDK，不是新的 pub.dev 包。不要再依赖全量资源包，也不要把 SDK 内的精简资源包替换成 pub.dev 的同名全量包。

## What is included / 能力边界

- DOC/DOCX, XLS/XLSX and PPT/PPTX use the pinned upstream renderers. The legacy PPT watermark and upstream licenses are unchanged. Glyphs not provided by the document use the platform's available fonts; exact font metrics depend on the device.
- Audio/video use the platform's supported codecs with the bundled helpers; a file extension alone does not guarantee that a codec is playable. No embedded online streaming service is included.
- TXT, Markdown, CSV, JSON, XML and logs render locally. Archive entries are extracted locally; supported children use the same selected renderers, excluded children cannot load a full renderer.
- 保留新旧 Office、音视频、文本和压缩包内预览；旧 PPT 水印不变。字形取决于文件及设备字体，媒体解码取决于 WebView 和编码。未选格式不会因藏在压缩包里而获得支持。
- `SDK-MANIFEST.json` hashes the delivered files; `JS-DEPENDENCIES.json` lists bundled entries and upstream renderer asset groups. Each asset package includes the original license records and integrity manifest.

## Measure your release / 核对实际体积

Build the full and slim SDKs, then run `bash tool/benchmark-android-profiles.sh` with Flutter and the Android build tools. Two fresh, otherwise identical arm64 release apps are built; `.release/android-profile-sizes.json` records whole-APK bytes and sums actual ZIP entry compressed bytes for the packaged viewer resources. The 24 MiB budget applies to **viewer assets**, not the full application. Your own application and Android Gradle packaging settings affect the final APK.

在同一环境编译两份干净的 arm64 Release APK 后才比较体积；报告分别记录整包字节和预览资源实际占用，避免把解压大小当成 APK 大小。24 MiB 是精简版预览资源的上限，不是整包承诺。
