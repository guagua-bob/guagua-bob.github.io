window.SZ.TAPEFONT={"周":[[167,104,160,636],[160,636,83,881],[167,104,839,90],[839,90,846,853],[846,853,713,832],[300,293,699,279],[489,167,496,454],[251,468,741,447],[328,580,335,762],[328,580,650,566],[650,566,657,755],[328,755,657,755]],"欣":[[426,90,146,174],[146,174,146,587],[146,587,76,825],[146,377,433,363],[314,377,300,846],[636,83,475,391],[566,251,902,230],[902,230,825,384],[671,370,629,608],[629,608,454,860],[657,496,748,699],[748,699,902,860]],"颖":[[139,83,139,314],[139,314,419,307],[419,307,447,237],[377,125,153,223],[400,385,116,447],[84,545,439,520],[262,440,261,869],[237,554,77,770],[283,563,422,706],[503,118,923,104],[713,125,643,279],[538,279,524,685],[538,279,874,265],[874,265,874,671],[706,391,692,629],[692,629,468,860],[720,692,916,853]]};
/* 欣颖的设计手账 · hero spread: 「本手账属于」(left) + 「今日」(right). Composition + intro choreography + play. */
(function () {
  'use strict';
  var SZ = window.SZ, M = SZ.M, T = window.THREE, INK = SZ.INK;
  var H = SZ.hero = {};
  var W = 14.8, PH = 21.0;

  // ------------------------------------------------------------------------------------------- layout constants
  var NAME = { x: 0.82, y: 3.0, em: 4.3, gap: 0.08, tape: 0.45 };
  // pattern per strip (see TAPE_PAT): 0 cobalt 1 stripe 2 grid 3 lime dots 4 coral 5 lilac 6 silver 7 kraft 8 lime 9 pink dots
  var PAT = {"周":[0,0,0,4,1,0,0,0,0,8,0,0],"欣":[0,0,1,0,0,4,0,1,0,0,8,0],"颖":[1,0,0,0,8,0,0,0,0,0,4,0,0,0,0,0]};
  H.todo = [
    { t: '翻翻我的设计项目', n: '04', go: 'work', page: 'p.05' },
    { t: '读读我的成长经历', go: 'exp', page: 'p.03' },
    { t: '看看我的设计工具袋', go: 'ability', page: 'p.15' },
    { t: '贴一页自己的手账', go: 'play', page: 'p.17' },
    { t: '联系欣颖！', go: 'contact', page: 'p.19' }
  ];

  // ------------------------------------------------------------------------------------------- page drawing
  function drawLeft(pg) {
    var g = pg.ctx;
    pg.header({ left: 'No. 01', right: 'DATE  2025.09 — 2029', folio: '01', side: 'L' });
    pg.print('THIS JOURNAL BELONGS TO', NAME.x + 0.1, 2.38, { font: 'mono', size: 0.27, color: INK.print, ls: 0.03, weight: 700 });
    pg.hand('本手账属于', NAME.x + 6.55, 2.42, { size: 0.42, color: INK.pen, rev: [0.02, 0.06] });
    // name line under the tape lettering
    pg.hand('Zhou Xinying', NAME.x + 0.15, 8.95, { size: 0.66, color: INK.pen, rev: [0.36, 0.42] });
    pg.pen([[NAME.x + 0.1, 9.22], [NAME.x + 1.6, 9.32], [NAME.x + 3.2, 9.18]], { w: 0.03, color: INK.blue, wob: 0.03, rev: [0.42, 0.44] });
    pg.hand('UI&UX 设计师', NAME.x + 6.0, 8.95, { size: 0.5, color: INK.pen, rev: [0.42, 0.46] });
    // facts in pen
    pg.hand('福州大学  ·  产品设计本科  ·  2025 — 2029', NAME.x + 0.15, 12.05, { size: 0.4, color: INK.pen, rev: [0.5, 0.58] });
    pg.print('SKILLS', NAME.x + 0.15, 13.25, { font: 'mono', size: 0.24, color: INK.print, weight: 700, ls: 0.04 });
    // bottom: if found
    var y = 17.25;
    pg.print('IF FOUND, PLEASE RETURN TO', NAME.x + 0.15, y, { font: 'mono', size: 0.24, color: INK.print, weight: 700, ls: 0.03 });
    pg.hand('找到这本手账的你，欢迎和我聊聊：', NAME.x + 0.15, y + 0.85, { size: 0.38, color: INK.pen, rev: [0.6, 0.66] });
    pg.hand('✉  548311745@qq.com', NAME.x + 0.15, y + 1.65, { size: 0.38, color: INK.pen, rev: [0.66, 0.69] });
    pg.hand('☎  138—5898—2799', NAME.x + 7.0, y + 1.65, { size: 0.38, color: INK.pen, rev: [0.69, 0.71] });
    pg.pen([[NAME.x + 0.1, y + 2.05], [W - 1.3, y + 2.0]], { w: 0.012, color: INK.print, wob: 0.004, rev: [0.71, 0.73] });
  }

  function drawRight(pg) {
    var t = SZ.today(), g = pg.ctx;
    pg.header({ left: 'TODAY', right: 'DATE  ' + t.y + ' . ' + t.m + ' . ' + t.d, folio: '02', side: 'R' });
    // rubber date stamp
    pg.stamp(function (c, w, h) {
      c.strokeStyle = '#000'; c.lineWidth = 0.06; roundRect(c, 0.08, 0.08, w - 0.16, h - 0.16, 0.22); c.stroke();
      c.lineWidth = 0.025; roundRect(c, 0.2, 0.2, w - 0.4, h - 0.4, 0.14); c.stroke();
      c.fillStyle = '#000';
      SZ.ctext(c, pg.s, 'TODAY · 今日', w / 2, 0.82, 0.36, 'mono', { align: 'center', weight: 700, ls: 0.03 });
      SZ.ctext(c, pg.s, t.y + '.' + t.m + '.' + t.d, w / 2, 1.78, 0.86, 'label', { align: 'center', weight: 600, ls: 0.02 });
      SZ.ctext(c, pg.s, t.w + '  ·  星期' + t.wz, w / 2, 2.38, 0.3, 'mono', { align: 'center', weight: 700, ls: 0.05 });
    }, 3.55, 3.05, 5.3, 2.75, { rot: -0.07, color: INK.blue, rev: [0.3, 0.3] });
    pg.hand('嗨，我是欣颖～', 9.5, 10.05, { size: 0.5, color: INK.pen, rev: [0.46, 0.5], rot: 0.05 });
    // little arrow from caption up to the photo
    pg.pen([[8.75, 9.95], [8.25, 9.55], [8.15, 8.95]], { w: 0.03, color: INK.pen, wob: 0.02, rev: [0.45, 0.46] });
    pg.pen([[7.95, 9.2], [8.15, 8.9], [8.42, 9.12]], { w: 0.03, color: INK.pen, wob: 0.01, rev: [0.46, 0.465] });
    // to-do list
    var y0 = 11.6;
    pg.marker(1.05, y0 - 0.56, 3.3, 0.62, { color: '#c9ff3a', alpha: 0.55, rot: -0.01, rev: [0.5, 0.53] });
    pg.hand('今日待办', 1.1, y0, { size: 0.62, color: INK.pen, bold: true, rev: [0.5, 0.54] });
    pg.print('TO DO', 4.45, y0 - 0.02, { font: 'mono', size: 0.3, color: INK.blue, weight: 700, ls: 0.05 });
    H.todoBoxes = [];
    for (var i = 0; i < H.todo.length; i++) {
      var it = H.todo[i], yy = y0 + 1.32 + i * 1.18, r0 = 0.55 + i * 0.05;
      pg.box(1.15, yy - 0.45, 0.48, { rev: [r0 - 0.01, r0] });
      pg.hand(it.t + (it.n ? '（' + it.n + '）' : ''), 2.0, yy, { size: 0.47, color: INK.pen, rev: [r0, r0 + 0.05] });
      pg.print('→ ' + it.page, W - 1.1, yy - 0.02, { font: 'mono', size: 0.25, color: INK.print, align: 'right', rev: [r0 + 0.05, r0 + 0.055] });
      pg.pen([[2.0, yy + 0.28], [W - 1.1, yy + 0.28]], { w: 0.008, color: '#c7c9d6', wob: 0.002, alpha: 0.7, rev: [r0, r0 + 0.05] });
      H.todoBoxes.push({ x: 1.15, y: yy - 0.45, s: 0.48, row: [1.0, yy - 0.75, W - 1.0, yy + 0.4], i: i });
    }
  }
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  SZ.roundRect = roundRect;

  // ------------------------------------------------------------------------------------------- print atlas (instax, label, chips)
  function makePrints(photo) {
    var out = [];
    // instax square card 72 x 86 mm, image 62 x 62
    var s = 100, c = document.createElement('canvas'); c.width = 7.2 * s; c.height = 8.6 * s; var g = c.getContext('2d');
    g.fillStyle = '#f7f6f2'; g.fillRect(0, 0, c.width, c.height);
    // subtle paper texture on the frame
    var rnd = M.rng(5); for (var i = 0; i < 2200; i++) { g.fillStyle = 'rgba(0,0,0,' + (rnd() * 0.025) + ')'; g.fillRect(rnd() * c.width, rnd() * c.height, 1.5, 1.5); }
    var ix = 0.5 * s, iy = 0.5 * s, iw = 6.2 * s;
    // inscribed square of the round portrait
    var sx = photo.width * 0.055, sy = photo.height * 0.08, sw = photo.width * 0.89;
    g.fillStyle = '#ececec'; g.fillRect(ix, iy, iw, iw);
    g.drawImage(photo, sx, sy, sw, sw, ix, iy, iw, iw);
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2; g.strokeRect(ix + 1, iy + 1, iw - 2, iw - 2);
    // caption on the frame in marker
    g.save(); g.fillStyle = INK.pen; g.font = '50px ' + SZ.FONT.hand; g.textAlign = 'center'; g.fillText('周欣颖 · UI&UX', c.width / 2, iy + iw + 1.1 * s); g.restore();
    out.push({ k: 'instax', c: c });

    // DYMO label: black glossy tape, white embossed capitals, slightly uneven baseline
    var txt = 'UI&UX DESIGNER', ls = 64, d = document.createElement('canvas'); d.width = 1040; d.height = 150; var x = d.getContext('2d');
    x.fillStyle = '#16171c'; roundRect(x, 0, 0, d.width, d.height, 14); x.fill();
    var gr = x.createLinearGradient(0, 0, 0, d.height); gr.addColorStop(0, 'rgba(255,255,255,.12)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.25)');
    x.fillStyle = gr; x.fillRect(0, 0, d.width, d.height);
    x.font = '600 84px ' + SZ.FONT.label; x.textBaseline = 'middle';
    var cx = 70, r2 = M.rng(11);
    for (var k = 0; k < txt.length; k++) {
      var ch = txt[k], dy = (r2() - .5) * 7;
      if (ch !== ' ') {
        x.fillStyle = 'rgba(0,0,0,.6)'; x.fillText(ch, cx + 3, d.height / 2 + 4 + dy);
        x.fillStyle = '#f4f4f0'; x.fillText(ch, cx, d.height / 2 + dy);
        x.fillStyle = 'rgba(255,255,255,.35)'; x.fillText(ch, cx - 1.5, d.height / 2 - 1.5 + dy);
      }
      cx += ch === ' ' ? 34 : x.measureText(ch).width + 8;
    }
    // trim to the text
    var dl = document.createElement('canvas'); dl.width = Math.round(cx + 62); dl.height = d.height; dl.getContext('2d').drawImage(d, 0, 0);
    var dg = dl.getContext('2d'); dg.globalCompositeOperation = 'destination-in'; dg.fillStyle = '#000'; roundRect(dg, 0, 0, dl.width, dl.height, 14); dg.fill();
    out.push({ k: 'dymo', c: dl });

    // skill chips: printed label stickers
    var chips = [['交互设计', '#1f45e0', '#fff'], ['界面设计', '#c8f53c', '#1b2140'], ['视觉设计', '#ff6a4d', '#fff'], ['IP 设计', '#a995ff', '#1b2140'], ['AIGC', '#f3f1ea', '#1f45e0']];
    chips.forEach(function (ch, i) {
      var cc = document.createElement('canvas'); var f = '600 56px ' + SZ.FONT.disp;
      var mc = cc.getContext('2d'); mc.font = f; var tw = mc.measureText(ch[0]).width;
      cc.width = Math.round(tw + 84); cc.height = 104; mc = cc.getContext('2d');
      mc.fillStyle = ch[1]; roundRect(mc, 0, 0, cc.width, cc.height, 52); mc.fill();
      if (i === 4) { mc.strokeStyle = '#1f45e0'; mc.lineWidth = 5; roundRect(mc, 4, 4, cc.width - 8, cc.height - 8, 48); mc.stroke(); }
      mc.font = f; mc.fillStyle = ch[2]; mc.textBaseline = 'middle'; mc.textAlign = 'center'; mc.fillText(ch[0], cc.width / 2, cc.height / 2 + 3);
      out.push({ k: 'chip' + i, c: cc });
    });
    return out;
  }

  // ------------------------------------------------------------------------------------------- build
  H.build = function () {
    var B = SZ.book;
    var L = H.L = new SZ.Page({ grid: 'dot', seed: 3 }), R = H.R = new SZ.Page({ grid: 'dot', seed: 4 });
    drawLeft(L); drawRight(R); L.commit(); R.commit();
    B.setSpread(L, R, null, null);

    // tape lettering
    var tapes = H.tapes = new SZ.Tapes(80);
    H.name = [];
    var chars = ['周','欣','颖'], order = 0;
    chars.forEach(function (ch, ci) {
      var gl = SZ.TAPEFONT[ch], ox = NAME.x + ci * (NAME.em + NAME.gap), oy = NAME.y, k = NAME.em / 1000;
      gl.forEach(function (st, si) {
        var x0 = ox + st[0] * k, y0 = oy + st[1] * k, x1 = ox + st[2] * k, y1 = oy + st[3] * k;
        var ang = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0), ext = 0.2;
        var h = tapes.add({ x: x0 - Math.cos(ang) * ext, y: y0 - Math.sin(ang) * ext, ang: ang, len: len + ext * 2, w: NAME.tape, pat: PAT[ch][si] || 0, seed: M.hash(order * 7.3 + 1), surf: 0, mir: 1 });
        h.ch = ci; h.k = order++; H.name.push(h);
      });
    });

    return SZ.loadImg(SZ.TEX['me/portrait']).then(function (photo) {
      var toyEntries = [];
      var keys = Object.keys(SZ.TEX).filter(function (k) { return k.indexOf('toy/') === 0; });
      return Promise.all(keys.map(function (k) { return SZ.loadImg(SZ.TEX[k]).then(function (im) { toyEntries.push({ k: k.slice(4), c: SZ.dieCut(im, 300, 16) }); }); })).then(function () {
        toyEntries.sort(function (a, b) { return a.k < b.k ? -1 : 1; });
        var ta = H.toyAtlas = SZ.atlas(toyEntries, 2048);
        var pa = H.printAtlas = SZ.atlas(makePrints(photo), 2048);
        [ta, pa].forEach(function (a) { a.alpha = a.canvas.getContext('2d').getImageData(0, 0, a.canvas.width, a.canvas.height).data; });
        var stickers = H.stickers = new SZ.Items(ta.tex, 40, { order: 12 });
        var prints = H.prints = new SZ.Items(pa.tex, 24, { order: 11, back: 0xe8e6df });
        H.items = [];
        function mk(sys, atlas, kind, k, side, x, y, w, rot, extra) {
          var e = atlas.map[k], ex = extra || {};
          var h = sys.add({ x: x, y: y, w: w, rot: rot || 0, rect: e.rect, aspect: e.aspect, surf: side === 'L' ? 0 : 1, mir: side === 'L' ? 1 : 0, z: ex.z || 0.03, bow: ex.bow || 0, stiff: ex.stiff || 0, matte: ex.matte || 0 });
          h.key = k; h.kind = kind; h.atlas = atlas; h.w = w; h.hgt = w * e.aspect; h.z = ex.z || 0.03; h.bow = ex.bow || 0; h.stiff = ex.stiff || 0; h.matte = ex.matte || 0;
          h.base = { side: side, x: x, y: y, rot: rot || 0 };
          h.st = { x: x, y: y, rot: rot || 0, side: side };
          h.hv = 0; h.hvAng = -0.7; h.lift = 0; h.liftT = 0; h.peel = 0; h.peelT = 0; h.peelAng = -0.7;
          h.intro = ex.intro || {}; H.items.push(h); return h;
        }
        var st = function (k, side, x, y, w, rot, ex) { return mk(stickers, ta, 'sticker', k, side, x, y, w, rot, ex); };
        var pr = function (k, side, x, y, w, rot, ex) { return mk(prints, pa, 'print', k, side, x, y, w, rot, ex); };
        // prints (intro: from = start offset in cm, t0 = start time, dur)
        H.instax = pr('instax', 'R', 10.85, 5.55, 5.25, 0.07, { bow: 0.35, z: 0.035, intro: { t0: 1.05, dur: 0.75, from: [9, -2.5, 0.5], lift: 4.5 } });
        H.dymo = pr('dymo', 'L', NAME.x + 3.75, 10.45, 7.2, -0.035, { z: 0.02, intro: { t0: 3.25, dur: 0.5, from: [-9, 1.2, -0.2], lift: 1.8, peel: 0.6 } });
        var cx = NAME.x + 0.15, chipsY = 14.25, rots = [-0.05, 0.04, -0.02, 0.06, -0.04];
        H.chips = [];
        for (var i = 0; i < 5; i++) {
          var e = pa.map['chip' + i], w = e.px[0] / 104 * 0.82;
          H.chips.push(pr('chip' + i, 'L', cx + w / 2, chipsY + (i % 2) * 0.12, w, rots[i], { z: 0.02, matte: 0.6, stiff: 1, intro: { t0: 3.7 + i * 0.09, dur: 0.38, from: [0.6, -0.8, 0.3], lift: 1.6, peel: 0.7 } }));
          cx += w + 0.22;
        }
        // washi holding the instax
        H.photoTape = tapes.add({ x: 9.05, y: 2.15, ang: 0.2, len: 3.6, w: 1.35, pat: 1, seed: 0.37, surf: 1, mir: 0, z: 0.07 });
        H.photoTape2 = tapes.add({ x: 12.05, y: 8.95, ang: -0.62, len: 2.4, w: 1.2, pat: 5, seed: 0.71, surf: 1, mir: 0, z: 0.07 });
        H.photoTape.k = 0; H.photoTape.t0 = 1.85; H.photoTape2.k = 1; H.photoTape2.t0 = 2.05; H.photoTape.side = H.photoTape2.side = 'R';
        H.name.forEach(function (h) { h.side = 'L'; h.t0 = 0.45 + h.k * 0.064; });
        H.allTapes = H.name.concat([H.photoTape, H.photoTape2]);
        H.allTapes.forEach(function (h) { h.q = 1; h.drop = 0; h.endL = 0; h.startL = 0; h.endT = 0; h.startT = 0; h.pull = 0; });
        // stickers fly in last, from the desk
        var sticks = [
          ['flower', 'L', 13.15, 2.08, 1.64, 0.22, 0.05], ['star', 'L', 12.25, 16.15, 2.3, -0.2, 0.03], ['play', 'L', 12.7, 10.35, 1.75, 0.18, 0.045],
          ['bolt', 'R', 13.1, 11.0, 1.55, 0.35, 0.03], ['bow', 'R', 7.05, 1.95, 2.0, -0.2, 0.04], ['cube', 'R', 12.6, 19.0, 1.7, 0.1, 0.03], ['R', 'R', 2.0, 19.05, 1.45, -0.18, 0.03]
        ];
        H.st = sticks.map(function (s, i) {
          var fromX = s[1] === 'L' ? -14 : 14;
          return st(s[0], s[1], s[2], s[3], s[4], s[5], { z: s[6], intro: { t0: 4.55 + i * 0.13, dur: 0.55, from: [fromX * (0.7 + (i % 3) * 0.15), (i % 2 ? 6 : -6), (i % 2 ? 1.4 : -1.2)], lift: 6, peel: 0.75 } });
        });
        H.todoDone = [];
        return H;
      });
    });
  };

  /* ------------------------------------------------------------------------------------------- intro pose (pure function of t) */
  H.pose = function (t) {
    H.introT = t;
    H.allTapes.forEach(function (h) {
      var s = h.t0, a = M.seg(t, s, s + 0.26), q = M.seg(t, s + 0.12, s + 0.52);
      h.ivis = t >= s ? 1 : 0;
      h.drop = 1.5 * (1 - M.eo3(a));
      h.q = M.eio(q);
      if (t >= s + 0.12 && !h._snd && t < 7) { h._snd = 1; SZ.sfx.play(h.k % 3 === 0 ? 'tape' : 'tear', 0.5); }
    });
    H.items.forEach(function (h) {
      var I = h.intro; if (!I.t0) { h.ivis = 1; h.ip = null; return; }
      var a = M.seg(t, I.t0, I.t0 + I.dur), e = M.eo3(a), land = M.seg(t, I.t0 + I.dur * 0.62, I.t0 + I.dur + 0.22);
      h.ivis = t >= I.t0 ? 1 : 0;
      h.ip = { dx: I.from[0] * (1 - e), dy: I.from[1] * (1 - e), drot: I.from[2] * (1 - e), lift: (I.lift || 2) * (1 - M.eo5(a)) + Math.sin(a * Math.PI) * 0.6, peel: (I.peel || 0) * (1 - M.eio(land)), bow: (1 - land) * 0.5 };
      if (a >= 1 && !h._snd && t < 7) { h._snd = 1; SZ.sfx.play(h.kind === 'print' ? 'press' : 'stick', 0.7); }
      if (a >= 1 && land >= 1) h.ip = null;
    });
  };

  /* ------------------------------------------------------------------------------------------- page following */
  H.vis = { L: 1, R: 1, turning: 0 };
  H.setPageState = function (L, R, turning) { H.vis.L = L ? 1 : 0; H.vis.R = R ? 1 : 0; H.vis.turning = turning ? 1 : 0; };
  function surfOf(side) { return side === 'L' ? 0 : (H.vis.turning ? 2 : 1); }

  // is this spot on the left page already under the landing leaf? (points along a strip when len > 0)
  var _P = new T.Vector3();
  function covered(x, y, ang, len) {
    var n = len ? 3 : 1;
    for (var i = 0; i < n; i++) { var t = n > 1 ? i / (n - 1) * len : 0; SZ.book.pageToWorld('L', x + Math.cos(ang) * t, y + Math.sin(ang) * t, _P); if (SZ.book.leafAbove(_P) < 0.2) return true; }
    return false;
  }
  H.covered = covered;
  /* ------------------------------------------------------------------------------------------- per-frame write */
  H.update = function (dt) {
    var k = 1 - Math.exp(-dt * 14), kl = 1 - Math.exp(-dt * 9);
    H.allTapes.forEach(function (h) {
      h.endL += (h.endT - h.endL) * k; h.startL += (h.startT - h.startL) * k;
      var v = (h.ivis == null ? 1 : h.ivis) * H.vis[h.side];
      if (v && H.vis.turning && h.side === 'L' && covered(h.o.x, h.o.y, h.o.ang, h.o.len)) v = 0;
      var sys = h.sys;
      sys.set(h, 'iC', h.q, Math.max(h.endL, h.pull && h.end === 1 ? h.pull : 0), h.drop, Math.max(h.startL, h.pull && h.end === 0 ? h.pull : 0));
      sys.set(h, 'iD', surfOf(h.side), h.side === 'L' ? 1 : 0, 1, v);
    });
    H.items.forEach(function (h) {
      h.lift += (h.liftT - h.lift) * kl; h.peel += (h.peelT - h.peel) * k;
      var ip = h.ip, s = h.st;
      var x = s.x + (ip ? ip.dx : 0), y = s.y + (ip ? ip.dy : 0), rot = s.rot + (ip ? ip.drot : 0);
      var peel = Math.max(h.peel, h.hv, ip ? ip.peel : 0), ang = h.peel > h.hv ? h.peelAng : h.hvAng;
      if (ip && ip.peel > h.hv) ang = -2.2;
      var lift = h.lift + (ip ? ip.lift : 0);
      var v = (h.ivis == null ? 1 : h.ivis) * H.vis[s.side];
      if (v && H.vis.turning && s.side === 'L' && (covered(s.x, s.y, 0, 0) || covered(s.x + h.w * 0.5, s.y, 0, 0) || covered(s.x - h.w * 0.5, s.y, 0, 0))) v = 0;
      var sys = h.sys;
      sys.set(h, 'iA', x, y, rot, h.w);
      sys.set(h, 'iC', peel, ang, h.z + (h.dragging ? 0.08 : 0), null);
      sys.set(h, 'iD', surfOf(s.side), s.side === 'L' ? 1 : 0, 1, v);
      sys.set(h, 'iE', h.bow + (ip ? ip.bow : 0) + h.lift * 0.08, lift, h.stiff, h.matte);
    });
  };

  /* ------------------------------------------------------------------------------------------- hit testing */
  function alphaAt(h, lx, ly) {
    var a = h.atlas, r = h.sys.I.a.iR.array, o = h.i * 4;
    var u = M.lerp(r[o], r[o + 2], lx / h.w + 0.5), v = M.lerp(r[o + 1], r[o + 3], ly / h.hgt + 0.5);
    var W = a.canvas.width, px = Math.floor(u * W), py = Math.floor(v * W);
    return a.alpha[(py * W + px) * 4 + 3];
  }
  H.hitTest = function (side, cx, cy) {
    var best = null, bz = -1;
    H.items.forEach(function (h) {
      if (h.st.side !== side || !h.ivis) return;
      var dx = cx - h.st.x, dy = cy - h.st.y, c = Math.cos(-h.st.rot), s = Math.sin(-h.st.rot);
      var lx = c * dx - s * dy, ly = s * dx + c * dy;
      if (Math.abs(lx) > h.w / 2 || Math.abs(ly) > h.hgt / 2) return;
      if (alphaAt(h, lx, ly) < 100) return;
      var z = h.z + (h.kind === 'sticker' ? 0.02 : 0);
      if (z > bz) { bz = z; best = { kind: h.kind, h: h, lx: lx, ly: ly }; }
    });
    H.allTapes.forEach(function (h) {
      if (h.side !== side) return;
      var o = h.o, dx = cx - o.x, dy = cy - o.y, c = Math.cos(o.ang), s = Math.sin(o.ang);
      var t = dx * c + dy * s, a = -dx * s + dy * c;
      if (t < 0.05 || t > o.len - 0.05 || Math.abs(a) > o.w / 2 + 0.06) return;
      var z = (o.z || 0.012) + 0.001;
      if (z > bz) { bz = z; best = { kind: 'tape', h: h, end: t < o.len / 2 ? 0 : 1, t: t }; }
    });
    if (!best && side === 'R' && H.todoBoxes) {
      for (var i = 0; i < H.todoBoxes.length; i++) { var r = H.todoBoxes[i].row; if (cx > r[0] && cx < r[2] && cy > r[1] && cy < r[3]) return { kind: 'todo', i: i }; }
    }
    return best;
  };

  var lastHover = null;
  H.hover = function (it, hit) {
    var h = it && (it.kind === 'sticker' || it.kind === 'print') ? it.h : null;
    H.items.forEach(function (x) { if (x !== h && !x.dragging) x.hv += (0 - x.hv) * 0.2; });
    if (h && !h.dragging) { h.hv += ((h.kind === 'print' ? 0.1 : 0.2) - h.hv) * 0.2; h.hvAng = Math.atan2(it.ly, it.lx); }
    var tp = it && it.kind === 'tape' ? it.h : null;
    H.allTapes.forEach(function (x) { if (x !== tp && !x.held) { x.endT = 0; x.startT = 0; } });
    if (tp && !tp.held) { if (it.end) tp.endT = 0.32; else tp.startT = 0.32; }
    var key = it ? it.kind + (it.h ? it.h.i : it.i) : null;
    if (key && key !== lastHover && it.kind !== 'todo') SZ.sfx.play('tick', 0.25);
    lastHover = key;
  };

  /* ------------------------------------------------------------------------------------------- drag stickers / prints */
  H.grab = function (h, cx, cy) {
    h.dragging = true; h.liftT = h.kind === 'print' ? 1.4 : 1.8; h.peelT = 0; h.hv = 0;
    var dx = cx - h.st.x, dy = cy - h.st.y, c = Math.cos(-h.st.rot), s = Math.sin(-h.st.rot);
    h.peelAng = Math.atan2(s * dx + c * dy, c * dx - s * dy); h.peel = 0.45; h.peelT = 0.12;
    h.vx = 0;
  };
  H.dragTo = function (h, side, x, y, dt) {
    var s = h.st;
    if (side !== s.side) { s.side = side; }
    var k = 1 - Math.exp(-dt * 22), px = s.x;
    s.x += (x - s.x) * k; s.y += (y - s.y) * k;
    var vx = (s.x - px) / Math.max(dt, 1e-3); h.vx = M.lerp(h.vx || 0, vx, 0.2);
    s.rot = M.lerp(s.rot, h.base.rot + M.clamp(h.vx * 0.012, -0.35, 0.35), 0.15);
  };
  H.release = function (h) {
    h.dragging = false; h.liftT = 0; h.peel = Math.max(h.peel, 0.35); h.peelT = 0; h.peelAng += Math.PI;
    h.base.rot = h.st.rot;
  };

  /* ------------------------------------------------------------------------------------------- peel tape */
  H.tapeGrab = function (h, end) { h.held = true; h.end = end; h.pull = 0.35; };
  H.tapePull = function (h, v) { h.pull = v; };
  H.tapeRelease = function (h) { h.held = false; var p0 = h.pull; h.pull = 0; if (h.end) { h.endL = p0; h.endT = 0; } else { h.startL = p0; h.startT = 0; } };
})();
