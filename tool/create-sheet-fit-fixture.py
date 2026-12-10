#!/usr/bin/env python3
"""Create a controlled-width sibling of the original default-width workbook."""
from pathlib import Path
import zipfile

assets = Path(__file__).resolve().parents[1] / 'example' / 'assets'
sheet = 'xl/worksheets/sheet1.xml'
columns = (b'<cols><col min="1" max="1" width="40" customWidth="1"/>'
           b'<col min="2" max="2" width="22" customWidth="1"/></cols>')
with zipfile.ZipFile(assets / 'sample.xlsx') as original:
    with zipfile.ZipFile(assets / 'explicit-width.xlsx', 'w') as derived:
        for item in original.infolist():
            content = original.read(item)
            if item.filename == sheet:
                if b'<cols>' in content or content.count(b'<sheetData>') != 1:
                    raise ValueError('Original workbook must retain default column widths')
                content = content.replace(b'<sheetData>', columns + b'<sheetData>')
            derived.writestr(item, content)
