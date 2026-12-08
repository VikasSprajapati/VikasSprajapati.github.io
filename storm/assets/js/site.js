/* Shared behaviour for every page. Each feature checks that its elements exist,
   so the same file works on the home page and on the case study pages. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- opened from disk (file://): make folder links open their index.html ---------- */
  if (location.protocol === 'file:') {
    $$('a[href]').forEach(function (a) {
      var href = a.getAttribute('href');
      if (/^([a-z]+:|#|\/\/)/i.test(href)) return;
      var i = href.indexOf('#'), path = i < 0 ? href : href.slice(0, i), hash = i < 0 ? '' : href.slice(i);
      if (path === '') return;
      if (path.slice(-1) === '/') a.setAttribute('href', path + 'index.html' + hash);
    });
  }

  /* ---------- theme (light / dark) and weather (palette) ---------- */
  var listeners = [];
  function onColours(fn) { listeners.push(fn); }
  function coloursChanged() {
    var bg = getComputedStyle(root).getPropertyValue('--ground').trim();
    $$('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', bg); m.removeAttribute('media'); });
    var cur = root.getAttribute('data-palette') || 'storm';
    $$('.pal-opt').forEach(function (o) { o.setAttribute('aria-checked', String(o.getAttribute('data-palette') === cur)); });
    listeners.forEach(function (fn) { fn(); });
  }
  function isDark() {
    var a = root.getAttribute('data-theme');
    if (a) return a === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function change(fn) {
    if (!reduce && document.startViewTransition) document.startViewTransition(function () { fn(); coloursChanged(); });
    else { fn(); coloursChanged(); }
  }
  var themeBtn = $('#themeBtn');
  function labelTheme() { if (themeBtn) themeBtn.setAttribute('aria-label', isDark() ? 'Switch to light' : 'Switch to dark'); }
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = isDark() ? 'light' : 'dark';
    change(function () { root.setAttribute('data-theme', next); try { localStorage.setItem('vp-theme', next); } catch (e) {} });
    labelTheme();
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { coloursChanged(); labelTheme(); });
  labelTheme();

  var palBtn = $('#paletteBtn'), palMenu = $('#palMenu');
  function closePal(focusBtn) {
    if (!palMenu || palMenu.hidden) return;
    palMenu.hidden = true; palBtn.setAttribute('aria-expanded', 'false');
    if (focusBtn) palBtn.focus();
  }
  if (palBtn && palMenu) {
    palBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = palMenu.hidden;
      palMenu.hidden = !open; palBtn.setAttribute('aria-expanded', String(open));
      if (open) { ($('.pal-opt[aria-checked="true"]', palMenu) || $('.pal-opt', palMenu)).focus(); }
    });
    $$('.pal-opt', palMenu).forEach(function (o, i, all) {
      o.addEventListener('click', function () {
        var p = o.getAttribute('data-palette');
        closePal(true);
        if (p === root.getAttribute('data-palette')) return;
        change(function () { root.setAttribute('data-palette', p); try { localStorage.setItem('vp-palette', p); } catch (e) {} });
      });
      o.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          all[(i + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus();
        }
      });
    });
    document.addEventListener('click', function (e) { if (!palMenu.hidden && !palMenu.contains(e.target)) closePal(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePal(true); });
  }
  coloursChanged();

  /* ---------- phone menu ---------- */
  var menu = $('#menu'), menuBtn = $('#menuBtn'), menuClose = $('#menuClose');
  function openMenu() {
    if (!menu) return;
    menu.hidden = false; menuBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    var first = $('nav a', menu); if (first) first.focus();
  }
  function closeMenu(focus) {
    if (!menu || menu.hidden) return;
    menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (focus) menuBtn.focus();
  }
  if (menu && menuBtn) {
    menuBtn.addEventListener('click', openMenu);
    if (menuClose) menuClose.addEventListener('click', function () { closeMenu(true); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { closeMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(true); });
  }

  /* ---------- local time in India ---------- */
  var clocks = $$('.clock');
  if (clocks.length && window.Intl) {
    var fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
    var tick = function () { var t = fmt.format(new Date()) + ' IST'; clocks.forEach(function (c) { c.textContent = t; }); };
    tick(); setInterval(tick, 20000);
  }

  /* ---------- active section in the rail and the dock ---------- */
  var navMap = {};
  $$('.rail-nav a, .dock a').forEach(function (a) {
    var href = a.getAttribute('href') || '';
    if (href.charAt(0) === '#') { var id = href.slice(1); (navMap[id] = navMap[id] || []).push(a); }
  });
  function setActive(id) {
    Object.keys(navMap).forEach(function (k) { navMap[k].forEach(function (a) { a.classList.toggle('active', k === id); }); });
  }
  if ('IntersectionObserver' in window && Object.keys(navMap).length) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(navMap).forEach(function (id) { var s = document.getElementById(id); if (s) secObs.observe(s); });
    var hero = document.getElementById('hero');
    if (hero) new IntersectionObserver(function (en) { if (en[0].isIntersecting && en[0].intersectionRatio > .5) setActive(''); }, { threshold: [0, .5, 1] }).observe(hero);
  } else if (document.body.classList.contains('case-page')) setActive('work');
  if (document.body.classList.contains('case-page')) setActive('work');

  /* ---------- the two doors: "talk to me" links pre-select the topic ---------- */
  $$('[data-topic]').forEach(function (a) {
    a.addEventListener('click', function () {
      var sel = $('.cform select[name="topic"]'); if (!sel) return;
      var want = a.getAttribute('data-topic');
      Array.prototype.forEach.call(sel.options, function (o) { if (o.text === want) sel.value = o.value || o.text; });
    });
  });

  /* ---------- stores: desktop / phone view ---------- */
  var grid = $('#storeGrid');
  $$('.seg button').forEach(function (b, i, all) {
    b.addEventListener('click', function () {
      all.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      if (grid) grid.setAttribute('data-view', b.getAttribute('data-view'));
    });
  });

  /* ---------- long lists: "show all" ---------- */
  $$('.more-btn').forEach(function (btn) {
    var g = document.getElementById(btn.getAttribute('data-more'));
    if (!g) return;
    btn.addEventListener('click', function () { g.classList.remove('collapsed'); btn.parentElement.hidden = true; });
  });

  /* ---------- project filters ---------- */
  var filters = $$('.filter'), rows = $$('#projectGrid > li');
  filters.forEach(function (f) {
    f.addEventListener('click', function () {
      var cat = f.getAttribute('data-filter');
      filters.forEach(function (x) { x.setAttribute('aria-pressed', String(x === f)); });
      var pg = $('#projectGrid');
      if (pg && cat !== 'all') { pg.classList.remove('collapsed'); var mb = $('[data-more="projectGrid"]'); if (mb) mb.parentElement.hidden = true; }
      rows.forEach(function (r) {
        var show = cat === 'all' || (' ' + r.getAttribute('data-cat') + ' ').indexOf(' ' + cat + ' ') !== -1;
        r.classList.toggle('hide', !show);
      });
    });
  });

  /* ---------- headings that settle: letters arrive like weather ---------- */
  var settles = $$('.settle');
  var FRAY = 'SHOPIFYGOOGLEADSMETAGA4CLARITYEBAYWALMARTERPCLAUDE';
  function fray(h, i) {
    if (i % 3 === 2) return;                                   // every third heading settles clean
    var last = h.querySelector('.wd:last-child') || h, f = document.createElement('span');
    var fs = parseFloat(getComputedStyle(h).fontSize) || 60, unit = Math.min(fs * .24, 17);
    var n = 3 + Math.floor(Math.random() * 4), rise = 4 + Math.random() * 10;
    f.className = 'fray'; f.setAttribute('aria-hidden', 'true');
    f.style.width = (unit * (n * .9 + 1)) + 'px';
    for (var k = 0; k < n; k++) {
      var g = document.createElement('i');
      g.textContent = FRAY.charAt(Math.floor(Math.random() * FRAY.length));
      g.style.left = (k * unit * .9 + Math.random() * unit * .3).toFixed(1) + 'px';
      g.style.top = (55 - k * rise + Math.random() * 14).toFixed(1) + '%';
      g.style.fontSize = (unit * (1 - k * .12)).toFixed(1) + 'px';
      g.style.opacity = (1 - k * .14).toFixed(2);
      g.style.transform = 'rotate(' + Math.round(Math.random() * 50 - 25) + 'deg)';
      f.appendChild(g);
    }
    last.appendChild(f);
  }
  if (settles.length && reduce) settles.forEach(function (h) {
    var t = h.textContent.replace(/\s+/g, ' ').trim(), words = t.split(' '), lastW = words.pop();
    h.setAttribute('aria-label', t);
    h.innerHTML = ''; var wrap = document.createElement('span'); wrap.setAttribute('aria-hidden', 'true');
    wrap.textContent = words.length ? words.join(' ') + ' ' : '';
    var w = document.createElement('span'); w.className = 'wd'; w.textContent = lastW; wrap.appendChild(w);
    h.appendChild(wrap); fray(h, settles.indexOf(h));
  });
  if (settles.length && !reduce && 'IntersectionObserver' in window) {
    settles.forEach(function (h) {
      var text = h.textContent.replace(/\s+/g, ' ').trim();
      h.setAttribute('aria-label', text);
      var wrap = document.createElement('span'); wrap.setAttribute('aria-hidden', 'true');
      var n = 0;
      text.split(' ').forEach(function (word, wi) {
        if (wi) wrap.appendChild(document.createTextNode(' '));
        var w = document.createElement('span'); w.className = 'wd';
        Array.prototype.forEach.call(word, function (c) {
          var s = document.createElement('span'); s.className = 'ch'; s.textContent = c;
          s.style.setProperty('--dx', (Math.random() * 1.1 - .25).toFixed(2) + 'em');
          s.style.setProperty('--dy', (Math.random() * .8 - .5).toFixed(2) + 'em');
          s.style.setProperty('--dr', (Math.random() * 24 - 12).toFixed(0) + 'deg');
          s.style.setProperty('--d', (n * 16 + Math.random() * 140).toFixed(0) + 'ms');
          n++; w.appendChild(s);
        });
        wrap.appendChild(w);
      });
      h.textContent = ''; h.appendChild(wrap);
      fray(h, settles.indexOf(h));
      h.classList.add('pre');
    });
    var setObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var h = en.target; setObs.unobserve(h);
        requestAnimationFrame(function () { h.classList.add('go'); h.classList.remove('pre'); });
      });
    }, { threshold: .35 });
    settles.forEach(function (h) { setObs.observe(h); });
  }

  /* ---------- the storm: source names blow in and condense into the headline ---------- */
  var canvas = $('#storm'), headline = $('.storm-h');
  if (canvas && headline && canvas.getContext) storm(canvas, headline);

  function storm(cv, h1) {
    var field = cv.parentElement, ctx = cv.getContext('2d');
    var W = 0, H = 0, dpr = 1, running = false, visible = true, raf = 0;
    var words = $$('#sources .cloud li').map(function (li) { return (li.firstChild && li.firstChild.textContent || '').trim().toUpperCase(); }).filter(Boolean);
    if (!words.length) words = ['SHOPIFY', 'GOOGLE ADS', 'META', 'GA4', 'CLARITY', 'EBAY', 'WALMART', 'ERP', 'CLAUDE'];
    var stream = words.join(' / ').replace(/\s+/g, '');
    var si = 0; function nextChar() { var c = stream.charAt(si++ % stream.length); return c === '/' ? nextChar() : c; }
    var col = {};
    function readColours() {
      var cs = getComputedStyle(root);
      col.ink = cs.getPropertyValue('--ink').trim(); col.rain = cs.getPropertyValue('--rain').trim(); col.flash = cs.getPropertyValue('--flash').trim();
    }
    readColours(); onColours(readColours);
    var small = Math.min(innerWidth, innerHeight) < 700;
    var FONT = 'Archivo', STRETCH = 'extra-condensed';
    var mouse = { x: -9999, y: -9999 };
    var sink = { x: 0, y: 0, w: 0, h: 0 }, sinks = [];   // the words the stream frays into
    var targets = [], parts = [], ambient = [], seeded = false, phase = reduce ? 'still' : 'form', t0 = 0;

    function size() {
      var r = field.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sinks = $$('.w', h1).slice(1).map(function (el) {
        var rg = document.createRange(); rg.selectNodeContents(el);
        var f = rg.getBoundingClientRect();   // the word's own box, not the full-width line
        return { x: f.left - r.left, y: f.top - r.top, w: f.width, h: f.height };
      });
      sink = sinks[sinks.length - 1];
      if (sinks[0].x + sinks[0].w > W * .78) sinks = [sink];   // no room beside SYSTEMS on narrow screens
    }

    function setFont(c, px, weight) {
      c.font = STRETCH + ' ' + weight + ' ' + px + 'px ' + FONT;
      if ('fontStretch' in c) c.fontStretch = STRETCH;
    }

    /* sample the headline's ink so the letters can land exactly where the words are drawn */
    function sampleTargets() {
      var out = [], fr = field.getBoundingClientRect();
      var cs = getComputedStyle(h1), fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || fs * .84;
      var step = Math.max(5, Math.round(fs / (small ? 11 : 15)));
      var off = document.createElement('canvas'), oc = off.getContext('2d', { willReadFrequently: true });
      $$('.w', h1).forEach(function (span) {
        var r = span.getBoundingClientRect(), text = span.textContent.toUpperCase();
        var w = Math.ceil(r.width + fs * .2), h = Math.ceil(fs * 1.3);
        off.width = w; off.height = h;
        setFont(oc, fs, 900);
        var m = oc.measureText(text);
        var asc = m.fontBoundingBoxAscent || fs * .9, desc = m.fontBoundingBoxDescent || fs * .22;
        var base = (lh - (asc + desc)) / 2 + asc;                 // baseline inside the line box
        oc.clearRect(0, 0, w, h); oc.fillStyle = '#000'; oc.textBaseline = 'alphabetic';
        setFont(oc, fs, 900);
        oc.fillText(text, 0, asc);
        var data = oc.getImageData(0, 0, w, h).data;
        var isFlash = span.classList.contains('flash');
        for (var y = 0; y < h; y += step) for (var x = 0; x < w; x += step) {
          var jx = Math.min(w - 1, x + (step >> 1)), jy = Math.min(h - 1, y + (step >> 1));
          if (data[(jy * w + jx) * 4 + 3] > 140) out.push({ x: r.left - fr.left + jx, y: r.top - fr.top + base - asc + jy, f: isFlash });
        }
      });
      return { pts: out, step: step };
    }

    function ease(t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }

    function startForm() {
      var s = sampleTargets(); targets = s.pts;
      if (targets.length < 40) { phase = 'ambient'; h1.classList.remove('forming'); return; }
      var gs = s.step * 1.25, j = s.step * .35;
      parts = targets.map(function (p) {
        var sx = W * (.6 + Math.random() * .45), sy = -40 + Math.random() * H * .45;
        var tx = p.x + (Math.random() - .5) * j, ty = p.y + (Math.random() - .5) * j;
        return { tx: tx, ty: ty, sx: sx, sy: sy,
                 cx: (sx + tx) / 2 + W * .1, cy: Math.min(sy, ty) - H * (.1 + Math.random() * .25),
                 d: 150 + (1 - p.x / W) * 300 + Math.random() * 650, dur: 1200 + Math.random() * 900,
                 c: stream.charAt(Math.floor(Math.random() * stream.length)).replace('/', 'A'), s: gs * (.75 + Math.random() * .5), f: p.f, r: (Math.random() - .5) * 1.6 };
      });
      h1.classList.add('forming');
      t0 = performance.now();
    }

    /* the ambient stream: letters blow in from the top right and gather, densest at the right
       edges of SYSTEMS and MEET., as if those words were fraying into weather. They never land
       on the display letters themselves. */
    function path(u, p) {
      var k = sinks[p.k % sinks.length];
      var ex = k.x + k.w + p.gap, ey = k.y + k.h * (.18 + .64 * p.vh);
      var p0x = W * .98, p0y = H * .02, p1x = Math.max(ex + 60, W * .8), p1y = ey + H * .04, v = 1 - u;
      var x = v * v * p0x + 2 * v * u * p1x + u * u * ex, y = v * v * p0y + 2 * v * u * p1y + u * u * ey;
      var tx = 2 * v * (p1x - p0x) + 2 * u * (ex - p1x), ty = 2 * v * (p1y - p0y) + 2 * u * (ey - p1y), tl = Math.sqrt(tx * tx + ty * ty) || 1;
      return { x: x, y: y, nx: -ty / tl, ny: tx / tl };
    }
    function spawn(anywhere) {
      var k = Math.random();
      return { u: anywhere ? Math.random() : -Math.random() * .6, sp: .0012 + Math.random() * .0012,
               k: Math.random() < .55 ? 1 : 0, gap: 1 + Math.pow(Math.random(), 2.4) * 120, vh: Math.random(),
               off: (Math.random() + Math.random() + Math.random() - 1.5) / 1.5, wob: Math.random() * 6.28,
               wx: 0, wy: 0, x: -999, y: -999, a: 0, c: nextChar(),
               s: 8 + Math.random() * (small ? 8 : 12), col: k < .14 ? 'flash' : k < .42 ? 'ink' : 'rain', r: (Math.random() - .5) * .9 };
    }

    function stepAmbient(p, dt) {
      p.u += p.sp * dt * (1.2 - .85 * Math.max(0, p.u));      // slow down near the word, so letters gather there
      if (p.u < 0) return true;
      var u = Math.min(p.u, 1), q = path(u, p), spread = Math.min(W, 900) * .2 * Math.pow(1 - u, 1.4);
      p.wob += .02 * dt;
      var o = p.off * spread + Math.sin(p.wob) * 4 * (1 - u * .7);
      var x = q.x + q.nx * o, y = q.y + q.ny * o;
      // the pointer is wind: push letters away, then let them drift back into the stream
      var mx = x + p.wx - mouse.x, my = y + p.wy - mouse.y, md = mx * mx + my * my;
      if (md < 26000) { var m = Math.sqrt(md) || 1, f = (1 - m / 161) * 7 * dt; p.wx += (mx / m) * f; p.wy += (my / m) * f; }
      p.wx *= Math.pow(.95, dt); p.wy *= Math.pow(.95, dt);
      p.x = x + p.wx; p.y = y + p.wy;
      p.a = u > .96 ? Math.max(0, (1 - u) / .04) : Math.min(Math.min(1, .15 + u * 1.4), p.a + .03 * dt);
      if (u > .75 && p.col === 'rain' && p.k === 1) p.col = 'flash';
      return p.u < 1;
    }

    function draw(p, x, y, alpha, fill, size, rot) {
      if (alpha <= 0) return;
      ctx.globalAlpha = alpha; ctx.fillStyle = fill;
      setFont(ctx, size, 800);
      if (rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillText(p.c, 0, 0); ctx.restore(); }
      else ctx.fillText(p.c, x, y);
    }

    var last = 0;
    function frame(now) {
      raf = 0;
      if (!running) return;
      var dt = Math.min(3, (now - (last || now)) / 16.7); last = now;
      ctx.clearRect(0, 0, W, H);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (phase === 'form') {
        var el = now - t0, done = true;
        for (var i = 0; i < parts.length; i++) {
          var p = parts[i], t = Math.max(0, Math.min(1, (el - p.d) / p.dur));
          if (t < 1) done = false;
          var e = ease(t), u = 1 - e;
          var x = u * u * p.sx + 2 * u * e * p.cx + e * e * p.tx, y = u * u * p.sy + 2 * u * e * p.cy + e * e * p.ty;
          var a = el < p.d ? 0 : Math.min(1, (el - p.d) / 250);
          draw(p, x, y, a, p.f ? col.flash : (e > .9 ? col.ink : col.rain), p.s * (1.25 - .25 * e), p.r * u);
        }
        if (done) { phase = 'settle'; t0 = now; h1.classList.add('formed'); h1.classList.remove('forming'); }
      } else if (phase === 'settle') {
        var k = Math.min(1, (now - t0) / 700);
        for (var j = 0; j < parts.length; j++) { var q = parts[j]; draw(q, q.tx + (Math.random() - .5) * k * 3, q.ty, 1 - k, q.f ? col.flash : col.ink, q.s, 0); }
        if (k >= 1) { phase = 'ambient'; parts = []; }
      }
      if (phase === 'ambient' || phase === 'settle') {
        var want = small ? 80 : 280;
        if (!seeded) { seeded = true; while (ambient.length < want) { var sp0 = spawn(true); sp0.u = Math.pow(sp0.u, .45) * .95; ambient.push(sp0); } }
        while (ambient.length < want) ambient.push(spawn(false));
        ambient = ambient.filter(function (p) {
          var alive = stepAmbient(p, dt);
          if (alive) draw(p, p.x, p.y, p.a * (p.col === 'ink' ? .55 : .8), col[p.col], p.s, p.r);
          return alive;
        });
      }
      ctx.globalAlpha = 1;
      schedule();
    }
    function schedule() { if (running && visible && !raf) raf = requestAnimationFrame(frame); }

    function still() {
      // reduced motion: one settled frame of drifting letters, no animation
      ctx.clearRect(0, 0, W, H); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var n = small ? 70 : 220;
      for (var i = 0; i < n; i++) {
        var p = spawn(true); p.u = .95 - Math.pow(Math.random(), 2.2) * .88; p.a = 1;   // weighted toward the word edge, like the settled stream
        stepAmbient(p, 0);
        draw(p, p.x, p.y, Math.min(1, .15 + p.u * 1.1), col[p.col], p.s, p.r);
      }
      ctx.globalAlpha = 1;
    }

    function begin() {
      size();
      if (phase === 'still') { still(); onColours(still); return; }
      startForm();
      running = true; schedule();
      field.addEventListener('pointermove', function (e) { var r = field.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
      field.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; schedule(); }).observe(field);
      document.addEventListener('visibilitychange', function () { visible = !document.hidden; last = 0; schedule(); });
      var rt; window.addEventListener('resize', function () {
        clearTimeout(rt); rt = setTimeout(function () {
          size();
          if (phase === 'form' || phase === 'settle') { phase = 'ambient'; parts = []; h1.classList.add('formed'); h1.classList.remove('forming'); }
        }, 150);
      });
    }
    var fontReady = document.fonts && document.fonts.load ? document.fonts.load('900 100px "Archivo"') : Promise.resolve();
    var timeout = new Promise(function (r) { setTimeout(r, 1500); });
    Promise.race([fontReady, timeout]).then(function () { requestAnimationFrame(begin); }, function () { requestAnimationFrame(begin); });
  }

  /* ---------- lightbox: click a screenshot to see it full size ---------- */
  var zoomables = $$('img[data-zoom]');
  if (zoomables.length) {
    var lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Screenshot');
    lb.innerHTML = '<button class="tool lightbox-close" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><p class="lightbox-cap"></p>';
    document.body.appendChild(lb);
    var lbImg = document.createElement('img'), lbCap = $('.lightbox-cap', lb), lastFocus = null;
    var close = function () { lb.classList.remove('open'); document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); };
    zoomables.forEach(function (img) {
      img.setAttribute('tabindex', '0'); img.setAttribute('role', 'button');
      var open = function () {
        lastFocus = img;
        if (!lbImg.parentNode) lb.insertBefore(lbImg, lbCap);
        lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
        lbCap.textContent = img.getAttribute('data-zoom') || img.alt;
        lb.classList.add('open'); document.body.style.overflow = 'hidden';
        $('.lightbox-close', lb).focus();
      };
      img.addEventListener('click', open);
      img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.closest('.lightbox-close')) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb.classList.contains('open')) close(); });
  }

  /* ---------- contact form ----------
     Sends in the background through Web3Forms and shows the result in place.
     If sending fails, the visitor gets a ready-filled email instead of a dead end. */
  var OWNER = 'vikasprajapati.dev@gmail.com';
  $$('form.cform').forEach(function (form) {
    var status = $('.cform-status', form), btn = $('button[type="submit"]', form);
    var say = function (msg, kind) { status.textContent = msg; status.className = 'cform-status' + (kind ? ' ' + kind : ''); };
    var fallback = function (data, reason) {
      var body = (data.message || '') + '\n\n— ' + (data.name || '') + (data.company ? ', ' + data.company : '') + '\n' + (data.email || '');
      var href = 'mailto:' + OWNER + '?subject=' + encodeURIComponent(data._subject || 'Message from your portfolio') + '&body=' + encodeURIComponent(body);
      status.className = 'cform-status err';
      status.textContent = (reason || "The form couldn't send right now.") + ' Your message is still here.';
      var a = document.createElement('a');
      a.href = href; a.className = 'btn line'; a.textContent = 'Send it from my email app instead';
      status.appendChild(document.createElement('br')); status.appendChild(a);
    };
    form.addEventListener('submit', function (e) {
      if (!window.fetch || !window.FormData) return;
      e.preventDefault();
      if (form.elements._honey && form.elements._honey.value) return;
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = typeof v === 'string' ? v.trim() : v; });
      data._subject = 'Portfolio: ' + (data.topic || 'Message') + ' from ' + (data.name || 'someone');
      var key = form.getAttribute('data-web3forms-key');
      var payload = { access_key: key, subject: data._subject, from_name: 'Portfolio contact form', replyto: data.email,
                      name: data.name, email: data.email, company: data.company, topic: data.topic, message: data.message, botcheck: '' };
      btn.disabled = true; say('Sending…');
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; btn.disabled = false; fallback(data, 'Sending is taking too long.'); } }, 15000);
      fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload) })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (j) {
          if (done) return; done = true; clearTimeout(timer);
          if (j.success === true || String(j.success) === 'true') { form.reset(); form.classList.add('sent'); say(''); }
          else fallback(data, j.message ? j.message + '.' : null);
        })
        .catch(function () { if (done) return; done = true; clearTimeout(timer); fallback(data); })
        .then(function () { btn.disabled = false; });
    });
  });

  /* ---------- copy email ---------- */
  var toast = $('#toast'), toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg; toast.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }
  var copyBtn = $('#copyEmail');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    var email = copyBtn.getAttribute('data-email');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).then(function () { showToast('Email address copied'); }, function () { location.href = 'mailto:' + email; });
    } else { location.href = 'mailto:' + email; }
  });

  var year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
