/* 欣颖的设计手账 · director: boot, intro, camera, scroll = turning pages, play on every spread, the rubber stamp you pick up */
(function () {
  'use strict';
  var SZ = window.SZ, M = SZ.M, T = window.THREE, Q = SZ.Q;
  var D = SZ.home = {};
  var B, ST, HERO, CAM, C, S = SZ.SPREADS;
  var V3 = function (x, y, z) { return new T.Vector3(x, y, z); };

  /* ================================================================================== boot */
  D.boot = function () {
    var fonts = ['20px "Xiaolai SC"', '20px "Smiley Sans"', '20px "Neo XiHei"', '20px "Courier Prime"', 'bold 20px "Courier Prime"', '600 20px "Oswald"'];
    var t0 = performance.now();
    if (Q.nogl) return Promise.reject(new Error('nogl'));
    return Promise.all([SZ.fontsReady(fonts), SZ.preload]).then(function () {
      S = SZ.SPREADS; C = SZ.content;
      ST = SZ.stage.init(document.getElementById('gl'));
      CAM = ST.camera;
      D.desk = ST.makeDesk({ color: 0x2346d6 });
      B = SZ.book; B.N = S.length;
      B.build();
      HERO = SZ.hero;
      return HERO ? HERO.build() : null;
    }).then(async function () {
      D.stamp = SZ.obj.makeStamp(); D.stamp.rotation.y = -0.12;
      D.rolls = [SZ.obj.makeRoll(1, 18.4, -10.4, 0.2), SZ.obj.makeRoll(3, 22.8, -8.2, 1.1), SZ.obj.makeRoll(4, 19.4, -5.2, 2.0)];
      var art = SZ.atlas(SZ.obj.stampArt(), 1024);
      D.decals = new SZ.obj.Decals(art, 96);
      D.stampKeys = ['surprise', 'flower', 'good', 'star', 'hi', 'ok'];
      ST.setShadowFrame(V3(2, 0, 0), 26);
      C.build(1);
      setupInput();
      // 搬迁：旧深链（#case-wotu、#/wotu…）不是手账里的章节，当成首页：清掉 hash，照常播开场
      var h0 = location.hash.slice(1);
      if (h0 && !SECT[h0] && !S.some(function (s) { return s.id === h0; }) && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
      var noIntro = Q.nointro || SZ.rm || location.hash.length > 1;
      D.intro = { t: noIntro ? 99 : (Q.it != null ? +Q.it : 0), on: !noIntro, speed: 1 };
      if (Q.it != null) D.intro.freeze = true;
      if (!noIntro && Q.it == null) await beginJournal(document.getElementById('snd'));
      layoutScroll();
      addEventListener('resize', layoutScroll);
      stampHome(true);
      SZ.onFrame(frame, 0);
      SZ.start();
      document.documentElement.classList.add('is-ready');
      D.ready = true; window.__site=D;
      if (location.hash.length > 1) setTimeout(function () { goSection(location.hash.slice(1), true); }, 60);
      console.log('boot ' + Math.round(performance.now() - t0) + 'ms');
    });
  };

  /* ================================================================================== pages */
  var blank = { tex: null, grid: null };
  function pageOf(k, side) {
    if (k < 0 || k >= S.length) return null;
    if (R.on && k !== R.from && k !== R.to && k !== R.from + 1 && k !== R.to - 1) { blank.tex = B.blankTex; return blank; }
    return C.page(k, side);
  }

  /* ================================================================================== scroll layout */
  var TURN = 1.15, HOLD = 0.95, HERO_U = 1.0;
  // the scroll track: desktop = [hold, turn] per spread; phone = one page at a time [hold L, pan, hold R, turn]
  var SEGS = null;
  function segs() {
    if (SEGS && SEGS.mob === SZ.mobile() && SEGS.n === S.length) return SEGS;
    var out = [], mob = SZ.mobile(), N = S.length;
    for (var k = 0; k < N; k++) {
      if (mob) {
        out.push({ k: k, type: 'hold', side: 0, len: k ? 0.8 : HERO_U });
        out.push({ k: k, type: 'pan', len: 0.6 });
        out.push({ k: k, type: 'hold', side: 1, len: 0.8 });
        if (k < N - 1) out.push({ k: k, type: 'turn', len: 1.0 });
      } else {
        out.push({ k: k, type: 'hold', side: 0, len: k ? HOLD : HERO_U });
        if (k < N - 1) out.push({ k: k, type: 'turn', len: TURN });
      }
    }
    var acc = 0; out.forEach(function (sg) { sg.u0 = acc; acc += sg.len; });
    out.total = acc; out.mob = mob; out.n = N; SEGS = out; return out;
  }
  D.units = function () { return segs().total; };
  D.step = function (delta) {
    const track = segs();
    const stops = track.filter(segment => segment.type === 'hold');
    const current = stops.findIndex(segment => segment.k === D.st.k && segment.side === Math.round(D.st.side));
    const stop = stops[Math.max(0, Math.min(stops.length - 1, current + delta))];
    SZ.scrollTo(stop.u0 ? (stop.u0 + .04) * innerHeight : 0, SZ.rm);
  };
  function layoutScroll() {
    var sp = document.getElementById('spacer');
    if (sp) sp.style.height = Math.round((D.units() + 1) * innerHeight) + 'px';
  }
  // scroll position (units) where spread i rests
  D.unitOf = function (i) { var L = segs(); for (var j = 0; j < L.length; j++) if (L[j].k === i && L[j].type === 'hold') return i === 0 ? 0 : L[j].u0 + 0.02; return 0; };
  D.goTo = function (i, instant) {
    if (!instant && Math.abs(i - cur.k) > 1) return D.riffleTo(i);
    SZ.scrollTo(D.unitOf(i) * innerHeight + 2, instant);
  };
  function scrollState(u) {
    var L = segs(), sg = L[L.length - 1];
    for (var j = 0; j < L.length; j++) if (u < L[j].u0 + L[j].len) { sg = L[j]; break; }
    var w = M.sat((u - sg.u0) / sg.len), first = sg === L[0];
    if (sg.type === 'hold') return { k: sg.k, f: 0, cam: first ? M.eio(w) : 1, side: sg.side, hold: w };
    if (sg.type === 'pan') return { k: sg.k, f: 0, cam: 1, side: M.eio(w), hold: 0 };
    return { k: sg.k, f: w, cam: 1, side: L.mob ? 1 - M.eio(M.seg(w, 0.15, 0.95)) : 0, hold: 0 };
  }

  /* ================================================================================== riffle (a quick flip through many pages) */
  var R = D.R = { on: false };
  D.riffleTo = function (J) {
    if (SZ.rm) { D.goTo(J, true); return; }
    if (R.on) return;
    var u0 = SZ.scroll.y / innerHeight, u1 = D.unitOf(J);
    C.build(J); if (J + 1 < S.length) C.build(J + 1);
    R.on = true; R.t = 0; R.u0 = u0; R.u1 = u1; R.from = cur.k; R.to = J; R.dur = M.clamp(0.5 + Math.abs(J - cur.k) * 0.11, 0.7, 1.6);
    SZ.sfx.play('riffle');
  };
  function riffleStep(dt) {
    R.t += dt; var e = M.eio(R.t / R.dur), u = M.lerp(R.u0, R.u1, e);
    if (R.t >= R.dur) { R.on = false; SZ.scrollTo(R.u1 * innerHeight + 2, true); return R.u1; }
    return u;
  }

  /* ================================================================================== spread state */
  var cur = D.cur = { k: -1, f: -1 };
  function applySpread(k, f, quiet, dt) {
    var leaf = B.leaves[0];
    var turning = f > 0.0005 && f < 0.9995 && k < S.length - 1;
    if (f >= 0.9995) { k = k + 1; f = 0; turning = false; }
    if (k !== cur.k && !R.on) C.sync(k);
    B.setState(k, turning);
    var Lk = pageOf(k, 'L'), Rk = pageOf(k, 'R'), Lk1 = pageOf(k + 1, 'L'), Rk1 = pageOf(k + 1, 'R'), Rkm = pageOf(k - 1, 'R');
    if (turning) {
      B.setFace(B.pageL, Lk, Rkm);
      B.setFace(B.pageR, Rk1, pageOf(k + 2, 'L'));
      B.setFace(leaf, Rk, Lk1);
      B.setLeaf(2, f, { bend: 0.9, diag: 0.6 });
      leaf.visible = true;
    } else {
      B.setSpread(Lk, Rk, Rkm, Lk1);
      leaf.visible = false;
    }
    if (HERO) HERO.setPageState(k === 0, k === 0, turning && k === 0);
    C.update(k, f, turning, dt || 0);
    // stamp impressions belong to a page of a spread
    var da = D.decals.a.iA.array;
    for (var i = 0; i < D.decals.n; i++) {
      var dl = D.decalList[i]; if (!dl) continue;
      var m = C.mapSide(dl.k, dl.side, k, turning), vis = m.vis;
      if (vis && m.under && C.covered(m.under, da[i * 4], da[i * 4 + 1])) vis = 0;
      D.decals.setSurf(i, m.surf, m.mir, m.sgn); D.decals.setVis(i, vis);
    }
    if (turning !== cur.turningRaw) { if (turning && !quiet && !R.on) SZ.sfx.play('page'); }
    cur.turningRaw = turning;
    cur.k = k; cur.f = f; cur.turning = turning && !quiet;
  }
  D.decalList = [];

  /* ================================================================================== camera */
  function framing(c, el, yaw, w, h, pad) {
    var a = CAM.aspect, vf = CAM.fov * M.deg / 2, hf = Math.atan(Math.tan(vf) * a);
    var dW = (w * pad / 2) / Math.tan(hf), dH = (h * pad * Math.sin(el) / 2 + h * Math.cos(el) * 0.18) / Math.tan(vf);
    return { c: c, el: el, yaw: yaw, d: Math.max(dW, dH) };
  }
  function lerpF(a, b, t) { return { c: a.c.clone().lerp(b.c, t), el: M.lerp(a.el, b.el, t), yaw: M.lerp(a.yaw, b.yaw, t), d: M.lerp(a.d, b.d, t) }; }
  function place(fr, par) {
    var el = fr.el + par.y, yaw = fr.yaw + par.x;
    CAM.position.set(fr.c.x + Math.sin(yaw) * Math.cos(el) * fr.d, fr.c.y + Math.sin(el) * fr.d, fr.c.z + Math.cos(yaw) * Math.cos(el) * fr.d);
    CAM.up.set(0, 1, 0); CAM.lookAt(fr.c);
  }
  function heroFrame() {
    if (SZ.mobile()) return framing(V3(-7.2, 0.6, 1.4), 62 * M.deg, -4 * M.deg, 16.5, 21, 1.02);
    return framing(V3(-0.2, 0.6, 2.0), 49 * M.deg, -8 * M.deg, 29.8, 20.5, 0.98);
  }
  function readFrame(side) {
    if (SZ.mobile()) return framing(V3(M.lerp(-7.3, 7.3, side || 0), 0.6, 0.3), 82 * M.deg, 0, 15.4, 21.6, 1.03);
    return framing(V3(0, 0.6, 0.5), 76 * M.deg, 0, 31.6, 22.4, 1.06);
  }
  function introFrames() {
    var m = SZ.mobile();
    return [
      framing(V3(-7.5, 0.6, -5.0), 70 * M.deg, 15 * M.deg, m ? 13.5 : 17.5, 7, 1.0),
      framing(V3(-6.6, 0.6, -3.6), 63 * M.deg, 9 * M.deg, m ? 14.5 : 20, 10, 1.0),
      framing(V3(-3.0, 0.6, -0.8), 55 * M.deg, 1 * M.deg, m ? 15.5 : 26, 16, 1.0),
      heroFrame()
    ];
  }
  function cr(a, b, c, d, t) { var t2 = t * t, t3 = t2 * t; return 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); }
  function introAt(t) {
    var K = introFrames(), n = K.length - 1, s = M.eio(M.sat(t / 6.6)) * n, i = Math.min(n - 1, Math.floor(s)), f = s - i;
    var a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(n, i + 2)];
    return { c: V3(cr(a.c.x, b.c.x, c.c.x, d.c.x, f), cr(a.c.y, b.c.y, c.c.y, d.c.y, f), cr(a.c.z, b.c.z, c.c.z, d.c.z, f)), el: cr(a.el, b.el, c.el, d.el, f), yaw: cr(a.yaw, b.yaw, c.yaw, d.yaw, f), d: cr(a.d, b.d, c.d, d.d, f) };
  }
  var par = { x: 0, y: 0 };
  function updateCamera(st, dt) {
    var fr, it = D.intro;
    if (it.t < 6.6 && it.on) fr = introAt(it.t);
    else fr = st.cam < 1 ? lerpF(heroFrame(), readFrame(0), st.cam) : readFrame(st.side);
    if (st.f > 0) fr.d *= 1 + Math.sin(st.f * Math.PI) * 0.035;
    var amp = M.lerp(1, 0.25, st.cam) * (SZ.touch ? 0 : 1);
    par.x = M.damp(par.x, -SZ.ptr.sx * 3.2 * M.deg * amp, 3, dt); par.y = M.damp(par.y, -SZ.ptr.sy * 2.0 * M.deg * amp, 3, dt);
    place(fr, par);
    if (SZ.post) {
      const amount = st.k === 0 ? 1 - st.cam : 0;
      SZ.post.amt = amount * (Q.dof != null ? +Q.dof : 1);
      if (SZ.post.amt > 0) {
        CAM.updateMatrixWorld();
        const left = B.pageToWorld('L', 0, 0).project(CAM);
        const right = B.pageToWorld('R', B.W, 0).project(CAM);
        const slope = (right.y-left.y) / Math.max(.01, right.x-left.x);
        const rim = horizontal => M.clamp(.5 + .5*(left.y + slope*(horizontal-left.x)), .74, .985);
        SZ.post.farLeft = rim(-1);
        SZ.post.farRight = rim(1);
      }
    }
  }

  /* ================================================================================== the rubber stamp: rests somewhere, you pick it up */
  var STAMP_PAGE = { side: 'R', x: 4.3, y: 8.85 };      // on the hero spread it stands on the right page
  var STAMP_DESK = V3(18.9, 0, 7.4);                      // elsewhere it waits on the desk
  var ST_ = D.st_ = { mode: 'rest', home: V3(), hop: 1, from: V3(), pos: V3(), held: 0, press: -1, n: 0, wob: 0 };
  function homeNow() {
    var def = S[cur.k] || {};
    if (!cur.turning && cur.k === 0 && HERO) return B.pageToWorld(STAMP_PAGE.side, STAMP_PAGE.x, STAMP_PAGE.y);
    if (!cur.turning && def.stampHome) return B.pageToWorld(def.stampHome.side, def.stampHome.x, def.stampHome.y);
    return STAMP_DESK.clone();
  }
  function stampHome(instant) {
    var h = homeNow();
    if (instant) { ST_.home.copy(h); ST_.pos.copy(h); ST_.hop = 1; return; }
    if (h.distanceTo(ST_.home) > 0.05) { ST_.from.copy(ST_.mode === 'rest' ? ST_.pos : ST_.home); ST_.home.copy(h); ST_.hop = 0; }
  }
  function pickStamp() { ST_.mode = 'held'; SZ.sfx.play('click'); }
  function putBack() { if (ST_.mode !== 'held') return; ST_.mode = 'rest'; ST_.from.copy(D.stamp.position); ST_.hop = 0; ST_.home.copy(homeNow()); SZ.sfx.play('press', 0.6); }
  D.putBack = putBack;
  function stampAt(hit) {
    if (ST_.press >= 0) return;
    ST_.press = 0; ST_.pressAt = { side: hit.side, cx: hit.cx, cy: hit.cy, k: cur.k };
  }
  var _sp = V3();
  function updateStamp(dt, hit) {
    var s = D.stamp, introOn = D.intro.on && D.intro.t < 3.2;
    if (introOn) return;
    if (ST_.press >= 0) {
      ST_.press += dt;
      var pa = ST_.pressAt, base = B.pageToWorld(pa.side, pa.cx, pa.cy);
      var down = ST_.press < 0.1 ? M.ei2(ST_.press / 0.1) : 1 - M.eo3((ST_.press - 0.1) / 0.24);
      if (ST_.press >= 0.1 && !ST_.stamped) {
        ST_.stamped = 1;
        var key = D.stampKeys[ST_.n++ % D.stampKeys.length], rot = (Math.random() - .5) * 0.5;
        var i = D.decals.add(key, pa.side, pa.cx, pa.cy, key === 'good' ? 3.4 : key === 'hi' ? 3.0 : 2.7, rot, ST_.n % 3 === 0 ? 1 : 0, 0.78 + Math.random() * 0.15);
        D.decalList[i] = { k: pa.k, side: pa.side };
        SZ.sfx.play('stamp');
      }
      s.position.set(base.x, base.y + 2.1 * (1 - down) + 0.02, base.z); s.rotation.set(0, -0.12, 0);
      s.scale.set(1, ST_.press > 0.1 && ST_.press < 0.2 ? 0.93 : 1, 1);
      if (ST_.press > 0.36) { ST_.press = -1; ST_.stamped = 0; if (!SZ.ptr.inside || SZ.ptr.type !== 'mouse') ST_.pos.copy(s.position); }
      return;
    }
    s.scale.setScalar(1);
    if (ST_.mode === 'held') {
      ST_.held = Math.min(1, ST_.held + dt * 4);
      var target = ST_.pos;
      if (hit && hit.point) target = _sp.copy(hit.point).setY(hit.point.y + 2.1);
      else if (D.deskPt) target = _sp.copy(D.deskPt).setY(2.4);
      ST_.pos.lerp(target, 1 - Math.exp(-dt * 18));
      var e = M.eo3(ST_.held);
      s.position.lerpVectors(ST_.home, ST_.pos, e);
      s.rotation.set(SZ.ptr.sy * 0.1, -0.12, -SZ.ptr.sx * 0.08);
      return;
    }
    // resting (or hopping home)
    ST_.held = 0;
    stampHome(false);
    if (ST_.hop < 1) {
      ST_.hop = Math.min(1, ST_.hop + dt / 0.5); var h = M.eio(ST_.hop);
      s.position.lerpVectors(ST_.from, ST_.home, h); s.position.y += Math.sin(h * Math.PI) * 3.0;
      s.rotation.set(Math.sin(h * Math.PI) * 0.25, -0.12, 0);
    } else {
      ST_.wob = M.damp(ST_.wob, ST_.hover ? 1 : 0, 10, dt);
      s.position.copy(ST_.home); s.position.y += ST_.wob * (0.35 + Math.sin(SZ.time * 9) * 0.08);
      s.rotation.set(0, -0.12 + ST_.wob * Math.sin(SZ.time * 7) * 0.06, ST_.wob * 0.05);
    }
    ST_.pos.copy(s.position);
  }
  var stampRay = new T.Raycaster();
  function overStamp(px, py) {
    ndc.set(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1); stampRay.setFromCamera(ndc, CAM);
    return stampRay.intersectObject(D.stamp, true).length > 0;
  }

  /* ================================================================================== interaction */
  var ray = new T.Raycaster(), ndc = new T.Vector2(), _plane = new T.Plane(new T.Vector3(0, 1, 0), 0), _dp = V3();
  var I = D.I = { drag: null, pick: null };
  var tip;
  function pickAt(px, py) {
    ndc.set(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, CAM);
    D.deskPt = ray.ray.intersectPlane(_plane, _dp) ? _dp : null;
    return B.pick(ray.ray);
  }
  function canPick() { return D.ready && D.intro.t >= 6.0 && !cur.turning && !R.on; }
  function inCorner(hit) { return hit && hit.side === 'R' && hit.cx > B.W - 2.7 && hit.cy > B.H - 3.3 && cur.k < S.length - 1; }
  function heroOn() { return HERO && cur.k === 0; }
  function itemAt(hit) {
    if (!hit) return null;
    if (heroOn()) { var h = HERO.hitTest(hit.side, hit.cx, hit.cy); return h ? { hero: h } : null; }
    var c = C.hitTest(cur.k, hit.side, hit.cx, hit.cy); return c ? { content: c } : null;
  }

  function setupInput() {
    tip = document.getElementById('tip');
    var cv = document.getElementById('gl');
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('contextmenu', function (e) { if (ST_.mode === 'held') { e.preventDefault(); putBack(); } });
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);
    addEventListener('keydown', function (e) {
      if (D.intro.t < 6.6 && D.intro.on) { skipIntro(); return; }
      if (e.key === 'Escape') putBack();
      if(document.querySelector("dialog[open]"))return; var tag = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA|BUTTON/.test(tag)) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); D.step(1); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); D.step(-1); }
    });
    addEventListener('wheel', function () { if (D.intro.t < 6.6 && D.intro.on) skipIntro(); }, { passive: true });
    var sb = document.getElementById('skip'); if (sb) sb.addEventListener('click', skipIntro);
    var snd = document.getElementById('snd'); if (snd) { snd.setAttribute('aria-pressed', SZ.sfx.on ? 'true' : 'false'); snd.addEventListener('click', function () { SZ.sfx.set(!SZ.sfx.on); snd.setAttribute('aria-pressed', SZ.sfx.on ? 'true' : 'false'); if (SZ.sfx.on) { SZ.sfx.unlock(); SZ.sfx.play('click'); } }); }
    SZ.$$('[data-go]').forEach(function (a) { a.addEventListener('click', function (e) { if (!D.ready) return; e.preventDefault(); goSection(a.getAttribute('data-go')); }); });
  }
  function skipIntro() { if (D.intro.t < 6.6) D.intro.speed = 7; }
  var SECT = { work: 'index', exp: 'exp', ability: 'ability', play: 'play', contact: 'contact', top: S[0] && S[0].id };
  function goSection(name, instant) {
    var id = SECT[name] || name, idx = -1;
    for (var i = 0; i < S.length; i++) if (S[i].id === id) idx = i;
    if (idx < 0) return;
    if (instant) { C.sync(idx); D.goTo(idx, true); } else D.goTo(idx, false);
  }
  D.goSection = goSection;
  D.proj = function (x, y, z) { var p = V3(x, y, z).project(CAM); return [Math.round((p.x + 1) / 2 * innerWidth), Math.round((1 - p.y) / 2 * innerHeight)]; };
  D.screenOf = function (side, cx, cy) { var p = B.pageToWorld(side, cx, cy).project(CAM); return [Math.round((p.x + 1) / 2 * innerWidth), Math.round((1 - p.y) / 2 * innerHeight)]; };

  function onDown(e) {
    if (!canPick() || e.button === 2) return;
    var hit = pickAt(e.clientX, e.clientY);
    // the stamp: pick up / stamp / put back
    if (ST_.mode !== 'held' && ST_.press < 0 && overStamp(e.clientX, e.clientY)) { pickStamp(); I.ate = true; return; }
    if (ST_.mode === 'held') { I.ate = true; if (hit) stampAt(hit); else putBack(); return; }
    if (!hit) return;
    var it = itemAt(hit);
    if (!it && inCorner(hit)) { I.corner = false; D.goTo(cur.k + 1, false); return; }
    if (it && it.hero) {
      var h = it.hero;
      if (h.kind === 'sticker' || h.kind === 'print') { I.drag = { hero: h.h, off: { x: h.h.st.x - hit.cx, y: h.h.st.y - hit.cy } }; HERO.grab(h.h, hit.cx, hit.cy); SZ.sfx.play('peel'); }
      else if (h.kind === 'tape') { I.drag = { tape: h.h, x0: e.clientX, y0: e.clientY }; HERO.tapeGrab(h.h, h.end); SZ.sfx.play('tape', 0.6); }
      else if (h.kind === 'todo') I.todoDown = h.i;
      return;
    }
    if (it && it.content) { I.drag = { content: C.down(cur.k, it.content, hit) }; return; }
  }
  function onUp(e) {
    if (I.ate) { I.ate = false; return; }
    if (I.drag) {
      var d = I.drag; I.drag = null;
      if (d.hero) { HERO.release(d.hero); SZ.sfx.play('stick'); }
      else if (d.tape) { HERO.tapeRelease(d.tape); SZ.sfx.play('press'); }
      else if (d.content) C.up(d.content, pickAt(e.clientX, e.clientY));
      return;
    }
    if (I.todoDown != null && HERO) {
      var hit0 = pickAt(e.clientX, e.clientY), it0 = hit0 && HERO.hitTest(hit0.side, hit0.cx, hit0.cy);
      if (it0 && it0.kind === 'todo' && it0.i === I.todoDown) {
        var bx = HERO.todoBoxes[it0.i];
        if (!HERO.todoDone[it0.i]) { HERO.todoDone[it0.i] = 1; var di = D.decals.add('check', 'R', bx.x + bx.s / 2 + 0.06, bx.y + bx.s / 2 - 0.08, 0.86, -0.08, 2, 0.95); D.decalList[di] = { k: 0, side: 'R' }; SZ.sfx.play('pen'); }
        var go = HERO.todo[it0.i].go; setTimeout(function () { goSection(go); }, 380);
      }
      I.todoDown = null;
    }
  }

  function updateInteraction(dt) {
    var p = SZ.ptr, label = '', hit = null, it = null, cursor = '';
    var mouse = p.type === 'mouse';
    if (canPick() && p.inside && (mouse || ST_.mode === 'held')) { hit = pickAt(p.x, p.y); I.pick = hit; }
    ST_.hover = false;
    if (ST_.mode === 'held') {
      label = hit ? '点一下盖章 · Esc / 右键放回' : '点桌面放回印章';
      cursor = 'none';
      if (heroOn()) HERO.hover(null, null); else C.hover(cur.k, null);
    } else if (I.drag) {
      var d = I.drag;
      if (d.hero && hit) { HERO.dragTo(d.hero, hit.side, hit.cx + d.off.x, hit.cy + d.off.y, dt); label = '松开 · 贴上'; }
      else if (d.tape) { HERO.tapePull(d.tape, M.sat(0.35 + Math.hypot(p.x - d.x0, p.y - d.y0) / 240)); label = '撕起来了'; }
      else if (d.content) { C.drag(d.content, hit, dt); label = d.content.mode === 'rotate' ? '转一转' : d.content.mode === 'move' ? '松开 · 贴上' : ''; }
      cursor = 'grabbing';
    } else if (canPick() && mouse && p.inside && overStamp(p.x, p.y) && ST_.press < 0) {
      ST_.hover = true; label = '拿起印章'; cursor = 'grab';
      if (heroOn()) HERO.hover(null, null); else C.hover(cur.k, null);
    } else if (hit) {
      var x = itemAt(hit);
      I.corner = !x && inCorner(hit);
      if (x && x.hero) { it = x.hero; HERO.hover(it, hit); label = it.kind === 'tape' ? '撕一下胶带' : it.kind === 'todo' ? '打勾 · 翻到 ' + HERO.todo[it.i].page : it.kind === 'print' ? '拖动' : '撕下来 · 换个地方贴'; cursor = it.kind === 'todo' ? 'pointer' : 'grab'; }
      else if (x && x.content) { it = x.content; C.hover(cur.k, it); label = C.label(it); cursor = it.kind === 'region' || (it.h && (it.h.flags.click || it.h.flags.toggle)) ? 'pointer' : 'grab'; }
      else { if (heroOn()) HERO.hover(null, null); else C.hover(cur.k, null); }
      if (I.corner) { label = '翻到下一页 →'; cursor = 'pointer'; }
    } else {
      I.corner = false;
      if (D.ready) { if (heroOn()) HERO.hover(null, null); else if (C) C.hover(cur.k, null); }
    }
    if (!hit) I.corner = false;
    updateStamp(dt, hit);
    document.body.style.cursor = cursor;
    if (tip) {
      tip.textContent = label; tip.style.transform = 'translate(' + (p.x + 18) + 'px,' + (p.y + 16) + 'px)';
      tip.classList.toggle('on', !!label && p.inside && mouse);
    }
  }

  /* ================================================================================== intro (home only) */
  function introPose(t) {
    HERO.pose(t);
    HERO.L.write = HERO.R.write = M.sat(t / 8);
    // the rubber stamp prints today's date, then stands on the page until you pick it up
    var s = D.stamp, p0 = V3(26, 0, 7.5), tgt = B.pageToWorld('R', 3.55, 3.05), home = B.pageToWorld(STAMP_PAGE.side, STAMP_PAGE.x, STAMP_PAGE.y);
    var a = M.seg(t, 1.6, 2.15), d = M.seg(t, 2.15, 2.32), u = M.seg(t, 2.32, 2.6), r = M.seg(t, 2.6, 3.2);
    var hov = 2.6;
    if (t < 1.6) { s.position.copy(p0); s.rotation.set(0, 0.3, 0); s.scale.set(1, 1, 1); return; }
    if (t >= 3.2) { if (!D._settled) { D._settled = 1; ST_.home.copy(home); ST_.pos.copy(home); ST_.hop = 1; s.position.copy(home); s.rotation.set(0, -0.12, 0); s.scale.set(1, 1, 1); } return; }
    var pos = new T.Vector3();
    if (a < 1) { var e = M.eio(a); pos.lerpVectors(p0, tgt, e); pos.y = M.lerp(p0.y, tgt.y + hov, e) + Math.sin(e * Math.PI) * 4; s.rotation.set(Math.sin(e * Math.PI) * 0.3, M.lerp(0.3, -0.07, e), 0); s.scale.set(M.lerp(1, 1.55, e), 1, M.lerp(1, 0.85, e)); }
    else if (d < 1 || u < 1) { var dn = d < 1 ? M.ei2(d) : 1 - M.eo3(u); pos.copy(tgt); pos.y = tgt.y + hov * (1 - dn); s.rotation.set(0, -0.07, 0); var sq = d >= 1 && u < 0.3 ? 1 - Math.sin(u / 0.3 * Math.PI) * 0.08 : 1; s.scale.set(1.55, sq, 0.85); if (d >= 1 && !D._stamped) { D._stamped = 1; SZ.sfx.play('stamp'); } }
    else { var e2 = M.eio(r); pos.lerpVectors(tgt, home, e2); pos.y = M.lerp(tgt.y + hov, home.y, e2) + Math.sin(e2 * Math.PI) * 2.2; s.rotation.set(-Math.sin(e2 * Math.PI) * 0.2, -0.07 - 0.05 * e2, 0); s.scale.set(M.lerp(1.55, 1, e2), 1, M.lerp(0.85, 1, e2)); }
    s.position.copy(pos);
  }

  /* ================================================================================== toast + save a page as PNG */
  SZ.toast = function (msg) {
    var el = document.getElementById('toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(function () { el.classList.remove('on'); }, 1800);
  };
  // render one page straight from above (orthographic, with its stickers, tape and stamps) and download it
  D.savePage = function (side) {
    var r = ST.renderer, W2 = 1110, H2 = 1575, size = r.getSize(new T.Vector2()), pr = r.getPixelRatio();
    var c0 = B.pageToWorld(side, B.W / 2, B.H / 2), m = 0.35;
    var cam = new T.OrthographicCamera(-B.W / 2 - m, B.W / 2 + m, B.H / 2 + m, -B.H / 2 - m, 1, 200);
    cam.position.set(c0.x, 60, c0.z); cam.up.set(0, 0, -1); cam.lookAt(c0.x, 0, c0.z); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    var amt = SZ.post.amt, vig = SZ.post.compM.uniforms.uVig.value, saveCam = ST.camera;
    SZ.post.amt = 0; SZ.post.compM.uniforms.uVig.value = 0; D.stamp.visible = false; ST.camera = cam;
    r.setPixelRatio(1); r.setSize(W2, H2, false); SZ.post.resize();
    ST.render();
    var url = r.domElement.toDataURL('image/png');
    ST.camera = saveCam; D.stamp.visible = true; SZ.post.amt = amt; SZ.post.compM.uniforms.uVig.value = vig;
    r.setPixelRatio(pr); r.setSize(size.x, size.y, false); SZ.post.resize(); ST.render();
    var a = document.createElement('a'); a.download = '欣颖的设计手账-我的一页.png'; a.href = url; document.body.appendChild(a); a.click(); a.remove();
    SZ.toast('已保存这一页 ✓'); SZ.sfx.play('stamp', 0.6);
  };

  /* ================================================================================== frame */
  var gob = { a: 0 };
  var perf = { last: 0, acc: 0, n: 0, t0: performance.now() };
  function adapt() {
    var now = performance.now(), d = perf.last ? now - perf.last : 16; perf.last = now;
    if (Q.dpr || now - perf.t0 < 2500 || document.hidden) return;
    perf.acc += Math.min(d, 100); perf.n++;
    if (perf.n >= 90) {
      var avg = perf.acc / perf.n, r = ST.renderer, pr = r.getPixelRatio();
      if (avg > 23 && pr > ST.minDpr) { r.setPixelRatio(Math.max(ST.minDpr, pr - 0.25)); ST.resize(); }
      perf.acc = 0; perf.n = 0;
    }
  }
  function frame(dt) {
    adapt();
    var it = D.intro;
    if (HERO) {
      if (it.on && it.t < 8.2 && !it.freeze) it.t += dt * it.speed;
      if (it.on && it.t < 8.2) introPose(it.t); else if (!D._posed) { introPose(99); D._posed = 1; }
    }
    document.documentElement.classList.toggle('intro-on', it.on && it.t < 6.0);
    var u = R.on ? riffleStep(dt) : SZ.scroll.y / innerHeight;
    if (it.on && it.t < 6.0) u = 0;
    var st = D.st = scrollState(u);
    I.peek = M.damp(I.peek || 0, I.corner ? 0.075 : 0, 8, dt);
    if (st.f > 0.0005 || I.peek < 0.002) applySpread(st.k, st.f, false, dt); else applySpread(st.k, I.peek, true, dt);
    updateCamera(st, dt);
    updateInteraction(dt);
    if (HERO) HERO.update(dt);
    gob.a += dt; var g = SZ.U.uGoboOff.value; g.set(Math.sin(gob.a * 0.21) * 0.012 + gob.a * 0.0011, Math.cos(gob.a * 0.17) * 0.01, Math.sin(gob.a * 0.33 + 1) * 0.02, Math.cos(gob.a * 0.27) * 0.015 - gob.a * 0.0008);
    var pi = document.getElementById('pg');
    if (pi) { var k = st.f > 0.5 ? st.k + 1 : st.k; var txt = S[k] ? 'p.' + String(k * 2 + 1).padStart(2, '0') + ' – ' + String(k * 2 + 2).padStart(2, '0') + ' · ' + S[k].title : ''; if (pi.textContent !== txt) pi.textContent = txt; }
    if (D.onFrame) D.onFrame(st, dt);
    ST.render();
  }

  document.addEventListener('DOMContentLoaded', function () { D.boot().catch(function (e) { if (!Q.nogl) console.error(e); location.replace('reader.html?nogl'); }); });
})();
