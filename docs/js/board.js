// Scacchiera accessibile: tocco o trascinamento, mosse legali evidenziate, animazioni morbide.
import { Chess } from '../vendor/chess.js';

const FILES = 'abcdefgh';
const NAMES = { p: 'pedone', n: 'cavallo', b: 'alfiere', r: 'torre', q: 'donna', k: 're' };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Board {
  constructor(el, { onMove, canMove } = {}) {
    this.el = el;
    this.onMove = onMove;
    this.canMove = canMove || (() => true);
    this.orientation = 'w';
    this.chess = new Chess();
    this.selected = null;
    this.last = null;
    this.hint = null;
    this.el.classList.add('board');
    this.el.setAttribute('role', 'grid');
    this.el.setAttribute('aria-label', 'Scacchiera');
    this.squares = new Map();
    this.build();
    this.bindDrag();
  }

  build() {
    this.el.innerHTML = '';
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sq';
        b.addEventListener('click', () => this.tap(b.dataset.sq));
        this.el.appendChild(b);
      }
    }
    this.layout();
  }

  layout() {
    const cells = [...this.el.children];
    let i = 0;
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const file = this.orientation === 'w' ? f : 7 - f;
        const rank = this.orientation === 'w' ? 8 - r : r + 1;
        const sq = FILES[file] + rank;
        const b = cells[i++];
        b.dataset.sq = sq;
        b.classList.toggle('dark', (file + rank) % 2 === 1);
        b.innerHTML = '';
        if (r === 7) b.insertAdjacentHTML('beforeend', `<span class="co co-f">${FILES[file]}</span>`);
        if (f === 0) b.insertAdjacentHTML('beforeend', `<span class="co co-r">${rank}</span>`);
        this.squares.set(sq, b);
      }
    }
    this.render();
  }

  setOrientation(c) { if (c !== this.orientation) { this.orientation = c; this.layout(); } }

  setPosition(chess, last = null, animateFrom = null) {
    this.chess = chess;
    this.last = last;
    this.selected = null;
    this.hint = null;
    this.render(animateFrom);
  }

  render(animate = null) {
    const ch = this.chess;
    const legal = this.selected ? ch.moves({ square: this.selected, verbose: true }) : [];
    const targets = new Map(legal.map((m) => [m.to, m]));
    const checkSq = ch.inCheck() ? this.kingSquare(ch.turn()) : null;
    for (const [sq, b] of this.squares) {
      const p = ch.get(sq);
      let img = b.querySelector('img');
      if (p) {
        const src = `pieces/${p.color}${p.type.toUpperCase()}.svg`;
        if (!img) { img = document.createElement('img'); img.draggable = false; img.alt = ''; b.prepend(img); }
        if (img.getAttribute('src') !== src) img.setAttribute('src', src);
      } else if (img) img.remove();
      b.setAttribute('aria-label', sq + (p ? `, ${NAMES[p.type]} ${p.color === 'w' ? 'bianco' : 'nero'}` : ', vuota'));
      b.classList.toggle('sel', sq === this.selected);
      b.classList.toggle('last', !!this.last && (sq === this.last.from || sq === this.last.to));
      b.classList.toggle('target', targets.has(sq) && !ch.get(sq));
      b.classList.toggle('capture', targets.has(sq) && !!ch.get(sq));
      b.classList.toggle('check', sq === checkSq);
      b.classList.toggle('hint', !!this.hint && (sq === this.hint.from || sq === this.hint.to));
    }
    if (animate && this.last && !reduced()) this.slide(animate, this.last.to);
  }

  slide(fromSq, toSq) {
    const a = this.squares.get(fromSq); const b = this.squares.get(toSq);
    const img = b && b.querySelector('img');
    if (!a || !img) return;
    const ra = a.getBoundingClientRect(); const rb = b.getBoundingClientRect();
    img.animate([
      { transform: `translate(${ra.left - rb.left}px, ${ra.top - rb.top}px)` },
      { transform: 'translate(0,0)' },
    ], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }

  kingSquare(color) {
    for (const row of this.chess.board()) for (const s of row) if (s && s.type === 'k' && s.color === color) return s.square;
    return null;
  }

  showHint(uci) { this.hint = { from: uci.slice(0, 2), to: uci.slice(2, 4) }; this.render(); }

  tap(sq) {
    if (this.dragJustEnded) return;
    const p = this.chess.get(sq);
    if (this.selected) {
      if (sq === this.selected) { this.selected = null; return this.render(); }
      const mv = this.chess.moves({ square: this.selected, verbose: true }).find((m) => m.to === sq);
      if (mv) return this.tryMove(this.selected, sq);
    }
    if (p && p.color === this.chess.turn() && this.canMove()) {
      this.selected = sq;
      this.render();
      this.onSelect && this.onSelect();
    } else {
      this.selected = null;
      this.render();
    }
  }

  async tryMove(from, to) {
    const moves = this.chess.moves({ square: from, verbose: true }).filter((m) => m.to === to);
    if (!moves.length) return false;
    let promotion;
    if (moves[0].promotion) promotion = await this.askPromotion(moves[0].color);
    if (moves[0].promotion && !promotion) { this.selected = null; this.render(); return false; }
    this.selected = null;
    this.onMove && this.onMove({ from, to, promotion });
    return true;
  }

  askPromotion(color) {
    return new Promise((resolve) => {
      const d = document.createElement('div');
      d.className = 'promo';
      d.setAttribute('role', 'dialog');
      d.setAttribute('aria-label', 'Scegli il pezzo per la promozione');
      for (const t of ['q', 'r', 'b', 'n']) {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = `<img src="pieces/${color}${t.toUpperCase()}.svg" alt="${NAMES[t]}">`;
        b.onclick = () => { d.remove(); resolve(t); };
        d.appendChild(b);
      }
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'promo-x'; x.textContent = 'Annulla';
      x.onclick = () => { d.remove(); resolve(null); };
      d.appendChild(x);
      this.el.appendChild(d);
      d.querySelector('button').focus();
    });
  }

  bindDrag() {
    let drag = null;
    this.el.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.sq');
      if (!b || !this.canMove()) return;
      const p = this.chess.get(b.dataset.sq);
      if (!p || p.color !== this.chess.turn()) return;
      const img = b.querySelector('img');
      if (!img) return;
      drag = { from: b.dataset.sq, img, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
    });
    this.el.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x; const dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 8) return;
      if (!drag.moved) {
        drag.moved = true;
        this.selected = drag.from; this.render();
        drag.img = this.squares.get(drag.from).querySelector('img');
        drag.img.classList.add('dragging');
        this.el.setPointerCapture(e.pointerId);
      }
      drag.img.style.transform = `translate(${dx}px, ${dy}px) scale(1.12)`;
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      if (!d.moved) return;
      d.img.classList.remove('dragging');
      d.img.style.transform = '';
      this.dragJustEnded = true;
      setTimeout(() => { this.dragJustEnded = false; }, 0);
      const t = document.elementFromPoint(e.clientX, e.clientY);
      const b = t && t.closest && t.closest('.sq');
      if (b && b.dataset.sq !== d.from && this.chess.moves({ square: d.from, verbose: true }).some((m) => m.to === b.dataset.sq)) {
        this.tryMove(d.from, b.dataset.sq);
      } else { this.render(); }
    };
    this.el.addEventListener('pointerup', end);
    this.el.addEventListener('pointercancel', end);
  }
}
