# Genera le icone PNG dall'SVG con Chromium headless
from playwright.sync_api import sync_playwright
svg = open('docs/icons/icon.svg').read()
with sync_playwright() as p:
    b = p.chromium.launch()
    for s in (180, 192, 512):
        pg = b.new_page(viewport={'width': s, 'height': s})
        pg.set_content(f'<html><body style="margin:0;background:#4F5BE8">{svg.replace("<svg ", f"<svg width=\"{s}\" height=\"{s}\" ")}</body></html>')
        pg.screenshot(path=f'docs/icons/icon-{s}.png')
    pg = b.new_page(viewport={'width': 1200, 'height': 630})
    pg.set_content(f'''<html><body style="margin:0;width:1200px;height:630px;background:#F5F6FA;display:flex;align-items:center;gap:56px;padding:0 96px;box-sizing:border-box;font-family:Helvetica,Arial,sans-serif;font-weight:700;letter-spacing:-2px">
      {svg.replace("<svg ", "<svg width=\"220\" height=\"220\" ")}<div><div style="font-size:84px;color:#14161F">Scacco Matto</div>
      <div style="font-size:36px;color:#5E6475;font-weight:400;letter-spacing:0;margin-top:12px">Scacchi che crescono con te</div></div></body></html>''')
    pg.screenshot(path='docs/icons/og.png')
    b.close()
