"""Packs client/dist-demo into one HTML file that opens straight from disk.

Run after `npm run build:demo`:  python3 scripts/build-demo-file.py [output.html]
"""
import base64, pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent / 'dist-demo'
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else root.parent / 'gen-studio-demo.html')
html = (root / 'index.html').read_text()

def asset(rel):
    return (root / rel.lstrip('./')).read_text()

css_href = re.search(r'<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>', html)
js_src = re.search(r'<script type="module"[^>]*src="([^"]+)"[^>]*></script>', html)
css = asset(css_href.group(1))
js = asset(js_src.group(1)).replace('</script', '<\\/script')
media = {
    f: ('data:video/mp4;base64,' if f.endswith('.mp4') else 'data:image/jpeg;base64,') + base64.b64encode((root / 'demo' / f).read_bytes()).decode()
    for f in ['sample.mp4', 'thumb.jpg', 'sample2.mp4', 'thumb2.jpg', 'clip-c1.mp4', 'clip-c2.mp4', 'clip-c3.mp4', 'clip-c4.mp4', 'clip-c5.mp4']
}
assets = 'window.__DEMO_ASSETS = {' + ','.join(f'"{k}":"{v}"' for k, v in media.items()) + '};'

html = html.replace(css_href.group(0), f'<style>{css}</style>')
html = html.replace(js_src.group(0), '')
# The app mounts into #root, so its script goes after it.
html = html.replace('</body>', f'<script>{assets}</script>\n<script type="module">{js}</script>\n</body>')
out.write_text(html)
print(f'{out} ({out.stat().st_size / 1e6:.1f} MB)')
