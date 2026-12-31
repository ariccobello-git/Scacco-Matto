# Due giocatori in due browser: invito via link, mosse alternate, aggiornamento automatico, matto
import sys, random, string, os
from playwright.sync_api import sync_playwright
U = os.environ.get('SM_URL', 'http://localhost:8080/')
fails = 0; errs = []
def ok(n, c, x=''):
    global fails
    print(('OK ' if c else 'KO ') + n, '' if c else x); fails += 0 if c else 1
def register(pg, nick):
    pg.goto(U + '#profile'); pg.wait_for_timeout(700)
    pg.fill('#nick', nick); pg.check('#consent'); pg.click('[data-act=register]')
    pg.wait_for_selector('[data-c=ok]', timeout=10000); pg.click('[data-c=ok]')
def mv(pg, a, b):
    pg.click(f'[data-sq={a}]'); pg.click(f'[data-sq={b}]')
with sync_playwright() as p:
    br = p.chromium.launch()
    A = br.new_context(locale='it-IT', viewport={'width': 390, 'height': 844}).new_page(); B = br.new_context(locale='it-IT', viewport={'width': 390, 'height': 844}).new_page()
    for pg in (A, B): pg.on('pageerror', lambda e: errs.append(str(e)))
    na = 'a_' + ''.join(random.choices(string.ascii_lowercase, k=6)); nb = 'b_' + ''.join(random.choices(string.ascii_lowercase, k=6))
    register(A, na); register(B, nb)
    A.goto(U + '#play'); A.wait_for_timeout(800)
    A.click('[data-act=setColor][data-v=b]'); A.click('[data-act=matchCreate]'); A.wait_for_selector('.code', timeout=10000)
    code = A.locator('.code').inner_text().strip()
    ok('invito creato con codice', len(code) == 6, code)
    A.screenshot(path='/home/claude/shots/pvp-invite.png')
    B.goto(U + '#sfida=' + code); B.reload(); B.wait_for_selector('[data-act=matchResign]', timeout=15000)
    ok('amico entra dal link', True)
    A.wait_for_selector('[data-act=matchResign]', timeout=10000)
    ok('chi invita vede la partita partire', True)
    mv(B, 'f2', 'f3'); A.wait_for_selector('[data-sq=f3] img', timeout=10000); ok('mossa arriva all’avversario', True)
    mv(A, 'e7', 'e5'); B.wait_for_selector('[data-sq=e5] img', timeout=10000)
    mv(B, 'g2', 'g4'); A.wait_for_selector('[data-sq=g4] img', timeout=10000)
    mv(A, 'd8', 'h4'); A.wait_for_timeout(1500)
    ok('vincitore vede Hai vinto', 'Hai vinto' in A.locator('.feedback').inner_text())
    B.wait_for_selector('.feedback.bad', timeout=20000)
    ok('sconfitto vede Hai perso', 'Hai perso' in B.locator('.feedback').inner_text())
    B.screenshot(path='/home/claude/shots/pvp-over.png')
    ok('niente scroll orizzontale', A.evaluate('document.documentElement.scrollWidth - innerWidth') <= 0)
    # pulizia: elimina i due profili di prova direttamente dall'API
    for pg in (A, B):
        st = pg.evaluate("""async () => { const t = JSON.parse(localStorage.getItem('sm.token'));
          const r = await fetch('https://scacco-matto.iprism-red74.workers.dev/api/me', { method: 'DELETE', headers: { Authorization: 'Bearer ' + t } }); return r.status; }""")
        ok('profilo di prova eliminato', st == 200, st)
    br.close()
ok('nessun errore js', not errs, errs[:5])
sys.exit(1 if fails else 0)
