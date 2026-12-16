"""Build mockup.html from template.html: inlines the site's fonts and the sample quotes.

    python3 design/hero-river/build.py
"""
import base64, json, pathlib
HERE = pathlib.Path(__file__).resolve().parent
F = HERE.parent.parent / 'assets' / 'fonts'
faces = [('IBM Plex Sans', '100 700', 'plex-sans-var.woff2'), ('IBM Plex Sans Condensed', '600', 'plex-cond-600.woff2'),
         ('IBM Plex Sans Condensed', '700', 'plex-cond-700.woff2'), ('IBM Plex Mono', '400', 'plex-mono-400.woff2'),
         ('IBM Plex Mono', '500', 'plex-mono-500.woff2'), ('IBM Plex Mono', '600', 'plex-mono-600.woff2')]
css = ''.join(f"@font-face{{font-family:'{n}';font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{base64.b64encode((F / f).read_bytes()).decode()}) format('woff2')}}\n" for n, w, f in faces)
q = json.loads((HERE / 'sample-quotes.json').read_text())
t = (HERE / 'template.html').read_text().replace('/*FONTS*/', css).replace('/*QUOTES*/', json.dumps(q))
(HERE / 'mockup.html').write_text(t)
# hoop.html: the same page opening straight on the current design, for viewing without a query string
(HERE / 'hoop.html').write_text(t.replace("/*DEFAULTQ*/''", "'v=e&name=edge&ang=35&c0=128&gap=60&read=hub'"))
print('wrote', HERE / 'mockup.html', len(t), 'bytes')
