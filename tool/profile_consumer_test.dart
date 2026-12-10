import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'Flutter resolves precisely the resources of the requested SDK',
    () async {
      const full = String.fromEnvironment('SDK_PROFILE') == 'full';
      const base = 'packages/file_viewer_flutter_assets/assets/';
      final keys = (await AssetManifest.loadFromAssetBundle(rootBundle))
          .listAssets();
      expect(keys, contains('${base}runtime.mjs'));
      for (final pack in ['cad', 'drawing', 'typst']) {
        final prefix = 'packages/file_viewer_flutter_assets_$pack/assets/';
        expect(keys.any((key) => key.startsWith(prefix)), full, reason: prefix);
      }
      final manifest = jsonDecode(
        await rootBundle.loadString('${base}manifest.json'),
      ) as Map;
      final files = (manifest['files'] as List).cast<Map>();
      // Every manifest-listed byte must exist in the actual app asset bundle.
      for (final entry in files) {
        final key = '$base${entry['path']}';
        expect(
          (await rootBundle.load(key)).lengthInBytes,
          entry['size'],
          reason: key,
        );
      }
      if (!full) {
        expect(
          keys.where((key) => key.startsWith('${base}vendor/pdf/')),
          isEmpty,
        );
        expect(keys, contains('${base}vendor/libarchive/libarchive.wasm'));
        expect(keys, contains('${base}chunks/mp4v.worker.js'));
      }
    },
    timeout: const Timeout(Duration(minutes: 3)),
  );
}
