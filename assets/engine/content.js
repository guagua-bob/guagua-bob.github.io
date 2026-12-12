/* 欣颖的设计手账 · content runtime for every spread after the first: page canvases, things stuck on the pages
   (tape, prints, stickers, translucent vellum), their entrances, how they follow a turning leaf, and play (drag, peel,
   tear, rotate, click). Spread definitions live in chapters.js; spread 0 (the hero) has its own module. */
(function () {
  'use strict';
  var SZ = window.SZ, M = SZ.M, T = window.THREE;
  var C = SZ.content = { live: {}, pages: {} };
  var B = function () { return SZ.book; };

  /* ------------------------------------------------------------------------------------------- images (data URIs) */
  var imgCache = {};
  SZ.img = function (key) {
    if (!imgCache[key]) imgCache[key] = SZ.TEX[key] ? SZ.loadImg(SZ.TEX[key]) : Promise.reject(new Error('no tex ' + key));
    return imgCache[key];
  };

  /* ------------------------------------------------------------------------------------------- which surface a page side is on */
  // K = resting spread, turning = a leaf K -> K+1 is in the air
  C.mapSide = function (k, side, K, turning) {
    if (k === K) {
      if (side === 'L') return { surf: 0, mir: 1, sgn: 1, vis: 1, under: turning ? 'L' : null };
      return turning ? { surf: 2, mir: 0, sgn: 1, vis: 1 } : { surf: 1, mir: 0, sgn: 1, vis: 1 };
    }
    if (turning && k === K + 1) {
      if (side === 'L') return { surf: 2, mir: 1, sgn: -1, vis: 1 };
      return { surf: 1, mir: 0, sgn: 1, vis: 1, under: 'R' };
    }
    return { surf: 1, mir: 0, sgn: 1, vis: 0 };
  };
  // is a spot on a resting page already under the leaf? (side 'L' = left page under a landing leaf, 'R' = page revealed under a lifting leaf)
  var _P = new T.Vector3();
  C.covered = function (side, x, y, ang, len) {
    var n = len ? 3 : 1;
    for (var i = 0; i < n; i++) {
      var t = n > 1 ? i / (n - 1) * len : 0;
      B().pageToWorld(side, x + Math.cos(ang || 0) * t, y + Math.sin(ang || 0) * t, _P);
      if (B().leafAbove(_P) < 0.22) return true;
    }
    return false;
  };

  /* ------------------------------------------------------------------------------------------- pages */
  C.page = function (k, side) {
    var S = SZ.SPREADS; if (k < 0 || k >= S.length) return null;
    if (k === 0 && SZ.hero) return side === 'L' ? SZ.hero.L : SZ.hero.R;
    var key = k + side; if (C.pages[key]) return C.pages[key];
    var def = S[k], pg = new SZ.Page({ grid: (def.grid && def.grid[side]) || 'dot', seed: k * 2 + (side === 'L' ? 0 : 1) + 11 });
    pg.k = k; pg.side = side; pg.write = 0;
    (side === 'L' ? def.L : def.R)(pg, C.ctx(k));
    pg.commit(); C.pages[key] = pg; return pg;
  };
  C.ctx = function (k) { return C.live[k] || (C.live[k] = new Spread(k, SZ.SPREADS[k])); };

  /* ------------------------------------------------------------------------------------------- a live spread */
  function Spread(k, def) {
    this.k = k; this.def = def; this.items = []; this.tapes = null; this.systems = []; this.regions = []; this.textures = [];
    this.t = -1; this.ready = false; this.building = false; this.st = {};
  }
  C.Spread = Spread;
  var SP = Spread.prototype;

  SP.atlas = function (entries, size) {
    var a = SZ.atlas(entries, size || 2048);
    a.alpha = a.canvas.getContext('2d').getImageData(0, 0, a.canvas.width, a.canvas.height).data;
    this.textures.push(a.tex); return a;
  };
  SP.layer = function (atlas, opts) { var L = new SZ.Items(atlas.tex, (opts && opts.max) || 32, opts); L.atlas = atlas; this.systems.push(L); return L; };
  // a print / sticker / card from an atlas layer
  SP.item = function (layer, key, side, x, y, w, rot, o) {
    o = o || {};
    var e = layer.atlas.map[key]; if (!e) { console.warn('no atlas entry', key); return null; }
    var h = layer.add({ vis: 0, x: x, y: y, w: w, rot: rot || 0, rect: e.rect, aspect: e.aspect, z: o.z || 0.03, bow: o.bow || 0, stiff: o.stiff || 0, matte: o.matte || 0, develop: o.develop, alpha: o.alpha, clip: o.clip });
    h.key = key; h.atlas = layer.atlas; h.w = w; h.hgt = w * e.aspect; h.z = o.z || 0.03; h.bow = o.bow || 0; h.stiff = o.stiff || 0; h.matte = o.matte || 0;
    h.side = side; h.st = { x: x, y: y, rot: rot || 0 }; h.base = { x: x, y: y, rot: rot || 0, side: side };
    h.peel = o.peel || 0; h.peelT = o.peel || 0; h.peelAng = o.peelAng == null ? -0.7 : o.peelAng; h.hv = 0; h.hvAng = -0.7; h.lift = 0; h.liftT = 0;
    h.f = [o.develop == null ? 1 : o.develop, o.alpha == null ? 1 : o.alpha, o.clip == null ? 1 : o.clip, 0];
    h.enter = o.enter || null; h.hidden = !!o.hidden; h.flags = o.flags || {}; h.kind = o.kind || 'print'; h.sp = this;
    this.items.push(h); return h;
  };
  SP.tape = function (side, o) {
    if (!this.tapes) { this.tapes = new SZ.Tapes(o && o.max || 64); this.systems.push(this.tapes); }
    var h = this.tapes.add(Object.assign({ surf: 1, mir: 0 }, o, { vis: 0 }));
    h.side = side; h.q = o.q == null ? 1 : o.q; h.drop = 0; h.endL = 0; h.startL = 0; h.endT = 0; h.startT = 0; h.pull = 0;
    h.enter = o.enter || null; h.hidden = !!o.hidden; h.kind = 'tape'; h.sp = this;
    this.items.push(h); return h;
  };
  // clickable areas drawn on the page canvas (links, rows, buttons)
  SP.region = function (side, x0, y0, x1, y1, o) { var r = Object.assign({ side: side, r: [x0, y0, x1, y1], kind: 'region' }, o); this.regions.push(r); return r; };
  SP.dispose = function () {
    this.systems.forEach(function (s) { s.dispose(); }); this.textures.forEach(function (t) { t.dispose(); });
    this.systems = []; this.items = []; this.tapes = null; this.ready = false;
  };

  /* ------------------------------------------------------------------------------------------- lifecycle */
  C.sync = function (K) {
    var S = SZ.SPREADS;
    for (var k = Math.max(1, K - 1); k <= Math.min(S.length - 1, K + 2); k++) C.build(k);
    Object.keys(C.live).forEach(function (key) {
      var k = +key, sp = C.live[key];
      if (Math.abs(k - K) > 3 && sp.ready) { sp.dispose(); delete C.live[key]; }
    });
    Object.keys(C.pages).forEach(function (key) {
      var k = parseInt(key, 10);
      if (Math.abs(k - K) > 3) { C.pages[key].tex.dispose(); if (C.pages[key].rvTex) C.pages[key].rvTex.dispose(); delete C.pages[key]; }
    });
  };
  C.build = function (k) {
    var sp = C.ctx(k); if (sp.ready || sp.building) return;
    C.page(k, 'L'); C.page(k, 'R');
    sp.building = true;
    var p = sp.def.build ? sp.def.build(sp) : null;
    Promise.resolve(p).then(function () { sp.building = false; sp.ready = true; sp.dirty = true; }).catch(function (e) { console.error('spread ' + k, e); sp.building = false; sp.ready = true; });
  };

  /* ------------------------------------------------------------------------------------------- per frame */
  C.update = function (K, F, turning, dt) {
    Object.keys(C.live).forEach(function (key) {
      var sp = C.live[key], k = +key;
      if (!sp.ready) return;
      var mL = C.mapSide(k, 'L', K, turning), mR = C.mapSide(k, 'R', K, turning);
      var RF = SZ.home && SZ.home.R, passing = RF && RF.on && k !== RF.to && k !== RF.from;
      if (passing) { mL = { vis: 0 }; mR = { vis: 0 }; }
      var near = mL.vis || mR.vis;
      // entrance clock: starts when the spread is resting (or nearly landed), then keeps running
      if (sp.t < 0 && !passing && ((K === k && !turning) || (K === k - 1 && turning && F > 0.82))) sp.t = 0;
      if (sp.t >= 0) sp.t += dt;
      var w = sp.t < 0 ? 0 : M.sat(sp.t / (sp.def.writeDur || 2.6));
      var pl = C.pages[k + 'L'], pr = C.pages[k + 'R']; if (pl) pl.write = w; if (pr) pr.write = w;
      for (var si = 0; si < sp.systems.length; si++) sp.systems[si].mesh.visible = !!(near || sp.dirty);
      if (!near && !sp.dirty) return;
      sp.dirty = near;
      if (sp.def.tick && sp.t >= 0) sp.def.tick(sp, dt, K === k && !turning);
      var kk = 1 - Math.exp(-dt * 14), kl = 1 - Math.exp(-dt * 9);
      for (var i = 0; i < sp.items.length; i++) {
        var h = sp.items[i], m = h.side === 'L' ? mL : mR;
        var vis = m.vis && !h.hidden ? 1 : 0;
        var ip = h.enter ? enterPose(h, sp.t) : null;
        if (ip && ip.hide) vis = 0;
        if (h.kind === 'tape') {
          h.endL += (h.endT - h.endL) * kk; h.startL += (h.startT - h.startL) * kk;
          var q = ip ? ip.q : h.q, drop = ip ? ip.drop : 0;
          if (vis && m.under && C.covered(m.under, h.o.x, h.o.y, h.o.ang, h.o.len)) vis = 0;
          h.sys.set(h, 'iC', q, Math.max(h.endL, h.pull && h.end === 1 ? h.pull : 0), drop, Math.max(h.startL, h.pull && h.end === 0 ? h.pull : 0));
          h.sys.set(h, 'iD', m.surf, m.mir, m.sgn, vis);
          continue;
        }
        h.lift += (h.liftT - h.lift) * kl; h.peel += (h.peelT - h.peel) * kk;
        var s = h.st, x = s.x + (ip ? ip.dx : 0), y = s.y + (ip ? ip.dy : 0), rot = s.rot + (ip ? ip.drot : 0);
        var peel = Math.max(h.peel, h.hv, ip ? ip.peel : 0), ang = ip && ip.peel > Math.max(h.peel, h.hv) ? (h.enter.peelAng == null ? -2.2 : h.enter.peelAng) : (h.peel >= h.hv ? h.peelAng : h.hvAng);
        var lift = h.lift + (ip ? ip.lift : 0);
        if (vis && m.under && (C.covered(m.under, s.x, s.y) || C.covered(m.under, s.x + h.w * 0.45, s.y) || C.covered(m.under, s.x - h.w * 0.45, s.y))) vis = 0;
        h.sys.set(h, 'iA', x, y, rot, h.w);
        h.sys.set(h, 'iC', peel, ang, h.z + (h.dragging ? 0.08 : 0), null);
        h.sys.set(h, 'iD', m.surf, m.mir, m.sgn, vis);
        h.sys.set(h, 'iE', h.bow + (ip ? ip.bow : 0) + h.lift * 0.06, lift, h.stiff, h.matte);
        h.sys.set(h, 'iF', h.f[0], h.f[1], h.f[2], h.f[3]);
      }
    });
  };
  // entrance: {t0, dur, from:[dx,dy,drot], lift, peel, peelAng} for prints; {t0, lay} for tape
  function enterPose(h, t) {
    var E = h.enter;
    if (t < 0) return { hide: true, q: 0, drop: 0, dx: 0, dy: 0, drot: 0, lift: 0, peel: 0, bow: 0 };
    if (h.kind === 'tape') {
      var s = E.t0 || 0, a = M.seg(t, s, s + 0.26), q = M.seg(t, s + 0.12, s + 0.12 + (E.lay || 0.42));
      if (t >= s + 0.12 && !h._snd) { h._snd = 1; SZ.sfx.play(E.snd || 'tape', 0.45); }
      return { hide: t < s, drop: 1.4 * (1 - M.eo3(a)), q: M.eio(q) };
    }
    var a2 = M.seg(t, E.t0, E.t0 + E.dur), e = M.eo3(a2), land = M.seg(t, E.t0 + E.dur * 0.62, E.t0 + E.dur + 0.22);
    if (a2 >= 1 && !h._snd) { h._snd = 1; SZ.sfx.play(E.snd || 'stick', 0.55); }
    if (land >= 1 && a2 >= 1) { h.enter = null; return null; }
    var fr = E.from || [0, -1.2, 0];
    return { hide: t < E.t0, dx: fr[0] * (1 - e), dy: fr[1] * (1 - e), drot: (fr[2] || 0) * (1 - e), lift: (E.lift || 1.6) * (1 - M.eo5(a2)) + Math.sin(a2 * Math.PI) * 0.5, peel: (E.peel || 0) * (1 - M.eio(land)), bow: (1 - land) * 0.4 };
  }

  /* ------------------------------------------------------------------------------------------- play */
  function alphaAt(h, lx, ly) {
    var a = h.atlas, r = h.sys.I.a.iR.array, o = h.i * 4;
    var u = M.lerp(r[o], r[o + 2], lx / h.w + 0.5), v = M.lerp(r[o + 1], r[o + 3], ly / h.hgt + 0.5);
    var W = a.canvas.width, px = Math.floor(u * W), py = Math.floor(v * W);
    return a.alpha[(py * W + px) * 4 + 3];
  }
  // topmost interactive thing under (side, cx, cy) on spread k
  C.hitTest = function (k, side, cx, cy) {
    var sp = C.live[k]; if (!sp || !sp.ready) return null;
    var best = null, bz = -1;
    sp.items.forEach(function (h) {
      if (h.side !== side || h.hidden || h.kind === 'tape' || h.enter) return;
      var fl = h.flags; if (!fl.move && !fl.click && !fl.tear && !fl.rotate && !fl.toggle) return;
      var dx = cx - h.st.x, dy = cy - h.st.y, c = Math.cos(-h.st.rot), s = Math.sin(-h.st.rot);
      var lx = c * dx - s * dy, ly = s * dx + c * dy;
      if (Math.abs(lx) > h.w / 2 || Math.abs(ly) > h.hgt / 2) return;
      if (fl.round && Math.hypot(lx, ly) > h.w / 2) return;
      if (!fl.box && alphaAt(h, lx, ly) < 100) return;
      var z = h.z + (fl.zBias || 0);
      if (z > bz) { bz = z; best = { kind: 'item', h: h, lx: lx, ly: ly }; }
    });
    if (best) return best;
    for (var i = 0; i < sp.regions.length; i++) { var r = sp.regions[i]; if (r.side === side && cx > r.r[0] && cx < r.r[2] && cy > r.r[1] && cy < r.r[3]) return { kind: 'region', r: r }; }
    return null;
  };
  C.label = function (it) {
    if (!it) return '';
    if (it.kind === 'region') return typeof it.r.label === 'function' ? it.r.label() : (it.r.label || '');
    var fl = it.h.flags; return typeof fl.label === 'function' ? fl.label(it.h) : (fl.label || (fl.move ? '拖动' : ''));
  };
  var hoverKey = null;
  C.hover = function (k, it) {
    var sp = C.live[k];
    if (sp) sp.items.forEach(function (h) { if (h.kind !== 'tape' && !h.dragging && !(it && it.h === h)) h.hv += (0 - h.hv) * 0.2; });
    if (it && it.kind === 'item') {
      var h = it.h, fl = h.flags;
      if (!h.dragging && fl.hoverPeel !== 0) { h.hv += ((fl.hoverPeel || (fl.move ? 0.16 : 0.08)) - h.hv) * 0.2; h.hvAng = fl.hoverAng != null ? fl.hoverAng : Math.atan2(it.ly, it.lx); }
      if (fl.onHover) fl.onHover(h);
    }
    if (it && it.kind === 'region' && it.r.onHover) it.r.onHover(it.r);
    var key = it ? (it.kind === 'item' ? 'i' + it.h.i + it.h.key : 'r' + it.r.r.join()) : null;
    if (key && key !== hoverKey) SZ.sfx.play('tick', 0.2);
    hoverKey = key;
  };
  // pointer down on an item: returns a drag session or null
  C.down = function (k, it, hit) {
    if (!it) return null;
    if (it.kind === 'region') return { region: it.r, x0: hit.cx, y0: hit.cy, side: hit.side };
    var h = it.h, fl = h.flags;
    var d = { h: h, x0: hit.cx, y0: hit.cy, side: hit.side, off: { x: h.st.x - hit.cx, y: h.st.y - hit.cy }, moved: 0, lx: it.lx, ly: it.ly };
    if (fl.rotate) { d.mode = 'rotate'; d.a0 = Math.atan2(hit.cy - h.st.y, hit.cx - h.st.x); d.r0 = h.st.rot; SZ.sfx.play('tick', 0.4); return d; }
    if (fl.tear && !h.torn) { d.mode = 'tear'; return d; }
    if (fl.move || h.torn) { d.mode = 'move'; grab(h, hit.cx, hit.cy); SZ.sfx.play('peel', 0.7); return d; }
    d.mode = 'click'; return d;
  };
  C.drag = function (d, hit, dt) {
    if (!hit || !d) return;
    d.moved = Math.max(d.moved, Math.hypot(hit.cx - d.x0, hit.cy - d.y0));
    var h = d.h;
    if (d.mode === 'move') dragTo(h, hit.side, hit.cx + d.off.x, hit.cy + d.off.y, dt);
    else if (d.mode === 'rotate') { var a = Math.atan2(hit.cy - h.st.y, hit.cx - h.st.x); var prev = h.st.rot; h.st.rot = d.r0 + angDiff(a, d.a0); if (h.flags.onRotate) h.flags.onRotate(h, h.st.rot - prev); }
    else if (d.mode === 'tear') {
      var dist = Math.hypot(hit.cx - d.x0, hit.cy - d.y0);
      h.peelT = M.sat(dist / 2.2) * 0.35; h.peelAng = Math.atan2(hit.cy - d.y0, hit.cx - d.x0) - h.st.rot;
      if (dist > 1.1) { h.torn = true; SZ.sfx.play('tear'); if (h.flags.onTear) h.flags.onTear(h); d.mode = 'move'; d.off = { x: h.st.x - hit.cx, y: h.st.y - hit.cy }; grab(h, hit.cx, hit.cy); }
    }
  };
  C.up = function (d, hit) {
    if (!d) return;
    if (d.region) { if (d.region.click && hit && hit.side === d.side && Math.hypot(hit.cx - d.x0, hit.cy - d.y0) < 0.6) d.region.click(d.region); return; }
    var h = d.h;
    if (d.mode === 'move') { release(h); SZ.sfx.play('stick'); }
    else if (d.mode === 'tear') { h.peelT = 0; }
    else if (d.mode === 'rotate') { if (h.flags.onRotateEnd) h.flags.onRotateEnd(h); }
    if (d.moved < 0.5 && (h.flags.click || h.flags.toggle)) { if (h.flags.toggle) h.flags.toggle(h); else h.flags.click(h, d.lx, d.ly); }
  };
  function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
  function grab(h, cx, cy) {
    h.dragging = true; h.liftT = 1.5; h.hv = 0;
    var dx = cx - h.st.x, dy = cy - h.st.y, c = Math.cos(-h.st.rot), s = Math.sin(-h.st.rot);
    h.peelAng = Math.atan2(s * dx + c * dy, c * dx - s * dy); h.peel = Math.max(h.peel, 0.4); h.peelT = 0.12; h.vx = 0;
  }
  function dragTo(h, side, x, y, dt) {
    var s = h.st; if (side !== h.side) h.side = side;
    var k = 1 - Math.exp(-dt * 22), px = s.x;
    s.x += (x - s.x) * k; s.y += (y - s.y) * k;
    var vx = (s.x - px) / Math.max(dt, 1e-3); h.vx = M.lerp(h.vx || 0, vx, 0.2);
    s.rot = M.lerp(s.rot, h.base.rot + M.clamp(h.vx * 0.012, -0.35, 0.35), 0.15);
  }
  function release(h) { h.dragging = false; h.liftT = 0; h.peel = Math.max(h.peel, 0.35); h.peelT = 0; h.peelAng += Math.PI; h.base.rot = h.st.rot; }
  C.anyDragging = function () { return false; };
})();
