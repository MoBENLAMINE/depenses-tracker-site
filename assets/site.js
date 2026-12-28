/* Dépenses Tracker, site. Sans bibliothèque et sans traceur. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), dark = matchMedia('(prefers-color-scheme:dark)');

  /* ---- la peau : 13 couleurs, 3 thèmes, 4 papiers ---- */
  const KEY = 'dt-peau', NAMES = Object.fromEntries($$('.rail .sw').map(b => [b.dataset.accent, b.title]));
  let skin = { a: 'palmier', m: 'auto', p: 'grid' };
  try { skin = { ...skin, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* stockage fermé */ }
  let themes;
  const loadThemes = () => (themes ||= fetch('assets/themes.json').then(r => r.json()).catch(e => { themes = null; throw e; }));

  const cssFor = (T, mode) => {
    const hex = T.t[skin.a][mode], cat = T.c[mode === 'clair' ? 'clair' : 'sombre'];
    return T.k.map((n, i) => `--${n}:#${hex.slice(i * 6, i * 6 + 6)}`).join(';') + ';' +
      Object.entries(cat).map(([k, v]) => `--c${k}:#${v}`).join(';') +
      `;--pap:${mode === 'clair' ? '.16' : '.12'};color-scheme:${mode === 'clair' ? 'light' : 'dark'}`;
  };
  const mark = () => {
    $$('[data-accent]').forEach(b => b.setAttribute('aria-pressed', b.dataset.accent === skin.a));
    $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === skin.m));
    $$('[data-paper-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.paperSet === skin.p));
    $$('[data-accent-name]').forEach(n => { n.textContent = NAMES[skin.a]; });
    root.dataset.paper = skin.p;
  };
  const pick = () => skin.css ? skin.css[(skin.m === 'auto' ? dark.matches : skin.m !== 'clair') ? 1 : 0] : '';
  const paint = () => {
    root.style.cssText = pick(); mark();
    const bg = getComputedStyle(root).getPropertyValue('--background').trim();
    $$('meta[name=theme-color]').forEach(m => { m.content = bg; });
  };
  const setSkin = async (part, from) => {
    const next = { ...skin, ...part };
    let T = null; try { T = await loadThemes(); } catch { return; }
    skin = next;
    /* l'encre en mode auto est déjà dans la feuille de style */
    skin.css = skin.a === 'palmier' && skin.m === 'auto' ? null : [cssFor(T, 'clair'), cssFor(T, skin.m === 'noir' ? 'noir' : 'sombre')];
    try { localStorage.setItem(KEY, JSON.stringify(skin)); } catch { /* stockage fermé */ }
    if (!document.startViewTransition || calm.matches || !from) return paint();
    const r = from.getBoundingClientRect();
    root.style.setProperty('--x', `${r.left + r.width / 2}px`); root.style.setProperty('--y', `${r.top + r.height / 2}px`);
    root.classList.add('peau-go');
    const x = root.style.getPropertyValue('--x'), y = root.style.getPropertyValue('--y');
    const t = document.startViewTransition(() => { paint(); root.style.setProperty('--x', x); root.style.setProperty('--y', y); });
    t.finished.finally(() => root.classList.remove('peau-go'));
  };
  dark.addEventListener('change', () => { if (skin.m === 'auto') paint(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-accent],[data-mode],[data-paper-set]'); if (!b) return;
    setSkin(b.dataset.accent ? { a: b.dataset.accent } : b.dataset.mode ? { m: b.dataset.mode } : { p: b.dataset.paperSet }, b);
  });
  if (skin.a !== 'palmier' || skin.m !== 'auto' || skin.p !== 'grid') paint(); else mark();

  /* ---- les écrans de l'app ---- */
  const cache = new Map([['home', $('#demo .scr').innerHTML]]);
  const screen = async n => { if (!cache.has(n)) { const r = await fetch(`ecrans/${n}.html`); if (!r.ok) throw new Error(n); cache.set(n, await r.text()); } return cache.get(n); };
  const TABS = { 'Accueil': 'home', 'Opérations': 'ops', 'Budgets': 'bud', 'Analyses': 'ana' };
  const SHEETS = new Set(['ass', 'up', 'payday', 'whatif', 'review', 'q-compare', 'q-cafe', 'q-note', 'q-ou', 'q-reste', 'q-budget', 'q-abos']);
  /* ce que fait un élément, par écran : libellé -> écran */
  const LINKS = {
    '*': { ...TABS, "Ouvrir l'assistant": 'ass', 'Demander à l’assistant': 'ass', 'Nouvelle conversation': 'ass', 'Fermer': '<', 'Tendances': 'ana', 'Catégories': 'cat', 'Jours': 'jours', 'Comparer': 'q-compare', 'Et si… ?': 'whatif', 'Jusqu’au salaire': 'payday', "Jusqu'au salaire": 'payday', 'Mon bilan': 'review', 'Ton bilan de novembre': 'review', 'Mes courses ce mois': 'q-ou', 'Décembre ou novembre ?': 'q-compare', 'Mes abonnements': 'q-abos', 'Tu dépenses plus': 'q-compare', 'Pourquoi Shopping ?': 'q-budget', 'Pourquoi ?': 'q-budget', 'Voir la répartition': 'cat', 'Voir le détail': 'cat', 'Voir les factures': 'up', 'Voir les 5 opérations': 'ops', 'Ouvrir ces opérations': 'ops', 'Voir la catégorie': 'cat', 'Demander autre chose': 'ass', 'Poser une question': 'ass', 'Budget': 'bud', '1 budget bientôt atteint': 'bud' },
    home: { 'Tout voir#0': 'up', 'Tout voir#1': 'cat', 'Tout voir#2': 'ops' },
  };
  const label = el => (el.getAttribute('aria-label') || el.textContent).replace(/[\uE000-\uF8FF\u{F0000}-\u{FFFFD}]/gu, '').replace(/\s+/g, ' ').trim();

  class Phone {
    constructor(el) {
      this.el = el; this.scr = $('.scr', el); this.snack = $('.snack', el); this.now = el.dataset.start; this.back = [];
      el.addEventListener('click', e => {
        const go = e.target.closest('[data-go]'); if (go) return this.go(go.dataset.go);
        if (e.target.closest('[data-off]')) this.say('Cette partie s’ouvre dans la vraie app.');
      });
      el.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.go) { e.preventDefault(); e.target.click(); } });
      if (this.scr.firstElementChild) this.wire();
    }
    wire() {
      const seen = {}, own = LINKS[this.now] || {};
      $$('[role=button],[role=tab],[role=link],[role=radio],[role=slider]', this.scr).forEach(n => {
        const t = label(n), i = seen[t] = (seen[t] ?? -1) + 1, inBar = n.getAttribute('role') === 'tab';
        const all = LINKS['*'];
        let to = own[`${t}#${i}`] || all[t];
        if (!to) { const k = Object.keys(all).find(k => k.length > 12 && t.startsWith(k)); if (k) to = all[k]; }
        if (to && !(inBar && to === this.now)) { n.dataset.go = to; n.tabIndex = 0; }
        else if (!inBar) { n.removeAttribute('role'); n.removeAttribute('aria-label'); n.dataset.off = ''; };
      });
    }
    say(t) { this.snack.textContent = t; this.snack.classList.add('on'); clearTimeout(this.t); this.t = setTimeout(() => this.snack.classList.remove('on'), 1800); }
    async go(n, reset) {
      if (n === '<') n = this.back.pop() || (this.el.id === 'chat' ? 'ass' : 'home');
      else if (SHEETS.has(n) && !SHEETS.has(this.now)) this.back.push(this.now);
      if (reset) this.back = [];
      if (n === this.now && this.scr.firstElementChild) return;
      const turn = this.turn = (this.turn || 0) + 1;
      let h; try { h = await screen(n); } catch { return this.say('Cet écran se charge avec internet.'); }
      if (turn !== this.turn) return; /* un autre écran a été demandé entre-temps */
      const focus = this.scr.contains(document.activeElement), wasSheet = SHEETS.has(this.now);
      this.now = n; this.snack.classList.remove('on');
      this.scr.innerHTML = h; this.scr.classList.remove('in', 'up'); void this.scr.offsetWidth;
      this.scr.classList.add(SHEETS.has(n) && !wasSheet ? 'up' : 'in');
      this.wire(); if (focus) $('[data-go]', this.scr)?.focus({ preventScroll: true });
      this.el.dispatchEvent(new CustomEvent('screen', { detail: n }));
    }
  }
  const demo = new Phone($('#demo')), chat = new Phone($('#chat'));

  const once = (els, fn, margin = '700px') => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), { rootMargin: margin });
    els.forEach(e => io.observe(e));
  };
  once([$('#chat')], () => chat.go('q-compare', true));
  once($$('[data-still]'), async el => {
    el.inert = true;
    try { const h = await screen(el.dataset.still); el.innerHTML = `<div class="body"><div class="glass"><div class="stat"><span>14:20</span></div><div class="scr">${h}</div></div></div>`; } catch { /* hors ligne */ }
  });
  const warm = () => ['ass', 'ops', 'bud', 'ana', 'up'].forEach(n => screen(n).catch(() => {}));
  $('#demo').addEventListener('pointerenter', warm, { once: true }); $('#demo').addEventListener('focusin', warm, { once: true });

  /* ---- questions à l'assistant ---- */
  const asks = $$('[data-ask]');
  const markAsk = n => asks.forEach(b => b.setAttribute('aria-pressed', b.dataset.ask === n));
  asks.forEach(b => b.addEventListener('click', async () => {
    await chat.go(b.dataset.ask, true);
    const r = $('#chat').getBoundingClientRect();
    if (r.top > innerHeight * .62) $('#chat').scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  }));
  $('#chat').addEventListener('screen', e => markAsk(e.detail));

  /* ---- glisse pour payer ---- */
  (() => {
    const box = $('#bill .slide'), knob = $('button', box), trail = $('.trail', box), txt = $('.t', box), st = $('#bill .st'), first = st.textContent;
    let x0 = null, x = 0, done = false;
    const max = () => box.clientWidth - knob.offsetWidth - 10;
    const put = (v, ease) => { x = v; knob.style.transition = trail.style.transition = ease ? '.2s' : 'none'; knob.style.transform = `translateX(${v}px)`; trail.style.width = `${v + 60}px`; txt.style.opacity = 1 - Math.min(1, v / (max() * .6)); };
    const pay = () => { done = true; put(max(), true); txt.style.opacity = 1; txt.style.paddingLeft = 0; txt.textContent = 'Payé'; knob.setAttribute('aria-label', 'Redal est marqué comme payé'); st.innerHTML = 'Payé aujourd’hui avec CIH Bank. <button type="button">Annuler</button>'; $('button', st).onclick = undo; };
    const undo = () => { done = false; txt.textContent = 'Glisse pour payer'; txt.style.paddingLeft = ''; put(0, true); knob.setAttribute('aria-label', 'Marquer Redal comme payé'); st.textContent = first; knob.focus(); };
    knob.addEventListener('pointerdown', e => { if (done) return; x0 = e.clientX; knob.setPointerCapture(e.pointerId); });
    knob.addEventListener('pointermove', e => { if (x0 !== null) put(Math.max(0, Math.min(max(), e.clientX - x0))); });
    const end = () => { if (x0 === null) return; x0 = null; if (x > max() * .82) pay(); else put(0, true); };
    knob.addEventListener('pointerup', end); knob.addEventListener('pointercancel', end);
    knob.addEventListener('click', e => { if (e.detail === 0 && !done) pay(); });
  })();

  /* ---- ticket ---- */
  (() => {
    const s = $('#scan'); let t;
    $('button', s).addEventListener('click', () => { clearTimeout(t); s.classList.remove('ok', 'go'); void s.offsetWidth; s.classList.add('go'); t = setTimeout(() => s.classList.add('ok'), calm.matches ? 0 : 1250); });
  })();

  /* ---- mode avion, prix ---- */
  $('.plane').addEventListener('click', e => { const b = e.currentTarget, on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); $('.priv').classList.toggle('cut', on); });
  $$('[data-per]').forEach(b => b.addEventListener('click', () => {
    $$('[data-per]').forEach(x => x.setAttribute('aria-pressed', x === b)); const y = b.dataset.per === 'y';
    $('[data-price]').textContent = y ? '99,99' : '14,99'; $('[data-perline]').textContent = y ? 'Par an, soit 8,33 MAD par mois' : 'Par mois, sans engagement';
  }));
  /* même date que dans l'app : l'offre à vie s'arrête le 1er janvier 2027, puis 3 mois offerts */
  if (Date.now() < Date.UTC(2027, 0, 1)) $('#promo').hidden = false;
  else {
    $('[data-gift]').lastChild.textContent = "3 mois de Premium+ offerts, rien n'est débité à la fin";
    $('[data-gift2]').lastChild.textContent = 'Inclus dans Premium+, offert trois mois avec Premium.';
  }

  /* ---- barre du haut et bouton du bas ---- */
  const top = $('.top'), cta = $('.mcta'), end = $('.end'), badge = $('.hero .play');
  const io = new IntersectionObserver(() => {
    const past = badge.getBoundingClientRect().bottom < 0, last = end.getBoundingClientRect().top < innerHeight;
    cta.classList.toggle('on', past && !last);
  }); [badge, end].forEach(e => io.observe(e));
  addEventListener('scroll', () => top.classList.toggle('on', scrollY > 8), { passive: true });
})();

/* Un geste vertical = une section, sans bloquer les contenus longs. */
(() => {
  'use strict';

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const selector = '.hero,.ai,.day,.peau,.prix,.qui,.faq,.priv,.end';
  const sections = [...document.querySelectorAll(selector)];
  if (!sections.length) return;

  const headerHeight = () =>
    document.querySelector('header.top')?.getBoundingClientRect().height || 0;
  const position = el =>
    Math.max(0, Math.round(el.getBoundingClientRect().top + scrollY - headerHeight()));
  const eligible = el =>
    el.getBoundingClientRect().height <= innerHeight - headerHeight() + 3 &&
    !el.matches('[data-scroll]');

  function refresh() {
    sections.forEach(el =>
      el.classList.toggle('page-snap-target', !reduced.matches && eligible(el))
    );
  }

  function internalScroller(target, direction) {
    for (let el = target; el instanceof Element && el !== document.body; el = el.parentElement) {
      if (el.matches('input,textarea,select,[contenteditable],[role="slider"],.phone,[data-scroll]')) {
        return true;
      }
      const style = getComputedStyle(el);
      if (/auto|scroll/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 2) {
        if (direction > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 2) return true;
        if (direction < 0 && el.scrollTop > 2) return true;
      }
    }
    return false;
  }

  let lockedUntil = 0, wheelTotal = 0, lastWheel = 0;
  function advance(direction) {
    if (reduced.matches || performance.now() < lockedUntil) return false;
    refresh();

    const y = scrollY;
    const tolerance = 4;
    const current = sections.findIndex((el, index) => {
      const here = position(el);
      const next = sections[index + 1];
      return y >= here - tolerance && (!next || y < position(next) - tolerance);
    });

    let destination;
    if (direction > 0) {
      const next = sections[current + 1];
      if (!next || !eligible(next)) return false;
      destination = position(next);
    } else {
      const here = sections[current];
      if (!here) return false;
      if (y > position(here) + tolerance) {
        if (!eligible(here)) return false;
        destination = position(here);
      } else {
        const previous = sections[current - 1];
        if (!previous || !eligible(previous)) return false;
        destination = position(previous);
      }
    }

    if (Math.abs(destination - y) < tolerance) return false;
    lockedUntil = performance.now() + 650;
    window.scrollTo({ top: destination, behavior: 'instant' });
    return true;
  }

  addEventListener('wheel', e => {
    if (reduced.matches || e.ctrlKey || !e.deltaY ||
        Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const direction = Math.sign(e.deltaY);
    if (internalScroller(e.target, direction)) return;

    const now = performance.now();
    if (now - lastWheel > 260 || Math.sign(wheelTotal) !== direction) wheelTotal = 0;
    lastWheel = now;
    wheelTotal += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);

    if (now < lockedUntil) {
      e.preventDefault();
      return;
    }
    if (Math.abs(wheelTotal) < 14) return;
    wheelTotal = 0;
    if (advance(direction)) e.preventDefault();
  }, { passive: false });

  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey ||
        e.target.closest('input,textarea,select,button,[contenteditable],[role="slider"],.phone,[data-scroll]')) return;
    const direction =
      ['PageDown', 'ArrowDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey) ? 1 :
      ['PageUp', 'ArrowUp'].includes(e.key) || (e.key === ' ' && e.shiftKey) ? -1 : 0;
    if (direction && advance(direction)) e.preventDefault();
  });

  let touchY = null, touchX = null;
  addEventListener('touchstart', e => {
    if (e.touches.length !== 1) return;
    touchY = e.touches[0].clientY;
    touchX = e.touches[0].clientX;
  }, { passive: true });
  addEventListener('touchend', e => {
    if (touchY === null || !e.changedTouches.length) return;
    const dy = touchY - e.changedTouches[0].clientY;
    const dx = touchX - e.changedTouches[0].clientX;
    touchY = touchX = null;
    /* Touch stays native: cancelling only touchend cannot undo an already-scrolled swipe. */
    if (Math.abs(dy) > 45 && Math.abs(dy) > Math.abs(dx) * 1.4) refresh();
  }, { passive: true });

  addEventListener('resize', refresh, { passive: true });
  reduced.addEventListener('change', refresh);
  new ResizeObserver(refresh).observe(document.body);
  refresh();
})();
