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
        else if (!inBar) { n.removeAttribute('role'); n.removeAttribute('aria-label'); n.dataset.off = ''; }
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
      if (turn !== this.turn) return;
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
  const asks = $$('[data-ask]');
  const markAsk = n => asks.forEach(b => b.setAttribute('aria-pressed', b.dataset.ask === n));
  asks.forEach(b => b.addEventListener('click', async () => {
    await chat.go(b.dataset.ask, true);
    const r = $('#chat').getBoundingClientRect();
    if (r.top > innerHeight * .62) $('#chat').scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  }));
  $('#chat').addEventListener('screen', e => markAsk(e.detail));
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
  (() => {
    const s = $('#scan'); let t;
    $('button', s).addEventListener('click', () => { clearTimeout(t); s.classList.remove('ok', 'go'); void s.offsetWidth; s.classList.add('go'); t = setTimeout(() => s.classList.add('ok'), calm.matches ? 0 : 1250); });
  })();
  $('.plane').addEventListener('click', e => { const b = e.currentTarget, on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); $('.priv').classList.toggle('cut', on); });
  $$('[data-per]').forEach(b => b.addEventListener('click', () => {
    $$('[data-per]').forEach(x => x.setAttribute('aria-pressed', x === b)); const y = b.dataset.per === 'y';
    $('[data-price]').textContent = y ? '99,99' : '14,99'; $('[data-perline]').textContent = y ? 'Par an, soit 8,33 MAD par mois' : 'Par mois, sans engagement';
  }));
  if (Date.now() < Date.UTC(2027, 0, 1)) $('#promo').hidden = false;
  else {
    $('[data-gift]').lastChild.textContent = "3 mois de Premium+ offerts, rien n'est débité à la fin";
    $('[data-gift2]').lastChild.textContent = 'Inclus dans Premium+, offert trois mois avec Premium.';
  }
  const top = $('.top'), cta = $('.mcta'), end = $('.end'), badge = $('.hero .play');
  const io = new IntersectionObserver(() => {
    const past = badge.getBoundingClientRect().bottom < 0, last = end.getBoundingClientRect().top < innerHeight;
    cta.classList.toggle('on', past && !last);
  }); [badge, end].forEach(e => io.observe(e));
  addEventListener('scroll', () => top.classList.toggle('on', scrollY > 8), { passive: true });
})();

/* Navigation intégrée : un geste, une section admissible, déplacement immédiat.
   Les sections hautes et les interactions internes gardent le défilement natif.
   Wheel ne fournit pas de fin de geste : une pause de 320 ms délimite les trains.
   Aucun gestionnaire ne capture les liens, Home/End, Tab, le zoom ou les ancrages. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll('.hero,.ai,.day,.peau,.prix,.qui,.faq,.priv,.end')];
  if (!sections.length) return;
  const style = document.createElement('style');
  style.textContent = `
    html.dt-navigation{scroll-snap-type:none!important}
    html.dt-navigation .page-snap-target{scroll-snap-align:none!important;scroll-margin-top:0!important}
    html.dt-navigation .dt-screen{scroll-snap-align:start;scroll-snap-stop:always;scroll-margin-top:0}
    html.dt-navigation.dt-jump{scroll-behavior:auto!important;overflow-anchor:none}
    @media(prefers-reduced-motion:reduce){html.dt-navigation{scroll-snap-type:none!important;scroll-behavior:auto!important}}
  `;
  // Automatic snapping is deliberately disabled: it can move the page after
  // native scrolling in a tall section or after anchor/focus navigation.
  document.head.append(style);
  root.classList.add('dt-navigation');
  const excluded = '.phone,[data-scroll],input,textarea,select,button,a,summary,[contenteditable]:not([contenteditable="false"]),[role="slider"],[role="tab"],[role="button"],[role="listbox"],dialog,[popover],.slide';
  let rows = [], wheel = null, touch = null, frame = 0;
  let clickUntil = 0;
  const offset = () => Math.max(88, (document.querySelector('header.top,.top')?.getBoundingClientRect().height || 0) + 16);
  const bypass = target => {
    let el = target instanceof Element ? target : target?.parentElement;
    if (el?.closest(excluded)) return true;
    for (; el && el !== document.body && el !== root; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if ((/(auto|scroll|overlay)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2) ||
          (/(auto|scroll|overlay)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 2)) return true;
    }
    return false;
  };
  function measure() {
    const h = offset(), view = Math.min(innerHeight, window.visualViewport?.height || innerHeight);
    const max = Math.max(0, (document.scrollingElement || root).scrollHeight - innerHeight);
    rows = sections.map(el => {
      const r = el.getBoundingClientRect();
      const ok = r.height > 0 && r.height <= view - h + 2 && !el.matches('[data-scroll]');
      el.classList.toggle('dt-screen', ok && !reduced.matches);
      return {el, ok, y:Math.max(0, Math.min(max, r.top + scrollY - h)), top:r.top + scrollY, bottom:r.bottom + scrollY};
    }).filter(r => r.bottom > r.top).sort((a,b) => a.top-b.top);
  }
  function schedule() { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); }
  function destination(dir) {
    measure();
    const y = scrollY, line = y + offset() + 2;
    let i = rows.findIndex(r => Math.abs(r.y-y) <= 3);
    if (i < 0) i = rows.findIndex(r => line >= r.top && line < r.bottom);
    if (i < 0 || !rows[i].ok) return null;
    const next = rows[i+dir];
    // Never jump over a long section, nor directly to the bottom of one.
    if (!next?.ok || dir*(next.y-y) <= 3) return null;
    return next;
  }
  function jump(row) {
    root.classList.add('dt-jump');
    window.scrollTo({top:row.y, left:scrollX, behavior:'instant'});
    requestAnimationFrame(() => root.classList.remove('dt-jump'));
  }
  addEventListener('wheel', e => {
    if (reduced.matches || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.defaultPrevented) { wheel=null; return; }
    const now = performance.now();
    if (wheel && now-wheel.time > 320) wheel=null;
    if (wheel?.owned) { wheel.time=now; if(e.cancelable)e.preventDefault(); return; }
    if (bypass(e.target) || Math.abs(e.deltaX)>Math.abs(e.deltaY) || !e.deltaY) { wheel=null; return; }
    // A gesture that started in ordinary content stays native until its end.
    if (wheel?.native) { wheel.time=now; return; }
    const dir=Math.sign(e.deltaY), next=destination(dir);
    if (!next || !e.cancelable) { wheel={native:true,time:now}; return; }
    e.preventDefault();
    wheel={owned:true,time:now};
    jump(next);
  }, {passive:false});
  document.addEventListener('touchstart', e => {
    touch=null; wheel=null;
    if (reduced.matches || e.touches.length!==1 || bypass(e.target) || e.defaultPrevented) return;
    const down=destination(1), up=destination(-1);
    if(!down && !up)return;
    const t=e.touches[0];
    touch={id:t.identifier,x:t.clientX,y:t.clientY,down,up,owned:false,native:false};
  }, {passive:true});
  document.addEventListener('touchmove', e => {
    if (!touch || reduced.matches) return;
    if(e.touches.length!==1){touch=null;return;}
    const t=[...e.touches].find(t=>t.identifier===touch.id);
    if(!t)return;
    if(touch.owned){if(e.cancelable)e.preventDefault();return;}
    if(touch.native)return;
    const dx=t.clientX-touch.x, dy=touch.y-t.clientY;
    // Decide on the first movement, before the browser starts native panning.
    if(Math.abs(dx)>Math.abs(dy)){touch.native=true;return;}
    const next=dy>0?touch.down:dy<0?touch.up:null;
    if(!next){touch.native=true;return;}
    if(!e.cancelable){touch.native=true;return;}
    e.preventDefault();
    if(Math.abs(dy)<18)return;
    touch.owned=true;clickUntil=performance.now()+450;
    jump(next);
  }, {passive:false});
  const endTouch=()=>{if(touch?.owned)clickUntil=performance.now()+450;touch=null;};
  document.addEventListener('touchend',endTouch,{passive:true});
  document.addEventListener('touchcancel',endTouch,{passive:true});
  document.addEventListener('click',e=>{
    if(performance.now()<clickUntil && e.detail!==0){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  let held=null;
  document.addEventListener('keydown',e=>{
    if(reduced.matches || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || bypass(e.target))return;
    const dir=e.key==='PageDown'||e.key==='ArrowDown'?1:e.key==='PageUp'||e.key==='ArrowUp'?-1:e.key===' '?(e.shiftKey?-1:1):0;
    if(!dir)return;
    if(e.repeat){if(held===e.code)e.preventDefault();return;}
    const next=destination(dir);if(!next)return;
    e.preventDefault();held=e.code;wheel=null;jump(next);
  });
  document.addEventListener('keyup',e=>{if(e.code===held)held=null;});
  const reset=()=>{touch=null;wheel=null;held=null;};
  addEventListener('blur',reset);
  addEventListener('hashchange',reset);
  reduced.addEventListener('change',()=>{reset();measure();});
  addEventListener('resize',schedule,{passive:true});
  window.visualViewport?.addEventListener('resize',schedule,{passive:true});
  addEventListener('load',schedule,{once:true});
  document.fonts?.ready.then(schedule);
  if('ResizeObserver' in window){const ro=new ResizeObserver(schedule);sections.forEach(el=>ro.observe(el));}
  measure();
})();
