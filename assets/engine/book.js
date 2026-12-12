/* 欣颖的设计手账 · book: the notebook (covers, page block, gutter curve, turning leaves) and the deformation atlas */
(function () {
  'use strict';
  var SZ = window.SZ, M = SZ.M, T = window.THREE, GL = SZ.GL, U = SZ.U;

  var B = SZ.book = {};
  var W = B.W = 14.8, H = B.H = 21.0;          // A5 page, cm
  var NU = 48, NV = 32, ROWS = NV + 1, NSURF = 8;
  B.NU = NU; B.NV = NV;
  B.COVER_T = 0.24;                            // board thickness
  B.COVER_O = 0.32;                            // overhang
  B.BLOCK = 1.25;                              // total page block thickness
  B.LEAF_T = B.BLOCK / 110;
  B.leavesRight = 100; B.leavesLeft = 10;      // stack sizes (changes as the journal is read)
  B.SURF = { L: 0, R: 1, LEAF: 2 };            // surfaces 2..7 = turning leaves

  // ------------------------------------------------------------------------------------------- atlas textures
  var posData = new Float32Array((NU + 1) * ROWS * NSURF * 4);
  var nrmData = new Float32Array((NU + 1) * ROWS * NSURF * 4);
  var posTex = new T.DataTexture(posData, NU + 1, ROWS * NSURF, T.RGBAFormat, T.FloatType);
  var nrmTex = new T.DataTexture(nrmData, NU + 1, ROWS * NSURF, T.RGBAFormat, T.FloatType);
  [posTex, nrmTex].forEach(function (t) { t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; });
  U.uDefPos.value = posTex; U.uDefNrm.value = nrmTex;
  U.uDefDim.value.set(NU, NV, ROWS, NSURF);

  // CPU copies for picking: B.grid[surf] = {p: Float32Array (NU+1)*(NV+1)*3}
  B.grid = [];
  for (var s = 0; s < NSURF; s++) B.grid.push(new Float32Array((NU + 1) * ROWS * 3));

  // ------------------------------------------------------------------------------------------- profiles
  // The gutter: a page leaves the spine (bound low) and rises over SG cm to the top of its stack.
  var SG = 2.6;
  var NS = NU;                                  // samples along s
  function restAngles(rise) {
    // angle(s) = a0 * (1 - smoothstep(0, SG, s))^1.2 ; solve a0 so that the height gained over the gutter = rise
    var f = function (a0) { var y = 0, ds = W / NS; for (var i = 0; i < NS; i++) { var sm = (i + 0.5) * ds; y += Math.sin(a0 * Math.pow(1 - M.smooth(sm / SG), 1.2)) * ds; } return y; };
    var lo = 0, hi = 1.4; for (var k = 0; k < 30; k++) { var mid = (lo + hi) / 2; if (f(mid) < rise) lo = mid; else hi = mid; }
    var a0 = (lo + hi) / 2, out = new Float32Array(NS);
    for (var i = 0; i < NS; i++) { var sm = (i + 0.5) / NS * W; out[i] = a0 * Math.pow(1 - M.smooth(sm / SG), 1.2); }
    return out;
  }
  B.Y_SPINE = B.COVER_T + 0.16;                 // where the leaves are sewn
  // Stack heights. Every turned page moves one visual leaf (STEP cm, thicker than anything stuck on a page) from the
  // right stack to the left one, so a landing leaf always rests above the items of the page it covers, and the page
  // revealed under a lifting leaf always lies below it (no tape poking through during a turn).
  B.N = 16; B.STEP = 0.1;
  B.leftTop = function (K) { return B.COVER_T + 0.05 + (K + 1) * B.STEP; };
  B.rightTop = function (K) { return B.COVER_T + 0.05 + Math.max(1, B.N - K) * B.STEP; };
  B.stackTop = function (n) { return B.COVER_T + 0.05 + n * B.STEP; };
  var angR, angL, angR0, angL1, stK = -1, stT = null;
  function prof(h) { return restAngles(Math.max(0.05, h - B.Y_SPINE)); }
  function updateProfiles(K, turning) {
    K = K || 0;
    angL = prof(B.leftTop(K));
    angR = prof(turning ? B.rightTop(K + 1) : B.rightTop(K));
    angR0 = prof(B.rightTop(K));        // where a turning leaf starts
    angL1 = prof(B.leftTop(K + 1));     // where it lands
  }

  // write one surface: fn(i,j) sets tmp position via callback; normals from finite differences
  var tmpP = new Float32Array((NU + 1) * ROWS * 3);
  function commit(surf, flipN) {
    var g = B.grid[surf]; g.set(tmpP);
    var base = surf * ROWS * (NU + 1);
    for (var j = 0; j <= NV; j++) for (var i = 0; i <= NU; i++) {
      var k = j * (NU + 1) + i, o = (base + k) * 4;
      posData[o] = tmpP[k * 3]; posData[o + 1] = tmpP[k * 3 + 1]; posData[o + 2] = tmpP[k * 3 + 2]; posData[o + 3] = 1;
      var i0 = Math.max(0, i - 1), i1 = Math.min(NU, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(NV, j + 1);
      var a = (j * (NU + 1) + i1) * 3, b = (j * (NU + 1) + i0) * 3, c = (j1 * (NU + 1) + i) * 3, d = (j0 * (NU + 1) + i) * 3;
      var ux = tmpP[a] - tmpP[b], uy = tmpP[a + 1] - tmpP[b + 1], uz = tmpP[a + 2] - tmpP[b + 2];
      var vx = tmpP[c] - tmpP[d], vy = tmpP[c + 1] - tmpP[d + 1], vz = tmpP[c + 2] - tmpP[d + 2];
      // n = v x u for the right page (u=+x, v=+z) gives +y
      var nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux;
      var l = Math.hypot(nx, ny, nz) || 1; if (flipN) l = -l;
      nrmData[o] = nx / l; nrmData[o + 1] = ny / l; nrmData[o + 2] = nz / l; nrmData[o + 3] = 0;
    }
  }

  // rest surface for the right (side=+1) or left (side=-1) stack
  function writeRest(surf, side) {
    var ang = side > 0 ? angR : angL, ds = W / NS;
    for (var j = 0; j <= NV; j++) {
      var z = (j / NV - 0.5) * H, x = 0, y = B.Y_SPINE;
      for (var i = 0; i <= NU; i++) {
        var k = (j * (NU + 1) + i) * 3;
        tmpP[k] = x * side; tmpP[k + 1] = y; tmpP[k + 2] = z;
        if (i < NU) { x += Math.cos(ang[i]) * ds; y += Math.sin(ang[i]) * ds; }
      }
    }
    commit(surf, side < 0);   // left: u runs toward -x, the finite-difference normal points down -> flip
  }

  // a turning leaf: p 0 (resting on the right) -> 1 (resting on the left)
  // o: { bend, diag, lift, flutter, seed }
  function writeLeaf(surf, p, o) {
    o = o || {};
    var e = M.smoother(p), ds = W / NS;
    var bend = (o.bend == null ? 0.95 : o.bend), diag = (o.diag == null ? 0.55 : o.diag);
    var A = bend * Math.sin(2 * Math.PI * p);            // + edge leads, - edge lags
    var D = diag * Math.sin(Math.PI * p) * (1 - p) * 1.6; // bottom corner leads while lifting
    var fl = (o.flutter || 0) * Math.sin(Math.PI * p);
    var t = SZ.time;
    for (var j = 0; j <= NV; j++) {
      var v = j / NV, z = (v - 0.5) * H, x = 0, y = B.Y_SPINE;
      for (var i = 0; i <= NU; i++) {
        var k = (j * (NU + 1) + i) * 3;
        tmpP[k] = x; tmpP[k + 1] = y; tmpP[k + 2] = z;
        if (i < NU) {
          var sn = (i + 0.5) / NS;
          var phi = (1 - e) * angR0[i] + e * (Math.PI - angL1[i]);
          phi += A * Math.pow(sn, 1.6) + D * (v - 0.35) * Math.pow(sn, 1.2);
          if (fl) phi += fl * Math.sin(sn * 5.0 - t * 9.0 + v * 2.0) * sn * 0.12;
          // keep clear of the stacks
          phi = M.clamp(phi, angR0[i] * (1 - e), Math.PI - angL1[i] * e);
          x += Math.cos(phi) * ds; y += Math.sin(phi) * ds;
        }
      }
    }
    commit(surf, false);
  }

  B.update = function () { updateProfiles(stK < 0 ? 0 : stK, !!stT); writeRest(0, -1); writeRest(1, 1); for (var s = 2; s < NSURF; s++) writeLeaf(s, 0); posTex.needsUpdate = nrmTex.needsUpdate = true; };
  // resting spread K, and whether a leaf K -> K+1 is in the air
  B.setState = function (K, turning) {
    turning = !!turning; if (K === stK && turning === stT) return;
    stK = K; stT = turning; updateProfiles(K, turning); writeRest(0, -1); writeRest(1, 1); posTex.needsUpdate = nrmTex.needsUpdate = true;
  };
  B.setLeaf = function (surf, p, o) { writeLeaf(surf, p, o); posTex.needsUpdate = nrmTex.needsUpdate = true; };
  B.dirty = function () { posTex.needsUpdate = nrmTex.needsUpdate = true; };

  // CPU sample of a surface (bilinear) -> world position
  B.sample = function (surf, u, v, out) {
    out = out || new T.Vector3();
    var g = B.grid[surf], gx = M.clamp(u, 0, 1) * NU, gy = M.clamp(v, 0, 1) * NV;
    var i = Math.min(Math.floor(gx), NU - 1), j = Math.min(Math.floor(gy), NV - 1), fx = gx - i, fy = gy - j;
    var a = (j * (NU + 1) + i) * 3, b = a + 3, c = a + (NU + 1) * 3, d = c + 3;
    for (var q = 0; q < 3; q++) out.setComponent(q, M.lerp(M.lerp(g[a + q], g[b + q], fx), M.lerp(g[c + q], g[d + q], fx), fy));
    return out;
  };
  // page-local (cx,cy) on page side 'L' or 'R' of the resting spread -> world
  B.pageToWorld = function (side, cx, cy, out) {
    return side === 'L' ? B.sample(0, 1 - cx / W, cy / H, out) : B.sample(1, cx / W, cy / H, out);
  };
  // ray -> page hit on the resting surfaces; returns {side, cx, cy, point} or null (grid triangles)
  var _v0 = new T.Vector3(), _v1 = new T.Vector3(), _v2 = new T.Vector3(), _hit = new T.Vector3();
  B.pick = function (ray) {
    var best = null, bestD = 1e9;
    for (var s = 0; s < 2; s++) {
      var g = B.grid[s];
      // coarse: intersect with the plane at the stack top, then refine locally around it
      var y0 = g[(Math.floor(NV / 2) * (NU + 1) + NU) * 3 + 1];
      if (Math.abs(ray.direction.y) < 1e-4) continue;
      var tt = (y0 - ray.origin.y) / ray.direction.y; if (tt < 0) continue;
      var px = ray.origin.x + ray.direction.x * tt, pz = ray.origin.z + ray.direction.z * tt;
      var u = (s === 0 ? -px : px) / W, v = pz / H + 0.5;
      if (u < -0.05 || u > 1.05 || v < -0.02 || v > 1.02) continue;
      var ci = M.clamp(Math.floor(u * NU), 0, NU - 1), cj = M.clamp(Math.floor(v * NV), 0, NV - 1);
      for (var j = Math.max(0, cj - 2); j <= Math.min(NV - 1, cj + 2); j++) for (var i = Math.max(0, ci - 3); i <= Math.min(NU - 1, ci + 3); i++) {
        var a = (j * (NU + 1) + i) * 3, b = a + 3, c = a + (NU + 1) * 3, d = c + 3;
        _v0.set(g[a], g[a + 1], g[a + 2]); _v1.set(g[b], g[b + 1], g[b + 2]); _v2.set(g[c], g[c + 1], g[c + 2]);
        var h = ray.intersectTriangle(_v0, _v1, _v2, false, _hit);
        if (!h) { _v0.set(g[d], g[d + 1], g[d + 2]); h = ray.intersectTriangle(_v1, _v0, _v2, false, _hit); }
        if (h) { var dd = h.distanceTo(ray.origin); if (dd < bestD) { bestD = dd; var uu = M.clamp((i + 0.5) / NU, 0, 1);
          // invert x exactly by local search along u
          var ufine = uFromX(s, Math.abs(h.x), j); best = { side: s === 0 ? 'L' : 'R', u: ufine, v: (h.z / H + 0.5), point: h.clone() }; } }
      }
    }
    if (best) { best.cx = best.side === 'L' ? (1 - best.u) * W : best.u * W; best.cy = best.v * H; }
    return best;
  };
  function uFromX(s, ax, j) {
    var g = B.grid[s];
    for (var i = 0; i < NU; i++) {
      var x0 = Math.abs(g[(j * (NU + 1) + i) * 3]), x1 = Math.abs(g[(j * (NU + 1) + i + 1) * 3]);
      if (ax >= x0 && ax <= x1) return (i + (ax - x0) / Math.max(1e-5, x1 - x0)) / NU;
    }
    return ax < Math.abs(g[j * (NU + 1) * 3]) ? 0 : 1;
  }

  // ------------------------------------------------------------------------------------------- page material
  // One material per page face. front/back page canvases + show-through + printed dot grid.
  var PAGE_VS = [GL.common, GL.def,
    'uniform float uSurf; uniform float uFlip;',
    'varying vec3 vW; varying vec3 vN; varying vec2 vUv;',
    'void main(){',
    '  vec3 P = szDefP(uSurf, uv); vec3 N = szDefN(uSurf, uv);',
    '  vW = P; vN = N * uFlip; vUv = uv;',
    '  gl_Position = projectionMatrix * viewMatrix * vec4(P,1.); }'].join('\n');

  var PAGE_FS = [GL.common, GL.light,
    'uniform sampler2D uInkF; uniform sampler2D uInkB; uniform vec4 uPaper; uniform float uMirF; uniform float uMirB;',
    'uniform float uReveal; uniform vec4 uGrid; uniform vec4 uGridB; uniform vec3 uPaperCol; uniform float uHasF; uniform float uHasB; uniform float uGhost;',
    'uniform vec2 uWH; uniform float uFaceSign;',
    'uniform sampler2D uRvF; uniform float uHasRvF; uniform float uWrite; uniform sampler2D uRvB; uniform float uHasRvB; uniform float uWriteB;',
    'varying vec3 vW; varying vec3 vN; varying vec2 vUv;',
    // grid printing (dot / squared / lines) in cm
    'float szGrid(vec2 cm, vec4 g){',
    '  if(g.x < .5) return 0.;',
    '  vec2 inner = step(vec2(g.z), cm) * step(cm, uWH - vec2(g.z));',
    '  float m = inner.x*inner.y;',
    '  vec2 q = cm / g.y; vec2 f = abs(fract(q - .5) - .5) * g.y;',
    '  float aa = fwidth(cm.x)*1.;',
    '  float r = 0.;',
    '  if(g.x < 1.5){ float d = length(f); r = 1.-smoothstep(.027-aa*.5, .027+aa, d); r *= .7; }',
    '  else { float d = min(f.x, f.y); r = (1.-smoothstep(.006, .006+aa, d))*.38; }',
    '  return r*m; }',
    'vec4 szInk(sampler2D t, vec2 uv){ vec4 c = texture(t, uv, -.4); c.a = min(1., c.a * 1.22); return c; }',
    'void main(){',
    '  bool front = (gl_FrontFacing == (uFaceSign > 0.));',
    '  vec3 N = normalize(vN) * (front ? 1. : -1.);',
    '  vec2 uvF = vec2(mix(vUv.x, 1.-vUv.x, uMirF), vUv.y); vec2 uvB = vec2(mix(vUv.x, 1.-vUv.x, uMirB), vUv.y);',
    '  vec2 uv = front ? uvF : uvB; vec2 uvO = front ? uvB : uvF;',
    '  vec2 cm = uv * uWH;',
    '  float fib = szFbm(cm*vec2(9.,3.)) * .5 + szNoise(cm*80.)*.5;',
    '  vec3 paper = uPaperCol * (0.975 + 0.04*fib);',
    '  float has = front ? uHasF : uHasB; float hasO = front ? uHasB : uHasF;',
    '  vec4 g = front ? uGrid : uGridB;',
    '  vec3 alb = paper;',
    '  alb = mix(alb, vec3(.55,.58,.68), szGrid(cm, g));',
    '  vec4 ink = has > .5 ? (front ? szInk(uInkF, uv) : szInk(uInkB, uv)) : vec4(0.);',
    '  if(front && uHasRvF > .5){ float r = texture(uRvF, uv).r; float vis = r < .003 ? 1. : smoothstep(r, r + .012, uWrite); ink.a *= vis; }',
    '  if(!front && uHasRvB > .5){ float r = texture(uRvB, uv).r; float vis = r < .003 ? 1. : smoothstep(r, r + .012, uWriteB); ink.a *= vis; }',
    // show-through of the other side (thin paper): mirrored, faint and soft
    '  vec4 inkO = hasO > .5 ? (front ? texture(uInkB, uvO, 2.5) : texture(uInkF, uvO, 2.5)) : vec4(0.);',
    '  alb = mix(alb, alb*mix(vec3(1.), inkO.rgb, .5), inkO.a * uGhost);',
    '  alb = mix(alb, ink.rgb, ink.a);',
    // gutter darkening + edge
    '  float gut = smoothstep(0., .1, vUv.x);',
    '  float occ = mix(.55, 1., gut);',
    '  float sv; vec3 col = szShade(alb, N, vW, .78, .035, .9, occ, sv);',
    // light passing through the leaf from behind (when the sun is on the other side)
    '  float back = max(-dot(N, uSunDir), 0.);',
    '  col += alb * uSunCol * back * .18 * (1.-inkO.a*.6) * sv;',
    '  gl_FragColor = vec4(col, 1.);', GL.out, '}'].join('\n');

  var pageGeo = (function () {
    var g = new T.PlaneGeometry(1, 1, NU, NV);
    // PlaneGeometry uv: (0,1) top-left -> we want v=0 at the top: flip v
    var uv = g.attributes.uv; for (var i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    return g;
  })();
  B.pageGeo = pageGeo;

  B.paperCol = new T.Color(0xf4efe2);
  B.makePage = function (surf, opts) {
    opts = opts || {};
    var blank = B.blankTex || (B.blankTex = (function () { var t = new T.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; })());
    var u = Object.assign({
      uSurf: { value: surf }, uFlip: { value: opts.flip || 1 },
      uInkF: { value: blank }, uInkB: { value: blank }, uHasF: { value: 0 }, uHasB: { value: 0 },
      uMirF: { value: opts.mirF || 0 }, uMirB: { value: opts.mirB || 0 },
      uGrid: { value: new T.Vector4(1, 0.5, 0.75, 0) }, uGridB: { value: new T.Vector4(1, 0.5, 0.75, 0) },
      uPaperCol: { value: B.paperCol.clone() }, uReveal: { value: 1 }, uRvF: { value: blank }, uHasRvF: { value: 0 }, uWrite: { value: 1 }, uRvB: { value: blank }, uHasRvB: { value: 0 }, uWriteB: { value: 1 }, uGhost: { value: 0.12 },
      uWH: { value: new T.Vector2(W, H) }, uFaceSign: { value: 1 }, uPaper: { value: new T.Vector4() }
    }, U);
    var mat = new T.ShaderMaterial({ uniforms: u, vertexShader: PAGE_VS, fragmentShader: PAGE_FS, side: opts.double ? T.DoubleSide : T.FrontSide });
    // world-space winding: right page surfaces face +y with this geometry; left surfaces are mirrored in x
    if (opts.mirGeo) mat.side = T.BackSide;
    var mesh = new T.Mesh(pageGeo, mat); mesh.frustumCulled = false;
    var dm = SZ.stage.depthMat('uniform float uSurf;', 'wp = szDefP(uSurf, uv);', '', '', u);
    SZ.stage.caster(mesh, dm);
    SZ.stage.scene.add(mesh);
    return mesh;
  };

  // ------------------------------------------------------------------------------------------- block edges + covers
  function edgeMat(surfU) {
    var u = Object.assign({ uSurf: { value: surfU }, uBase: { value: B.COVER_T } }, U);
    var mat = new T.ShaderMaterial({
      uniforms: u,
      vertexShader: [GL.common, GL.def, 'uniform float uSurf; uniform float uBase; attribute float aBot; attribute vec2 aUV;',
        'varying vec3 vW; varying vec3 vN; varying float vH;',
        'void main(){ vec3 P = szDefP(uSurf, aUV); float top = P.y; P.y = mix(P.y, uBase, aBot); vH = (P.y-uBase)/max(top-uBase,.01);',
        ' vW = P; vN = normal; gl_Position = projectionMatrix*viewMatrix*vec4(P,1.); }'].join('\n'),
      fragmentShader: [GL.common, GL.light, 'varying vec3 vW; varying vec3 vN; varying float vH;',
        'void main(){ vec3 N = normalize(vN);',
        ' float lines = .5+.5*sin(vW.y*520. + szNoise(vW.xz*3.)*3.);',
        ' vec3 alb = vec3(.93,.90,.84) * (.9 + .1*lines) * mix(.82,1.,smoothstep(0.,.6,vH));',
        ' float sv; vec3 col = szShade(alb, N, vW, .9, .03, 0., mix(.6,1.,vH), sv);',
        ' gl_FragColor = vec4(col,1.);', GL.out, '}'].join('\n'),
      side: T.DoubleSide
    });
    return mat;
  }
  // skirt geometry for a stack surface: fore-edge (u=1), head (v=0) and tail (v=1)
  function skirtGeo(side) {
    var pos = [], nrm = [], uvs = [], bot = [], idx = [];
    function strip(pts, n) {
      var base = pos.length / 3;
      for (var k = 0; k < pts.length; k++) {
        for (var b = 0; b < 2; b++) { pos.push(0, 0, 0); nrm.push(n[0], n[1], n[2]); uvs.push(pts[k][0], pts[k][1]); bot.push(b); }
      }
      for (var k2 = 0; k2 < pts.length - 1; k2++) { var a = base + k2 * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    var fore = [], head = [], tail = [];
    for (var j = 0; j <= NV; j++) fore.push([1, j / NV]);
    for (var i = 0; i <= NU; i++) { head.push([i / NU, 0]); tail.push([i / NU, 1]); }
    strip(fore, [side, 0, 0]); strip(head, [0, 0, -1]); strip(tail, [0, 0, 1]);
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
    g.setAttribute('aUV', new T.Float32BufferAttribute(uvs, 2));
    g.setAttribute('aBot', new T.Float32BufferAttribute(bot, 1));
    g.setIndex(idx);
    return g;
  }

  // rounded board with cloth texture
  function roundedBoard(w, h, t, r) {
    var s = new T.Shape(); var x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    var g = new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 6 });
    g.rotateX(-Math.PI / 2); g.translate(0, 0.03, 0);
    return g;
  }
  B.coverCol = new T.Color(SZ.Q.cover ? parseInt(SZ.Q.cover, 16) : 0xff6a4d);
  function clothMat(col) {
    var u = Object.assign({ uCol: { value: col } }, U);
    return new T.ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec3 vW; varying vec3 vN; varying vec3 vL; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; vL = position; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: [GL.common, GL.light, 'uniform vec3 uCol; varying vec3 vW; varying vec3 vN; varying vec3 vL;',
        'void main(){ vec3 N = normalize(vN);',
        ' vec2 q = vL.xz*38.; float weave = (.5+.5*sin(q.x*3.14159))*(.5+.5*sin(q.y*3.14159));',
        ' float n = szFbm(vL.xz*2.)*.6 + szNoise(vL.xz*60.)*.4;',
        ' vec3 alb = uCol * (.86 + .1*weave + .1*n);',
        ' float sv; vec3 col = szShade(alb, N, vW, .86, .04, 0., 1., sv);',
        ' gl_FragColor = vec4(col,1.);', GL.out, '}'].join('\n')
    });
  }

  B.build = function () {
    var sc = SZ.stage.scene;
    B.update();
    var root = B.root = new T.Group(); sc.add(root);
    // covers lying open on the desk
    var cw = W + B.COVER_O + 0.1, ch = H + B.COVER_O * 2, spineHalf = 0.62;
    var boardGeo = roundedBoard(cw, ch, B.COVER_T, 0.5);
    var cm = clothMat(B.coverCol);
    B.coverL = new T.Mesh(boardGeo, cm); B.coverL.position.set(-(spineHalf + cw / 2) + 0.55, 0, 0);
    B.coverR = new T.Mesh(boardGeo, cm); B.coverR.position.set(spineHalf + cw / 2 - 0.55, 0, 0);    [B.coverL, B.coverR].forEach(function (m) { root.add(m); SZ.stage.caster(m, SZ.stage.rigidDepth); });
    // page faces
    B.pageL = B.makePage(0, { mirF: 1, mirGeo: true });
    B.pageR = B.makePage(1, {});
    B.leaves = [];
    for (var s = 2; s < NSURF; s++) { var lf = B.makePage(s, { double: true, mirB: 1 }); lf.visible = false; B.leaves.push(lf); }
    // stack edges
    B.edgeL = new T.Mesh(skirtGeo(-1), edgeMat(0)); B.edgeR = new T.Mesh(skirtGeo(1), edgeMat(1));
    [B.edgeL, B.edgeR].forEach(function (m) { m.frustumCulled = false; sc.add(m); SZ.stage.caster(m, SZ.stage.depthMat('uniform float uSurf; uniform float uBase; attribute float aBot; attribute vec2 aUV;', 'vec3 P = szDefP(uSurf, aUV); P.y = mix(P.y, uBase, aBot); wp = P;', '', '', m.material.uniforms)); });
    return B;
  };

  // page textures for the resting spread: leftTex / rightTex, plus the hidden sides for show-through
  // assign page canvases to a face mesh: f = visible page, b = page on the other side of that leaf
  B.setFace = function (mesh, f, b) {
    var u = mesh.material.uniforms, blank = B.blankTex;
    u.uInkF.value = f ? f.tex : blank; u.uHasF.value = f ? 1 : 0;
    u.uInkB.value = b ? b.tex : blank; u.uHasB.value = b ? 1 : 0;
    u.uRvF.value = f && f.rvTex ? f.rvTex : blank; u.uHasRvF.value = f && f.rvTex ? 1 : 0; u.uWrite.value = f && f.write != null ? f.write : 1;
    u.uRvB.value = b && b.rvTex ? b.rvTex : blank; u.uHasRvB.value = b && b.rvTex ? 1 : 0; u.uWriteB.value = b && b.write != null ? b.write : 1;
    if (f && f.grid) u.uGrid.value.copy(f.grid);
    if (b && b.grid) u.uGridB.value.copy(b.grid);
  };
  B.setSpread = function (L, R, Lback, Rback) { B.setFace(B.pageL, L, Lback); B.setFace(B.pageR, R, Rback); };
  B.setWrite = function (w) { [B.pageL, B.pageR].concat(B.leaves).forEach(function (m) { m.material.uniforms.uWrite.value = w; }); };
})();

/* how far above world point P the turning leaf (surface `surf`, default 2) passes, along P's row; Infinity if it is not over P */
(function () {
  var SZ = window.SZ, B = SZ.book;
  B.leafAbove = function (P, surf) {
    var g = B.grid[surf || 2], NU = B.NU, NV = B.NV;
    var v = P.z / B.H + 0.5; if (v < 0 || v > 1) return Infinity;
    var j = Math.round(v * NV), best = Infinity;
    for (var i = 0; i < NU; i++) {
      var a = (j * (NU + 1) + i) * 3, b = a + 3, x0 = g[a], x1 = g[b];
      if ((P.x - x0) * (P.x - x1) > 0 || x0 === x1) continue;
      var t = (P.x - x0) / (x1 - x0), y = g[a + 1] + (g[b + 1] - g[a + 1]) * t, d = y - P.y;
      if (d > -0.3 && d < best) best = d;
    }
    return best;
  };
})();
