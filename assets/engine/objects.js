/* 欣颖的设计手账 · desk objects: rubber stamp (the cursor tool), washi rolls, ink decals */
(function () {
  'use strict';
  var SZ = window.SZ, M = SZ.M, T = window.THREE, GL = SZ.GL, U = SZ.U;
  var O = SZ.obj = {};

  // ------------------------------------------------------------------------------------------- rigid material
  // kind: 0 plain, 1 wood, 2 rubber, 3 washi roll (side rings / outer pattern)
  O.mat = function (o) {
    var u = Object.assign({ uCol: { value: new T.Color(o.col || 0xffffff) }, uRough: { value: o.rough == null ? .6 : o.rough }, uF0: { value: o.f0 || .04 },
      uKind: { value: o.kind || 0 }, uPat: { value: o.pat || 0 }, uR: { value: new T.Vector2(o.r0 || 1, o.r1 || 2) }, uFade: { value: 1 } }, U);
    var m = new T.ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec3 vW; varying vec3 vN; varying vec3 vL; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vL = position; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: [GL.common, GL.light, SZ.TAPE_PAT_SRC,
        'uniform vec3 uCol; uniform float uRough; uniform float uF0; uniform float uKind; uniform float uPat; uniform vec2 uR; uniform float uFade;',
        'varying vec3 vW; varying vec3 vN; varying vec3 vL;',
        'void main(){ vec3 N = normalize(vN); vec3 alb = pow(uCol, vec3(2.2)); float rough = uRough, f0 = uF0;',
        ' if(uKind > .5 && uKind < 1.5){ float g = szFbm(vec2(vL.y*1.2, length(vL.xz)*14.)+vec2(vL.x*.6,0.)); alb *= .82 + .3*g; }',
        ' else if(uKind > 1.5 && uKind < 2.5){ alb *= .9 + .1*szNoise(vL.xz*30.); }',
        ' else if(uKind > 2.5){',
        '   float r = length(vL.xz);',
        '   if(abs(N.y) > .7){', // side faces of the roll: wound layers + cardboard core
        '     float core = step(r, uR.x + .2);',
        '     float layers = .5+.5*sin(r*260.);',
        '     float rr, ff; vec4 pc = szTapePat(int(uPat+.5), vec2(r*7., 0.), .3, rr, ff);',
        '     vec3 tape = pc.rgb * (.78 + .2*layers);',
        '     alb = mix(tape, pow(vec3(.74,.6,.42),vec3(2.2))*(.85+.15*szNoise(vec2(atan(vL.z,vL.x)*30., r*40.))), core);',
        '   } else if(r > uR.x + .25){ float a = atan(vL.z, vL.x)*uR.y; float rr, ff; vec4 pc = szTapePat(int(uPat+.5), vec2(a, vL.y), .3, rr, ff); alb = pc.rgb; rough = rr; f0 = ff; }',
        '   else { alb = pow(vec3(.70,.56,.38),vec3(2.2)); }',
        ' }',
        ' float sv; vec3 col = szShade(alb, N, vW, rough, f0, 0., 1., sv);',
        ' gl_FragColor = vec4(col, uFade);', GL.out, '}'].join('\n'),
      transparent: !!o.transparent
    });
    return m;
  };

  // ------------------------------------------------------------------------------------------- rubber stamp
  O.makeStamp = function () {
    var g = new T.Group();
    var base = new T.Mesh(new T.BoxGeometry(2.6, 0.95, 2.6, 1, 1, 1), O.mat({ col: 0xd8b98e, rough: .7, kind: 1 }));
    base.position.y = 0.32 + 0.475;
    var pad = new T.Mesh(new T.BoxGeometry(2.45, 0.32, 2.45), O.mat({ col: 0x2a3a9a, rough: .85, kind: 2 }));
    pad.position.y = 0.16;
    var prof = [[0.0, 0], [0.62, 0], [0.62, 0.12], [0.46, 0.35], [0.4, 1.1], [0.52, 1.5], [0.86, 1.95], [0.98, 2.35], [0.86, 2.78], [0.5, 3.02], [0.0, 3.08]]
      .map(function (p) { return new T.Vector2(p[0], p[1]); });
    var knob = new T.Mesh(new T.LatheGeometry(prof, 28), O.mat({ col: 0x2b52f0, rough: .32, f0: .05 }));
    knob.position.y = 0.32 + 0.95;
    [base, pad, knob].forEach(function (m) { g.add(m); SZ.stage.caster(m, SZ.stage.rigidDepth); });
    g.userData.parts = [base, pad, knob];
    SZ.stage.scene.add(g);
    return g;
  };

  // washi roll lying flat on the desk
  O.makeRoll = function (pat, x, z, rot) {
    var r0 = 1.7, r1 = 2.35, w = 1.5;
    var shape = new T.Shape(); shape.absarc(0, 0, r1, 0, Math.PI * 2, false);
    var hole = new T.Path(); hole.absarc(0, 0, r0, 0, Math.PI * 2, true); shape.holes.push(hole);
    var geo = new T.ExtrudeGeometry(shape, { depth: w, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 1, curveSegments: 48 });
    geo.rotateX(-Math.PI / 2);
    var m = new T.Mesh(geo, O.mat({ kind: 3, pat: pat, r0: r0, r1: r1, rough: .55 }));
    m.position.set(x, 0.03, z); m.rotation.y = rot || 0;
    SZ.stage.caster(m, SZ.stage.rigidDepth);
    SZ.stage.scene.add(m);
    return m;
  };

  // ------------------------------------------------------------------------------------------- ink decals (rubber stamp impressions)
  var DEC_VS = [GL.common, GL.def,
    'attribute vec2 aP; attribute vec4 iA; attribute vec4 iR; attribute vec4 iD; attribute vec4 iC;',
    'varying vec2 vUv; varying vec4 vC; varying float vVis;',
    'void main(){ vec2 p = aP*vec2(iA.w, iA.w*iC.w); float r = iA.z; mat2 Rm = mat2(cos(r), sin(r), -sin(r), cos(r));',
    ' vec3 wp, wn; szPlace(iD.x, iD.y, iD.z, vec3(Rm*p + iA.xy, .004), vec3(0.,0.,1.), wp, wn);',
    ' vUv = mix(iR.xy, iR.zw, aP+.5); vC = iC; vVis = iD.w; gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.); }'].join('\n');
  var DEC_FS = ['uniform sampler2D uAtlas; uniform vec3 uInk[4];', 'varying vec2 vUv; varying vec4 vC; varying float vVis;',
    'void main(){ if(vVis < .5) discard; float a = texture(uAtlas, vUv).a * vC.y; vec3 ink = uInk[int(vC.x+.5)];',
    ' gl_FragColor = vec4(mix(vec3(1.), ink, a), 1.); }'].join('\n');

  O.Decals = function (atlas, max) {
    var geo = new T.InstancedBufferGeometry(); var base = new T.PlaneGeometry(1, 1, 1, 1);
    var ap = new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]);
    geo.setAttribute('aP', new T.BufferAttribute(ap, 2)); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3)); geo.setIndex([0, 2, 1, 1, 2, 3]);
    this.a = {};
    var self = this;
    ['iA', 'iR', 'iD', 'iC'].forEach(function (k) { var at = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); at.setUsage(T.DynamicDrawUsage); geo.setAttribute(k, at); self.a[k] = at; });
    geo.instanceCount = 0; this.geo = geo; this.n = 0; this.max = max; this.atlas = atlas;
    var u = Object.assign({ uAtlas: { value: atlas.tex }, uInk: { value: [new T.Color(0x1f45e0), new T.Color(0xff5a3c), new T.Color(0x232a4e), new T.Color(0x2fae58)] } }, U);
    var mat = new T.ShaderMaterial({ uniforms: u, vertexShader: DEC_VS, fragmentShader: DEC_FS, transparent: true, depthWrite: false,
      blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.mesh = new T.Mesh(geo, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    SZ.stage.scene.add(this.mesh);
  };
  O.Decals.prototype.add = function (key, side, cx, cy, w, rot, ink, alpha) {
    var e = this.atlas.map[key]; if (!e) return -1;
    var i = this.n < this.max ? this.n++ : (this.ring = ((this.ring || 0) + 1) % this.max);
    this.geo.instanceCount = this.n;
    var s = function (a, x, y, z, w2) { var d = a.array, o = i * 4; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = w2; a.needsUpdate = true; };
    s(this.a.iA, cx, cy, rot || 0, w); s(this.a.iR, e.rect[0], e.rect[1], e.rect[2], e.rect[3]);
    s(this.a.iD, side === 'L' ? 0 : 1, side === 'L' ? 1 : 0, 1, 1); s(this.a.iC, ink || 0, alpha == null ? .9 : alpha, 0, e.aspect);
    return i;
  };
  O.Decals.prototype.setVis = function (i, v) { var d = this.a.iD.array; d[i * 4 + 3] = v; this.a.iD.needsUpdate = true; };
  O.Decals.prototype.setSurf = function (i, surf, mir, side) { var d = this.a.iD.array; d[i * 4] = surf; d[i * 4 + 1] = mir; d[i * 4 + 2] = side; this.a.iD.needsUpdate = true; };

  // stamp art (white on transparent alpha masks), drawn as rubber with grain
  O.stampArt = function () {
    var s = 120, list = [];
    function mk(k, w, h, fn) {
      var c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s); var g = c.getContext('2d');
      g.scale(s, s); g.fillStyle = '#000'; g.strokeStyle = '#000'; fn(g, w, h); g.setTransform(1, 0, 0, 1, 0, 0);
      // grain
      g.globalCompositeOperation = 'destination-out'; var r = M.rng(k.length * 31 + 7);
      for (var i = 0; i < c.width * c.height / 26; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.3 + r() * 0.7) + ')'; var q = 1 + r() * 2.2; g.fillRect(r() * c.width, r() * c.height, q, q); }
      var a = r() * 6.28, lg = g.createLinearGradient(c.width / 2 - Math.cos(a) * c.width / 2, c.height / 2 - Math.sin(a) * c.height / 2, c.width / 2 + Math.cos(a) * c.width / 2, c.height / 2 + Math.sin(a) * c.height / 2);
      lg.addColorStop(0, 'rgba(0,0,0,.5)'); lg.addColorStop(.6, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.fillRect(0, 0, c.width, c.height);
      list.push({ k: k, c: c });
    }
    mk('surprise', 3.4, 3.4, function (g, w, h) {
      g.lineWidth = .1; g.beginPath(); g.arc(w / 2, h / 2, 1.58, 0, 7); g.stroke(); g.lineWidth = .04; g.beginPath(); g.arc(w / 2, h / 2, 1.36, 0, 7); g.stroke();
      SZ.ctext(g, s, '惊喜', w / 2, h / 2 + .32, .98, 'disp', { align: 'center' });
      SZ.ctext(g, s, 'SURPRISE', w / 2, h / 2 - .62, .26, 'mono', { align: 'center', weight: 700, ls: .04 });
      SZ.ctext(g, s, '★ ★ ★', w / 2, h / 2 + .95, .24, 'mono', { align: 'center' });
    });
    mk('good', 3.6, 1.7, function (g, w, h) {
      g.lineWidth = .09; SZ.roundRect(g, .1, .1, w - .2, h - .2, .3); g.stroke();
      SZ.ctext(g, s, 'GOOD!', w / 2, h / 2 + .34, .95, 'label', { align: 'center', weight: 600, ls: .05 });
    });
    mk('flower', 2.6, 2.6, function (g, w, h) {
      g.translate(w / 2, h / 2); for (var i = 0; i < 10; i++) { g.save(); g.rotate(i / 10 * 6.283); g.beginPath(); g.ellipse(0, -.78, .3, .52, 0, 0, 7); g.fill(); g.restore(); }
      g.beginPath(); g.arc(0, 0, .58, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out';
      g.beginPath(); g.ellipse(-.2, -.05, .16, .2, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(.2, -.08, .15, .19, 0, 0, 7); g.fill();
      g.globalCompositeOperation = 'source-over'; g.beginPath(); g.arc(-.23, -.02, .07, 0, 7); g.fill(); g.beginPath(); g.arc(.17, -.05, .07, 0, 7); g.fill();
    });
    mk('star', 2.4, 2.4, function (g, w, h) {
      g.translate(w / 2, h / 2); g.beginPath(); for (var i = 0; i < 10; i++) { var r = i % 2 ? .45 : 1.08, a = i / 10 * 6.283 - 1.5708; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill();
    });
    mk('check', 1.2, 1.1, function (g) { g.lineWidth = .14; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(.18, .58); g.lineTo(.48, .9); g.lineTo(1.05, .12); g.stroke(); });
    mk('hi', 3.0, 1.9, function (g, w, h) {
      g.beginPath(); g.ellipse(w / 2, h / 2 - .1, 1.38, .76, 0, 0, 7); g.lineWidth = .08; g.stroke();
      g.beginPath(); g.moveTo(w / 2 - .5, h / 2 + .5); g.lineTo(w / 2 - .85, h - .05); g.lineTo(w / 2 - .1, h / 2 + .62); g.stroke();
      SZ.ctext(g, s, '你好呀', w / 2, h / 2 + .12, .58, 'hand', { align: 'center' });
    });
    mk('ok', 2.2, 2.2, function (g, w, h) {
      g.lineWidth = .08; g.beginPath(); g.arc(w / 2, h / 2, 1.0, 0, 7); g.stroke();
      SZ.ctext(g, s, '赞', w / 2, h / 2 + .36, 1.0, 'disp', { align: 'center' });
    });
    return list;
  };
})();
