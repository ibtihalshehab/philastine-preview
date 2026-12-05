/* Philastine Relief Fund — interactions (no dependencies) */
(() => {
  const d = document, root = d.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isAr = root.lang === 'ar';
  const $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];

  // header
  const hdr = $('[data-hdr]');
  const solid = () => hdr && hdr.classList.toggle('solid', scrollY > 30);
  solid(); addEventListener('scroll', solid, { passive: true });

  // mobile menu
  const burger = $('[data-burger]'), nav = $('[data-nav]');
  burger?.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    nav.classList.toggle('open', open); hdr.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open); d.body.classList.toggle('lock', open);
  });
  nav?.addEventListener('click', (e) => { if (e.target.closest('a') && nav.classList.contains('open')) burger.click(); });

  // counters
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const count = (el) => {
    const end = +el.dataset.count; if (reduce || !end) { el.textContent = fmt(end); return; }
    const t0 = performance.now(), dur = 1800;
    const step = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = fmt(end * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(step); };
    el.textContent = '0'; requestAnimationFrame(step);
  };

  // reveal + counters + chart
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target; el.classList.add('in'); io.unobserve(el);
    $$('[data-count]', el).forEach(count); if (el.matches('[data-count]')) count(el);
  }), { threshold: 0.18, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal, .chart, .badge-float, .steps').forEach((el) => io.observe(el));


  // scroll progress
  const prog = $('[data-progress]');
  if (prog) { const up = () => { const h = root.scrollHeight - innerHeight; prog.style.setProperty('--p', h > 0 ? scrollY / h : 0); }; up(); addEventListener('scroll', up, { passive: true }); addEventListener('resize', up); }

  // rails (horizontal galleries)
  $$('[data-rail]').forEach((rail) => {
    const box = rail.closest('section') || d;
    const go = (dir) => { const card = rail.firstElementChild; const w = card ? card.getBoundingClientRect().width + 20 : 320; rail.scrollBy({ left: dir * w * (isAr ? -1 : 1), behavior: reduce ? 'auto' : 'smooth' }); };
    $('[data-rail-prev]', box)?.addEventListener('click', () => go(-1));
    $('[data-rail-next]', box)?.addEventListener('click', () => go(1));
  });

  // reels: silent preview on hover (desktop only)
  if (!reduce && matchMedia('(hover: hover)').matches) {
    $$('[data-preview]').forEach((b) => {
      let v;
      b.addEventListener('mouseenter', () => {
        if (!v) { v = d.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.src = b.dataset.preview; b.prepend(v); }
        v.play().then(() => b.classList.add('playing')).catch(() => {});
      });
      b.addEventListener('mouseleave', () => { if (v) { v.pause(); b.classList.toggle('playing', false); } });
    });
  }

  // background hero video: pause when off-screen, respect reduced motion
  $$('video[data-hero-video]').forEach((v) => {
    if (reduce) { v.autoplay = false; v.pause(); return; }
    new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause())).observe(v);
  });

  // donation calculator
  $$('[data-calc]').forEach((c) => {
    const price = +c.dataset.price, r = $('[data-calc-r]', c);
    const upd = (v) => {
      r.value = v; $('[data-calc-n]', c).textContent = v; $('[data-calc-n2]', c).textContent = v;
      $('[data-calc-usd]', c).textContent = '$' + fmt(v * price);
      $$('[data-calc-p]', c).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.calcP === +v));
      r.style.setProperty('--p', ((v - r.min) / (r.max - r.min)) * 100 + '%');
    };
    r.addEventListener('input', () => upd(r.value));
    $$('[data-calc-p]', c).forEach((b) => b.addEventListener('click', () => upd(b.dataset.calcP)));
    upd(r.value);
  });

  // filterable + paged lists (news, videos): show a page, then "show more"
  $$('[data-paged]').forEach((list) => {
    const box = list.closest('section') || d;
    const base = +list.dataset.paged || 9;
    const cols = () => Math.max(1, getComputedStyle(list).gridTemplateColumns.split(' ').filter(Boolean).length);
    const fit = () => { const c = cols(); return Math.ceil(base / c) * c; }; // always whole rows
    let step = fit();
    const items = [...list.children];
    const btn = $('[data-more]', box), fl = $('[data-filters]', box);
    let f = 'all', n = step;
    addEventListener('resize', () => { const st = fit(); if (st !== step) { n = Math.max(st, Math.ceil(n / st) * st); step = st; render(); } });
    const render = () => {
      const m = items.filter((c) => f === 'all' || c.dataset.cat === f);
      items.forEach((c) => { c.hidden = true; });
      m.forEach((c, i) => { c.hidden = i >= n; if (!c.hidden) c.classList.add('in'); });
      if (btn) { btn.hidden = m.length <= n; $('span', btn).textContent = `${isAr ? 'عرض المزيد' : 'Show more'} (${Math.min(n, m.length)} / ${m.length})`; }
    };
    fl?.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', fl).forEach((x) => x.setAttribute('aria-pressed', x === b));
      f = b.dataset.f; step = fit(); n = step; render();
    });
    btn?.addEventListener('click', () => { step = fit(); n += step; render(); });
    render();
  });

  // thumbnails: mark loaded so the shimmer stops and the image fades in
  $$('.vtile-media img').forEach((im) => { const ok = () => im.parentElement.classList.add('ok'); if (im.complete && im.naturalWidth) ok(); else { im.addEventListener('load', ok); im.addEventListener('error', ok); } });

  // video library: category tabs + numbered pages
  $$('[data-vlib]').forEach((box) => {
    const grid = $('[data-vgrid]', box), pager = $('[data-vpager]', box), tabs = $$('[data-vtab]', box);
    const items = [...grid.children];
    let cat = 'all', page = 0;
    const per = () => { const c = parseInt(getComputedStyle(grid).getPropertyValue('--cols')) || 3; return c === 1 ? 8 : c * 3; };
    const arrow = (dir) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${dir > 0 ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'}"/></svg>`;
    const render = (scroll) => {
      const m = items.filter((c) => cat === 'all' || c.dataset.cat === cat);
      const n = per(), pages = Math.ceil(m.length / n);
      page = Math.min(page, pages - 1);
      items.forEach((c) => { c.hidden = true; });
      m.slice(page * n, page * n + n).forEach((c) => { c.hidden = false; });
      // RTL: "next" points left
      const nextDir = isAr ? -1 : 1;
      pager.innerHTML = pages < 2 ? '' : `<button type="button" data-p="${page - 1}" ${page ? '' : 'disabled'} aria-label="${isAr ? 'السابق' : 'Previous'}">${arrow(-nextDir)}</button>` +
        Array.from({ length: pages }, (_, i) => `<button type="button" data-p="${i}"${i === page ? ' aria-current="page"' : ''}>${i + 1}</button>`).join('') +
        `<button type="button" data-p="${page + 1}" ${page < pages - 1 ? '' : 'disabled'} aria-label="${isAr ? 'التالي' : 'Next'}">${arrow(nextDir)}</button>`;
      if (scroll) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    tabs.forEach((b) => b.addEventListener('click', () => { tabs.forEach((x) => x.setAttribute('aria-selected', x === b)); cat = b.dataset.vtab; page = 0; render(); }));
    pager.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b || b.disabled) return; page = +b.dataset.p; render(true); });
    let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; render(); } });
    render();
  });

  // copy link
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); const el = b.querySelector('span') || b; const t = el.textContent; el.textContent = isAr ? 'تم النسخ ✓' : 'Copied ✓'; b.classList.add('done'); setTimeout(() => { el.textContent = t; b.classList.remove('done'); }, 1800); } catch {}
  }));

  // lightbox (images + video)
  const lb = $('[data-lb]'), stage = $('[data-lb-stage]');
  let items = [], idx = 0, lastFocus;
  const show = () => { const a = items[idx]; stage.innerHTML = `<img src="${a.href}" alt="${a.querySelector('img')?.alt || ''}">`; };
  const open = () => { lastFocus = d.activeElement; lb.hidden = false; d.body.classList.add('lock'); $('[data-lb-close]').focus(); };
  const close = () => { lb.hidden = true; lb.classList.remove('vid'); stage.innerHTML = ''; d.body.classList.remove('lock'); lastFocus?.focus(); };
  const move = (n) => { idx = (idx + n + items.length) % items.length; show(); };
  d.addEventListener('click', (e) => {
    const a = e.target.closest('[data-lb-item]');
    if (a) { e.preventDefault(); items = $$('[data-lb-item]', a.closest('[data-gallery]')); idx = items.indexOf(a); show(); open(); return; }
    const v = e.target.closest('[data-video]');
    if (v) {
      lb.classList.add('vid');
      stage.innerHTML = `<video src="${v.dataset.video}"${v.dataset.poster ? ` poster="${v.dataset.poster}"` : ''} controls autoplay playsinline preload="metadata"></video><span class="lb-spin" aria-hidden="true"></span><p>${v.dataset.title || ''}</p>`;
      const vid = $('video', stage), sp = $('.lb-spin', stage);
      const on = () => { sp.hidden = false; }, off = () => { sp.hidden = true; };
      ['waiting', 'seeking', 'loadstart'].forEach((e) => vid.addEventListener(e, on));
      ['playing', 'canplay', 'pause', 'error'].forEach((e) => vid.addEventListener(e, off));
      // low-res clips: never blow them up past 1.5× their real size (that is what makes them look blurry)
      vid.addEventListener('loadedmetadata', () => { if (vid.videoWidth) vid.style.maxWidth = `min(${Math.round(vid.videoWidth * 1.5)}px, 100%)`; vid.style.minWidth = '0'; });
      open();
    }
  });
  $('[data-lb-close]')?.addEventListener('click', close);
  $('[data-lb-prev]')?.addEventListener('click', () => move(isAr ? 1 : -1));
  $('[data-lb-next]')?.addEventListener('click', () => move(isAr ? -1 : 1));
  lb?.addEventListener('click', (e) => { if (e.target === lb) close(); });
  d.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (!lb.classList.contains('vid')) { if (e.key === 'ArrowLeft') move(isAr ? 1 : -1); if (e.key === 'ArrowRight') move(isAr ? -1 : 1); }
  });

  // hero headline: rotating phrase inside a flag-like pill
  $$('.rot[data-words]').forEach(rot => {
    const first = $('.rot-w', rot);
    const words = [first.textContent, ...rot.dataset.words.split('|')];
    const els = [first, ...words.slice(1).map(w => {
      const s = d.createElement('span'); s.className = 'rot-w'; s.textContent = w; s.setAttribute('aria-hidden', 'true'); rot.appendChild(s); return s;
    })];
    let i = 0;
    first.classList.add('is-on');
    const fit = () => {
      const cs = getComputedStyle(rot);
      rot.style.width = (els[i].offsetWidth + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) + 'px';
    };
    const start = () => { fit(); rot.classList.add('ready'); };
    (d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve()).then(start);
    addEventListener('resize', fit);
    if (reduce) return;
    setInterval(() => {
      if (d.hidden) return;
      const cur = els[i]; i = (i + 1) % els.length;
      cur.classList.replace('is-on', 'is-out');
      els[i].classList.remove('is-out'); els[i].classList.add('is-on');
      fit();
      setTimeout(() => cur.classList.remove('is-out'), 800);
    }, 3400);
  });

  // photo story viewer: crossfade + slow zoom, captions linked to their posts, autoplay with progress
  $$('[data-show]').forEach(show => {
    const slides = $$('.show-slide', show), caps = $$('.show-cap', show), ths = $$('.show-th', show), n = $('[data-show-n]', show);
    const DUR = 6000; let i = 0, timer = null;
    const go = (k) => {
      i = (k + slides.length) % slides.length;
      [slides, caps, ths].forEach(list => list.forEach((el, j) => el.classList.toggle('on', j === i)));
      ths.forEach((t, j) => t.classList.toggle('done', j < i));
      caps.forEach((c, j) => { c.tabIndex = j === i ? 0 : -1; c.setAttribute('aria-hidden', j === i ? 'false' : 'true'); });
      n.textContent = String(i + 1).padStart(2, '0');
      restart();
    };
    const restart = () => {
      clearTimeout(timer);
      show.style.setProperty('--dur', DUR + 'ms');
      ths.forEach(t => t.classList.remove('run')); void show.offsetWidth; ths[i].classList.add('run');
      if (!reduce && !show.classList.contains('paused')) timer = setTimeout(() => go(i + 1), DUR);
    };
    ths.forEach((t, j) => t.addEventListener('click', () => go(j)));
    $('[data-show-prev]', show).addEventListener('click', () => go(i - 1));
    $('[data-show-next]', show).addEventListener('click', () => go(i + 1));
    const pause = (v) => { show.classList.toggle('paused', v); v ? clearTimeout(timer) : restart(); };
    let x0 = null;
    $('.show-stage', show).addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    $('.show-stage', show).addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) go(i + ((dx < 0) !== isAr ? 1 : -1)); });
    new IntersectionObserver(([e]) => { if (e.isIntersecting) restart(); else clearTimeout(timer); }, { threshold: .3 }).observe(show);
  });

  // programs: sticky media follows the item being read; inline videos on mobile play when visible
  $$('[data-prog]').forEach(prog => {
    const items = $$('.prog-item', prog), ms = $$('.prog-m', prog), wide = matchMedia('(min-width: 901px)');
    let cur = -1;
    const set = (i) => {
      if (i === cur) return; cur = i;
      items.forEach((it, j) => it.classList.toggle('on', j === i));
      ms.forEach((m, j) => { m.classList.toggle('on', j === i); const v = $('video', m); if (!v) return; if (j === i && wide.matches && !reduce) v.play().catch(() => {}); else v.pause(); });
    };
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) set(items.indexOf(e.target)); }), { rootMargin: '-45% 0px -45% 0px' });
    items.forEach(it => io.observe(it));
    const vio = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting && !reduce) v.play().catch(() => {}); else v.pause(); }), { threshold: .35 });
    $$('.prog-inline video', prog).forEach(v => vio.observe(v));
    // pause the pinned video when the whole section is off-screen
    new IntersectionObserver(([e]) => { const m = ms[cur]; const v = m && $('video', m); if (!v) return; e.isIntersecting && wide.matches && !reduce ? v.play().catch(() => {}) : v.pause(); }).observe(prog);
  });
})();
