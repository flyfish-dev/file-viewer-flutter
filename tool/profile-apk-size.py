"""Measure real, matching single-ABI release APKs; never estimate from source."""
import argparse
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import quote
from zipfile import ZipFile

PREFIX = 'assets/flutter_assets/packages/'
RESOURCE = re.compile(r'^(file_viewer_flutter_assets(?:_[a-z]+)?)/assets/(.+)$')
OPTIONAL = {'file_viewer_flutter_assets_cad', 'file_viewer_flutter_assets_typst',
            'file_viewer_flutter_assets_drawing'}
EXCLUDED = ('wasm/cad/', 'wasm/typst/', 'wasm/model/', 'wasm/data/',
            'vendor/drawio/', 'vendor/design/', 'vendor/pdf/', 'vendor/chm/',
            'vendor/hangul/', 'vendor/iwork/', 'vendor/wordperfect/')


def physical_path(logical):
    """Map the manifest's filesystem path to Flutter's URI-path ZIP key.

    The pinned Flutter writes variant.entryUri.path into the bundle. Quote the
    original UTF-8 path, not an existing ZIP entry: accepting both forms or
    unquoting APK paths would let distinct names alias one another.
    """
    if (not logical or '\\' in logical or
            any(part in ('', '.', '..') for part in logical.split('/'))):
        raise ValueError('Invalid logical asset path: ' + repr(logical))
    return quote(logical, safe="/!$&'()*+,;=:@")


def inspect(apk):
    with ZipFile(apk) as package:
        abis = {name.split('/')[1] for name in package.namelist()
                if name.startswith('lib/') and name.endswith('.so')}
        if abis != {'arm64-v8a'} or 'lib/arm64-v8a/libapp.so' not in package.namelist():
            raise ValueError(f'{apk}: expected an AOT APK containing arm64-v8a only')
        packs, excluded, resources = {}, [], set()
        for entry in package.infolist():
            if not entry.filename.startswith(PREFIX):
                continue
            match = RESOURCE.fullmatch(entry.filename[len(PREFIX):])
            if not match or entry.is_dir():
                continue
            pack, path = match.groups()
            if entry.filename in resources:
                raise ValueError('APK contains a duplicate asset entry: ' + entry.filename)
            resources.add(entry.filename)
            sizes = packs.setdefault(pack, dict(compressed=0, uncompressed=0, entries=0))
            sizes['compressed'] += entry.compress_size
            sizes['uncompressed'] += entry.file_size
            sizes['entries'] += 1
            if path.startswith(EXCLUDED):
                excluded.append(path)
        if 'file_viewer_flutter_assets' not in packs:
            raise ValueError('No base Flutter asset package in APK')
        errors, mappings = [], []
        for pack in packs:
            prefix = f'{PREFIX}{pack}/assets/'
            manifest = json.loads(package.read(prefix + 'manifest.json'))
            expected = {prefix + physical_path(entry['path']) for entry in manifest['files']}
            packed = {name for name in resources if name.startswith(prefix)}
            if (manifest['package'] != pack or len(expected) != len(manifest['files'])
                    or prefix + 'manifest.json' in expected):
                errors.append(dict(package=pack, reason='Incorrect or duplicate manifest keys'))
            expected.add(prefix + 'manifest.json')
            if packed != expected:
                errors.append(dict(package=pack, missing=sorted(expected - packed),
                                   unexpected=sorted(packed - expected)))
            for entry in manifest['files']:
                path = physical_path(entry['path'])
                if path != entry['path']:
                    mappings.append(dict(package=pack, logical=entry['path'], apk_key=path))
                if prefix + path not in packed:
                    continue  # Already a failing missing-file diagnostic above.
                info = package.getinfo(prefix + path)
                with package.open(info) as payload:
                    if (info.file_size != entry['size'] or
                            hashlib.file_digest(payload, 'sha256').hexdigest() != entry['sha256']):
                        errors.append(dict(package=pack, incorrect_bytes=entry['path']))
        with apk.open('rb') as source:
            digest = hashlib.file_digest(source, 'sha256').hexdigest()
        return dict(apk_bytes=apk.stat().st_size, sha256=digest, packages=packs,
            viewer_compressed_bytes=sum(v['compressed'] for v in packs.values()),
            excluded_asset_count=len(excluded), abis=sorted(abis),
            integrity_errors=errors, uri_encoded_keys=mappings)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ('full', 'office_media', 'report'):
        parser.add_argument(key, type=Path)
    args = parser.parse_args()
    full, slim = inspect(args.full), inspect(args.office_media)
    failed = bool(full['integrity_errors'] or slim['integrity_errors'] or
            set(full['packages']) != OPTIONAL | {'file_viewer_flutter_assets'}
            or set(slim['packages']) != {'file_viewer_flutter_assets'}
            or slim['excluded_asset_count'] != 0
            or slim['viewer_compressed_bytes'] >= full['viewer_compressed_bytes']
            or slim['viewer_compressed_bytes'] > 24 * 1024 ** 2
            or slim['apk_bytes'] >= full['apk_bytes'])
    report = dict(full=full, office_media=slim,
                  validation='failed' if failed else 'passed',
                  required_absent_packages=sorted(OPTIONAL), required_absent_prefixes=list(EXCLUDED))
    args.report.write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report, indent=2))
    if failed:
        raise SystemExit('Release APK integrity or size budget failed. See the report above.')
