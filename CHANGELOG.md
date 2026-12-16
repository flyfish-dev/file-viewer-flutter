# Changelog

## 0.1.0

- First stable release. Install the hosted package for the full offline viewer or choose an SDK built for specific formats.
- Reuse preloaded sessions when opening a document. Keep the PDF page visible on narrow screens and preserve the selected slide at the end of a presentation.
- Upgrade the six companion packages together. The hosted runtime stays on File Viewer 3.4.0. Custom format builds use 3.4.1.

## 0.1.0-dev.5

- Build an offline SDK with individual extensions, presets or renderer groups. Custom SDKs use File Viewer 3.4.1 and load parsers on first use.
- Expose the included extensions for file pickers and allow applications to defer viewer warm-up. Keep the hosted engine on 3.4.0.

## 0.1.0-dev.4

- Add an opt-in, offline Office and media SDK download with the same Flutter API.
- Keep the default hosted package and full SDK unchanged in file-format coverage.

## 0.1.0-dev.3

- Upgrade the bundled offline engine to the public File Viewer 3.4.0 release.
  Install the matching base, CAD, drawing and Typst assets as one package family.
- Preserve room for slides in small Flutter widgets with a horizontally
  scrollable, keyboard-accessible toolbar. Correct Linux CEF frame deallocation.

## 0.1.0-dev.2

- Document the public Dart API, lifecycle contracts, sources, capabilities and
  recovery behavior; enforce public-member documentation in static analysis.
- Support XML 7.1 with current namespace-aware constructors and regression checks
  for Android and Apple host setup.
- Score the exact validated publication archive with Pana and dartdoc in CI;
  retain the report and reject any lost pub points.
- Fill the native PPTX viewport, implement page/width fitting and absolute zoom,
  and add slide navigation and Flutter-controlled slideshow entry and exit.
- Support sub-25% fitting on older WebKit with a clipped transform frame that
  preserves actual slide bounds and scroll extents.
- Keep delayed, layout-generated scroll events from disabling automatic fitting
  while native WebView viewport changes are still arriving.
- Restore format-aware automatic fitting instead of forcing width fitting on all
  documents; small spreadsheets keep their natural size.
- Expose the initial `FileViewer.fit` policy and restore automatic fitting with
  `FileViewerController.fit()`.
- Add a responsive example workspace, compact document picker and native macOS
  window sizing with saved window bounds.
- Add branded English and Chinese repository READMEs with a prominent main-project link.

## 0.1.0-dev.1

Initial development release of the Flutter API, application-scoped warm-up,
offline resource packaging, session pooling, and platform integration examples.
Platform qualification is required before a stable release.

