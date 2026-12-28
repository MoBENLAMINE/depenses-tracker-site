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
  const loadThemes = () => (themes ||= window.DT_THEMES ? Promise.resolve(window.DT_THEMES) : fetch('assets/themes.json').then(r => r.json()).catch(e => { themes = null; throw e; }));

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
  const saveSkin = () => { try { localStorage.setItem(KEY, JSON.stringify(skin)); } catch { /* stockage fermé */ } };
  const setSkin = async (part, from) => {
    const next = { ...skin, ...part };

    /* Le papier est autonome : son motif ne dépend pas du chargement des thèmes. */
    if (Object.prototype.hasOwnProperty.call(part, 'p')) {
      skin = next;
      root.dataset.paper = skin.p;
      $$('[data-paper-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.paperSet === skin.p));
      saveSkin();
      if (Object.keys(part).length === 1) return;
    }

    let T = null;
    try { T = await loadThemes(); } catch { return; }
    skin = next;
    /* l'encre en mode auto est déjà dans la feuille de style */
    skin.css = skin.a === 'palmier' && skin.m === 'auto' ? null : [cssFor(T, 'clair'), cssFor(T, skin.m === 'noir' ? 'noir' : 'sombre')];
    saveSkin();
    if (!document.startViewTransition || !from) return paint();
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
    const part = b.dataset.accent ? { a: b.dataset.accent } : b.dataset.mode ? { m: b.dataset.mode } : { p: b.dataset.paperSet };
    setSkin(part, b);
  });
  if (skin.a !== 'palmier' || skin.m !== 'auto' || skin.p !== 'grid') paint(); else mark();

  /* ---- les écrans de l'app ---- */
  const cache = new Map([['home', $('#demo .scr').innerHTML]]);
  const screen = async n => { if (!cache.has(n)) { const local = window.DT_ECRANS?.[n]; if (typeof local === 'string') cache.set(n, local); else { const r = await fetch(`ecrans/${n}.html`); if (!r.ok) throw new Error(n); cache.set(n, await r.text()); } } return cache.get(n); };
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
  /* Les six aperçus sont intégrés au projet. Les remplir dès le départ évite
     une galerie vide pendant l'arrivée sur sa section, y compris en local. */
  Promise.all($$('[data-still]').map(async el => {
    el.inert = true;
    try {
      const h = await screen(el.dataset.still);
      el.innerHTML = `<div class="body"><div class="glass"><div class="stat"><span>14:20</span></div><div class="scr">${h}</div></div></div>`;
    } catch { el.setAttribute('aria-label', 'Aperçu indisponible hors ligne'); }
  }));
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
    const bill = $('#bill'), box = $('.slide', bill), knob = $('button', box), trail = $('.trail', box), txt = $('.t', box), st = $('.st', bill), due = $('.bill-due', bill), first = st.textContent;
    let x0 = null, x = 0, done = false;
    const max = () => box.clientWidth - knob.offsetWidth - 10;
    const put = (v, ease) => { x = v; knob.style.transition = trail.style.transition = ease ? '.2s' : 'none'; knob.style.transform = `translateX(${v}px)`; trail.style.width = `${v + 60}px`; txt.style.opacity = 1 - Math.min(1, v / (max() * .6)); };
    const pay = () => { done = true; put(max(), true); txt.style.opacity = 1; txt.style.paddingLeft = 0; txt.textContent = 'C\u2019est r\u00e9gl\u00e9 !'; bill.classList.add('is-paid'); due.textContent = 'R\u00e9gl\u00e9e aujourd\u2019hui'; knob.setAttribute('aria-label', 'Redal est marqu\u00e9 comme pay\u00e9'); st.innerHTML = '\u00c9ch\u00e9ance r\u00e9gl\u00e9e aujourd\u2019hui, sans d\u00e9bit r\u00e9el. <button type="button">Annuler</button>'; $('button', st).onclick = undo; };
    const undo = () => { done = false; bill.classList.remove('is-paid'); due.textContent = 'Dans 4 jours'; txt.textContent = 'Glisse pour payer'; txt.style.paddingLeft = ''; put(0, true); knob.setAttribute('aria-label', 'Marquer Redal comme pay\u00e9'); st.textContent = first; knob.focus(); };
    knob.addEventListener('pointerdown', e => { if (done) return; x0 = e.clientX; knob.setPointerCapture(e.pointerId); });
    knob.addEventListener('pointermove', e => { if (x0 !== null) put(Math.max(0, Math.min(max(), e.clientX - x0))); });
    const end = () => { if (x0 === null) return; x0 = null; if (x > max() * .82) pay(); else put(0, true); };
    knob.addEventListener('pointerup', end); knob.addEventListener('pointercancel', end);
    knob.addEventListener('click', e => { if (e.detail === 0 && !done) pay(); });
  })();

  /* ---- ticket ---- */
  (() => {
    const s = $('#scan'), button = $('button', s), section = $('.day-ticket'); let t, stepTimers = [];
    const steps = $$('.ticket-steps li', section), idle = button.innerHTML;
    const setStep = n => { section.dataset.scanStage = String(n); steps.forEach((step, i) => { if (i === n - 1) step.setAttribute('aria-current', 'step'); else step.removeAttribute('aria-current'); }); };
    button.addEventListener('click', () => {
      clearTimeout(t); stepTimers.forEach(clearTimeout); stepTimers = []; s.classList.remove('ok', 'go'); void s.offsetWidth; s.classList.add('go'); s.setAttribute('aria-busy', 'true'); setStep(1);
      button.disabled = true; button.setAttribute('aria-label', 'Lecture du ticket en cours'); button.textContent = 'Lecture en cours\u2026';
      if (!calm.matches) { stepTimers.push(setTimeout(() => setStep(2), 520), setTimeout(() => setStep(3), 1080)); } else setStep(3);
      t = setTimeout(() => { s.classList.add('ok'); s.setAttribute('aria-busy', 'false'); button.disabled = false; button.setAttribute('aria-label', 'Ticket lu. Relancer la lecture'); button.innerHTML = '&#10003; Ticket lu &#183; recommencer'; setStep(3); }, calm.matches ? 0 : 1550);
    });
    button.innerHTML = idle;
  })();

  /* Une seule réponse ouverte par bloc FAQ pour préserver la hauteur du panneau. */
  $$('.faq-list').forEach(list => {
    const items = $$('details', list);
    items.forEach(item => item.addEventListener('toggle', () => {
      if (!item.open) return;
      items.forEach(other => { if (other !== item) other.open = false; });
    }));
  });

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
  $$('.section-menu-list a').forEach(link => link.addEventListener('click', () => link.closest('.section-menu')?.removeAttribute('open')));
  const io = new IntersectionObserver(() => {
    const past = badge.getBoundingClientRect().bottom < 0, last = end.getBoundingClientRect().top < innerHeight;
    cta.classList.toggle('on', past && !last);
  }); [badge, end].forEach(e => io.observe(e));
  addEventListener('scroll', () => top.classList.toggle('on', scrollY > 8), { passive: true });

  /* ---- navigation plein écran et galerie horizontale à la molette ----
     Une impulsion = un écran. Dans la galerie, la molette passe d'abord
     d'un écran de l'app au suivant, puis reprend la navigation verticale. */
  (() => {
    const header = $('.top');
    const gallery = $('[data-horizontal-gallery]');
    const galleryPanel = gallery?.closest('.shelf-panel');
    const slides = gallery ? $$(':scope > li', gallery) : [];
    let locked = false;
    let unlockTimer;

    const getStops = () => {
      const headerHeight = header?.getBoundingClientRect().height || 0;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      const panels = $$('main > section, body > footer');
      const stops = [0];

      panels.forEach(panel => {
        const top = panel.getBoundingClientRect().top + scrollY - headerHeight;
        stops.push(Math.max(0, Math.min(maxScroll, Math.round(top))));
      });

      stops.push(maxScroll);
      return [...new Set(stops)].sort((a, b) => a - b);
    };

    const moveOnePanel = direction => {
      const stops = getStops();
      const current = scrollY;
      const tolerance = 32;
      let destination;

      if (direction > 0) {
        destination = stops.find(point => point > current + tolerance);
        if (destination === undefined) destination = stops[stops.length - 1];
      } else {
        destination = [...stops].reverse().find(point => point < current - tolerance);
        if (destination === undefined) destination = 0;
      }

      scrollTo({ top: destination, behavior: calm.matches ? 'auto' : 'smooth' });
    };

    const galleryIsCurrent = () => {
      if (!galleryPanel) return false;
      const rect = galleryPanel.getBoundingClientRect();
      const headerHeight = header?.getBoundingClientRect().height || 0;
      const readingLine = headerHeight + (innerHeight - headerHeight) * .5;
      return rect.top <= readingLine && rect.bottom > readingLine;
    };

    const moveGalleryScreen = direction => {
      if (!gallery || slides.length < 2 || !galleryIsCurrent()) return false;
      if (!gallery.clientWidth) return false;
      const galleryLeft = gallery.getBoundingClientRect().left;
      const current = slides.reduce((best, slide, index) => {
        const distance = Math.abs(slide.getBoundingClientRect().left - galleryLeft);
        return distance < best.distance ? { index, distance } : best;
      }, { index: 0, distance: Infinity }).index;
      const next = current + direction;
      if (next < 0 || next >= slides.length) return false;
      const offset = slides[next].getBoundingClientRect().left - galleryLeft;
      gallery.scrollTo({ left: gallery.scrollLeft + offset, behavior: calm.matches ? 'auto' : 'smooth' });
      return true;
    };

    gallery?.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      if (moveGalleryScreen(direction)) event.preventDefault();
    });

    document.addEventListener('wheel', event => {
      if (innerWidth <= 860) return; /* Le mobile et les tablettes gardent le défilement naturel. */
      if (event.ctrlKey || Math.abs(event.deltaY) < 5) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;

      /* Keep the theme popover independently scrollable on short screens. */
      const origin = event.target instanceof Element ? event.target : event.target?.parentElement;
      if (origin?.closest('#skin')) return;

      event.preventDefault();
      if (locked) return;
      locked = true;

      const direction = Math.sign(event.deltaY);
      if (!moveGalleryScreen(direction)) moveOnePanel(direction);

      clearTimeout(unlockTimer);
      unlockTimer = setTimeout(() => { locked = false; }, calm.matches ? 250 : 820);
    }, { passive: false });
  })();
})();
