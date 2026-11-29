/* audio.js — WebAudio 합성 효과음 (외부 파일 없음) */
(function () {
  'use strict';
  var C = window.C;
  var ctx = null, master = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    var c = ensure(); if (!c) return;
    var t = c.currentTime;
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, hp, lp) {
    var c = ensure(); if (!c) return;
    var len = Math.floor(c.sampleRate * dur);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter(); f.type = 'bandpass';
    f.frequency.value = hp || 900; f.Q.value = 0.8;
    var g = c.createGain(); g.gain.value = vol || 0.2;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
  }

  var S = {
    hit: function () { noise(0.09, 0.22, 1400); tone(150, 0.08, 'square', 0.1, 90); },
    crit: function () { noise(0.14, 0.3, 1800); tone(320, 0.16, 'sawtooth', 0.14, 90); },
    swing: function () { noise(0.08, 0.1, 2400); },
    skill: function () { tone(420, 0.16, 'triangle', 0.16, 780); noise(0.12, 0.12, 2000); },
    bigskill: function () { tone(180, 0.4, 'sawtooth', 0.18, 60); noise(0.3, 0.24, 700); },
    dash: function () { noise(0.18, 0.16, 1200); tone(280, 0.14, 'sine', 0.08, 520); },
    hurt: function () { tone(200, 0.22, 'square', 0.16, 70); noise(0.14, 0.2, 600); },
    pickup: function () { tone(880, 0.07, 'sine', 0.1, 1180); },
    coin: function () { tone(1200, 0.07, 'triangle', 0.1, 1600); },
    levelup: function () { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { tone(f, 0.22, 'triangle', 0.16); }, i * 95); }); },
    enhance: function () { tone(620, 0.1, 'triangle', 0.14); setTimeout(function () { tone(940, 0.16, 'triangle', 0.16); }, 90); },
    great: function () { [660, 880, 1320].forEach(function (f, i) { setTimeout(function () { tone(f, 0.2, 'triangle', 0.16); }, i * 85); }); },
    fail: function () { tone(300, 0.25, 'sawtooth', 0.14, 150); },
    destroy: function () { noise(0.5, 0.35, 400); tone(120, 0.5, 'sawtooth', 0.2, 40); },
    boss: function () { tone(90, 0.7, 'sawtooth', 0.18, 55); noise(0.5, 0.2, 300); },
    victory: function () { [523, 659, 784, 1046, 1318].forEach(function (f, i) { setTimeout(function () { tone(f, 0.3, 'triangle', 0.16); }, i * 110); }); },
    defeat: function () { [400, 330, 262, 196].forEach(function (f, i) { setTimeout(function () { tone(f, 0.3, 'sawtooth', 0.14); }, i * 130); }); },
    ui: function () { tone(720, 0.04, 'sine', 0.06); },
    error: function () { tone(180, 0.14, 'square', 0.1, 120); },
    heal: function () { tone(620, 0.2, 'sine', 0.1, 900); }
  };

  C.Audio = {
    init: function () { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    play: function (n) {
      if (!C.Settings.data.sound) return;
      try { (S[n] || S.ui)(); } catch (e) { }
    },
    setEnabled: function (v) {
      C.Settings.set('sound', v);
      if (v) { ensure(); this.play('ui'); }
    }
  };
})();
