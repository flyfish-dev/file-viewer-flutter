/// Packages physically present in this SDK distribution.
///
/// The profile packager generates this small registry alongside pubspec.yaml:
/// assets cannot be removed from a Flutter binary by a run-time toggle.
const viewerAssetPackages = <String, String>{
  'base': 'file_viewer_flutter_assets',
  'cad': 'file_viewer_flutter_assets_cad',
  'drawing': 'file_viewer_flutter_assets_drawing',
  'typst': 'file_viewer_flutter_assets_typst',
};

/// Extension allowlist in a custom SDK, or null for the standard distributions.
const Set<String>? fileViewerIncludedFormats = null;
