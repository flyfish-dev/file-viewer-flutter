#!/usr/bin/env bash
# Create independent, otherwise identical Android consumers. Never edit an app.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
version=$(sed -n 's/^version: //p' "$root/pubspec.yaml")
bench=$(mktemp -d)
trap 'rm -rf -- "$bench"' EXIT
for profile in full office-media; do
  target="$bench/$profile"
  flutter create --empty --no-pub --platforms=android --org dev.flyfish \
    --project-name fv_profile_benchmark "$target"
  sdk="$root/.release/sdk/file_viewer_flutter-$version"
  if [[ "$profile" != full ]]; then sdk="$sdk-$profile"; fi
  test -f "$sdk/SDK-MANIFEST.json"
  python3 - "$target/pubspec.yaml" "$sdk" <<'PY'
from pathlib import Path
import json, sys
path = Path(sys.argv[1])
path.write_text("""name: fv_profile_benchmark
publish_to: none
version: 1.0.0+1
environment:
  sdk: '>=3.13.0 <4.0.0'
dependencies:
  flutter:
    sdk: flutter
  file_viewer_flutter:
    path: """ + json.dumps(sys.argv[2]) + """
dev_dependencies:
  flutter_test:
    sdk: flutter
flutter:
  uses-material-design: true
""")
PY
  cat > "$target/lib/main.dart" <<'DART'
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:file_viewer_flutter/file_viewer_flutter.dart';
void main() => runApp(FileViewerHost(child: MaterialApp(home: Scaffold(
  body: FileViewer(source: FileViewerSource.bytes(Uint8List.fromList([65]), name: 'a.txt')),
))));
DART
  mkdir -p "$target/test"
  cp "$root/tool/profile_consumer_test.dart" "$target/test/profile_test.dart"
  (
    cd "$target"
    if [[ "${PROFILE_OFFLINE_PUB:-0}" == 1 ]]; then flutter pub get --offline; else flutter pub get; fi
    flutter test --no-pub --dart-define="SDK_PROFILE=$profile" test/profile_test.dart
    if [[ "${1:-}" != "--flutter-test-only" ]]; then
      flutter build apk --no-pub --release --target-platform=android-arm64 --split-per-abi
    fi
  )
done
if [[ "${1:-}" == "--flutter-test-only" ]]; then exit; fi
apk=build/app/outputs/flutter-apk/app-arm64-v8a-release.apk
python3 "$root/tool/profile-apk-size.py" "$bench/full/$apk" "$bench/office-media/$apk" \
  "$root/.release/android-profile-sizes.json"
