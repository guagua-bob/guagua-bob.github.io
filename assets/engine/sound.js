/* 欣颖的设计手账 · synthesized stationery sounds (Web Audio, no files): tape, tear, stamp, peel, stick, page, pen, click */
(function () {
  'use strict';
  var SZ = window.SZ;
  var A = SZ.sfx = { on: true, ctx: null };

  var noiseBuf = null;
  function ctx() {
    if (A.ctx) return A.ctx;
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    A.ctx = new C(); A.master = A.ctx.createGain(); A.master.gain.value = 0.55; A.master.connect(A.ctx.destination);
    var n = A.ctx.sampleRate * 1.5; noiseBuf = A.ctx.createBuffer(1, n, A.ctx.sampleRate); var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return A.ctx;
  }
  A.unlock = function () { var c = ctx(); if (c && c.state === 'suspended') c.resume(); };
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { addEventListener(ev, A.unlock, { passive: true }); });
  A.set = function (on) { A.on = on; setBackground(on); };

  function noise(t0, dur, f0, f1, q, gain, type, attack) {
    var c = A.ctx, src = c.createBufferSource(); src.buffer = noiseBuf; src.playbackRate.value = 0.8 + Math.random() * 0.4;
    var bp = c.createBiquadFilter(); bp.type = type || 'bandpass'; bp.Q.value = q || 1;
    bp.frequency.setValueAtTime(f0, t0); bp.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + (attack || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bp); bp.connect(g); g.connect(A.master); src.start(t0, Math.random()); src.stop(t0 + dur + 0.05);
  }
  function tone(t0, dur, f0, f1, gain, type) {
    var c = A.ctx, o = c.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(A.master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  var last = {};
  A.play = function (name, vol) {
    if (!A.on || !A.ctx || A.ctx.state !== 'running') return;
    var now = A.ctx.currentTime; if (last[name] && now - last[name] < 0.03) return; last[name] = now;
    var v = vol == null ? 1 : vol, t = now + 0.005;
    switch (name) {
      case 'tape':   // pulling tape off the roll: crackly rising rip
        for (var i = 0; i < 6; i++) noise(t + i * 0.022 + Math.random() * 0.01, 0.05, 2600 + Math.random() * 2400, 1800, 2.5, 0.10 * v);
        noise(t, 0.16, 1200, 3800, 0.8, 0.05 * v, 'bandpass', 0.02); break;
      case 'tear':   // tearing washi: short fibrous crunch
        noise(t, 0.07, 4200, 1600, 1.6, 0.16 * v); noise(t + 0.03, 0.05, 2800, 900, 3, 0.1 * v); break;
      case 'press':  // smoothing tape/sticker down with a finger
        noise(t, 0.12, 700, 300, 0.7, 0.05 * v, 'lowpass', 0.03); break;
      case 'stamp':  // rubber stamp thunk
        tone(t, 0.16, 140, 55, 0.5 * v); noise(t, 0.05, 1800, 500, 0.9, 0.14 * v); noise(t + 0.01, 0.12, 400, 120, 0.7, 0.12 * v, 'lowpass'); break;
      case 'peel':   // sticker peel: sticky crackle
        for (var k = 0; k < 9; k++) noise(t + k * 0.018 + Math.random() * 0.008, 0.03, 3000 + Math.random() * 3500, 2000, 4, 0.06 * v); break;
      case 'stick':
        noise(t, 0.06, 900, 400, 0.8, 0.09 * v, 'lowpass'); tone(t, 0.06, 300, 160, 0.05 * v); break;
      case 'page':   // page turn whoosh + flap
        noise(t, 0.42, 500, 2400, 0.6, 0.06 * v, 'bandpass', 0.15); noise(t + 0.3, 0.09, 1500, 500, 0.8, 0.07 * v); break;
      case 'riffle':
        for (var r = 0; r < 8; r++) noise(t + r * 0.045, 0.06, 1400 + r * 60, 700, 1, 0.06 * v); break;
      case 'pen':
        noise(t, 0.25, 5200, 4800, 6, 0.02 * v, 'bandpass', 0.05); break;
      case 'click':
        tone(t, 0.05, 1800, 1200, 0.06 * v, 'triangle'); break;
      case 'tick':
        tone(t, 0.03, 2400, 2000, 0.04 * v, 'square'); break;
    }
  };
})();
