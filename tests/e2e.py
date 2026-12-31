# Test end-to-end nel browser: avvio, partita, mossa del bot, viste, overflow, console
import sys, json
from playwright.sync_api import sync_playwright
URL = 'http://localhost:8080/'
SIZES = [(1440, 900), (1280, 800), (820, 1180), (1180, 820), (390, 844), (360, 740)]
errors = []; fails = 0
def ok(name, cond, extra=''):
    global fails
    print(('OK ' if cond else 'KO ') + name, '' if cond else extra)
    if not cond: fails += 1
with sync_playwright() as p:
    b = p.chromium.launch()
    for (w, h) in SIZES:
        for scheme in ('light', 'dark'):
            ctx = b.new_context(locale='it-IT', viewport={'width': w, 'height': h}, color_scheme=scheme, device_scale_factor=1)
            pg = ctx.new_page()
            pg.on('console', lambda m: errors.append(f'{w}:{m.text}') if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errors.append(f'{w}:{e}'))
            for view in ('play', 'train', 'rank', 'community', 'profile'):
                pg.goto(URL + '#' + view); pg.wait_for_timeout(700)
                ov = pg.evaluate('document.documentElement.scrollWidth - innerWidth')
                ok(f'{w} {scheme} {view} nessuno scroll orizzontale', ov <= 0, ov)
                if scheme == 'light' or view == 'play': pg.screenshot(path=f'/home/claude/shots/{w}-{scheme}-{view}.png', full_page=True)
            ctx.close()
    # Partita completa di prova a 390
    ctx = b.new_context(locale='it-IT', viewport={'width': 390, 'height': 844}, bypass_csp=True); pg = ctx.new_page()
    pg.on('pageerror', lambda e: errors.append(f'game:{e}'))
    pg.goto(URL + '#play'); pg.wait_for_timeout(500)
    pg.click('[data-act=setColor][data-v=w]'); pg.click('[data-act=start]'); pg.wait_for_timeout(500)
    pg.click('[data-sq=e2]'); 
    ok('mosse legali evidenziate', pg.locator('.sq.target').count() == 2)
    pg.click('[data-sq=e4]')
    pg.wait_for_function('[...document.querySelectorAll("[data-moves] span:not(.n)")].filter(s => s.textContent).length >= 2', timeout=20000)
    ok('il bot risponde', True)
    pg.screenshot(path='/home/claude/shots/game-390.png')
    # trascinamento
    pg.wait_for_timeout(300)
    box1 = pg.locator('[data-sq=g1]').bounding_box(); box2 = pg.locator('[data-sq=f3]').bounding_box()
    pg.mouse.move(box1['x']+20, box1['y']+20); pg.mouse.down(); pg.mouse.move(box2['x']+20, box2['y']+20, steps=8); pg.mouse.up()
    pg.wait_for_timeout(300)
    ok('mossa trascinata', pg.locator('[data-sq=f3] img').count() == 1)
    pg.wait_for_function('[...document.querySelectorAll("[data-moves] span:not(.n)")].filter(s => s.textContent).length >= 4 && !document.querySelector("[data-thinking]:not([hidden])")', timeout=20000)
    pg.click('[data-act=resign]'); pg.wait_for_timeout(300)
    pg.click('[data-x="1"]')
    pg.wait_for_selector('.result-head', timeout=10000)
    pg.wait_for_function('!document.querySelector("[data-rprog]")', timeout=60000)
    ok('revisione completata', pg.locator('.result-head h2').inner_text() == 'Hai perso')
    pg.screenshot(path='/home/claude/shots/result-390.png', full_page=True)
    ok('livello locale aggiornato', pg.evaluate('JSON.parse(localStorage.getItem("sm.local")).games.length') == 1)
    b.close()
ok('console senza errori', not errors, '\n'.join(errors[:10]))
sys.exit(1 if fails else 0)
