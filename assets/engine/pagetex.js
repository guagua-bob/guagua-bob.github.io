/* 欣颖的设计手账 · page canvases: printed furniture, handwriting, stamps, highlighter, write-on reveal map */
(function () {
  'use strict';
  var SZ = window.SZ, M = SZ.M, T = window.THREE;

  var FONT = SZ.FONT = {
    hand: '"Xiaolai SC", "Xiaolai", cursive',
    print: '"Neo XiHei", "PingFang SC", "Microsoft YaHei", sans-serif',
    disp: '"Smiley Sans", "Neo XiHei", sans-serif',
    mono: '"Courier Prime", "Courier New", "Neo XiHei", monospace',
    label: '"Oswald", "Arial Narrow", sans-serif'
  };
  var INK = SZ.INK = { pen: '#232a4e', blue: '#1f45e0', coral: '#ff5a3c', grey: '#8d90a3', print: '#7e84a0', green: '#2fae58', pink: '#e6489f' };

  function Page(opts) {
    opts = opts || {};
    this.W = 14.8; this.H = 21.0;
    this.s = opts.px || (SZ.mobile() ? 78 : 100);          // canvas px per cm
    var c = this.canvas = document.createElement('canvas');
    c.width = Math.round(this.W * this.s); c.height = Math.round(this.H * this.s);
    this.ctx = c.getContext('2d');
    this.ctx.scale(this.s, this.s);
    this.tex = new T.CanvasTexture(c);
    this.tex.colorSpace = T.SRGBColorSpace; this.tex.anisotropy = 8; this.tex.flipY = false;
    this.tex.minFilter = T.LinearMipmapLinearFilter;
    var gt = { none: 0, dot: 1, grid: 2 }[opts.grid || 'dot'];
    this.grid = new T.Vector4(gt, opts.step || 0.5, opts.margin == null ? 0.75 : opts.margin, 0);
    this.rv = null;            // reveal canvas (lazy)
    this.seed = opts.seed || 1;
    this.rnd = M.rng(this.seed * 9973 + 7);
  }
  SZ.Page = Page;
  var P = Page.prototype;

  P.commit = function () { this.tex.needsUpdate = true; if (this.rvTex) this.rvTex.needsUpdate = true; return this; };

  /* ---------------------------------------------------------------- reveal map (write-on) */
  P.reveal = function () {
    if (this.rv) return this.rv;
    var c = this.rv = document.createElement('canvas');
    c.width = Math.round(this.W * this.s / 2); c.height = Math.round(this.H * this.s / 2);
    var x = this.rvx = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    x.scale(this.s / 2, this.s / 2);
    this.rvTex = new T.CanvasTexture(c); this.rvTex.colorSpace = T.NoColorSpace; this.rvTex.flipY = false;
    this.rvTex.minFilter = this.rvTex.magFilter = T.NearestFilter; this.rvTex.generateMipmaps = false;
    return c;
  };
  // paint reveal time t0..t1 (0..1) across a box (left -> right), optional rotation around (x,y)
  P.revealBox = function (x, y, w, h, t0, t1, rot) {
    this.reveal(); var g = this.rvx, pad = 0.06;
    g.save(); g.translate(x, y); if (rot) g.rotate(rot);
    var gr = g.createLinearGradient(-pad, 0, w + pad, 0);
    var a = Math.round(M.sat(t0) * 255), b = Math.round(M.sat(t1) * 255);
    gr.addColorStop(0, 'rgb(' + a + ',' + a + ',' + a + ')'); gr.addColorStop(1, 'rgb(' + b + ',' + b + ',' + b + ')');
    g.fillStyle = gr; g.fillRect(-pad, -pad, w + pad * 2, h + pad * 2);
    g.restore();
  };

  /* ---------------------------------------------------------------- text */
  // measure in cm
  P.measure = function (str, kind, size, weight) { var g = this.ctx; g.save(); g.setTransform(1,0,0,1,0,0); g.font = this.font(kind, size, weight); var w = g.measureText(str).width / this.s; g.restore(); return w; };
  P.font = function (kind, size, weight) { return (weight ? weight + ' ' : '') + (size * this.s).toFixed(2) + 'px ' + (FONT[kind] || kind); };

  // printed (machine) text: crisp, optional letter spacing
  P.print = function (str, x, y, o) {
    o = o || {}; var g = this.ctx; g.save();
    g.font = this.font(o.font || 'print', o.size || 0.32, o.weight);
    g.fillStyle = o.color || INK.print; g.textBaseline = o.base || 'alphabetic'; g.textAlign = o.align || 'left';
    if (o.ls) g.letterSpacing = (o.ls * this.s).toFixed(2) + 'px';
    g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(1 / this.s, 1 / this.s);
    if (o.alpha != null) g.globalAlpha = o.alpha;
    g.fillText(str, 0, 0);
    var w = g.measureText(str).width / this.s; g.restore();
    if (o.rev) this.revealBox(x - (o.align === 'center' ? w / 2 : o.align === 'right' ? w : 0), y - (o.size || .32) * 0.95, w, (o.size || .32) * 1.25, o.rev[0], o.rev[1], o.rot);
    return w;
  };

  // handwriting: per-glyph jitter in size, rotation and baseline; slight ink density changes
  P.hand = function (str, x, y, o) {
    o = o || {}; var g = this.ctx, size = o.size || 0.5, rnd = this.rnd;
    var font = this.font('hand', size, o.weight);
    g.save(); g.font = font; g.textBaseline = 'alphabetic';
    var S = this.s, chars = Array.from(str), widths = chars.map(function (ch) { return g.measureText(ch).width / S; });
    var track = (o.track || 0) * size, total = widths.reduce(function (a, b) { return a + b + track; }, 0) - track;
    var sx = o.align === 'center' ? -total / 2 : o.align === 'right' ? -total : 0;
    g.translate(x, y); if (o.rot) g.rotate(o.rot);
    var cx = sx, jit = o.jit == null ? 1 : o.jit;
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      if (ch !== ' ') {
        g.save();
        var sc = 1 + (rnd() - .5) * 0.07 * jit;
        g.translate(cx + widths[i] / 2, (rnd() - .5) * size * 0.07 * jit);
        g.rotate((rnd() - .5) * 0.07 * jit);
        g.scale(sc / S, sc / S);
        g.globalAlpha = (o.alpha == null ? 1 : o.alpha) * (0.86 + rnd() * 0.14);
        g.fillStyle = o.color || INK.pen;
        g.textAlign = 'center';
        g.fillText(ch, 0, 0);
        if (o.bold) { g.fillText(ch, size * 0.018 * S, 0); }
        g.restore();
      }
      cx += widths[i] + track;
    }
    g.restore();
    if (o.rev) this.revealBox(x + sx, y - size * 0.95, total, size * 1.3, o.rev[0], o.rev[1], o.rot);
    return total;
  };

  // wrapped printed paragraph (CJK aware: break anywhere except before closing punctuation)
  P.para = function (str, x, y, w, o) {
    o = o || {}; var g = this.ctx, size = o.size || 0.34, lh = (o.lh || 1.7) * size;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.font = this.font(o.font || 'print', size, o.weight);
    var lines = SZ.wrap(g, str, w * this.s);
    g.restore();
    var self = this, rev = o.rev;
    lines.forEach(function (ln, i) {
      var r = rev ? [M.lerp(rev[0], rev[1], i / lines.length), M.lerp(rev[0], rev[1], (i + 1) / lines.length)] : null;
      if (o.hand) self.hand(ln, x, y + i * lh, { size: size, color: o.color, rev: r, jit: o.jit });
      else self.print(ln, x, y + i * lh, { size: size, color: o.color || INK.pen, font: o.font, weight: o.weight, rev: r });
    });
    return lines.length * lh;
  };
  SZ.wrap = function (g, str, w) {
    var out = [], line = '', noStart = '，。、；：！？）》」』…%,.;:!?)';
    var tokens = str.match(/[A-Za-z0-9&+.%\-]+|\s|./g) || [];
    for (var i = 0; i < tokens.length; i++) {
      var tk = tokens[i], test = line + tk;
      if (g.measureText(test).width > w && line) {
        if (noStart.indexOf(tk[0]) >= 0) { // keep punctuation on the line
          line = test; continue;
        }
        out.push(line.replace(/\s+$/, '')); line = tk === ' ' ? '' : tk;
      } else line = test;
    }
    if (line) out.push(line);
    return out;
  };

  /* ---------------------------------------------------------------- pen marks */
  // wobbly hand line through points [[x,y],...]
  P.pen = function (pts, o) {
    o = o || {}; var g = this.ctx, rnd = this.rnd;
    g.save(); g.strokeStyle = o.color || INK.pen; g.lineWidth = o.w || 0.035; g.lineCap = 'round'; g.lineJoin = 'round';
    g.globalAlpha = o.alpha == null ? 0.92 : o.alpha;
    g.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], jx = (rnd() - .5) * (o.wob || 0.02), jy = (rnd() - .5) * (o.wob || 0.02);
      if (i === 0) g.moveTo(p[0] + jx, p[1] + jy);
      else {
        var q = pts[i - 1], mx = (p[0] + q[0]) / 2 + (rnd() - .5) * (o.wob || 0.02) * 2, my = (p[1] + q[1]) / 2 + (rnd() - .5) * (o.wob || 0.02) * 2;
        g.quadraticCurveTo(mx, my, p[0] + jx, p[1] + jy);
      }
    }
    g.stroke(); g.restore();
    if (o.rev) { var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; }); var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys); this.revealBox(x0 - .05, y0 - .05, x1 - x0 + .1, y1 - y0 + .1, o.rev[0], o.rev[1]); }
  };
  // hand-drawn box (checkbox)
  P.box = function (x, y, s, o) {
    o = o || {}; var r = this.rnd, j = function () { return (r() - .5) * s * 0.08; };
    this.pen([[x + j(), y + j()], [x + s + j(), y + j()], [x + s + j(), y + s + j()], [x + j(), y + s + j()], [x + j(), y - s * 0.06]], { w: o.w || 0.03, color: o.color, wob: 0.006, rev: o.rev });
  };
  // highlighter swipe (multiply-ish): slightly ragged ends
  P.marker = function (x, y, w, h, o) {
    o = o || {}; var g = this.ctx, r = this.rnd;
    g.save(); g.globalAlpha = o.alpha || 0.42; g.fillStyle = o.color || '#c8ff3c';
    g.translate(x, y); if (o.rot) g.rotate(o.rot);
    g.beginPath(); g.moveTo(0, h * 0.12);
    for (var i = 0; i <= 8; i++) g.lineTo(w * i / 8 + (r() - .5) * 0.02, (r() - .5) * h * 0.1);
    g.lineTo(w + h * 0.15, h * 0.35); g.lineTo(w + (r() - .5) * 0.04, h);
    for (var k = 8; k >= 0; k--) g.lineTo(w * k / 8 + (r() - .5) * 0.02, h + (r() - .5) * h * 0.1);
    g.lineTo(-h * 0.12, h * 0.6); g.closePath(); g.fill(); g.restore();
    if (o.rev) this.revealBox(x, y, w, h, o.rev[0], o.rev[1], o.rot);
  };

  /* ---------------------------------------------------------------- rubber stamps (inked, grainy) */
  var grainCache = null;
  function grain(n) {
    if (grainCache) return grainCache;
    var c = document.createElement('canvas'); c.width = c.height = n; var g = c.getContext('2d');
    var img = g.createImageData(n, n), d = img.data, rnd = M.rng(77);
    for (var i = 0; i < d.length; i += 4) { var v = rnd(); var a = v > 0.86 ? 255 : v > 0.7 ? 120 : 0; d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = a; }
    g.putImageData(img, 0, 0); grainCache = c; return c;
  }
  // draw(fn(ctx, w, h)) in a w x h cm box (fn draws in black); placed at centre (x,y) with rotation
  P.stamp = function (draw, x, y, w, h, o) {
    o = o || {}; var s = this.s, cw = Math.ceil(w * s), ch = Math.ceil(h * s);
    var c = document.createElement('canvas'); c.width = cw; c.height = ch; var g = c.getContext('2d');
    g.scale(s, s); draw(g, w, h); g.setTransform(1, 0, 0, 1, 0, 0);
    // ink starvation: speckles + one weak side
    g.globalCompositeOperation = 'destination-out';
    var gr = grain(256); g.globalAlpha = 0.55;
    for (var yy = 0; yy < ch; yy += 256) for (var xx = 0; xx < cw; xx += 256) g.drawImage(gr, xx + ((this.rnd() * 256) | 0) - 128, yy + ((this.rnd() * 256) | 0) - 128);
    var a = this.rnd() * 6.28, lg = g.createLinearGradient(cw / 2 - Math.cos(a) * cw / 2, ch / 2 - Math.sin(a) * ch / 2, cw / 2 + Math.cos(a) * cw / 2, ch / 2 + Math.sin(a) * ch / 2);
    lg.addColorStop(0, 'rgba(0,0,0,' + (o.weak == null ? 0.45 : o.weak) + ')'); lg.addColorStop(0.55, 'rgba(0,0,0,0)');
    g.globalAlpha = 1; g.fillStyle = lg; g.fillRect(0, 0, cw, ch);
    // colourise
    g.globalCompositeOperation = 'source-in'; g.fillStyle = o.color || INK.blue; g.fillRect(0, 0, cw, ch);
    var pg = this.ctx; pg.save(); pg.translate(x, y); if (o.rot) pg.rotate(o.rot);
    pg.globalAlpha = o.alpha == null ? 0.9 : o.alpha; pg.globalCompositeOperation = 'multiply';
    pg.drawImage(c, -w / 2, -h / 2, w, h); pg.restore();
    if (o.rev) this.revealBox(x - w / 2, y - h / 2, w, h, o.rev[0], o.rev[0] + 0.004, o.rot);
    return c;
  };

  /* ---------------------------------------------------------------- printed page furniture */
  P.header = function (o) {
    o = o || {}; var g = this.ctx, W = this.W, m = 0.75, y = 0.95, col = INK.print;
    g.save(); g.strokeStyle = col; g.lineWidth = 0.012; g.globalAlpha = 0.85;
    // "No. ___   DATE  .  .  " line
    g.beginPath(); g.moveTo(m, y + 0.12); g.lineTo(W - m, y + 0.12); g.stroke();
    g.restore();
    this.print(o.left || 'No.', m, y, { font: 'mono', size: 0.24, color: col, ls: 0.02 });
    this.print(o.right || 'DATE    .    .', W - m, y, { font: 'mono', size: 0.24, color: col, align: 'right' });
    if (o.folio != null) this.print(String(o.folio), o.side === 'L' ? m : W - m, this.H - 0.55, { font: 'mono', size: 0.22, color: col, align: o.side === 'L' ? 'left' : 'right' });
  };
})();

/* text inside a cm-scaled context (stamps, atlases): size in cm */
SZ.ctext = function (g, s, str, x, y, size, kind, o) {
  o = o || {};
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(1 / s, 1 / s);
  g.font = (o.weight ? o.weight + ' ' : '') + (size * s).toFixed(2) + 'px ' + (SZ.FONT[kind] || kind);
  g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'alphabetic';
  if (o.ls) g.letterSpacing = (o.ls * s).toFixed(2) + 'px';
  if (o.color) g.fillStyle = o.color;
  if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = (o.sw || 0.02) * s; g.lineJoin = 'round'; g.strokeText(str, 0, 0); }
  g.fillText(str, 0, 0);
  var w = g.measureText(str).width / s; g.restore(); return w;
};
SZ.roundRect = SZ.roundRect || function (c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
