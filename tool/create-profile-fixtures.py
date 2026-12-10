"""Create owned, offline inputs; never fetch a customer's documents."""
from pathlib import Path
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[1]
source = root / 'example/assets'
out = root / '.build/profile-fixtures'
out.mkdir(parents=True, exist_ok=True)
for extension in ('docx', 'xlsx', 'pptx'):
    with ZipFile(source / ('sample.' + extension)) as original:
        with ZipFile(out / ('sample.' + extension), 'w', ZIP_DEFLATED) as updated:
            for name in original.namelist():
                data = original.read(name)
                if extension == 'pptx' and name == 'ppt/slides/slide1.xml':
                    data = data.replace(b'File Viewer offline integration fixture',
                                        'File Viewer offline integration fixture 中文演示'.encode())
                updated.writestr(name, data)
for source_ext, target in [('docx', 'doc:MS Word 97'), ('xlsx', 'xls:MS Excel 97'),
                           ('pptx', 'ppt:MS PowerPoint 97')]:
    subprocess.run(['soffice', '--headless', '--convert-to', target, '--outdir', str(out),
                    str(out / ('sample.' + source_ext))], check=True)
    binary = (out / ('sample.' + target.split(':')[0])).read_bytes()
    assert binary.startswith(bytes.fromhex('D0CF11E0A1B11AE1')), 'not an OLE file'
# Change only four equally long Chinese characters. A visible pixel delta in
# the two binary PPT renders distinguishes real glyphs from identical tofu.
with ZipFile(out / 'sample.pptx') as original, ZipFile(out / 'control.pptx', 'w', ZIP_DEFLATED) as control:
    for name in original.namelist():
        data = original.read(name)
        if name == 'ppt/slides/slide1.xml':
            data = data.replace('中文演示'.encode(), '春夏秋冬'.encode())
        control.writestr(name, data)
subprocess.run(['soffice', '--headless', '--convert-to', 'ppt:MS PowerPoint 97',
                '--outdir', str(out), str(out / 'control.pptx')], check=True)
for extension, content in {'txt': 'profile text', 'log': 'profile log', 'md': '# Profile heading',
                           'csv': 'name,value\nprofile,42', 'json': '{"profile":"json"}',
                           'xml': '<profile>xml</profile>', 'dwg': 'AC1032'}.items():
    (out / ('sample.' + extension)).write_text(content)
with ZipFile(out / 'sample.zip', 'w', ZIP_DEFLATED) as archive:
    archive.writestr('nested/inside.txt', 'Extracted payload 314159')
    archive.write(out / 'sample.docx', 'nested/inside.docx')
    archive.write(out / 'sample.dwg', 'nested/omitted.dwg')
for extension, options in [('wav', ['-f', 'lavfi', '-i', 'sine=frequency=440']),
                           ('webm', ['-f', 'lavfi', '-i', 'color=c=blue:s=64x64',
                                     '-c:v', 'libvpx-vp9'])]:
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *options, '-t', '1',
                    str(out / ('sample.' + extension))], check=True)
