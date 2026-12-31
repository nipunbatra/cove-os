"""Build a single HTML document, suitable for offline use and GitHub Pages."""
from pathlib import Path
from base64 import b64encode
import json
import re


def b64(path):
    return b64encode(Path(path).read_bytes()).decode()


def text(path):
    return Path(path).read_text(encoding='utf-8')


# Adapt the vendored ESM runtime to a classic worker loaded from a blob URL.
py = text('vendor/python/micropython.mjs')
py = re.sub(r'if\(globalThis\.loadMicroPython=.*?class PyProxy', 'class PyProxy', py)
py = py.replace('export default _createMicroPythonModule;', '')
py = py.replace('export async function loadMicroPython', 'async function loadMicroPython')
py = py.replace('import.meta.url', 'self.location.href') + '\n' + text('src/runner.js')
data = {
    'photos': {n: b64('images/' + n + '.webp') for n in ('valley','pacific','summit')},
    'guide': b64('examples/Welcome.pdf'),
    'surf': b64('examples/Surf.wav'),
    'tides': b64('examples/Tides.mp4'),
    'pdfjs': [b64('vendor/pdfjs/' + name + '.min.mjs.gz') for name in ('pdf.worker', 'pdf')],
    'garnet': b64('vendor/garnet/src/core.wasm'),
    'core': b64('src/cove.wasm'),
    'finch': b64('vendor/finch/src/finch.wasm'),
    'field': text('vendor/finch/examples/field.html'),
    'methods': text('vendor/finch/examples/methods.html'),
    'runtime': b64encode(py.encode()).decode(),
    'micro': b64('vendor/python/micropython.wasm'),
}
libraries = ['vendor/garnet/editor.min.js', 'vendor/finch/src/engine.js', 'src/icons.js', 'src/desktop.js', 'src/apps.js',
             'src/files.js','src/office.js', 'src/sheets.js', 'src/python.js', 'src/terminal.js',
             'src/personal.js', 'src/media.js', 'src/spaces.js','src/tiling.js','src/tabs.js','src/browser.js', 'src/appearance.js', 'src/code.js','src/finder.js',
             'src/multitask.js','src/utilities.js','src/instances.js','src/store.js','src/sound.js','src/widgets.js','src/search.js','src/recovery.js','src/layouts.js','src/access.js','src/menus.js']
js = 'const DATA=' + json.dumps(data, ensure_ascii=True) + ';\n' + '\n;\n'.join(map(text, libraries))
css = '\n'.join(map(text, ['src/shell.css', 'src/apps.css','src/office.css','src/personal.css','src/media.css','src/sequoia.css','src/browser.css','src/code.css','src/sonoma.css','src/seaside.css','src/recovery.css','src/workspace.css'])).replace('@@WALL@@', b64('images/coast.svg'))
css = css.replace('[data-app=', '[data-family=')
page = text('src/shell.html').replace('@@ICON@@', b64('images/icon.svg')).replace('@@CSS@@', css).replace('@@CODE@@', js.replace('</script', '<\\/script'))
notices = '\n'.join(text('mac/' + name) for name in ('LICENSE', 'PDFjs-LICENSE.txt', 'Editor.txt', 'CREDITS.md', 'MicroPython.txt', 'THIRD-PARTY-NOTICES.md', 'UNICODE-LICENSE.txt'))
Path('Cove.html').write_text(page + '\n<!-- Third-party notices\n' + notices.replace('--','- -') + '\n-->', encoding='utf-8')
