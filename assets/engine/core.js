/* 欣颖的设计手账 · core: namespace, params, math, loop, pointer, scroll */
(function () {
  'use strict';
  var SZ = window.SZ = window.SZ || {};
  var qs = new URLSearchParams(location.search);
  var Q = SZ.Q = {};
  qs.forEach(function (v, k) { Q[k] = v === '' ? true : v; });
  var mqRM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  SZ.rm = !!(Q.rm || (mqRM && mqRM.matches));
  SZ.ts = Q.ts != null ? +Q.ts : 1;          // time scale (debug / recording)
  SZ.mobile = function () { return innerWidth < 760 || innerHeight > innerWidth * 1.15; };
  SZ.touch = matchMedia('(hover: none)').matches;

  /* ---------------------------------------------------------------- math */
  var M = SZ.M = {
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    sat: function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    inv: function (a, b, v) { return (v - a) / (b - a); },
    seg: function (v, a, b) { return M.sat((v - a) / (b - a)); },
    smooth: function (t) { t = M.sat(t); return t * t * (3 - 2 * t); },
    smoother: function (t) { t = M.sat(t); return t * t * t * (t * (t * 6 - 15) + 10); },
    eio: function (t) { t = M.sat(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    eo3: function (t) { t = M.sat(t); return 1 - Math.pow(1 - t, 3); },
    eo5: function (t) { t = M.sat(t); return 1 - Math.pow(1 - t, 5); },
    ei2: function (t) { t = M.sat(t); return t * t; },
    eob: function (t, s) { t = M.sat(t); s = s == null ? 1.6 : s; var c = s + 1; return 1 + c * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); },
    // damped spring step toward target (critically damped-ish), returns new value; v holder {x,v}
    spring: function (st, target, k, d, dt) { var a = (target - st.x) * k - st.v * d; st.v += a * dt; st.x += st.v * dt; return st.x; },
    damp: function (a, b, lambda, dt) { return M.lerp(a, b, 1 - Math.exp(-lambda * dt)); },
    hash: function (n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); },
    rng: function (seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; },
    deg: Math.PI / 180
  };

  /* ---------------------------------------------------------------- loop */
  var subs = [], last = 0, running = false;
  SZ.time = 0;                 // scaled seconds since boot
  SZ.frame = 0;
  SZ.onFrame = function (fn, order) { subs.push({ fn: fn, o: order || 0 }); subs.sort(function (a, b) { return a.o - b.o; }); };
  function tick(now) {
    if (!running) return;
    requestAnimationFrame(tick);
    var dt = last ? (now - last) / 1000 : 1 / 60; last = now;
    dt = Math.min(dt, 0.05) * SZ.ts;
    SZ.dt = dt; SZ.time += dt; SZ.frame++;
    for (var i = 0; i < subs.length; i++) subs[i].fn(dt, SZ.time);
  }
  SZ.start = function () { if (running) return; running = true; last = 0; requestAnimationFrame(tick); };
  SZ.stop = function () { running = false; };
  // manual stepping (tests): SZ.step(n, dt)
  SZ.step = function (n, dt) { dt = dt || 1 / 60; for (var k = 0; k < (n || 1); k++) { SZ.dt = dt; SZ.time += dt; SZ.frame++; for (var i = 0; i < subs.length; i++) subs[i].fn(dt, SZ.time); } };

  /* ---------------------------------------------------------------- pointer */
  var P = SZ.ptr = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0, sx: 0, sy: 0, down: false, moved: 0, inside: false, type: 'mouse', t: 0 };
  function setP(e) {
    P.x = e.clientX; P.y = e.clientY; P.type = e.pointerType || 'mouse';
    P.nx = (P.x / innerWidth) * 2 - 1; P.ny = -(P.y / innerHeight) * 2 + 1; P.inside = true; P.t = SZ.time;
  }
  addEventListener('pointermove', function (e) { setP(e); }, { passive: true });
  addEventListener('pointerdown', function (e) { setP(e); P.down = true; }, { passive: true });
  addEventListener('pointerup', function (e) { setP(e); P.down = false; }, { passive: true });
  addEventListener('pointercancel', function () { P.down = false; }, { passive: true });
  document.addEventListener('mouseleave', function () { P.inside = false; });
  SZ.onFrame(function (dt) {   // smoothed normalised pointer for parallax
    var k = 1 - Math.exp(-dt * 3.2);
    P.sx += ((P.inside ? P.nx : 0) - P.sx) * k; P.sy += ((P.inside ? P.ny : 0) - P.sy) * k;
  }, -100);

  /* ---------------------------------------------------------------- scroll (native, smoothed) */
  var S = SZ.scroll = { y: 0, target: 0, v: 0, max: 1, locked: false };
  function readScroll() { S.target = window.scrollY || document.documentElement.scrollTop || 0; }
  addEventListener('scroll', readScroll, { passive: true });
  SZ.onFrame(function (dt) {
    readScroll();
    S.max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    var prev = S.y;
    if (Q.snap || SZ.rm) S.y = S.target;
    else S.y = M.damp(S.y, S.target, 9, dt);
    if (Math.abs(S.y - S.target) < 0.05) S.y = S.target;
    S.v = (S.y - prev) / Math.max(dt, 1e-4);
  }, -90);
  SZ.scrollTo = function (y, instant) {
    window.scrollTo({ top: y, behavior: instant ? 'instant' : 'smooth' });
    if (instant) { S.target = S.y = y; }
  };

  /* ---------------------------------------------------------------- misc */
  SZ.$ = function (s, r) { return (r || document).querySelector(s); };
  SZ.$$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  SZ.fontsReady = function (fams) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(fams.map(function (f) { return Promise.all([document.fonts.load(f), document.fonts.load(f, "周欣颖完整案例暂不公开看版视频播放")]).catch(function () {}); })).then(function () { return document.fonts.ready; });
  };
  SZ.loadImg = function (src) {
    return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = rej; im.src = src; });
  };
  SZ.today = function () {
    var d = new Date(); var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return { y: d.getFullYear(), m: p(d.getMonth() + 1), d: p(d.getDate()), w: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][d.getDay()], wz: '日一二三四五六'[d.getDay()] };
  };
})();
