/* 欣颖的设计手账 · photographic finish: tilt-shift depth of field (macro look at the 3/4 view, none when reading),
   vignette, film grain, then tone mapping. scene -> HDR MSAA target -> half-res separable blur -> composite. */
(function () {
  'use strict';
  var SZ = window.SZ, T = window.THREE;
  var P = SZ.post = { on: true, amt: 0, farLeft: 1, farRight: 1 };
  var falloff = 'float edge(vec2 uv){ float rim = mix(uTS.x,uTS.y,uv.x); return smoothstep(rim-.055,rim+.04,uv.y); }';

  var VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  var BLUR = [
    'uniform sampler2D tSrc; uniform vec2 uDir; uniform vec4 uTS; varying vec2 vUv;',
    falloff,
    'void main(){',
    '  float r = edge(vUv) * uTS.z;',
    '  if(r < .00001){ gl_FragColor = texture(tSrc,vUv); return; }',
    '  vec4 s = vec4(0.); float wsum = 0.;',
    '  for(int i=-6;i<=6;i++){ float t = float(i)/6.; float w = exp(-t*t*2.2); vec2 o = uDir * t * r; s += texture(tSrc, vUv + o) * w; wsum += w; }',
    '  gl_FragColor = s / wsum; }'].join('\n');
  var COMP = [
    'uniform sampler2D tSharp; uniform sampler2D tBlur; uniform vec4 uTS; uniform float uTime; uniform vec2 uRes; uniform float uVig; varying vec2 vUv;',
    falloff,
    'float h(vec2 p){ p = fract(p*vec2(443.897,441.423)); p += dot(p, p.yx+19.19); return fract((p.x+p.y)*p.x); }',
    'void main(){',
    '  vec4 a = texture(tSharp, vUv); vec4 b = texture(tBlur, vUv);',
    '  float k = edge(vUv) * uTS.w;',
    '  vec3 c = mix(a.rgb, b.rgb, k);',
    '  vec2 q = vUv - .5; q.x *= uRes.x/uRes.y; float v = 1. - dot(q,q) * uVig; c *= clamp(v, 0., 1.);',
    '  gl_FragColor = vec4(c, 1.);',
    '  #include <tonemapping_fragment>',
    '  #include <colorspace_fragment>',
    '  float g = h(gl_FragCoord.xy + fract(uTime*13.1)*97.) - .5; gl_FragColor.rgb += g * .009;',
    '}'].join('\n');

  P.init = function (renderer) {
    var self = P;
    P.r = renderer;
    var opts = { type: T.HalfFloatType, depthBuffer: true, samples: 4 };
    P.rtA = new T.WebGLRenderTarget(4, 4, opts);
    P.rtB = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false });
    P.rtC = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false });
    [P.rtB, P.rtC].forEach(function (t) { t.texture.minFilter = t.texture.magFilter = T.LinearFilter; });
    var tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    P.ts = new T.Vector4(0.52, 0.2, 0, 0);
    P.blurM = new T.ShaderMaterial({ uniforms: { tSrc: { value: null }, uDir: { value: new T.Vector2() }, uTS: { value: P.ts } }, vertexShader: VS, fragmentShader: BLUR, depthTest: false, depthWrite: false, toneMapped: false });
    P.compM = new T.ShaderMaterial({ uniforms: { tSharp: { value: P.rtA.texture }, tBlur: { value: P.rtC.texture }, uTS: { value: P.ts }, uTime: { value: 0 }, uRes: { value: new T.Vector2(1, 1) }, uVig: { value: 0.32 } }, vertexShader: VS, fragmentShader: COMP, depthTest: false, depthWrite: false });
    P.quad = new T.Mesh(tri, P.blurM); P.quad.frustumCulled = false;
    P.scene = new T.Scene(); P.scene.add(P.quad); P.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    P.resize();
  };
  P.resize = function () {
    var r = P.r, v = r.getDrawingBufferSize(new T.Vector2());
    P.rtA.setSize(v.x, v.y);
    var hw = Math.max(2, Math.round(v.x / 2)), hh = Math.max(2, Math.round(v.y / 2));
    P.rtB.setSize(hw, hh); P.rtC.setSize(hw, hh);
    P.compM.uniforms.uRes.value.set(v.x, v.y);
  };
  P.render = function (scene, camera) {
    var r = P.r;
    r.setRenderTarget(P.rtA); r.clear(); r.render(scene, camera);
    var blur = P.amt > 0.0005;
    P.ts.set(P.farLeft, P.farRight, P.amt * 0.016, blur ? Math.min(1,P.amt) : 0);
    if (blur) {
      P.quad.material = P.blurM;
      P.blurM.uniforms.tSrc.value = P.rtA.texture; P.blurM.uniforms.uDir.value.set(1 / 1, 0).multiplyScalar(1);
      P.blurM.uniforms.uDir.value.set(1, 0);
      r.setRenderTarget(P.rtB); r.render(P.scene, P.cam);
      P.blurM.uniforms.tSrc.value = P.rtB.texture; P.blurM.uniforms.uDir.value.set(0, P.compM.uniforms.uRes.value.x / P.compM.uniforms.uRes.value.y);
      r.setRenderTarget(P.rtC); r.render(P.scene, P.cam);
    }
    P.quad.material = P.compM; P.compM.uniforms.uTime.value = SZ.time;
    r.setRenderTarget(null); r.render(P.scene, P.cam);
  };
})();
