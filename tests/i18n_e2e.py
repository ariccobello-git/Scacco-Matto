# Versione inglese: niente testi italiani nelle schermate principali, cambio lingua dal profilo
import sys, re
from playwright.sync_api import sync_playwright
fails = 0
def ok(n, c, x=''):
    global fails
    print(('OK ' if c else 'KO ') + n, '' if c else x); fails += 0 if c else 1
IT = re.compile(r"\b(partita|mossa|livello|avversario|classifica|sfida|allenati|profilo|gioca|nuova|inizia)\b", re.I)
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(locale='it-IT', viewport={'width': 390, 'height': 844}); pg = ctx.new_page()
    pg.goto('http://localhost:8080/#profile'); pg.wait_for_timeout(800)
    pg.click('[data-act=lang][data-v=en]'); pg.wait_for_timeout(1500)
    ok('lingua inglese attiva', pg.evaluate('document.documentElement.lang') == 'en')
    for v in ['play', 'train', 'legends', 'rank', 'community', 'profile']:
        pg.goto('http://localhost:8080/#' + v); pg.wait_for_timeout(1200)
        txt = pg.evaluate('document.body.innerText')
        bad = [l for l in txt.split('\n') if IT.search(l)]
        ok(f'{v}: nessun testo italiano', not bad, bad[:5])
        ok(f'{v}: niente scroll orizzontale', pg.evaluate('document.documentElement.scrollWidth - innerWidth') <= 0)
        pg.screenshot(path=f'/home/claude/shots/en-{v}.png')
    pg.goto('http://localhost:8080/privacy.html'); pg.wait_for_timeout(800)
    ok('privacy in inglese', 'Privacy notice' in pg.evaluate('document.body.innerText'))
    pg.goto('http://localhost:8080/#profile'); pg.wait_for_timeout(800)
    pg.click('[data-act=lang][data-v=it]'); pg.wait_for_timeout(1500)
    ok('ritorno all’italiano', 'Entra nella community' in pg.evaluate('document.body.innerText'))
    b.close()
sys.exit(1 if fails else 0)
