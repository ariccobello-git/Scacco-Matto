# Test nel browser della sezione Leggende
import sys
from playwright.sync_api import sync_playwright
fails = 0; errs = []
def ok(n, c, x=''):
    global fails
    print(('OK ' if c else 'KO ') + n, '' if c else x); fails += 0 if c else 1
with sync_playwright() as p:
    b = p.chromium.launch()
    for (w, h) in [(390, 844), (360, 740), (1440, 900), (820, 1180)]:
        pg = b.new_page(locale='it-IT', viewport={'width': w, 'height': h})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('http://localhost:8080/#legends'); pg.wait_for_timeout(600)
        ok(f'{w} elenco 12 partite', pg.locator('.lg-card').count() == 12)
        ok(f'{w} niente scroll orizzontale elenco', pg.evaluate('document.documentElement.scrollWidth - innerWidth') <= 0)
        pg.screenshot(path=f'/home/claude/shots/lg-list-{w}.png', full_page=True)
        pg.click('[data-id=opera]'); pg.wait_for_timeout(400)
        for _ in range(17): pg.click('[data-act=lgNext]')
        pg.wait_for_timeout(300)
        ok(f'{w} nota al momento giusto', 'sviluppo' in pg.locator('.note').inner_text(), pg.locator('.note').inner_text())
        ok(f'{w} niente scroll orizzontale partita', pg.evaluate('document.documentElement.scrollWidth - innerWidth') <= 0)
        pg.screenshot(path=f'/home/claude/shots/lg-watch-{w}.png')
        pg.click('[data-act=lgLast]'); pg.wait_for_timeout(200)
        ok(f'{w} fine partita', 'Fine della partita' in pg.locator('.note').inner_text())
        pg.close()
    # Modalità gioca come il campione
    pg = b.new_page(locale='it-IT', viewport={'width': 390, 'height': 844})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8080/#legends'); pg.wait_for_timeout(500)
    pg.click('[data-id=opera]'); pg.wait_for_timeout(300)
    pg.click('[data-act=legendMode][data-v=play]'); pg.wait_for_timeout(300)
    pg.click('[data-sq=e2]'); pg.click('[data-sq=e4]'); pg.wait_for_timeout(300)
    ok('mossa giusta = 3 punti', pg.locator('.score-big').inner_text() == '3')
    pg.wait_for_timeout(1200)
    ok('avversario risponde e5', pg.locator('[data-sq=e5] img').count() == 1)
    pg.click('[data-sq=b1]'); pg.click('[data-sq=c3]')   # Morphy giocò Cf3
    pg.wait_for_selector('.feedback.mid, .feedback.bad', timeout=30000)
    fb = pg.locator('.feedback').first.inner_text()
    ok('mossa diversa valutata', 'Nf3' in fb, fb)
    ok('posizione riportata alla mossa vera', pg.locator('[data-sq=f3] img').count() == 1)
    pg.screenshot(path='/home/claude/shots/lg-play-390.png')
    pg.click('[data-act=lgHint]') if pg.locator('[data-act=lgHint]').is_enabled() else None
    pg.wait_for_timeout(1500)
    for _ in range(20):
        if pg.locator('[data-act=lgSkip]').count() == 0: break
        pg.click('[data-act=lgSkip]'); pg.wait_for_timeout(900)
    ok('partita completata con percentuale', 'Partita completata' in pg.locator('.feedback').first.inner_text())
    ok('record salvato', pg.evaluate("JSON.parse(localStorage.getItem('sm.flags')).legends.opera") is not None)
    b.close()
ok('nessun errore js', not errs, errs[:5])
sys.exit(1 if fails else 0)
