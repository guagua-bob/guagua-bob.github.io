/* 欣颖的设计手账 · things stuck on pages: washi tape (instanced, procedural patterns, torn ends, laying + peeling),
   paper items (die-cut stickers, instax print, labels: instanced from an atlas, peel / curl / lift) */
(function () {
  'use strict';
  var SZ = window.SZ, M = SZ.M, T = window.THREE, GL = SZ.GL, U = SZ.U;

  // ------------------------------------------------------------------------------------------- instancing helper
  function Inst(geo, attrs, max) {
    this.geo = new T.InstancedBufferGeometry();
    for (var k in geo.attributes) this.geo.setAttribute(k, geo.attributes[k]);
    if (geo.index) this.geo.setIndex(geo.index);
    this.max = max; this.n = 0; this.a = {};
    for (var i = 0; i < attrs.length; i++) {
      var at = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); at.setUsage(T.DynamicDrawUsage);
      this.geo.setAttribute(attrs[i], at); this.a[attrs[i]] = at;
    }
    this.geo.instanceCount = 0;
  }
  Inst.prototype.add = function () { if (this.n >= this.max) throw new Error('instance overflow'); var i = this.n++; this.geo.instanceCount = this.n; return i; };
  Inst.prototype.set = function (name, i, x, y, z, w) {
    var a = this.a[name], d = a.array, o = i * 4;
    if (x != null) d[o] = x; if (y != null) d[o + 1] = y; if (z != null) d[o + 2] = z; if (w != null) d[o + 3] = w;
    a.needsUpdate = true;
  };
  Inst.prototype.get = function (name, i, c) { return this.a[name].array[i * 4 + c]; };

  // ------------------------------------------------------------------------------------------- washi tape
  var TAPE_VS = [GL.common, GL.def,
    'attribute float aT; attribute float aS; attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec4 iD;',
    'varying vec2 vTC; varying vec3 vW; varying vec3 vN; varying vec4 vB; varying float vVis; varying float vLen;',
    'void szTape(out vec3 wp, out vec3 wn){',
    '  float L = iA.w, w = iB.x; float t = aT*L; float ac = aS*w*.5;',
    '  vec2 dir = vec2(cos(iA.z), sin(iA.z)); vec2 nrm = vec2(-dir.y, dir.x);',
    '  float f = iC.x*L; float along = t, h = 0.; vec2 nd = vec2(0.,1.);',
    '  if(t > f){ float s = t-f; float r = .85, am = .58; float th = min(s/r, am); float st = max(0., s-am*r);',
    '    along = f + r*sin(th) + st*cos(am); h = r*(1.-cos(th)) + st*sin(am); nd = vec2(-sin(th), cos(th)); }',
    '  float pl = iC.y*1.7;',
    '  if(pl > .001 && iC.x >= .999 && t > L-pl){ float s2 = t-(L-pl); float r2 = .55, am2 = .35+iC.y*.9; float th2 = min(s2/r2, am2); float st2 = max(0., s2-am2*r2);',
    '    along = (L-pl) + r2*sin(th2) + st2*cos(am2); h = r2*(1.-cos(th2)) + st2*sin(am2); nd = vec2(-sin(th2), cos(th2)); }',
    '  float ps = iC.w*1.5;',
    '  if(ps > .001 && iC.x >= .999 && t < ps){ float s3 = ps - t; float r3 = .5, am3 = .35+iC.w*.9; float th3 = min(s3/r3, am3); float st3 = max(0., s3-am3*r3);',
    '    along = ps - (r3*sin(th3) + st3*cos(am3)); h = r3*(1.-cos(th3)) + st3*sin(am3); nd = vec2(sin(th3), cos(th3)); }',
    '  h += iC.z*(.3 + .7*aT);',
    '  vec2 loc = iA.xy + dir*along + nrm*ac;',
    '  szPlace(iD.x, iD.y, iD.z, vec3(loc, iB.w + h), vec3(dir*nd.x, nd.y), wp, wn);',
    '  vTC = vec2(t, ac); vB = iB; vLen = L; vVis = iD.w; }'
  ].join('\n');

  var TAPE_PAT = [
    'vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }',
    // returns rgb (linear), alpha; rough/f0 via out
    'vec4 szTapePat(int p, vec2 tc, float seed, out float rough, out float f0){',
    '  vec3 c = vec3(1.); float a = .8; rough = .62; f0 = .04;',
    '  float t = tc.x, ac = tc.y;',
    '  if(p==0){ c = lin(vec3(.10,.27,.92)); a = .9; }',                                                   // cobalt
    '  else if(p==1){ float s = step(.5, fract((t*.92 + ac)*2.4)); c = mix(lin(vec3(.98,.97,.95)), lin(vec3(.12,.29,.9)), s); a = mix(.58,.88,s); }', // stripes
    '  else if(p==2){ vec2 g = abs(fract(vec2(t,ac)*3.3)-.5); float l = 1.-smoothstep(.36,.43,max(g.x,g.y)); c = mix(lin(vec3(.98,.98,.97)), lin(vec3(.16,.36,.95)), l); a = mix(.5,.9,l); }', // grid
    '  else if(p==3){ vec2 q = vec2(t,ac)*2.6; q.x += step(.5,fract(q.y*.5))*.5; vec2 g = fract(q)-.5; float d = 1.-smoothstep(.16,.2,length(g)); c = mix(lin(vec3(.97,.98,.96)), lin(vec3(.55,.86,.16)), d); a = mix(.42,.92,d); }', // lime dots
    '  else if(p==4){ c = lin(vec3(1.,.42,.33)); a = .86; }',                                              // coral
    '  else if(p==5){ vec2 g = step(.5, fract(vec2(t,ac)*2.2)); float m = (g.x+g.y)*.5; c = mix(lin(vec3(.97,.96,1.)), lin(vec3(.62,.52,1.)), m); a = mix(.5,.86,m); }', // lilac gingham
    '  else if(p==6){ c = lin(vec3(.82,.84,.88)); a = .97; rough = .22; f0 = .75; }',                       // silver foil
    '  else if(p==7){ float st = step(.55, fract(t*2.)) * (1.-smoothstep(.02,.03,abs(abs(ac)-.22))); c = mix(lin(vec3(.78,.62,.43)), lin(vec3(.98,.96,.9)), st); a = .95; }', // kraft + stitches
    '  else if(p==8){ c = lin(vec3(.78,.98,.30)); a = .82; }',                                              // lime
    '  else { c = lin(vec3(.99,.62,.84)); float d = 1.-smoothstep(.12,.16,length(fract(vec2(t,ac)*3.)-.5)); c = mix(c, lin(vec3(1.)), d*.85); a = .84; }', // pink dots
    '  return vec4(c, a); }'
  ].join('\n');

  var TAPE_FS = [GL.common, GL.light, TAPE_PAT,
    'varying vec2 vTC; varying vec3 vW; varying vec3 vN; varying vec4 vB; varying float vVis; varying float vLen;',
    'float szTear(float t, float ac, float L, float seed, float w){',
    '  float n0 = szNoise(vec2(ac*7., seed*13.))*.14 + szNoise(vec2(ac*31., seed*5.))*.05;',
    '  float n1 = szNoise(vec2(ac*7., seed*29.+4.))*.14 + szNoise(vec2(ac*31., seed*9.+2.))*.05;',
    '  float sl0 = (fract(seed*3.7)-.5)*.5, sl1 = (fract(seed*5.3)-.5)*.5;',
    '  float e0 = t - (.05 + n0 + ac*sl0), e1 = (L - .05 - n1 - ac*sl1) - t;',
    '  float fib = (szNoise(vec2(ac*150., t*5.)) - .5)*.035;',
    '  return smoothstep(-.01, .006, min(e0, e1) + fib); }',
    'void main(){',
    '  if(vVis < .5) discard;',
    '  float seed = vB.z; float m = szTear(vTC.x, vTC.y, vLen, seed, vB.x);',
    '  if(m < .02) discard;',
    '  float rough, f0; vec4 pc = szTapePat(int(vB.y+.5), vTC, seed, rough, f0);',
    '  float fib = szFbm(vec2(vTC.x*5., vTC.y*26.) + seed*11.);',
    '  vec3 alb = pc.rgb * (.92 + .14*fib);',
    '  float a = pc.a * (.93 + .1*fib) * m;',
    '  float edge = smoothstep(vB.x*.5-.028, vB.x*.5, abs(vTC.y)); alb *= 1. - .18*edge; a = min(1., a + .08*edge);',
    '  vec3 V = normalize(cameraPosition - vW); vec3 N = normalize(vN); if(dot(N,V) < 0.) N = -N;',
    '  float sv; vec3 col = szShade(alb, N, vW, rough, f0, .6, 1., sv);',
    '  gl_FragColor = vec4(col, a);', GL.out, '}'].join('\n');

  function tapeGeo(seg) {
    var g = new T.BufferGeometry(), at = [], as = [], idx = [];
    for (var i = 0; i <= seg; i++) { at.push(i / seg, i / seg); as.push(-1, 1); }
    for (var k = 0; k < seg; k++) { var a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('aT', new T.Float32BufferAttribute(at, 1)); g.setAttribute('aS', new T.Float32BufferAttribute(as, 1));
    g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array((seg + 1) * 2 * 3), 3));
    g.setIndex(idx); return g;
  }

  var TAPE_GEO = null;
  function Tapes(max) {
    var I = this.I = new Inst(TAPE_GEO || (TAPE_GEO = tapeGeo(40)), ['iA', 'iB', 'iC', 'iD'], max || 96);
    var mat = this.mat = new T.ShaderMaterial({
      uniforms: U, vertexShader: TAPE_VS + '\nvoid main(){ vec3 wp, wn; szTape(wp, wn); vW = wp; vN = wn; gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.); }',
      fragmentShader: TAPE_FS, transparent: true, depthWrite: false, side: T.DoubleSide
    });
    var mesh = this.mesh = new T.Mesh(I.geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 20;
    var dm = new T.ShaderMaterial({
      uniforms: U, vertexShader: TAPE_VS + '\nvoid main(){ vec3 wp, wn; szTape(wp, wn); gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.); }',
      fragmentShader: [GL.common, 'varying vec2 vTC; varying vec4 vB; varying float vVis; varying float vLen;',
        'void main(){ if(vVis<.5) discard; if(vTC.x < .08 || vTC.x > vLen-.08) discard; if(szHash(gl_FragCoord.xy) > .42) discard; gl_FragColor = vec4(1.); }'].join('\n'),
      side: T.DoubleSide
    });
    this.dm = dm;
    SZ.stage.caster(mesh, dm);
    SZ.stage.scene.add(mesh);
    this.list = [];
  }
  // o: {x,y,ang,len,w,pat,seed,z,q,surf,mir,side}
  Tapes.prototype.add = function (o) {
    var I = this.I, i = I.add();
    I.set('iA', i, o.x, o.y, o.ang || 0, o.len || 5);
    I.set('iB', i, o.w || 1.5, o.pat || 0, o.seed == null ? Math.random() : o.seed, o.z == null ? 0.012 + i * 0.0016 : o.z);
    I.set('iC', i, o.q == null ? 1 : o.q, 0, o.drop || 0, 0);
    I.set('iD', i, o.surf == null ? 1 : o.surf, o.mir || 0, o.side || 1, o.vis == null ? 1 : o.vis);
    var h = { i: i, o: o, sys: this };
    this.list.push(h); return h;
  };
  Tapes.prototype.set = function (h, k, x, y, z, w) { this.I.set(k, h.i, x, y, z, w); };
  Tapes.prototype.dispose = function () { SZ.stage.scene.remove(this.mesh); SZ.stage.uncaster(this.mesh); this.I.geo.dispose(); this.mat.dispose(); this.dm.dispose(); };
  SZ.Tapes = Tapes;
  SZ.TAPE_PAT_SRC = TAPE_PAT;

  // ------------------------------------------------------------------------------------------- paper items (stickers, prints)
  var ITEM_VS = [GL.common, GL.def,
    'attribute vec2 aP; attribute vec4 iA; attribute vec4 iR; attribute vec4 iC; attribute vec4 iD; attribute vec4 iE; attribute vec4 iF;',
    'varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vVis; varying vec4 vE; varying vec4 vF; varying vec2 vLoc;',
    'void szItem(out vec3 wp, out vec3 wn){',
    '  float w = iA.w, h = iA.w*iC.w; vec2 p = aP*vec2(w,h);',
    '  float ang = iC.y; vec2 d = vec2(cos(ang), sin(ang)); float a = dot(p,d); vec2 perp = p - d*a;',
    '  float R = .5*(abs(d.x)*w + abs(d.y)*h); float f = R - iC.x*2.*R;',
    '  float r = mix(.42, .3, iE.z) + .25*iC.x; float hg = 0.; float an = a; vec2 nd = vec2(0.,1.);',
    '  if(a > f){ float th = (a-f)/r; float tm = mix(1.9, 1.1, iE.z);',
    '    if(th < tm){ an = f + r*sin(th); hg = r*(1.-cos(th)); nd = vec2(-sin(th), cos(th)); }',
    '    else { float rs = (a-f) - tm*r; an = f + r*sin(tm) + rs*cos(tm); hg = r*(1.-cos(tm)) + rs*sin(tm); nd = vec2(-sin(tm), cos(tm)); } }',
    // gentle curl of the whole print (photos): bow along y
    '  float bow = iE.x; hg += bow * (p.y*p.y/(h*h*.25)) * .12;',
    '  vec2 pl = perp + d*an;',
    '  float rot = iA.z; mat2 Rm = mat2(cos(rot), sin(rot), -sin(rot), cos(rot));',
    '  vec2 q = Rm*pl + iA.xy;',
    '  vec3 nl = vec3(Rm*(d*nd.x), nd.y);',
    '  float z = iC.z + hg + iE.y;',
    '  szPlace(iD.x, iD.y, iD.z, vec3(q, z), nl, wp, wn);',
    '  vUv = mix(iR.xy, iR.zw, aP + .5); vVis = iD.w; vE = iE; vF = iF; vLoc = aP + .5; }'
  ].join('\n');
  // iF: x develop (instant film: 0 milky -> 1 full colour), y alpha (translucent sets), z clip (visible fraction from the top), w glow
  var ITEM_FS = [GL.common, GL.light,
    'uniform sampler2D uAtlas; uniform vec3 uBack; uniform float uTrans;',
    'varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vVis; varying vec4 vE; varying vec4 vF; varying vec2 vLoc;',
    'void main(){',
    '  if(vVis < .5) discard;',
    '  if(vLoc.y > vF.z) discard;',
    '  vec4 c = texture(uAtlas, vUv);',
    '  if(uTrans < .5 && c.a < .5) discard;',
    '  if(uTrans > .5 && c.a < .02) discard;',
    '  vec3 V = normalize(cameraPosition - vW); vec3 N = normalize(vN); bool front = dot(N,V) >= 0.; if(!front) N = -N;',
    '  vec3 alb = front ? pow(c.rgb, vec3(2.2)) : uBack;',
    '  if(front && vF.x < .999){ float dv = smoothstep(0., 1., vF.x); vec3 milk = pow(vec3(.47,.5,.47), vec3(2.2)); alb = mix(mix(milk, alb*.75 + milk*.25, smoothstep(.25, .8, dv)), alb, smoothstep(.55, 1., dv)); }',
    '  float rough = front ? mix(.34, .62, vE.w) : .8;',
    '  float sv; vec3 col = szShade(alb, N, vW, rough, .045, uTrans > .5 ? .7 : .25, 1., sv);',
    '  col += alb * vF.w * .35;',
    '  gl_FragColor = vec4(col, uTrans > .5 ? c.a * vF.y : 1.);', GL.out, '}'].join('\n');

  function itemGeo(n) {
    var g = new T.BufferGeometry(), ap = [], idx = [];
    for (var j = 0; j <= n; j++) for (var i = 0; i <= n; i++) ap.push(i / n - .5, j / n - .5);
    for (var j2 = 0; j2 < n; j2++) for (var i2 = 0; i2 < n; i2++) { var a = j2 * (n + 1) + i2, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    g.setAttribute('aP', new T.Float32BufferAttribute(ap, 2));
    g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array((n + 1) * (n + 1) * 3), 3));
    g.setIndex(idx); return g;
  }
  var GEO = {};
  function Items(atlasTex, max, opts) {
    opts = opts || {};
    var seg = opts.seg || 18;
    var base = GEO[seg] || (GEO[seg] = itemGeo(seg));
    var I = this.I = new Inst(base, ['iA', 'iR', 'iC', 'iD', 'iE', 'iF'], max || 48);
    var trans = opts.translucent ? 1 : 0;
    var u = this.u = Object.assign({ uAtlas: { value: atlasTex }, uBack: { value: new T.Color(opts.back || 0xe9e7e1) }, uTrans: { value: trans } }, U);
    var mat = this.mat = new T.ShaderMaterial({
      uniforms: u, vertexShader: ITEM_VS + '\nvoid main(){ vec3 wp, wn; szItem(wp, wn); vW = wp; vN = wn; gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.); }',
      fragmentShader: ITEM_FS, side: T.DoubleSide, alphaToCoverage: !trans, transparent: !!trans, depthWrite: !trans
    });
    var mesh = this.mesh = new T.Mesh(I.geo, mat); mesh.frustumCulled = false; mesh.renderOrder = opts.order || (trans ? 22 : 10);
    if (!opts.noShadow) {
      var dm = this.dm = new T.ShaderMaterial({
        uniforms: u, vertexShader: ITEM_VS + '\nvoid main(){ vec3 wp, wn; szItem(wp, wn); gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.); }',
        fragmentShader: [GL.common, 'uniform sampler2D uAtlas; uniform float uTrans; varying vec2 vUv; varying float vVis; varying vec4 vF; varying vec2 vLoc;',
          'void main(){ if(vVis<.5) discard; if(vLoc.y > vF.z) discard; float a = texture(uAtlas, vUv).a; if(a < .5) discard; if(uTrans > .5 && szHash(gl_FragCoord.xy) > .45) discard; gl_FragColor = vec4(1.); }'].join('\n'),
        side: T.DoubleSide
      });
      SZ.stage.caster(mesh, dm);
    }
    SZ.stage.scene.add(mesh);
    this.list = [];
  }
  // o: {x,y,rot,w,rect:[u0,v0,u1,v1], aspect, peel, peelAng, z, surf, mir, side, bow, lift, stiff, matte, develop, alpha, clip, glow}
  Items.prototype.add = function (o) {
    var I = this.I, i = I.add();
    I.set('iA', i, o.x, o.y, o.rot || 0, o.w || 3);
    I.set('iR', i, o.rect[0], o.rect[1], o.rect[2], o.rect[3]);
    I.set('iC', i, o.peel || 0, o.peelAng == null ? -0.7 : o.peelAng, o.z == null ? 0.02 : o.z, o.aspect || 1);
    I.set('iD', i, o.surf == null ? 1 : o.surf, o.mir || 0, o.side || 1, o.vis == null ? 1 : o.vis);
    I.set('iE', i, o.bow || 0, o.lift || 0, o.stiff || 0, o.matte || 0);
    I.set('iF', i, o.develop == null ? 1 : o.develop, o.alpha == null ? 1 : o.alpha, o.clip == null ? 1 : o.clip, o.glow || 0);
    var h = { i: i, o: o, sys: this }; this.list.push(h); return h;
  };
  Items.prototype.set = function (h, k, x, y, z, w) { this.I.set(k, h.i, x, y, z, w); };
  Items.prototype.dispose = function () {
    SZ.stage.scene.remove(this.mesh); SZ.stage.uncaster(this.mesh);
    this.I.geo.dispose(); this.mat.dispose(); if (this.dm) this.dm.dispose();
  };
  SZ.Items = Items;

  // ------------------------------------------------------------------------------------------- atlases
  // pack canvases/images into one atlas; each entry gets [u0,v0,u1,v1] + aspect
  SZ.atlas = function (entries, size) {
    size = size || 2048;
    var c = document.createElement('canvas'); c.width = c.height = size; var g = c.getContext('2d');
    var x = 2, y = 2, rowH = 0, out = {};
    entries.forEach(function (e) {
      var w = e.c.width, h = e.c.height;
      if (x + w + 2 > size) { x = 2; y += rowH + 2; rowH = 0; }
      if (y + h + 2 > size) { console.warn('atlas full', e.k); return; }
      g.drawImage(e.c, x, y);
      out[e.k] = { rect: [x / size, y / size, (x + w) / size, (y + h) / size], aspect: h / w, px: [w, h] };
      x += w + 2; rowH = Math.max(rowH, h);
    });
    var tex = new T.CanvasTexture(c); tex.flipY = false; tex.colorSpace = T.NoColorSpace; tex.anisotropy = 8;
    tex.premultiplyAlpha = false; tex.generateMipmaps = true; tex.minFilter = T.LinearMipmapLinearFilter;
    return { tex: tex, map: out, canvas: c };
  };

  // die-cut sticker: image + white border of b px, soft rounded silhouette
  SZ.dieCut = function (img, maxPx, borderPx) {
    var sc = Math.min(1, maxPx / Math.max(img.width, img.height));
    var w = Math.round(img.width * sc), h = Math.round(img.height * sc), b = borderPx, W = w + b * 2 + 4, H = h + b * 2 + 4;
    var sil = document.createElement('canvas'); sil.width = W; sil.height = H; var s = sil.getContext('2d');
    s.drawImage(img, b + 2, b + 2, w, h);
    s.globalCompositeOperation = 'source-in'; s.fillStyle = '#fff'; s.fillRect(0, 0, W, H);
    var dil = document.createElement('canvas'); dil.width = W; dil.height = H; var d = dil.getContext('2d');
    for (var k = 0; k < 28; k++) { var a = k / 28 * Math.PI * 2; d.drawImage(sil, Math.cos(a) * b, Math.sin(a) * b); }
    d.drawImage(sil, 0, 0);
    // smooth + threshold the border alpha
    var blur = document.createElement('canvas'); blur.width = W; blur.height = H; var bl = blur.getContext('2d');
    bl.filter = 'blur(' + Math.max(1, b * 0.35) + 'px)'; bl.drawImage(dil, 0, 0); bl.filter = 'none';
    var id = bl.getImageData(0, 0, W, H), px = id.data;
    for (var i = 0; i < px.length; i += 4) { var al = px[i + 3]; px[i] = px[i + 1] = px[i + 2] = 255; px[i + 3] = al > 110 ? Math.min(255, (al - 110) * 4) : 0; }
    bl.putImageData(id, 0, 0);
    var out = document.createElement('canvas'); out.width = W; out.height = H; var o = out.getContext('2d');
    o.drawImage(blur, 0, 0);
    o.drawImage(img, b + 2, b + 2, w, h);
    return out;
  };
})();
