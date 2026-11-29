/* world.js — 다층 패럴랙스 · 대형 소품 · 지형 디테일 · 보스 아레나 */
(function () {
  'use strict';
  var C = window.C, U = C.U;

  var World = (C.World = {});

  World.build = function (kind, zone, boss) {
    var theme;
    if (zone) theme = zone.theme;
    else theme = { sky: ['#0a0618', '#1b0f3a', '#2b1660'], ground: '#1a1233', ground2: '#120c24', accent: boss ? boss.color : '#8fe8ff', deco: 'crystal', fog: 'rgba(140,120,255,0.14)' };
    var w = kind === 'boss' ? 1500 : 1900;
    var h = kind === 'boss' ? 1000 : 1150;
    var seed = 1337 + (zone ? zone.id.length * 77 : 5) + (boss ? boss.id.length * 31 : 0);
    var rnd = U.rng(seed);
    var deco = [];
    var count = kind === 'boss' ? 70 : 380;
    for (var i = 0; i < count; i++) {
      deco.push({
        x: rnd() * w, y: rnd() * h,
        s: 0.55 + rnd() * 1.0, r: rnd() * Math.PI * 2,
        c: Math.floor(rnd() * 6), ph: rnd() * 6.28
      });
    }
    var props = [];
    var pn = kind === 'boss' ? 24 : 92;
    for (var p = 0; p < pn; p++) {
      props.push({
        x: 50 + rnd() * (w - 100), y: 60 + rnd() * (h - 100),
        s: 0.7 + rnd() * 0.8, r: (rnd() - 0.5) * 0.5, ph: rnd() * 6.28,
        type: pickProp(theme.deco, rnd)
      });
    }
    var motes = [];
    for (var m = 0; m < (kind === 'boss' ? 40 : 70); m++) {
      motes.push({ x: rnd() * w, y: rnd() * h, sp: 5 + rnd() * 18, ph: rnd() * 6.28, s: 1 + rnd() * 2.4, a: 0.18 + rnd() * 0.5 });
    }
    var stars = [];
    for (var s = 0; s < 100; s++) stars.push({ x: rnd(), y: rnd() * 0.65, s: 0.5 + rnd() * 1.6, ph: rnd() * 6.28 });
    return {
      kind: kind, zone: zone, boss: boss, theme: theme, w: w, h: h,
      arenaR: 430, deco: deco, props: props, motes: motes, stars: stars,
      t: 0, seed: seed
    };
  };

  function pickProp(deco, rnd) {
    var r = rnd();
    if (deco === 'grass') return r < 0.34 ? 'tree' : r < 0.56 ? 'bush' : r < 0.74 ? 'rock' : r < 0.9 ? 'flower' : 'rock';
    if (deco === 'rock') return r < 0.3 ? 'ruin' : r < 0.55 ? 'rock' : r < 0.75 ? 'pillar' : r < 0.9 ? 'cart' : 'lantern';
    if (deco === 'tree') return r < 0.55 ? 'bigtree' : r < 0.7 ? 'pine' : r < 0.85 ? 'mushroom' : 'ruin';
    if (deco === 'lava') return r < 0.4 ? 'vent' : r < 0.65 ? 'obsidian' : r < 0.85 ? 'ruin' : 'spike';
    if (deco === 'crystal') return r < 0.55 ? 'crystal' : r < 0.75 ? 'shard' : r < 0.9 ? 'pillar' : 'void';
    return 'rock';
  }

  function shade(hex, amt) {
    if (!hex || hex[0] !== '#') return hex;
    var h = hex.slice(1); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = U.clamp(parseInt(h.slice(0, 2), 16) + amt, 0, 255);
    var g = U.clamp(parseInt(h.slice(2, 4), 16) + amt, 0, 255);
    var b = U.clamp(parseInt(h.slice(4, 6), 16) + amt, 0, 255);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function silhouette(ctx, type, x, y, s, color, alpha) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color;
    if (type === 'tree') {
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x - 34 * s, y + 90 * s); ctx.lineTo(x + 34 * s, y + 90 * s); ctx.closePath(); ctx.fill();
      ctx.fillRect(x - 5 * s, y + 80 * s, 10 * s, 30 * s);
    } else if (type === 'pine') {
      for (var i = 0; i < 3; i++) {
        var yy = y + i * 32 * s;
        ctx.beginPath(); ctx.moveTo(x, yy);
        ctx.lineTo(x - (34 - i * 7) * s, yy + 52 * s);
        ctx.lineTo(x + (34 - i * 7) * s, yy + 52 * s); ctx.closePath(); ctx.fill();
      }
      ctx.fillRect(x - 4 * s, y + 90 * s, 8 * s, 24 * s);
    } else if (type === 'mountain') {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 160 * s, y + 160 * s); ctx.lineTo(x + 160 * s, y + 160 * s); ctx.closePath(); ctx.fill();
    } else if (type === 'pillar') {
      ctx.fillRect(x - 12 * s, y, 24 * s, 150 * s);
      ctx.fillRect(x - 22 * s, y - 12 * s, 44 * s, 14 * s);
      ctx.fillRect(x - 20 * s, y + 140 * s, 40 * s, 12 * s);
    } else if (type === 'crystal') {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 16 * s, y + 80 * s); ctx.lineTo(x + 16 * s, y + 80 * s); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 12 * s, y + 30 * s); ctx.lineTo(x + 30 * s, y + 90 * s); ctx.lineTo(x + 4 * s, y + 90 * s); ctx.closePath(); ctx.fill();
    } else if (type === 'ruin') {
      ctx.fillRect(x - 40 * s, y + 40 * s, 12 * s, 120 * s);
      ctx.fillRect(x + 10 * s, y + 20 * s, 12 * s, 140 * s);
      ctx.fillRect(x - 48 * s, y + 10 * s, 80 * s, 14 * s);
    } else if (type === 'tent') {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 55 * s, y + 70 * s); ctx.lineTo(x + 55 * s, y + 70 * s); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  World.sky = function (ctx, wd, cam, vw, vh, t) {
    var th = wd.theme;
    var g = ctx.createLinearGradient(0, 0, 0, vh);
    g.addColorStop(0, th.sky[0]); g.addColorStop(0.55, th.sky[1]); g.addColorStop(1, th.sky[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);

    if (wd.zone && (wd.zone.id === 'rift' || wd.zone.id === 'forest')) {
      ctx.save();
      for (var i = 0; i < wd.stars.length; i++) {
        var st = wd.stars[i];
        var sx = ((st.x * vw - cam.x * 0.04) % vw + vw) % vw;
        var sy = st.y * vh * 0.7;
        ctx.globalAlpha = 0.2 + 0.55 * Math.abs(Math.sin(t * 0.7 + st.ph));
        ctx.fillStyle = '#dfe9ff';
        ctx.fillRect(sx, sy, st.s, st.s);
      }
      ctx.restore();
    }
    /* 발광체 */
    var moonX = vw * 0.78, moonY = vh * 0.16;
    var mg = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, 160);
    mg.addColorStop(0, U.hexA(th.accent, 0.55)); mg.addColorStop(0.4, U.hexA(th.accent, 0.10)); mg.addColorStop(1, U.hexA(th.accent, 0));
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(moonX, moonY, 160, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = U.hexA(th.accent, 0.5); ctx.beginPath(); ctx.arc(moonX, moonY, 26, 0, Math.PI * 2); ctx.fill();

    /* 원경 산맥 */
    var ox = -((cam.x * 0.12) % 900);
    ctx.save(); ctx.translate(ox, 0);
    for (var k = -1; k < 3; k++) {
      var bx = k * 900;
      ctx.fillStyle = shade(th.sky[1], -26);
      ctx.beginPath();
      ctx.moveTo(bx, vh * 0.62);
      ctx.lineTo(bx + 140, vh * 0.34); ctx.lineTo(bx + 250, vh * 0.52);
      ctx.lineTo(bx + 390, vh * 0.27); ctx.lineTo(bx + 540, vh * 0.54);
      ctx.lineTo(bx + 690, vh * 0.36); ctx.lineTo(bx + 830, vh * 0.57);
      ctx.lineTo(bx + 900, vh * 0.49); ctx.lineTo(bx + 900, vh); ctx.lineTo(bx, vh);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    /* 중경 실루엣 */
    var ox2 = -((cam.x * 0.3) % 720);
    ctx.save(); ctx.translate(ox2, 0);
    var decoType = th.deco === 'tree' ? 'pine' : th.deco === 'rock' ? 'pillar' : th.deco === 'crystal' ? 'crystal' : th.deco === 'lava' ? 'ruin' : 'tree';
    for (var j = -1; j < 4; j++) {
      var bxx = j * 720;
      for (var d = 0; d < 7; d++) {
        var px = bxx + d * 108 + 22, py = vh * 0.64 + (d % 3) * 10;
        silhouette(ctx, decoType, px, py - 150, 1.05 + (d % 2) * 0.35, shade(th.sky[1], -40), 0.9);
      }
    }
    ctx.restore();

    var hg = ctx.createLinearGradient(0, vh * 0.45, 0, vh * 0.8);
    hg.addColorStop(0, 'rgba(0,0,0,0)'); hg.addColorStop(1, th.fog);
    ctx.fillStyle = hg; ctx.fillRect(0, vh * 0.45, vw, vh * 0.35);
  };

  World.ground = function (ctx, wd, cam, vw, vh, t) {
    var th = wd.theme;
    ctx.save();

    if (wd.kind === 'boss') {
      var cx = wd.w / 2, cy = wd.h / 2, R = wd.arenaR;
      var vg = ctx.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 2.4);
      vg.addColorStop(0, shade(th.sky[2], 2)); vg.addColorStop(0.5, shade(th.sky[0], 8)); vg.addColorStop(1, '#03040a');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, wd.w, wd.h);

      /* 주변 소품 */
      wd.props.forEach(function (p) { if (Math.hypot(p.x - cx, p.y - cy) > R + 40) drawProp(ctx, th, p, t); });

      /* 플랫폼 */
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
      var fg = ctx.createRadialGradient(cx, cy - R * 0.25, R * 0.1, cx, cy, R);
      fg.addColorStop(0, shade(th.ground, 52)); fg.addColorStop(0.65, shade(th.ground, 12)); fg.addColorStop(1, shade(th.ground, -24));
      ctx.fillStyle = fg; ctx.fill();
      ctx.lineWidth = 18; ctx.strokeStyle = shade(th.ground, -46); ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = U.hexA(th.accent, 0.55); ctx.stroke();

      /* 바닥 타일 */
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, R - 4, 0, Math.PI * 2); ctx.clip();
      ctx.globalAlpha = 0.10; ctx.strokeStyle = shade(th.ground, 40); ctx.lineWidth = 1;
      for (var gx = cx - R; gx < cx + R; gx += 54) {
        ctx.beginPath(); ctx.moveTo(gx, cy - R); ctx.lineTo(gx, cy + R); ctx.stroke();
      }
      for (var gy = cy - R; gy < cy + R; gy += 54) {
        ctx.beginPath(); ctx.moveTo(cx - R, gy); ctx.lineTo(cx + R, gy); ctx.stroke();
      }
      ctx.restore();
      /* 룬 링 */
      for (var ring = 0; ring < 4; ring++) {
        ctx.beginPath(); ctx.arc(cx, cy, R * (0.24 + ring * 0.2), 0, Math.PI * 2);
        ctx.strokeStyle = U.hexA(th.accent, 0.10 + ring * 0.025); ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.save();
      ctx.translate(cx, cy); ctx.rotate(t * 0.07);
      for (var i = 0; i < 16; i++) {
        ctx.rotate(Math.PI / 8);
        ctx.beginPath(); ctx.moveTo(R * 0.52, 0); ctx.lineTo(R * 0.66, 0);
        ctx.strokeStyle = U.hexA(th.accent, 0.22); ctx.lineWidth = 3; ctx.stroke();
        ctx.beginPath(); ctx.arc(R * 0.7, 0, 2.4, 0, Math.PI * 2); ctx.fillStyle = U.hexA(th.accent, 0.35); ctx.fill();
      }
      ctx.restore();
      /* 균열 */
      ctx.strokeStyle = U.hexA(th.accent, 0.2); ctx.lineWidth = 2.5;
      for (var c = 0; c < 9; c++) {
        var ca = c * 0.8 + 0.3, cr = R * 0.85;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(ca) * R * 0.08, cy + Math.sin(ca) * R * 0.08);
        ctx.lineTo(cx + Math.cos(ca + 0.18) * cr, cy + Math.sin(ca + 0.18) * cr); ctx.stroke();
      }
      /* 아레나 주변 오벨리스크 */
      for (var ob = 0; ob < 8; ob++) {
        var oa = ob / 8 * Math.PI * 2 + 0.2;
        var oxp = cx + Math.cos(oa) * R * 1.13, oyp = cy + Math.sin(oa) * R * 1.13;
        ctx.save();
        ctx.translate(oxp, oyp);
        ctx.fillStyle = 'rgba(0,0,0,.5)';
        ctx.beginPath(); ctx.ellipse(4, 6, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
        var oh = 90 + (ob % 3) * 16;
        var og = ctx.createLinearGradient(0, -oh, 0, 0);
        og.addColorStop(0, shade(th.ground, 26)); og.addColorStop(1, shade(th.ground, -30));
        ctx.fillStyle = og;
        ctx.beginPath();
        ctx.moveTo(-13, 0); ctx.lineTo(-9, -oh); ctx.lineTo(0, -oh - 16); ctx.lineTo(9, -oh); ctx.lineTo(13, 0);
        ctx.closePath(); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        var og2 = ctx.createRadialGradient(0, -oh, 0, 0, -oh, 42);
        og2.addColorStop(0, U.hexA(th.accent, 0.75)); og2.addColorStop(1, U.hexA(th.accent, 0));
        ctx.fillStyle = og2; ctx.beginPath(); ctx.arc(0, -oh, 42, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = U.hexA(th.accent, 0.9);
        ctx.beginPath(); ctx.arc(0, -oh, 4 + Math.sin(t * 2 + ob) * 1.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      /* 가장자리 발광 */
      ctx.globalCompositeOperation = 'lighter';
      var eg = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.12);
      eg.addColorStop(0, U.hexA(th.accent, 0)); eg.addColorStop(0.7, U.hexA(th.accent, 0.16)); eg.addColorStop(1, U.hexA(th.accent, 0));
      ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(cx, cy, R * 1.12, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    /* ── 사냥터 ── */
    var gg = ctx.createLinearGradient(0, 0, 0, wd.h);
    gg.addColorStop(0, shade(th.ground, 14)); gg.addColorStop(0.45, th.ground); gg.addColorStop(1, th.ground2);
    ctx.fillStyle = gg; ctx.fillRect(0, 0, wd.w, wd.h);

    /* 큰 얼룩 & 길 */
    for (var bi = 0; bi < 22; bi++) {
      var bx = (bi * 311 % wd.w), by = (bi * 197 % wd.h);
      var rad = 130 + (bi % 5) * 60;
      var bg = ctx.createRadialGradient(bx, by, 0, bx, by, rad);
      bg.addColorStop(0, U.hexA(th.accent, 0.06)); bg.addColorStop(1, U.hexA(th.accent, 0));
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx, by, rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = shade(th.ground, 40); ctx.lineWidth = 46; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-40, wd.h * 0.7);
    ctx.bezierCurveTo(wd.w * 0.3, wd.h * 0.55, wd.w * 0.55, wd.h * 0.8, wd.w + 40, wd.h * 0.45);
    ctx.stroke();
    ctx.restore();
    /* 햇빛 웅덩이 */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var lp = 0; lp < 6; lp++) {
      var lx = (lp * 379 + 120) % wd.w, ly = (lp * 263 + 90) % wd.h;
      var lr = 190 + (lp % 3) * 70;
      var lgg = ctx.createRadialGradient(lx, ly, 0, lx, ly, lr);
      lgg.addColorStop(0, 'rgba(255,238,180,.055)'); lgg.addColorStop(1, 'rgba(255,238,180,0)');
      ctx.fillStyle = lgg; ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    /* 미세 타일 */
    ctx.globalAlpha = 0.08; ctx.strokeStyle = shade(th.ground, 34); ctx.lineWidth = 1;
    for (var x = 0; x < wd.w; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, wd.h); ctx.stroke(); }
    for (var y = 0; y < wd.h; y += 120) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(wd.w, y); ctx.stroke(); }
    ctx.globalAlpha = 1;

    /* 작은 장식 */
    for (var i = 0; i < wd.deco.length; i++) drawDeco(ctx, th, wd.deco[i], t);
    /* 대형 소품 */
    wd.props.sort(function (a, b) { return a.y - b.y; });
    for (var pi = 0; pi < wd.props.length; pi++) drawProp(ctx, th, wd.props[pi], t);

    /* 경계 */
    var egd = ctx.createLinearGradient(0, 0, 0, 70);
    egd.addColorStop(0, 'rgba(0,0,0,.6)'); egd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = egd; ctx.fillRect(0, 0, wd.w, 70);
    var egd2 = ctx.createLinearGradient(0, wd.h - 80, 0, wd.h);
    egd2.addColorStop(0, 'rgba(0,0,0,0)'); egd2.addColorStop(1, 'rgba(0,0,0,.55)');
    ctx.fillStyle = egd2; ctx.fillRect(0, wd.h - 80, wd.w, 80);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = U.hexA(th.accent, 0.22); ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, wd.w - 12, wd.h - 12);
    ctx.restore();
  };

  function drawDeco(ctx, th, o, t) {
    var sway = Math.sin(t * 0.9 + o.ph) * 3;
    ctx.save(); ctx.translate(o.x, o.y);
    if (th.deco === 'grass') {
      if (o.c === 5) {
        ctx.fillStyle = 'rgba(155,224,168,.22)';
        ctx.beginPath(); ctx.arc(0, 0, 2.4 * o.s, 0, Math.PI * 2); ctx.fill();
      } else if (o.c === 4) {
        ctx.fillStyle = 'rgba(127,211,154,.35)';
        ctx.beginPath(); ctx.ellipse(0, 0, 9 * o.s, 4 * o.s, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = o.c === 0 ? '#8be0a3' : o.c === 1 ? '#6dbf86' : '#5aa772';
        ctx.lineWidth = 1.4;
        for (var i = 0; i < 4; i++) {
          var off = (i - 1.5) * 3.4 * o.s;
          ctx.beginPath(); ctx.moveTo(off, 0);
          ctx.quadraticCurveTo(off + sway * 0.5, -9 * o.s, off + sway, -(11 + (i % 2) * 5) * o.s);
          ctx.stroke();
        }
        if (o.c === 3) {
          ctx.fillStyle = '#ffe9a3'; ctx.beginPath(); ctx.arc(sway, -12 * o.s, 1.8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffb3d1'; ctx.beginPath(); ctx.arc(sway + 4, -8 * o.s, 1.6, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (th.deco === 'rock') {
      if (o.c === 0 || o.c === 2) {
        ctx.fillStyle = '#4b3a28'; ctx.beginPath();
        ctx.moveTo(-14 * o.s, 4); ctx.lineTo(-8 * o.s, -16 * o.s); ctx.lineTo(10 * o.s, -12 * o.s); ctx.lineTo(16 * o.s, 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#5f4a33'; ctx.beginPath();
        ctx.moveTo(-8 * o.s, -16 * o.s); ctx.lineTo(10 * o.s, -12 * o.s); ctx.lineTo(2 * o.s, 2); ctx.closePath(); ctx.fill();
      } else if (o.c === 1) {
        ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-18 * o.s, 8); ctx.lineTo(-18 * o.s, -18 * o.s); ctx.lineTo(18 * o.s, -18 * o.s); ctx.stroke();
        ctx.fillStyle = '#c98a3d'; ctx.globalAlpha = 0.65;
        ctx.beginPath(); ctx.arc(0, -18 * o.s, 4, 0, Math.PI * 2); ctx.fill();
      } else if (o.c === 4) {
        ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26 * o.s); ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        var lg = ctx.createRadialGradient(0, -28 * o.s, 0, 0, -28 * o.s, 26);
        lg.addColorStop(0, 'rgba(255,200,120,.85)'); lg.addColorStop(1, 'rgba(255,150,50,0)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, -28 * o.s, 26, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#1f160e'; ctx.beginPath(); ctx.ellipse(0, 0, 22 * o.s, 9 * o.s, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (th.deco === 'tree') {
      if (o.c <= 1) {
        ctx.fillStyle = '#14261b'; ctx.fillRect(-4 * o.s, 0, 8 * o.s, 26 * o.s);
        ctx.fillStyle = '#1d3d2a';
        for (var k = 0; k < 3; k++) ctx.beginPath(), ctx.arc(0, -14 - k * 12, (24 - k * 5) * o.s, 0, Math.PI * 2), ctx.fill();
        ctx.fillStyle = 'rgba(140,255,190,.10)'; ctx.beginPath(); ctx.arc(-6 * o.s, -22 * o.s, 14 * o.s, 0, Math.PI * 2); ctx.fill();
      } else if (o.c === 2) {
        ctx.fillStyle = '#8dffc0'; ctx.globalAlpha = 0.45;
        for (var b = 0; b < 4; b++) { ctx.beginPath(); ctx.arc((b % 2 - 0.5) * 12 * o.s, -6 - b * 5, 2.4 * o.s, 0, Math.PI * 2); ctx.fill(); }
        ctx.strokeStyle = '#3a6b4a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -16 * o.s); ctx.stroke();
      } else if (o.c === 3) {
        ctx.fillStyle = '#5b3b22'; ctx.beginPath();
        ctx.moveTo(-26 * o.s, 0); ctx.quadraticCurveTo(-18 * o.s, -30 * o.s, 4 * o.s, -34 * o.s); ctx.quadraticCurveTo(24 * o.s, -30 * o.s, 26 * o.s, 0); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-5 * o.s, 0, 10 * o.s, 40 * o.s);
        ctx.fillStyle = '#1f4a32'; ctx.beginPath(); ctx.ellipse(0, -8, 30 * o.s, 18 * o.s, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (th.deco === 'lava') {
      if (o.c === 0 || o.c === 2) {
        ctx.strokeStyle = 'rgba(255,110,40,.5)'; ctx.lineWidth = 3 + o.s * 2;
        ctx.beginPath(); ctx.moveTo(-22 * o.s, 0);
        ctx.quadraticCurveTo(-8 * o.s, -6 * o.s, 0, 4); ctx.quadraticCurveTo(10 * o.s, 14, 24 * o.s, 2); ctx.stroke();
      } else if (o.c === 1) {
        ctx.fillStyle = '#1a0d0a'; ctx.beginPath();
        ctx.moveTo(-16 * o.s, 4); ctx.lineTo(-6 * o.s, -22 * o.s); ctx.lineTo(12 * o.s, -14 * o.s); ctx.lineTo(18 * o.s, 4); ctx.closePath(); ctx.fill();
      } else {
        ctx.globalCompositeOperation = 'lighter';
        var lg2 = ctx.createRadialGradient(0, 0, 0, 0, 0, 32 * o.s);
        lg2.addColorStop(0, 'rgba(255,180,80,.55)'); lg2.addColorStop(1, 'rgba(255,80,20,0)');
        ctx.fillStyle = lg2; ctx.beginPath(); ctx.arc(0, 0, 32 * o.s, 0, Math.PI * 2); ctx.fill();
      }
    } else if (th.deco === 'crystal') {
      if (o.c === 0 || o.c === 2) {
        ctx.globalAlpha = 0.6;
        ctx.fillStyle = U.hexA('#8fe8ff', 0.45);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-10 * o.s, -30 * o.s); ctx.lineTo(2 * o.s, -52 * o.s); ctx.lineTo(12 * o.s, -26 * o.s); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.3; ctx.fillStyle = '#8fe8ff';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(2 * o.s, -52 * o.s); ctx.lineTo(12 * o.s, -26 * o.s); ctx.closePath(); ctx.fill();
      } else if (o.c === 1 || o.c === 4) {
        ctx.strokeStyle = U.hexA('#a77bff', 0.3); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(0, 0, 18 * o.s, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 10 * o.s, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(143,232,255,.14)';
        ctx.beginPath(); ctx.arc(0, 0, 24 * o.s, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawProp(ctx, th, p, t) {
    var s = p.s, x = p.x, y = p.y;
    ctx.save();
    ctx.translate(x, y);
    var sway = Math.sin(t * 0.7 + p.ph) * 2;
    if (p.type === 'tree' || p.type === 'bigtree') {
      var big = p.type === 'bigtree' ? 1.5 : 1;
      ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse(8, 4, 34 * s * big, 11 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#3a2817';
      ctx.beginPath();
      ctx.moveTo(-7 * s * big, 0); ctx.lineTo(-4 * s * big, -56 * s * big); ctx.lineTo(5 * s * big, -56 * s * big); ctx.lineTo(8 * s * big, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a3320';
      ctx.fillRect(-14 * s * big, -8, 6 * s * big, 14 * s);
      var cy = -78 * s * big;
      var g1 = ctx.createRadialGradient(-16 * s, cy - 16 * s, 2, 0, cy, 52 * s * big);
      g1.addColorStop(0, U.hexA(th.accent, 0.55)); g1.addColorStop(0.45, shade(th.ground, 26)); g1.addColorStop(1, shade(th.ground, -26));
      ctx.fillStyle = g1;
      ctx.beginPath(); ctx.arc(-12 * s * big + sway, cy + 6 * s, 34 * s * big, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(22 * s * big + sway, cy - 12 * s, 30 * s * big, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(2 * s * big + sway, cy - 30 * s, 32 * s * big, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.10)';
      ctx.beginPath(); ctx.arc(-18 * s * big + sway, cy - 26 * s, 14 * s * big, 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'pine') {
      ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse(6, 4, 26 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#3a2817'; ctx.fillRect(-4 * s, -30 * s, 8 * s, 30 * s);
      for (var i = 0; i < 4; i++) {
        var yy = -30 * s - i * 26 * s;
        var ww = (40 - i * 8) * s;
        ctx.fillStyle = i % 2 ? shade(th.ground, 22) : shade(th.ground, 4);
        ctx.beginPath(); ctx.moveTo(0, yy - 34 * s); ctx.lineTo(-ww, yy + 10 * s); ctx.lineTo(ww, yy + 10 * s); ctx.closePath(); ctx.fill();
      }
    } else if (p.type === 'bush' || p.type === 'flower') {
      ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse(4, 3, 20 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.fillStyle = shade(th.ground, 22);
      ctx.beginPath(); ctx.arc(-10 * s, -8 * s, 14 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(8 * s, -10 * s, 15 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -18 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
      if (p.type === 'flower') {
        for (var f = 0; f < 4; f++) {
          ctx.fillStyle = f % 2 ? '#ffe9a3' : '#ffb3d1';
          ctx.beginPath(); ctx.arc((-10 + f * 7) * s, -22 * s + (f % 2) * 5, 2.4 * s, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.fillStyle = 'rgba(255,255,255,.09)';
      ctx.beginPath(); ctx.arc(-6 * s, -20 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'rock' || p.type === 'obsidian') {
      var col = p.type === 'obsidian' ? '#1b1020' : shade(th.ground, -18);
      ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse(6, 4, 30 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(-28 * s, 0); ctx.lineTo(-18 * s, -30 * s); ctx.lineTo(6 * s, -40 * s); ctx.lineTo(28 * s, -18 * s); ctx.lineTo(24 * s, 2 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = shade(p.type === 'obsidian' ? '#2a1830' : '#4a3a2a', 24);
      ctx.beginPath(); ctx.moveTo(-18 * s, -30 * s); ctx.lineTo(6 * s, -40 * s); ctx.lineTo(8 * s, -12 * s); ctx.lineTo(-10 * s, -6 * s); ctx.closePath(); ctx.fill();
      if (p.type === 'obsidian') {
        ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,90,40,.6)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-8 * s, -34 * s); ctx.lineTo(0, -16 * s); ctx.lineTo(14 * s, -10 * s); ctx.stroke();
      }
    } else if (p.type === 'ruin' || p.type === 'pillar') {
      var hgt = (p.type === 'ruin' ? 86 : 120) * s;
      ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse(6, 4, 32 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.fillStyle = shade(th.ground, -6);
      ctx.fillRect(-13 * s, -hgt, 26 * s, hgt);
      ctx.fillStyle = shade(th.ground, 26);
      ctx.fillRect(-13 * s, -hgt, 9 * s, hgt);
      ctx.fillStyle = shade(th.ground, -24);
      ctx.fillRect(-19 * s, -hgt - 8 * s, 38 * s, 10 * s);
      ctx.fillRect(-20 * s, -8 * s, 40 * s, 10 * s);
      ctx.strokeStyle = U.hexA(th.accent, 0.3); ctx.lineWidth = 2;
      if (p.type === 'pillar') { ctx.beginPath(); ctx.arc(0, -hgt * 0.55, 6 * s, 0, Math.PI * 2); ctx.stroke(); }
    } else if (p.type === 'cart') {
      ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse(4, 6, 30 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#4a3320'; ctx.fillRect(-22 * s, -26 * s, 44 * s, 22 * s);
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-22 * s, -22 * s, 44 * s, 5 * s);
      ctx.strokeStyle = '#2b1c10'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(-12 * s, 0, 8 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(12 * s, 0, 8 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#c98a3d'; ctx.beginPath(); ctx.arc(-4 * s, -18 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(6 * s, -16 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'lantern') {
      ctx.strokeStyle = '#4a3320'; ctx.lineWidth = 4 * s;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -64 * s); ctx.stroke();
      ctx.fillStyle = '#2b1c10'; ctx.fillRect(-8 * s, -70 * s, 16 * s, 14 * s);
      ctx.globalCompositeOperation = 'lighter';
      var lg = ctx.createRadialGradient(0, -64 * s, 0, 0, -64 * s, 60 * s);
      lg.addColorStop(0, 'rgba(255,220,140,.55)'); lg.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, -64 * s, 60 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff2c0'; ctx.beginPath(); ctx.arc(0, -64 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'vent') {
      ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse(0, 4, 34 * s, 11 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#1a0d0a';
      ctx.beginPath(); ctx.ellipse(0, 0, 30 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      var vg = ctx.createRadialGradient(0, -4 * s, 0, 0, -4 * s, 46 * s);
      vg.addColorStop(0, 'rgba(255,200,90,.7)'); vg.addColorStop(0.5, 'rgba(255,90,30,.35)'); vg.addColorStop(1, 'rgba(255,60,20,0)');
      ctx.fillStyle = vg; ctx.beginPath(); ctx.arc(0, -4 * s, 46 * s, 0, Math.PI * 2); ctx.fill();
      for (var fl = 0; fl < 4; fl++) {
        var fa = t * 1.4 + fl * 1.7;
        ctx.globalAlpha = 0.3 + 0.25 * Math.sin(fa * 3);
        ctx.fillStyle = '#ffb03d';
        ctx.beginPath(); ctx.arc(Math.sin(fa) * 10 * s, -20 * s - (fa % 2) * 16 * s, 3 + fl, 0, Math.PI * 2); ctx.fill();
      }
    } else if (p.type === 'crystal' || p.type === 'shard') {
      ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse(4, 4, 24 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      var hh = (p.type === 'shard' ? 50 : 76) * s;
      ctx.fillStyle = U.hexA(th.accent, 0.55);
      ctx.beginPath(); ctx.moveTo(-18 * s, 0); ctx.lineTo(-8 * s, -hh * 0.7); ctx.lineTo(4 * s, -hh); ctx.lineTo(20 * s, -hh * 0.55); ctx.lineTo(14 * s, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = U.hexA('#ffffff', 0.25);
      ctx.beginPath(); ctx.moveTo(4 * s, -hh); ctx.lineTo(20 * s, -hh * 0.55); ctx.lineTo(6 * s, -hh * 0.3); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      var cg = ctx.createRadialGradient(0, -hh * 0.5, 0, 0, -hh * 0.5, 70 * s);
      cg.addColorStop(0, U.hexA(th.accent, 0.28)); cg.addColorStop(1, U.hexA(th.accent, 0));
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, -hh * 0.5, 70 * s, 0, Math.PI * 2); ctx.fill();
      if (p.type === 'shard') {
        ctx.globalAlice = 1;
        ctx.fillStyle = U.hexA(th.accent, 0.5);
        ctx.beginPath(); ctx.arc(0, -hh - 24 * s + Math.sin(t + p.ph) * 6, 5 * s, 0, Math.PI * 2); ctx.fill();
      }
    } else if (p.type === 'mushroom') {
      ctx.fillStyle = '#e8dcc8'; ctx.fillRect(-3 * s, -16 * s, 6 * s, 16 * s);
      ctx.fillStyle = U.hexA('#a77bff', 0.75);
      ctx.beginPath(); ctx.ellipse(0, -18 * s, 14 * s, 9 * s, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.beginPath(); ctx.arc(-4 * s, -21 * s, 2.2 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(5 * s, -19 * s, 1.8 * s, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.2;
      var mg = ctx.createRadialGradient(0, -18 * s, 0, 0, -18 * s, 34 * s);
      mg.addColorStop(0, 'rgba(167,123,255,.5)'); mg.addColorStop(1, 'rgba(167,123,255,0)');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(0, -18 * s, 34 * s, 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'spike') {
      ctx.fillStyle = '#2a1410';
      for (var sp = 0; sp < 3; sp++) {
        ctx.beginPath(); ctx.moveTo((sp - 1) * 12 * s, 0); ctx.lineTo((sp - 1) * 12 * s + 5 * s, -34 * s); ctx.lineTo((sp - 1) * 12 * s + 10 * s, 0); ctx.fill();
      }
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25; ctx.fillStyle = '#ff5a2d';
      ctx.beginPath(); ctx.arc(0, -10 * s, 26 * s, 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'void') {
      ctx.globalCompositeOperation = 'lighter';
      var vg2 = ctx.createRadialGradient(0, -20 * s, 0, 0, -20 * s, 40 * s);
      vg2.addColorStop(0, 'rgba(20,10,40,.9)'); vg2.addColorStop(0.7, 'rgba(80,40,140,.35)'); vg2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = vg2; ctx.beginPath(); ctx.arc(0, -20 * s, 40 * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  World.fore = function (ctx, wd, cam, vw, vh, t) {
    var th = wd.theme;
    /* 빛줄기 */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var b = 0; b < 4; b++) {
      var bx = vw * (0.12 + b * 0.26) - (cam.x * 0.05 % 200);
      var ga = ctx.createLinearGradient(bx, -60, bx + 150, vh);
      ga.addColorStop(0, U.hexA(th.accent, 0.055)); ga.addColorStop(0.6, U.hexA(th.accent, 0.018)); ga.addColorStop(1, U.hexA(th.accent, 0));
      ctx.fillStyle = ga;
      ctx.beginPath();
      ctx.moveTo(bx, -40); ctx.lineTo(bx + 90, -40); ctx.lineTo(bx + 300, vh); ctx.lineTo(bx + 120, vh);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    var fg = ctx.createLinearGradient(0, vh * 0.68, 0, vh);
    fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, th.fog);
    ctx.fillStyle = fg; ctx.fillRect(0, vh * 0.66, vw, vh * 0.34);

    ctx.save();
    for (var i = 0; i < wd.motes.length; i++) {
      var m = wd.motes[i];
      var mx = ((m.x - cam.x * 0.9 + Math.sin(t * 0.3 + m.ph) * 40) % vw + vw) % vw;
      var my = ((m.y - cam.y * 0.9 - t * m.sp) % vh + vh) % vh;
      ctx.globalAlpha = m.a * (0.55 + 0.45 * Math.sin(t * 1.6 + m.ph));
      ctx.fillStyle = th.accent;
      ctx.beginPath(); ctx.arc(mx, my, m.s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    var vg = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.32, vw / 2, vh / 2, Math.max(vw, vh) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.62)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, vw, vh);
  };

  World.lobbyGlow = function (ctx, w, h, t) {
    ctx.clearRect(0, 0, w, h);
    var g = ctx.createRadialGradient(w * 0.22, h * 0.1, 0, w * 0.22, h * 0.1, Math.max(w, h) * 0.8);
    g.addColorStop(0, 'rgba(92,225,255,.10)'); g.addColorStop(0.5, 'rgba(20,30,60,.05)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < 26; i++) {
      var x = ((i * 137) % w) + Math.sin(t * 0.5 + i) * 20;
      var y = ((i * 291) % h) - (t * 8 + i * 7) % h;
      y = ((y % h) + h) % h;
      ctx.globalAlpha = 0.10 + 0.14 * Math.abs(Math.sin(t * 0.8 + i));
      ctx.fillStyle = i % 3 === 0 ? '#f5c451' : '#5ce1ff';
      ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
})();
