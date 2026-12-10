"""Regression fixtures for the APK verifier, not APK size measurements."""
import hashlib
import json
from pathlib import Path
import runpy
import tempfile
import unittest
from zipfile import ZipFile

subject = runpy.run_path(str(Path(__file__).with_name('profile-apk-size.py')))
inspect = subject['inspect']
physical = subject['physical_path']


class AssetIntegrityTest(unittest.TestCase):
    def test_only_canonical_keys_and_exact_bytes_are_accepted(self):
        logical = 'vendor/drawio/Azure API for FHIR.svg'
        encoded = 'vendor/drawio/Azure%20API%20for%20FHIR.svg'
        self.assertEqual(physical(logical), encoded)
        self.assertNotEqual(physical(encoded), encoded)  # A literal percent is data.
        original = b'<svg/>'
        pack = 'file_viewer_flutter_assets'
        prefix = subject['PREFIX'] + pack + '/assets/'
        manifest = dict(package=pack, files=[dict(path=logical, size=len(original),
                             sha256=hashlib.sha256(original).hexdigest())])
        for label, entries, valid in [
            ('canonical', {encoded: original}, True),
            ('raw alias', {logical: original}, False),
            ('missing', {}, False),
            ('extra alias', {logical: original, encoded: original}, False),
            ('tampered', {encoded: b'<bad/>'}, False),
        ]:
            with self.subTest(label), tempfile.TemporaryDirectory() as tmp:
                path = Path(tmp) / 'validator-fixture.zip'
                with ZipFile(path, 'w') as bundle:
                    bundle.writestr('lib/arm64-v8a/libapp.so', b'fixture')
                    bundle.writestr(prefix + 'manifest.json', json.dumps(manifest))
                    for name, raw in entries.items():
                        bundle.writestr(prefix + name, raw)
                result = inspect(path)
                self.assertEqual(not result['integrity_errors'], valid)
                self.assertEqual(result['uri_encoded_keys'][0]['apk_key'], encoded)


if __name__ == '__main__':
    unittest.main()
