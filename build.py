"""Regenerate the static site from the bundled Jiangce source tree."""
from pathlib import Path
import shutil,runpy
root=Path(__file__).resolve().parent
runpy.run_path(str(root/'src/bundle.py'))
docs=root/'docs'
docs.mkdir(exist_ok=True)
(docs/'.nojekyll').touch()
for name in ('index.html','offline.html','jiangce.zip'):
    shutil.copyfile(root/'src/dist'/name,docs/name)
