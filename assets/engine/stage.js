/* 欣颖的设计手账 · stage: renderer, camera, light model (sun + dappled leaf light + soft contact shadows), desk */
(function () {
  'use strict';
  var SZ = window.SZ, M = SZ.M, T = window.THREE;

  /* ================================================================ shared GLSL */
  var GL = SZ.GL = {};
  GL.common = [
    'float szHash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }',
    'float szNoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);',
    '  return mix(mix(szHash(i),szHash(i+vec2(1,0)),f.x), mix(szHash(i+vec2(0,1)),szHash(i+vec2(1,1)),f.x), f.y); }',
    'float szFbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*szNoise(p); p=p*2.03+17.1; a*=.5; } return s; }'
  ].join('\n');

  // page deformation atlas: every page surface is a (NU+1)x(NV+1) grid of world positions + normals
  GL.def = [
    'uniform highp sampler2D uDefPos; uniform highp sampler2D uDefNrm; uniform vec4 uDefDim; // NU, NV, rows per surface',
    'vec3 szFetch(highp sampler2D t, float surf, vec2 uv){',
    '  vec2 g = clamp(uv,0.,1.) * uDefDim.xy; vec2 i = min(floor(g), uDefDim.xy-1.); vec2 f = g - i;',
    '  ivec2 b = ivec2(i) + ivec2(0, int(surf*uDefDim.z+.5));',
    '  vec3 a = texelFetch(t, b, 0).xyz, c = texelFetch(t, b+ivec2(1,0), 0).xyz;',
    '  vec3 d = texelFetch(t, b+ivec2(0,1), 0).xyz, e = texelFetch(t, b+ivec2(1,1), 0).xyz;',
    '  return mix(mix(a,c,f.x), mix(d,e,f.x), f.y); }',
    'vec3 szDefP(float surf, vec2 uv){ return szFetch(uDefPos, surf, uv); }',
    'vec3 szDefN(float surf, vec2 uv){ return normalize(szFetch(uDefNrm, surf, uv)); }',
    // page-local flat coords (cx,cy in cm, page reading orientation) -> world, with lift h along the face normal.
    // mir = 1 for left pages / leaf backs (u runs from the spine at cx=W to the outer edge at cx=0); side = -1 for a leaf back
    'uniform vec2 uPageWH;',
    'void szPlace(float surf, float mir, float side, vec3 loc, vec3 nloc, out vec3 wp, out vec3 wn){',
    '  vec2 uv = vec2(loc.x/uPageWH.x, loc.y/uPageWH.y); uv.x = mix(uv.x, 1.-uv.x, mir);',
    '  vec3 P = szDefP(surf, uv); vec3 N = szDefN(surf, uv) * side;',
    '  float e = .02; vec3 Pu = szDefP(surf, uv+vec2(e,0.)) - szDefP(surf, uv-vec2(e,0.));',
    '  vec3 X = normalize(Pu) * (mir > .5 ? -1. : 1.); X = normalize(X - N*dot(X,N)); vec3 Y = cross(N, X);',
    // Y must point down the page (+cy). For the right page in rest pose X=+x, N=+y -> cross(N,X) = -z, i.e. up the page: flip.
    '  Y = -Y;',
    '  wp = P + N*loc.z; wn = normalize(X*nloc.x + Y*nloc.y + N*nloc.z); }'
  ].join('\n');

  GL.light = [
    'uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uSkyCol; uniform vec3 uGndCol; uniform float uTime;',
    'uniform highp sampler2D uShadowMap; uniform mat4 uShadowMat; uniform vec4 uShadowP; // texel, frustum width cm, depth range cm, light size',
    'uniform sampler2D uGobo; uniform vec4 uGoboOff; uniform vec4 uGoboK; // scale, strength, -, -',
    'uniform vec4 uLightK; // x: global exposure, y: window falloff, z,w: falloff centre',
    'const vec2 szPD[16] = vec2[16](vec2(-.94201624,-.39906216),vec2(.94558609,-.76890725),vec2(-.094184101,-.92938870),vec2(.34495938,.29387760),',
    '  vec2(-.91588581,.45771432),vec2(-.81544232,-.87912464),vec2(-.38277543,.27676845),vec2(.97484398,.75648379),vec2(.44323325,-.97511554),',
    '  vec2(.53742981,-.47373420),vec2(-.26496911,-.41893023),vec2(.79197514,.19090188),vec2(-.24188840,.99706507),vec2(-.81409955,.91437590),',
    '  vec2(.19984126,.78641367),vec2(.14383161,-.14100790));',
    'float szShadow(vec3 wp, float bias){',
    '  vec4 sc = uShadowMat * vec4(wp,1.); vec3 c = sc.xyz/sc.w;',
    '  if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.) return 1.;',
    '  float zr = c.z - bias/uShadowP.z;',
    '  float a = szHash(gl_FragCoord.xy + fract(uTime*7.)*0.)*6.2831; float ca=cos(a), sa=sin(a); mat2 R = mat2(ca,sa,-sa,ca);',
    '  float rs = uShadowP.w * 5. / uShadowP.y;',
    '  float sum=0., cnt=0.;',
    '  for(int i=0;i<16;i+=2){ float d = texture(uShadowMap, c.xy + R*szPD[i]*rs).r; if(d<zr){ sum+=d; cnt+=1.; } }',
    '  if(cnt<.5) return 1.;',
    '  float zb = sum/cnt;',
    '  float pen = (zr-zb) * uShadowP.z * uShadowP.w / uShadowP.y; pen = clamp(pen, uShadowP.x*1.2, rs);',
    '  float lit = 0.;',
    '  for(int i=0;i<16;i++){ float d = texture(uShadowMap, c.xy + R*szPD[i]*pen).r; lit += step(zr, d); }',
    '  return lit/16.; }',
    'float szGobo(vec3 wp){',
    '  vec2 q = wp.xz - uSunDir.xz/uSunDir.y * wp.y;',
    '  float a = texture(uGobo, q*uGoboK.x + uGoboOff.xy).r;',
    '  float b = texture(uGobo, q*uGoboK.x*1.37 + uGoboOff.zw + .37).g;',
    '  float g = a*mix(1., b, .55);',
    '  float m = mix(.12, 1., 1.-smoothstep(7., 21., length(wp.xz - uGoboK.zw)));',
    '  return mix(1., g, uGoboK.y*m); }',
    'float szWin(vec3 wp){ return mix(1., 1.-smoothstep(-uLightK.y*.2, uLightK.y*1.3, length(wp.xz-uLightK.zw)), .28); }',
    // full shading. alb in linear; returns linear radiance
    'vec3 szShade(vec3 alb, vec3 N, vec3 wp, float rough, float f0, float trans, float occ, out float sunVis){',
    '  vec3 V = normalize(cameraPosition - wp); vec3 L = uSunDir;',
    '  float ndl = dot(N, L);',
    '  float sh = szShadow(wp + N*.012, .035);',
    '  float gb = szGobo(wp) * szWin(wp);',
    '  sunVis = sh*gb;',
    '  float dif = max(ndl, 0.) + trans*max(-ndl,0.)*.55;',
    '  vec3 sky = mix(uGndCol, uSkyCol, N.y*.5+.5) * occ;',
    '  vec3 col = alb * (uSunCol*dif*sunVis + sky);',
    '  vec3 H = normalize(L+V); float nh = max(dot(N,H),0.); float al = rough*rough; float a2 = al*al;',
    '  float dd = nh*nh*(a2-1.)+1.; float D = a2/(3.14159*dd*dd);',
    '  float F = f0 + (1.-f0)*pow(1.-max(dot(H,V),0.),5.);',
    '  float G = 1./(4.*max(dot(N,V),.15)*max(ndl,.15));',
    '  col += uSunCol * max(ndl,0.) * sunVis * D*F*G * .9;',
    '  col += sky * F * .25 * (1.-rough);',
    '  return col * uLightK.x; }'
  ].join('\n');

  GL.out = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';

  /* ================================================================ renderer */
  var stage = SZ.stage = {};
  var U = SZ.U = {
    uTime: { value: 0 },
    uSunDir: { value: new T.Vector3(-0.56, 0.64, -0.52).normalize() },
    uSunCol: { value: new T.Color(1.0, 0.92, 0.80).multiplyScalar(2.25) },
    uSkyCol: { value: new T.Color(0.66, 0.71, 0.84).multiplyScalar(0.9) },
    uGndCol: { value: new T.Color(0.34, 0.38, 0.58).multiplyScalar(0.7) },
    uShadowMap: { value: null }, uShadowMat: { value: new T.Matrix4() },
    uShadowP: { value: new T.Vector4(1 / 2048, 60, 120, 0.16) },
    uGobo: { value: null }, uGoboOff: { value: new T.Vector4() }, uGoboK: { value: new T.Vector4(0.02, 0.85, -17, -9) },
    uLightK: { value: new T.Vector4(1, 34, -14, -12) },
    uDefPos: { value: null }, uDefNrm: { value: null }, uDefDim: { value: new T.Vector4(48, 32, 33, 8) },
    uPageWH: { value: new T.Vector2(14.8, 21.0) }
  };
  stage.U = U;

  stage.init = function (canvas) {
    stage.minDpr = Math.max(1, Math.min(SZ.mobile() ? 1.75 : 1.35, Math.sqrt(3600000 / (innerWidth * innerHeight))));
    var dprCap = SZ.Q.dpr ? +SZ.Q.dpr : Math.min(2, Math.max(stage.minDpr, window.devicePixelRatio || 1));
    var r = stage.renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance', alpha: false, preserveDrawingBuffer: !!SZ.Q.pdb });
    r.setPixelRatio(dprCap);
    r.outputColorSpace = T.SRGBColorSpace;
    r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.0;
    r.autoClear = true;
    stage.dpr = dprCap;
    stage.scene = new T.Scene();
    stage.scene.background = new T.Color(0x1a2a7a);
    stage.camera = new T.PerspectiveCamera(26, innerWidth / innerHeight, 1, 600);
    stage.camera.position.set(0, 70, 20); stage.camera.lookAt(0, 0, 0);

    // soft contact shadows: own depth pass from the sun
    var SR = SZ.Q.sm ? +SZ.Q.sm : 2048;
    var dt = new T.DepthTexture(SR, SR); dt.type = T.FloatType; dt.minFilter = dt.magFilter = T.NearestFilter;
    stage.shadowRT = new T.WebGLRenderTarget(SR, SR, { depthTexture: dt, depthBuffer: true });
    stage.shadowCam = new T.OrthographicCamera(-30, 30, 30, -30, 1, 160);
    stage.shadowCam.layers.set(1);
    U.uShadowMap.value = dt;
    U.uShadowP.value.x = 1 / SR;
    stage.setShadowFrame(new T.Vector3(0, 0, 0), 30);

    stage.rigidDepth = new T.ShaderMaterial({ vertexShader: 'void main(){ gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }', side: T.DoubleSide });
    U.uGobo.value = makeGobo();
    if (SZ.Q.gk != null) U.uGoboK.value.y = +SZ.Q.gk; if (SZ.Q.gs != null) U.uGoboK.value.x = +SZ.Q.gs; if (SZ.Q.gx != null) U.uGoboK.value.z = +SZ.Q.gx; if (SZ.Q.gz != null) U.uGoboK.value.w = +SZ.Q.gz;
    if (SZ.post && !SZ.Q.nopost) SZ.post.init(r);
    resize();
    addEventListener('resize', resize);
    return stage;
  };

  // shadow camera covering a square of half size hs around centre c
  stage.setShadowFrame = function (c, hs) {
    var cam = stage.shadowCam, d = U.uSunDir.value;
    cam.left = -hs; cam.right = hs; cam.top = hs; cam.bottom = -hs; cam.near = 1; cam.far = 160;
    cam.position.copy(c).addScaledVector(d, 80); cam.up.set(0, 0, -1); cam.lookAt(c);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    var bias = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    U.uShadowMat.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    U.uShadowP.value.y = hs * 2; U.uShadowP.value.z = cam.far - cam.near;
  };

  function resize() {
    var w = innerWidth, h = innerHeight;
    stage.renderer.setSize(w, h, false);
    stage.camera.aspect = w / h; stage.camera.updateProjectionMatrix();
    stage.w = w; stage.h = h;
    if (SZ.post && SZ.post.r) SZ.post.resize();
    if (stage.onResize) stage.onResize(w, h);
  }
  stage.resize = resize;

  /* casters: meshes that render into the shadow map with their depth material */
  var casters = [];
  stage.caster = function (mesh, depthMat) { mesh.layers.enable(1); mesh.userData.depthMat = depthMat; casters.push(mesh); };
  stage.uncaster = function (mesh) { var i = casters.indexOf(mesh); if (i >= 0) casters.splice(i, 1); };
  stage.render = function () {
    var r = stage.renderer, sc = stage.scene;
    U.uTime.value = SZ.time;
    // shadow pass
    var swap = [];
    for (var i = 0; i < casters.length; i++) { var m = casters[i]; if (m.userData.depthMat) { swap.push(m, m.material); m.material = m.userData.depthMat; } }
    var bg = sc.background; sc.background = null;
    r.setRenderTarget(stage.shadowRT); r.clear(); r.render(sc, stage.shadowCam);
    r.setRenderTarget(null); sc.background = bg;
    for (var j = 0; j < swap.length; j += 2) swap[j].material = swap[j + 1];
    if (SZ.post && SZ.post.r) SZ.post.render(sc, stage.camera); else r.render(sc, stage.camera);
  };

  stage.rigidDepth = null;
  /* generic material builders ---------------------------------------------------------------------------- */
  // depth material from a vertex shader body (must set `vec3 wp` world position); optional alpha discard
  stage.depthMat = function (vsHead, vsBody, fsHead, fsBody, uniforms, extra) {
    var m = new T.ShaderMaterial(Object.assign({
      uniforms: uniforms || U,
      vertexShader: [GL.common, GL.def, vsHead || '', 'void main(){ vec3 wp; vec3 wn;', vsBody, 'gl_Position = projectionMatrix * viewMatrix * vec4(wp,1.); }'].join('\n'),
      fragmentShader: [GL.common, fsHead || '', 'void main(){', fsBody || '', 'gl_FragColor = vec4(1.); }'].join('\n'),
      side: T.DoubleSide
    }, extra || {}));
    return m;
  };

  /* ================================================================ dappled light (komorebi) texture */
  function makeGobo() {
    var N = 512, c = document.createElement('canvas'); c.width = c.height = N;
    var g = c.getContext('2d');
    var layer = function (seed, leaves, blur) {
      var cc = document.createElement('canvas'); cc.width = cc.height = N; var x = cc.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, N, N);
      var rnd = M.rng(seed);
      x.fillStyle = '#000';
      // branches with leaf clusters (tileable: draw with wrap offsets)
      for (var b = 0; b < leaves; b++) {
        var cx = rnd() * N, cy = rnd() * N, ang = rnd() * 6.28, len = 50 + rnd() * 90;
        for (var k = 0; k < 9; k++) {
          var t = k / 8, px = cx + Math.cos(ang) * len * t + (rnd() - .5) * 16, py = cy + Math.sin(ang) * len * t + (rnd() - .5) * 16;
          var la = ang + (k % 2 ? 1 : -1) * (0.6 + rnd() * 0.5), lw = 12 + rnd() * 14, lh = lw * (0.36 + rnd() * 0.16);
          for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) {
            x.save(); x.translate(px + ox * N, py + oy * N); x.rotate(la); x.beginPath();
            x.moveTo(-lw, 0); x.quadraticCurveTo(0, -lh * 1.4, lw, 0); x.quadraticCurveTo(0, lh * 1.4, -lw, 0); x.fill(); x.restore();
          }
        }
      }
      // blur by drawing through a filter (sun disc softness)
      var out = document.createElement('canvas'); out.width = out.height = N; var o = out.getContext('2d');
      o.filter = 'blur(' + blur + 'px)';
      for (var ox2 = -1; ox2 <= 1; ox2++) for (var oy2 = -1; oy2 <= 1; oy2++) o.drawImage(cc, ox2 * N, oy2 * N);
      return out;
    };
    var A = layer(7, 34, 2.6), B = layer(19, 24, 5);
    var da = A.getContext('2d').getImageData(0, 0, N, N).data, db = B.getContext('2d').getImageData(0, 0, N, N).data;
    var img = g.createImageData(N, N), d = img.data;
    for (var i = 0; i < d.length; i += 4) { d[i] = da[i]; d[i + 1] = db[i]; d[i + 2] = 0; d[i + 3] = 255; }
    g.putImageData(img, 0, 0);
    var tex = new T.CanvasTexture(c); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.colorSpace = T.NoColorSpace;
    tex.minFilter = T.LinearMipmapLinearFilter; tex.generateMipmaps = true;
    return tex;
  }

  /* ================================================================ desk */
  stage.makeDesk = function (opts) {
    opts = opts || {};
    var geo = new T.PlaneGeometry(400, 400, 1, 1); geo.rotateX(-Math.PI / 2);
    var mat = new T.ShaderMaterial({
      uniforms: Object.assign({ uDeskCol: { value: new T.Color(opts.color || 0x2346d6) }, uAO: { value: new T.Vector4(0, 0, 16.5, 11.6) }, uAO2: { value: new T.Vector4(0, 0, 0, 0) } }, U),
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: [GL.common, GL.light, 'uniform vec3 uDeskCol; uniform vec4 uAO; uniform vec4 uAO2; varying vec3 vW;',
        'float sdBox(vec2 p, vec2 b){ vec2 d = abs(p)-b; return length(max(d,0.)) + min(max(d.x,d.y),0.); }',
        'void main(){',
        '  vec2 p = vW.xz;',
        '  float n = szFbm(p*3.1)*.5 + szNoise(p*40.)*.5;',
        '  vec3 alb = uDeskCol * (0.94 + 0.08*n);',
        // sky occlusion around the notebook (soft) — the closed/open book footprint
        '  float d = sdBox(p-uAO.xy, uAO.zw);',
        '  float occ = mix(.42, 1., smoothstep(-.2, 4.5, d));',
        '  occ *= mix(.6, 1., smoothstep(0., 1., length((p-uAO2.xy)/max(uAO2.zw,vec2(.01)))));',
        '  float sv; vec3 col = szShade(alb, vec3(0,1,0), vW, .82, .03, 0., occ, sv);',
        '  gl_FragColor = vec4(col, 1.);', GL.out, '}'].join('\n')
    });
    var mesh = new T.Mesh(geo, mat);
    mesh.renderOrder = -10;
    stage.scene.add(mesh);
    return mesh;
  };
})();
