/* Portofolio Muhammad Rayyan Nafis – main.js
   Bagian: tema hitam/putih · bintang 3D · animasi scroll · tetesan liquid (drag)
           pindah halaman · tab · game · suara tombol · link */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = matchMedia('(pointer: coarse)').matches;
  // Mode ringan untuk HP / perangkat kecil supaya tidak lag
  var lite = coarse || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  if (lite) root.classList.add('lite');

  // diisi oleh bagian suara di bawah
  var SFX = { down: function () {}, up: function () {}, toast: function () {} };

  var mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  var warp = 0;
  var cur = null;
  addEventListener('pointermove', function (e) {
    mouse.x = (e.clientX / innerWidth - .5) * 2;
    mouse.y = (e.clientY / innerHeight - .5) * 2;
  }, { passive: true });

  /* ============ TEMA HITAM / PUTIH ============ */
  var COLORS = ['#ffffff', '#d6d6d6', '#8f8f8f'], STAR_A = 1, SHOOT = '#ffffff';
  function readTheme() {
    var light = root.getAttribute('data-theme') === 'light';
    COLORS = light ? ['#000000', '#2b2b2b', '#6e6e6e'] : ['#ffffff', '#d6d6d6', '#8f8f8f'];
    STAR_A = light ? .55 : 1;
    SHOOT = light ? '#000000' : '#ffffff';
    var m = document.querySelector('meta[name=theme-color]');
    if (m) m.setAttribute('content', light ? '#f2f2f2' : '#000000');
  }
  readTheme();

  /* ============ BINTANG 3D (ringan: kotak kecil, tanpa blur) ============ */
  var cv = document.getElementById('stars');
  var cx = cv.getContext('2d', { alpha: true });
  var W = 0, H = 0, stars = [];

  function resetStar(s, z) {
    s.x = (Math.random() - .5) * 2.6;
    s.y = (Math.random() - .5) * 2.6;
    s.z = z;
  }
  function resizeStars() {
    W = innerWidth; H = innerHeight;
    cv.width = W; cv.height = H;
    var n = lite ? 55 : Math.min(120, Math.round(W * H / 11000));
    stars = [];
    for (var i = 0; i < n; i++) {
      var s = { c: (Math.random() * 3) | 0, v: .5 + Math.random() };
      resetStar(s, Math.random() * .98 + .02);
      stars.push(s);
    }
  }
  resizeStars();
  addEventListener('resize', resizeStars);

  var shoot = null;
  function drawStars(dt) {
    mouse.sx += (mouse.x - mouse.sx) * .05;
    mouse.sy += (mouse.y - mouse.sy) * .05;
    cx.clearRect(0, 0, W, H);
    var f = Math.max(W, H) * .275,
        ox = W / 2 - mouse.sx * 36,
        oy = H / 2 - mouse.sy * 36,
        speed = (.0016 + warp * .045) * dt,
        streak = warp > .03;

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i], pz = s.z;
      s.z -= speed * s.v;
      if (s.z <= .02) { resetStar(s, 1); pz = 1; }
      var x = ox + s.x / s.z * f, y = oy + s.y / s.z * f;
      if (x < -10 || x > W + 10 || y < -10 || y > H + 10) { resetStar(s, 1); continue; }
      var depth = 1 - s.z;
      cx.globalAlpha = Math.min(1, .2 + depth * 1.1) * STAR_A;
      cx.fillStyle = cx.strokeStyle = COLORS[s.c];
      if (streak) {
        cx.lineWidth = .8 + depth * 1.4;
        cx.beginPath();
        cx.moveTo(ox + s.x / pz * f, oy + s.y / pz * f);
        cx.lineTo(x, y);
        cx.stroke();
      } else {
        var sz = 1 + depth * 1.8;
        cx.fillRect(x, y, sz, sz);
      }
    }
    if (!lite && !reduce) {
      if (!shoot && Math.random() < .002) shoot = { x: Math.random() * W * .8 + W * .2, y: Math.random() * H * .35, l: 0 };
      if (shoot) {
        shoot.x -= 10 * dt; shoot.y += 5 * dt; shoot.l++;
        cx.globalAlpha = Math.max(0, 1 - shoot.l / 60) * STAR_A;
        cx.strokeStyle = SHOOT; cx.lineWidth = 1.5;
        cx.beginPath(); cx.moveTo(shoot.x, shoot.y); cx.lineTo(shoot.x + 70, shoot.y - 35); cx.stroke();
        if (shoot.l > 60) shoot = null;
      }
    }
    cx.globalAlpha = 1;
    warp *= Math.pow(.93, dt);
    if (warp < .005) warp = 0;
  }

  /* ============ LOOP (dibatasi fps, berhenti saat tab tidak aktif) ============ */
  var running = true, looping = false, last = 0;
  var MIN_DT = lite ? 40 : 28;

  function loop(ts) {
    if (!running || reduce) { looping = false; return; }
    requestAnimationFrame(loop);
    var d = ts - last;
    if (d < MIN_DT) return;
    last = ts;
    drawStars(Math.min(d, 50) / 16.7);
  }
  function startLoop() { if (looping || reduce) return; looping = true; requestAnimationFrame(loop); }
  document.addEventListener('visibilitychange', function () { running = !document.hidden; if (running) startLoop(); });

  /* ============ ANIMASI SAAT SCROLL ============
     1) elemen .rv / .sr muncul bertahap ketika masuk layar (dan diputar ulang saat kembali)
     2) bintang melesat mengikuti kecepatan scroll
     3) parallax ringan ([data-par]) · garis progres · nav mengecil */
  var io = null;
  function clearDelay(el) { setTimeout(function () { el.style.transitionDelay = ''; }, 1400); }
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(function (es) {
      var k = 0;
      es.forEach(function (e) {
        var el = e.target;
        if (e.isIntersecting) {
          if (!el.classList.contains('in')) {
            el.style.transitionDelay = reduce ? '0ms' : (k++ * 85) + 'ms';
            el.classList.add('in');
            clearDelay(el);
          }
        } else if (e.boundingClientRect.top > 0) {      // keluar lewat bawah layar: reset agar bisa muncul lagi
          el.classList.remove('in');
          el.style.transitionDelay = '';
        }
      });
    }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  }
  function arm(c) {
    [].slice.call(c.querySelectorAll('.rv,.sr')).forEach(function (el) {
      el.classList.remove('in');
      el.style.transitionDelay = '';
      if (io) { io.unobserve(el); io.observe(el); } else el.classList.add('in');
    });
  }
  if (document.querySelector('footer.rv')) {
    var ft = document.querySelector('footer.rv');
    if (io) io.observe(ft); else ft.classList.add('in');
  }

  var sp = document.getElementById('sp');
  var navEl = document.getElementById('navBar');
  var lastY = scrollY, tick = false, parEls = null;
  function onFrame() {
    tick = false;
    var y = scrollY, h = root.scrollHeight - innerHeight;
    if (sp) sp.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0).toFixed(4) + ')';
    navEl.classList.toggle('sc', y > 24);
    if (!reduce) {
      var p = parEls || (parEls = document.querySelectorAll('[data-par]'));
      for (var i = 0; i < p.length; i++) {
        var sp2 = parseFloat(p[i].getAttribute('data-par')) || 0;
        p[i].style.translate = '0 ' + (y * sp2).toFixed(1) + 'px';
      }
    }
  }
  addEventListener('scroll', function () {
    var dy = scrollY - lastY; lastY = scrollY;
    if (!reduce && dy) warp = Math.min(.55, warp + Math.min(60, Math.abs(dy)) * .0022);
    if (!tick) { tick = true; requestAnimationFrame(onFrame); }
  }, { passive: true });
  addEventListener('resize', onFrame);

  /* ============ LENS KACA (pembiasan cahaya, khusus browser Chromium) ============
     Peta displacement dibuat dari SVG lalu dipakai backdrop-filter. Safari/Firefox
     otomatis memakai kaca blur biasa (tampilan tetap bagus). */
  var SVGNS = 'http://www.w3.org/2000/svg';
  var chromium = /Chrome\/|Chromium\/|Edg\//.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent);
  var lensN = 0;
  function Lens(thumb) {
    var id = 'lens' + (++lensN), defs = document.getElementById('lensDefs');
    var f = document.createElementNS(SVGNS, 'filter');
    f.setAttribute('id', id);
    f.setAttribute('filterUnits', 'userSpaceOnUse');
    f.setAttribute('primitiveUnits', 'userSpaceOnUse');
    f.setAttribute('color-interpolation-filters', 'sRGB');
    var img = document.createElementNS(SVGNS, 'feImage');
    img.setAttribute('preserveAspectRatio', 'none');
    img.setAttribute('result', 'map');
    var dm = document.createElementNS(SVGNS, 'feDisplacementMap');
    dm.setAttribute('in', 'SourceGraphic'); dm.setAttribute('in2', 'map');
    dm.setAttribute('xChannelSelector', 'R'); dm.setAttribute('yChannelSelector', 'B');
    dm.setAttribute('scale', '12');
    f.appendChild(img); f.appendChild(dm); defs.appendChild(f);
    var v = 'url(#' + id + ') blur(.6px) saturate(1.9) brightness(var(--th-br))';
    var lw = 0, lh = 0;
    return {
      on: function () { thumb.style.webkitBackdropFilter = v; thumb.style.backdropFilter = v; },
      off: function () { thumb.style.webkitBackdropFilter = ''; thumb.style.backdropFilter = ''; },
      update: function (w, h) {
        w = Math.round(w); h = Math.round(h);
        if (!w || !h || (Math.abs(w - lw) < 3 && h === lh)) return;
        lw = w; lh = h;
        var r = h / 2, b = Math.max(5, h * .16);
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
          '<defs><linearGradient id="r" x1="100%" y1="0" x2="0" y2="0"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="red"/></linearGradient>' +
          '<linearGradient id="b" x1="0" y1="0" x2="0" y2="100%"><stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="blue"/></linearGradient></defs>' +
          '<rect width="' + w + '" height="' + h + '" fill="black"/>' +
          '<rect width="' + w + '" height="' + h + '" rx="' + r + '" fill="url(#r)"/>' +
          '<rect width="' + w + '" height="' + h + '" rx="' + r + '" fill="url(#b)" style="mix-blend-mode:difference"/>' +
          '<rect x="' + b + '" y="' + b + '" width="' + (w - 2 * b) + '" height="' + (h - 2 * b) + '" rx="' + (r - b) + '" fill="rgb(128,128,128)" style="filter:blur(' + (b * .45).toFixed(1) + 'px)"/></svg>';
        var uri = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
        img.setAttribute('href', uri);
        img.setAttributeNS('http://www.w3.org/1999/xlink', 'href', uri);
        [f, img].forEach(function (n) {
          n.setAttribute('x', 0); n.setAttribute('y', 0);
          n.setAttribute('width', w); n.setAttribute('height', h);
        });
      }
    };
  }

  /* ============ TETESAN LIQUID: bisa diseret, tidak pernah keluar dari bar ============
     Bar = nav atau bar tab. Seret tetesan, lepas, dan ia menempel ke item terdekat
     (halaman / tab ikut pindah). Gerakan memakai pegas supaya terasa kenyal. */
  function LiquidBar(bar, thumb, items, cfg) {
    var s = { x: 0, w: 0, vx: 0, tx: 0, tw: 0, grow: 0, drag: false, raf: 0, t0: 0, ready: false };
    var idx = 0, pending = false, startX = 0, grab = 0, peekEl = null;
    var lens = (chromium && !reduce) ? Lens(thumb) : null;

    function geo(i) { return { x: items[i].offsetLeft, w: items[i].offsetWidth }; }
    function limits(w, k) {            // batas kiri-kanan di dalam bar (termasuk saat membesar)
      var ex = w * (k - 1) / 2;
      return [ex, Math.max(ex, bar.scrollWidth - w - ex)];
    }
    function paint() {
      var stretch = Math.min(.26, Math.abs(s.vx) / 70);
      var kx = 1 + s.grow * .1 + stretch, ky = 1 + s.grow * .07 - stretch * .4;
      var lm = limits(s.w, kx), x = Math.max(lm[0], Math.min(lm[1], s.x));
      thumb.style.width = s.w.toFixed(1) + 'px';
      thumb.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0) scale(' + kx.toFixed(3) + ',' + ky.toFixed(3) + ')';
    }
    function step(ts) {
      s.raf = 0;
      var dt = s.t0 ? Math.min(3, (ts - s.t0) / 16.7) : 1; s.t0 = ts;
      s.vx += (s.tx - s.x) * .16 * dt;
      s.vx *= Math.pow(.72, dt);
      s.x += s.vx * dt;
      s.w += (s.tw - s.w) * Math.min(1, .3 * dt);
      s.grow += ((s.drag ? 1 : 0) - s.grow) * Math.min(1, .25 * dt);
      paint();
      var calm = Math.abs(s.tx - s.x) < .25 && Math.abs(s.vx) < .06 && Math.abs(s.tw - s.w) < .25 && Math.abs(s.grow - (s.drag ? 1 : 0)) < .01;
      if (calm && !s.drag) {
        s.x = s.tx; s.w = s.tw; s.vx = 0; s.grow = 0; s.t0 = 0; paint();
        if (lens) lens.off();
        return;
      }
      s.raf = requestAnimationFrame(step);
    }
    function kick() { if (!s.raf) { s.t0 = 0; s.raf = requestAnimationFrame(step); } }

    function nearest(cxp) {
      var best = 0, bd = 1e9;
      items.forEach(function (it, i) {
        var d = Math.abs(it.offsetLeft + it.offsetWidth / 2 - cxp);
        if (d < bd) { bd = d; best = i; }
      });
      return best;
    }
    function peek(i) {
      var el = i == null ? null : items[i];
      if (el === peekEl) return;
      if (peekEl) peekEl.classList.remove('peek');
      peekEl = el;
      if (el) el.classList.add('peek');
    }
    function scrollTo(i) {
      if (bar.scrollWidth <= bar.clientWidth + 1) return;
      var g = geo(i);
      bar.scrollTo({ left: Math.max(0, g.x - (bar.clientWidth - g.w) / 2), behavior: reduce ? 'auto' : 'smooth' });
    }
    function moveTo(i, instant) {
      idx = i;
      var g = geo(i);
      s.tx = g.x; s.tw = g.w;
      if (instant || !s.ready || reduce) { s.x = g.x; s.w = g.w; s.vx = 0; paint(); s.ready = s.ready || g.w > 0; }
      else kick();
      if (!instant) scrollTo(i);
    }
    function sync() { if (items[idx].offsetWidth) moveTo(idx, true); }
    function px(e) {                   // posisi kursor dalam koordinat bar (aman walau bar sedang mengecil/scale)
      var r = bar.getBoundingClientRect(), k = bar.offsetWidth ? r.width / bar.offsetWidth : 1;
      return (e.clientX - r.left) / (k || 1) + bar.scrollLeft;
    }

    thumb.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      pending = true; s.drag = false; startX = e.clientX; grab = px(e) - s.x;
      try { thumb.setPointerCapture(e.pointerId); } catch (x) {}
    });
    thumb.addEventListener('pointermove', function (e) {
      if (!pending) return;
      if (!s.drag) {
        if (Math.abs(e.clientX - startX) < 4) return;
        s.drag = true; thumb.classList.add('drag');
        if (lens) { lens.update(s.w, thumb.offsetHeight); lens.on(); }
      }
      var near = nearest(px(e) - grab + s.w / 2);
      s.tw = items[near].offsetWidth;
      if (lens) lens.update(Math.max(s.w, s.tw), thumb.offsetHeight);
      var lm = limits(s.tw, 1.1);
      s.tx = Math.max(lm[0], Math.min(lm[1], px(e) - grab));          // tidak boleh keluar dari bar
      peek(near);
      // bar yang bisa di-scroll: ikuti tetesan
      if (bar.scrollWidth > bar.clientWidth + 1) {
        if (s.tx < bar.scrollLeft + 10) bar.scrollLeft = Math.max(0, s.tx - 10);
        else if (s.tx + s.tw > bar.scrollLeft + bar.clientWidth - 10) bar.scrollLeft = s.tx + s.tw - bar.clientWidth + 10;
      }
      kick();
    });
    function end() {
      if (!pending) return;
      pending = false;
      if (!s.drag) return;
      var i = nearest(s.tx + s.tw / 2);
      s.drag = false; thumb.classList.remove('drag'); peek(null);
      var changed = i !== idx;
      moveTo(i);
      if (changed && cfg.onPick) cfg.onPick(i);
    }
    thumb.addEventListener('pointerup', end);
    thumb.addEventListener('pointercancel', end);
    thumb.addEventListener('lostpointercapture', end);

    addEventListener('resize', sync);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sync);
    return { moveTo: moveTo, sync: sync, get index() { return idx; } };
  }

  /* ============ HALAMAN: pindah seperti membuka halaman baru ============ */
  var titles = { home: '', tentang: 'Tentang · ', portofolio: 'Portofolio · ' };
  var ids = ['home', 'tentang', 'portofolio'];
  var pages = {};
  ids.forEach(function (id) { pages[id] = document.getElementById(id); });
  var navLinks = [].slice.call(document.querySelectorAll('nav.pill a'));
  var timer = null;
  var tabBar = null;

  var navLiquid = LiquidBar(navEl, document.getElementById('navInd'), navLinks, {
    onPick: function (i) { go(ids[i], true); }
  });
  function setNav(id) {
    navLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + id); });
    navLiquid.moveTo(ids.indexOf(id));
  }

  function show(el) {
    Object.keys(pages).forEach(function (k) {
      if (pages[k] !== el) { pages[k].hidden = true; pages[k].classList.remove('out', 'inn'); }
    });
    el.hidden = false;
    el.classList.remove('out', 'inn');
    void el.offsetWidth;
    if (!reduce) el.classList.add('inn');
    scrollTo(0, 0);
    arm(el);
    if (el.id === 'portofolio' && tabBar) tabBar.sync();
    onFrame();
    if (reduce) { drawStars(1); }
  }
  function go(id, push) {
    if (!pages[id]) id = 'home';
    if (id === cur) return;
    var prev = cur ? pages[cur] : null;
    cur = id;
    setNav(id);
    if (push) { try { history.pushState({ p: id }, '', '#' + id); } catch (e) { try { location.hash = id; } catch (x) {} } }
    document.title = titles[id] + 'Muhammad Rayyan Nafis – Portofolio';
    clearTimeout(timer);
    if (!prev || reduce) { show(pages[id]); return; }
    warp = 1.3;
    prev.classList.add('out');
    timer = setTimeout(function () { show(pages[id]); }, 360);
  }
  [].slice.call(document.querySelectorAll('a[href^="#"]')).forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href').slice(1);
      if (!pages[id]) return;
      e.preventDefault();
      go(id, true);
    });
  });
  function dariHash() { go((location.hash || '#home').slice(1), false); }
  addEventListener('popstate', dariHash);
  addEventListener('hashchange', dariHash);

  /* ============ LOADER ============ */
  var loader = document.getElementById('loader');
  var pct = document.getElementById('pct');
  var fill = document.getElementById('barFill');
  var prog = 0, loaded = (document.readyState === 'complete');
  addEventListener('load', function () { loaded = true; });
  setTimeout(function () { loaded = true; }, 4000);

  function finishLoad() {
    loader.classList.add('done');
    go((location.hash || '#home').slice(1), false);
    startLoop();
  }
  (function tickLoad() {
    var target = loaded ? 100 : 90;
    prog += (target - prog) * .08 + .4;
    if (prog > target) prog = target;
    var v = Math.min(100, Math.round(prog));
    if (pct) pct.textContent = v;
    fill.style.strokeDashoffset = 100 - v;
    if (v >= 100) { setTimeout(finishLoad, 250); return; }
    setTimeout(tickLoad, reduce ? 10 : 40);
  })();

  /* ============ TILT 3D (hanya mouse) ============ */
  if (!reduce && !coarse) {
    [].slice.call(document.querySelectorAll('.tilt')).forEach(function (el) {
      var m = +el.getAttribute('data-tilt') || 8, raf = 0, ex = 0, ey = 0;
      function apply() {
        raf = 0;
        var r = el.getBoundingClientRect(), x = (ex - r.left) / r.width - .5, y = (ey - r.top) / r.height - .5;
        el.style.transform = 'perspective(800px) rotateX(' + (-y * m).toFixed(2) + 'deg) rotateY(' + (x * m).toFixed(2) + 'deg)';
      }
      el.addEventListener('pointermove', function (e) {
        ex = e.clientX; ey = e.clientY;
        el.style.transition = 'transform .1s linear';
        if (!raf) raf = requestAnimationFrame(apply);
      });
      el.addEventListener('pointerleave', function () {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        el.style.transition = 'transform .45s cubic-bezier(.2,.8,.2,1)';
        el.style.transform = '';
      });
    });
  }

  /* ============ KILAU KACA MENGIKUTI KURSOR ============ */
  if (!coarse) {
    var GL = '.btn,.card,.tile,.edu li,.wa,.tech-list li,nav.pill,.tabs';
    var gx = 0, gy = 0, gel = null, graf = 0;
    document.addEventListener('pointermove', function (e) {
      var t = e.target && e.target.closest ? e.target.closest(GL) : null;
      if (!t) return;
      gel = t; gx = e.clientX; gy = e.clientY;
      if (!graf) graf = requestAnimationFrame(function () {
        graf = 0;
        var r = gel.getBoundingClientRect();
        gel.style.setProperty('--px', (gx - r.left).toFixed(0) + 'px');
        gel.style.setProperty('--py', (gy - r.top).toFixed(0) + 'px');
      });
    }, { passive: true });
  }

  /* ============ TAB ============ */
  var tabs = [].slice.call(document.querySelectorAll('.tab'));
  tabBar = LiquidBar(document.getElementById('tabBar'), document.getElementById('tabInd'), tabs, {
    onPick: function (i) { pilih(tabs[i], false, true); }
  });
  function pilih(t, fokus, dariDrag) {
    var panel;
    tabs.forEach(function (b) {
      var on = b === t;
      b.setAttribute('aria-selected', on);
      b.tabIndex = on ? 0 : -1;
      var p = document.getElementById(b.getAttribute('aria-controls'));
      if (on) panel = p;
      p.hidden = !on;
    });
    if (!dariDrag) tabBar.moveTo(tabs.indexOf(t));
    if (panel) arm(panel);
    if (!dariDrag) SFX.up('tab');
    if (fokus) t.focus();
  }
  tabs.forEach(function (b, i) {
    b.addEventListener('click', function () { pilih(b); });
    b.addEventListener('keydown', function (e) {
      var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (n) { e.preventDefault(); pilih(tabs[(i + n + tabs.length) % tabs.length], true); }
    });
  });
  // pastikan semua tab selain yang aktif dalam keadaan benar
  tabBar.moveTo(0, true);

  /* ============ FOTO: kalau gagal dimuat, tampilkan avatar "RN" ============ */
  ['fotoProfil', 'fotoHome'].forEach(function (id) {
    var foto = document.getElementById(id);
    if (!foto) return;
    var FB = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 453"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a2a2a"/><stop offset="1" stop-color="#0d0d0d"/></linearGradient></defs><rect width="340" height="453" fill="url(#g)"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="120" fill="#ffffff">RN</text></svg>');
    var pakaiFB = function () { if (foto.dataset.fb) return; foto.dataset.fb = '1'; foto.src = FB; };
    foto.addEventListener('error', pakaiFB);
    if (foto.complete && !foto.naturalWidth) pakaiFB();
  });

  /* ============ SUARA KLIK + RIAK + TOMBOL TEMA & SUARA + LINK ============ */
  (function () {
    var SEL = '.btn, .tab, nav.pill a, .tile';
    var AC = null, out = null, noise = null, pressed = null, muted = false, toastT = 0;
    var sfxBtn = document.getElementById('sfx');
    var themeBtn = document.getElementById('theme');
    var toastEl = document.getElementById('toast');
    try { muted = localStorage.getItem('sfxMuted') === '1'; } catch (e) {}

    function ctx() {
      if (!AC) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        try { AC = new C(); } catch (e) { return null; }
        var comp = AC.createDynamicsCompressor();
        out = AC.createGain(); out.gain.value = 1;
        out.connect(comp); comp.connect(AC.destination);
        var len = Math.floor(AC.sampleRate * .06), buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        noise = buf;
      }
      if (AC.state === 'suspended') AC.resume();
      return AC;
    }
    function tone(type, f0, f1, dur, vol, t0) {
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t0);
      o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      g.gain.setValueAtTime(.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + .004);
      g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      o.connect(g); g.connect(out);
      o.start(t0); o.stop(t0 + dur + .02);
    }
    function tk(freq, q, dur, vol, t0) {
      var s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
      s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(out);
      s.start(t0); s.stop(t0 + dur + .01);
    }
    var PITCH = { btn: 1, solid: .82, tab: 1.25, nav: 1.12, icon: 1.4 };
    function kindOf(el) {
      if (el.classList.contains('fab')) return 'icon';
      if (el.classList.contains('tab')) return 'tab';
      if (el.classList.contains('solid')) return 'solid';
      if (el.closest('nav.pill')) return 'nav';
      return 'btn';
    }
    /* suara tombol = potongan audio (js/klik.js). Didecode lebih awal supaya klik pertama sudah berbunyi */
    var klik = null, lastSrc = null;
    (function () {
      var OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!OC || !window.KLIK_B64) return;
      try {
        var bin = atob(window.KLIK_B64), u = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        new OC(1, 1, 44100).decodeAudioData(u.buffer, function (b) { klik = b; }, function () {});
      } catch (e) {}
    })();
    function playKlik() {
      if (lastSrc) { try { lastSrc.stop(); } catch (e) {} }
      var s = AC.createBufferSource();
      s.buffer = klik;
      s.playbackRate.value = .98 + Math.random() * .04;
      s.connect(out);
      s.start();
      lastSrc = s;
    }
    function down(kind) {
      if (muted || !ctx()) return;
      if (klik) { playKlik(); return; }
      var t = AC.currentTime + .001, p = (PITCH[kind] || 1) * (.96 + Math.random() * .08);
      tone('sine', 560 * p, 140 * p, .11, .5, t);
      tone('triangle', 1250 * p, 620 * p, .05, .16, t);
      tk(3400 * p, 1.2, .022, .5, t);
    }
    function up(kind) {
      if (klik || muted || !ctx()) return;      // pakai audio: cukup satu suara saat ditekan
      var t = AC.currentTime + .001, p = (PITCH[kind] || 1) * (.97 + Math.random() * .06);
      tone('sine', 700 * p, 1500 * p, .07, .2, t);
      tk(6200 * p, 2, .014, .22, t);
    }
    SFX.down = down; SFX.up = up;

    function ripple(el, x, y) {
      if (reduce) return;
      var r = el.getBoundingClientRect(), size = Math.max(r.width, r.height) * 1.6, s = document.createElement('span');
      s.className = 'rip';
      s.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + (x - r.left - size / 2) + 'px;top:' + (y - r.top - size / 2) + 'px';
      el.appendChild(s);
      var rm = function () { if (s.parentNode) s.parentNode.removeChild(s); };
      s.addEventListener('animationend', rm);
      setTimeout(rm, 900);
    }
    function target(e) { var t = e.target; return t && t.closest ? t.closest(SEL) : null; }
    function spasiLink(e, el) { return e.key === ' ' && el.tagName === 'A'; }

    document.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      var el = target(e);
      if (!el || el.disabled) return;
      pressed = el;
      if (!el.classList.contains('tile')) ripple(el, e.clientX, e.clientY);
      down(kindOf(el));
    }, true);
    document.addEventListener('pointerup', function () {
      if (!pressed) return;
      var el = pressed; pressed = null; up(kindOf(el));
    }, true);
    document.addEventListener('pointercancel', function () { pressed = null; }, true);

    document.addEventListener('keydown', function (e) {
      if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
      var el = target(e);
      if (!el || el.disabled || spasiLink(e, el)) return;
      var r = el.getBoundingClientRect();
      if (!el.classList.contains('tile')) ripple(el, r.left + r.width / 2, r.top + r.height / 2);
      down(kindOf(el));
    }, true);
    document.addEventListener('keyup', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var el = target(e);
      if (el && !el.disabled && !spasiLink(e, el)) up(kindOf(el));
    }, true);

    ['touchend', 'click'].forEach(function (n) {
      document.addEventListener(n, function () { if (!muted) ctx(); }, { capture: true, passive: true });
    });

    function toast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      clearTimeout(toastT);
      toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2800);
    }
    SFX.toast = toast;

    /* tombol suara nyala / mati */
    function paintSfx() {
      sfxBtn.setAttribute('aria-pressed', String(!muted));
      sfxBtn.setAttribute('aria-label', 'Suara tombol: ' + (muted ? 'mati' : 'nyala'));
    }
    if (sfxBtn) {
      paintSfx();
      sfxBtn.addEventListener('click', function () {
        muted = !muted;
        try { localStorage.setItem('sfxMuted', muted ? '1' : '0'); } catch (e) {}
        paintSfx();
        toast(muted ? 'Suara tombol dimatikan' : 'Suara tombol dinyalakan');
        if (!muted) down('icon');
      });
    }

    /* tombol mode hitam / putih */
    function setTheme(t) {
      root.setAttribute('data-theme', t);
      try { localStorage.setItem('theme', t); } catch (e) {}
      readTheme();
      themeBtn.setAttribute('aria-label', 'Mode sekarang ' + (t === 'light' ? 'putih' : 'hitam') + '. Tekan untuk ganti');
    }
    if (themeBtn) {
      setTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
      /* ganti tema ringan: langsung ganti, lalu tirai warna tipis memudar (hanya opacity, tanpa snapshot halaman) */
      themeBtn.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        setTheme(next);
        if (!reduce) {
          var o = document.createElement('div');
          o.style.cssText = 'position:fixed;inset:0;z-index:200;pointer-events:none;opacity:.92;transition:opacity .38s ease;background:' + getComputedStyle(document.body).backgroundColor;
          document.body.appendChild(o);
          requestAnimationFrame(function () { requestAnimationFrame(function () { o.style.opacity = '0'; }); });
          setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 520);
        }
        toast(next === 'light' ? 'Mode putih' : 'Mode hitam');
      });
    }

    /* tombol Saluran WA & Sosmed: link diisi lewat data-link di index.html */
    [].slice.call(document.querySelectorAll('[data-link]')).forEach(function (a) {
      var url = (a.getAttribute('data-link') || '').trim();
      if (/^https?:\/\//i.test(url)) {
        a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      } else {
        a.href = '#';
        a.classList.add('pending');
        a.addEventListener('click', function (e) {
          e.preventDefault();
          toast('Link belum diisi. Isi data-link di index.html.');
        });
      }
    });
  })();

  document.getElementById('thn').textContent = new Date().getFullYear();
  onFrame();
})();
