"""Package only the verified brand deliverables, never source account/job data."""
from pathlib import Path
import hashlib
import json
import zipfile

root = Path(__file__).resolve().parents[1]
source = root / 'assets/brand/v1'
manifest = json.loads((source / 'manifest.json').read_text())
names = sorted([item['file'] for item in manifest['files']] + ['manifest.json', 'preview.png', 'README.md'])
archive = root / 'exports/yayvio-brand-v1.zip'
archive.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as bundle:
    for name in names:
        path = (source / name).resolve()
        if not path.is_relative_to(source.resolve()):
            raise ValueError('Unexpected asset path')
        info = zipfile.ZipInfo('yayvio-brand-v1/' + name, date_time=(2026, 12, 6, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o100644 << 16
        bundle.writestr(info, path.read_bytes())
with zipfile.ZipFile(archive) as bundle:
    assert bundle.testzip() is None
    assert len(bundle.namelist()) == len(names)
checksum = hashlib.sha256(archive.read_bytes()).hexdigest()
archive.with_suffix('.sha256').write_text(checksum + '  ' + archive.name + '\n')
print(f'Packaged {len(names)} files, {archive.stat().st_size / 1024 / 1024:.1f} MB')
