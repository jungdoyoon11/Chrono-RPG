/* entities.js — 아트 · 플레이어 · 몬스터 · 보스 · 전투 · 스킬 */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, FX = C.FX;

  /* ════════════════════════════════════════════════════
     ART
     ════════════════════════════════════════════════════ */
  var Art = (C.Art = {});

  Art.tierColor = function (lv, tr, base) {
    if (tr > 0) return ['#a9f0ff', '#ffe9a3', '#ff9de0', '#b8ffcf', '#ffd166'][tr % 5];
    if (lv >= 95) return '#ffe9a3';
    if (lv >= 80) return '#ffd166';
    if (lv >= 60) return '#ffb35c';
    if (lv >= 40) return '#e6c078';
    if (lv >= 20) return '#d9b07a';
    return base || '#c98a4b';
  };
  Art.glow = function (lv, tr) {
    return U.clamp(lv / 80 + tr * 0.4, 0, 1.6);
  };

  /* 무기 그리기 — 원점에서 +X 방향 */
  Art.drawWeapon = function (ctx, w, lv, tr, opts) {
    opts = opts || {};
    var s = opts.scale || 1;
    var len = (42 + (lv || 0) * 0.6 + (tr || 0) * 9) * s * (w.rarity === 'greatsword' ? 1.15 : 1);
    var gl = Art.glow(lv, tr);
    var col = Art.tierColor(lv, tr, w.color);
    var visual = w.visual || 'club';
    ctx.save();
    ctx.lineCap = 'round';

    /* 오라 */
    if (gl > 0.05) {
      var ag = ctx.createRadialGradient(len * 0.5, 0, 0, len * 0.5, 0, len * 1.05);
      ag.addColorStop(0, U.hexA(col, 0.26 * gl));
      ag.addColorStop(1, U.hexA(col, 0));
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.arc(len * 0.5, 0, len * 1.05, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.30 + 0.25 * gl;
      ctx.strokeStyle = col; ctx.lineWidth = 2 * s + gl * 2;
      ctx.beginPath(); ctx.ellipse(len * 0.5, 0, len * 0.72, len * 0.2, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }

    if (visual === 'club') {
      var bw = (5.0 + (lv || 0) * 0.04) * s;
      var shaftEnd = len * 0.64;
      var shaftCol = Art.tierColor(lv, tr, '#a9743c');
      /* 자루 */
      var grad = ctx.createLinearGradient(0, -bw, 0, bw);
      grad.addColorStop(0, color2(shaftCol, 40));
      grad.addColorStop(0.42, shaftCol);
      grad.addColorStop(1, color2(shaftCol, -46));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-4 * s, -bw * 0.46);
      ctx.lineTo(shaftEnd, -bw * 0.40);
      ctx.lineTo(shaftEnd, bw * 0.40);
      ctx.lineTo(-4 * s, bw * 0.46);
      ctx.closePath(); ctx.fill();
      /* 그립 */
      ctx.fillStyle = '#3a2818';
      ctx.fillRect(-3 * s, -bw * 0.52, len * 0.13, bw * 1.04);
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 1;
      for (var gw = 0; gw < 4; gw++) {
        ctx.beginPath(); ctx.moveTo((-2 + gw * 4) * s, -bw * 0.5); ctx.lineTo((-1 + gw * 4) * s, bw * 0.5); ctx.stroke();
      }
      /* 머리 */
      var hx = shaftEnd + len * 0.02, hw = len * 0.34, hr = bw * 1.95;
      var hg2 = ctx.createRadialGradient(hx + hw * 0.35, -hr * 0.45, hr * 0.1, hx + hw * 0.5, 0, hw * 0.62);
      hg2.addColorStop(0, color2(w.color, 60));
      hg2.addColorStop(0.5, w.color);
      hg2.addColorStop(1, color2(w.color, -55));
      ctx.fillStyle = hg2;
      ctx.beginPath(); ctx.ellipse(hx + hw / 2, 0, hw / 2, hr, 0, 0, Math.PI * 2); ctx.fill();
      /* 나무결 */
      ctx.strokeStyle = 'rgba(50,25,8,.28)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(hx + hw / 2, 0, hw / 2 * 0.62, hr * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx + hw / 2, -hr * 0.9); ctx.lineTo(hx + hw / 2, hr * 0.9); ctx.stroke();
      /* 철테 */
      ctx.fillStyle = '#b9c4d6';
      ctx.fillRect(hx, -bw * 1.25, 3.2 * s, bw * 2.5);
      ctx.fillRect(hx + hw * 0.82, -bw * 1.25, 3.2 * s, bw * 2.5);
      /* 하이라이트 */
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      ctx.beginPath(); ctx.ellipse(hx + hw * 0.3, -hr * 0.5, hw * 0.16, hr * 0.22, -0.4, 0, Math.PI * 2); ctx.fill();
      /* 가시 */
      if (w.id === 'spiked_club' || w.id === 'iron_club') {
        ctx.fillStyle = w.id === 'spiked_club' ? '#ffd166' : '#c9d4e6';
        for (var k = 0; k < 6; k++) {
          var a = (k / 6) * Math.PI * 2;
          var sx2 = hx + hw / 2 + Math.cos(a) * hw * 0.34;
          var sy2 = Math.sin(a) * hr * 0.72;
          ctx.beginPath();
          ctx.moveTo(sx2, sy2);
          ctx.lineTo(sx2 + Math.cos(a) * hr * 0.42, sy2 + Math.sin(a) * hr * 0.42);
          ctx.lineTo(sx2 + Math.cos(a + 0.35) * hr * 0.1, sy2 + Math.sin(a + 0.35) * hr * 0.1);
          ctx.closePath(); ctx.fill();
        }
      }
      /* 룬 */
      if (lv >= 30 || tr > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = w.color; ctx.globalAlpha = 0.55 + 0.4 * Math.sin((opts.t || 0) * 3);
        ctx.lineWidth = 1.8 * s;
        for (var r = 0; r < 3; r++) {
          ctx.beginPath(); ctx.arc(hx + hw * 0.5, 0, hr * (0.55 + r * 0.18), 0.5, 2.4); ctx.stroke();
        }
      }
      /* 끝 발광 */
      if (lv >= 70 || tr > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.8;
        var cg = ctx.createRadialGradient(hx + hw, 0, 0, hx + hw, 0, len * 0.3);
        cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.35, U.hexA(col, 0.9)); cg.addColorStop(1, U.hexA(col, 0));
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(hx + hw, 0, len * 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    } else if (visual === 'sword' || visual === 'greatsword' || visual === 'dagger' || visual === 'blade') {
      var bladeLen = visual === 'greatsword' ? len * 1.3 : visual === 'dagger' ? len * 0.62 : len;
      var bwid = (visual === 'greatsword' ? 9 : visual === 'dagger' ? 6 : 7) * s;
      /* 손잡이 */
      ctx.fillStyle = '#4a3320';
      ctx.fillRect(-10 * s, -2.6 * s, 16 * s, 5.2 * s);
      ctx.fillStyle = '#c9a24a';
      ctx.fillRect(2 * s, -bwid * 1.1, 5 * s, bwid * 2.2);
      /* 날 */
      var bg = ctx.createLinearGradient(6 * s, -bwid, 6 * s, bwid);
      bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.35, col); bg.addColorStop(1, color2(col, -60));
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(7 * s, -bwid * 0.9);
      ctx.lineTo(bladeLen * 0.86, -bwid * 0.72);
      ctx.lineTo(bladeLen, 0);
      ctx.lineTo(bladeLen * 0.86, bwid * 0.72);
      ctx.lineTo(7 * s, bwid * 0.9);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(10 * s, 0); ctx.lineTo(bladeLen * 0.92, 0); ctx.stroke();
      if (gl > 0.2) {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + 0.3 * Math.sin((opts.t || 0) * 4);
        ctx.strokeStyle = col; ctx.lineWidth = 3 * s;
        ctx.beginPath(); ctx.moveTo(8 * s, 0); ctx.lineTo(bladeLen * 0.98, 0); ctx.stroke();
      }
    } else if (visual === 'axe') {
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-8 * s, -2.5 * s, len * 0.9, 5 * s);
      ctx.fillStyle = '#c9a24a'; ctx.fillRect(len * 0.66, -3.5 * s, 4 * s, 7 * s);
      var ag2 = ctx.createLinearGradient(len * 0.7, -22 * s, len * 0.95, 22 * s);
      ag2.addColorStop(0, '#ffffff'); ag2.addColorStop(0.4, col); ag2.addColorStop(1, color2(col, -70));
      ctx.fillStyle = ag2;
      ctx.beginPath();
      ctx.moveTo(len * 0.72, -4 * s);
      ctx.quadraticCurveTo(len * 1.02, -26 * s, len * 1.08, -4 * s);
      ctx.quadraticCurveTo(len * 1.02, 22 * s, len * 0.72, 6 * s);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1.5 * s;
      ctx.beginPath(); ctx.moveTo(len * 0.8, -3 * s); ctx.quadraticCurveTo(len * 1.02, -18 * s, len * 1.05, -4 * s); ctx.stroke();
    } else if (visual === 'spear') {
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-14 * s, -2 * s, len * 1.1, 4 * s);
      ctx.fillStyle = '#c9a24a'; ctx.fillRect(len * 0.92, -3 * s, 3 * s, 6 * s);
      var sg = ctx.createLinearGradient(len, -8 * s, len * 1.2, 8 * s);
      sg.addColorStop(0, '#fff'); sg.addColorStop(0.4, col); sg.addColorStop(1, color2(col, -60));
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(len * 0.94, -7 * s); ctx.lineTo(len * 1.24, 0); ctx.lineTo(len * 0.94, 7 * s);
      ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + gl * 0.3;
      ctx.fillStyle = U.hexA(col, 0.5);
      ctx.beginPath(); ctx.ellipse(len * 1.1, 0, 10 * s, 14 * s, 0, 0, Math.PI * 2); ctx.fill();
    } else if (visual === 'bow') {
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 4.5 * s;
      ctx.beginPath(); ctx.arc(0, 0, 26 * s, -1.15, 1.15); ctx.stroke();
      ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.moveTo(26 * s * Math.cos(-1.15), 26 * s * Math.sin(-1.15));
      ctx.lineTo(26 * s * Math.cos(1.15), 26 * s * Math.sin(1.15)); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(26 * s * Math.cos(-1.15), 26 * s * Math.sin(-1.15)); ctx.lineTo(4 * s, 0);
      ctx.lineTo(26 * s * Math.cos(1.15), 26 * s * Math.sin(1.15)); ctx.stroke();
      if (gl > 0.2) {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4;
        ctx.strokeStyle = col; ctx.lineWidth = 2 * s;
        ctx.beginPath(); ctx.arc(0, 0, 29 * s, -1.15, 1.15); ctx.stroke();
      }
    } else if (visual === 'staff') {
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4 * s;
      ctx.beginPath(); ctx.moveTo(-12 * s, 0); ctx.lineTo(len * 0.9, 0); ctx.stroke();
      var orb = len * 0.98;
      var og = ctx.createRadialGradient(orb, 0, 0, orb, 0, 13 * s);
      og.addColorStop(0, '#ffffff'); og.addColorStop(0.35, col); og.addColorStop(1, U.hexA(col, 0));
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = og; ctx.beginPath(); ctx.arc(orb, 0, 13 * s * (1 + 0.1 * Math.sin((opts.t || 0) * 4)), 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.arc(orb, 0, 6 * s, 0, Math.PI * 2); ctx.stroke();
    } else if (visual === 'scythe') {
      ctx.strokeStyle = '#5b3b22'; ctx.lineWidth = 4 * s;
      ctx.beginPath(); ctx.moveTo(-14 * s, 0); ctx.lineTo(len, 0); ctx.stroke();
      var scg = ctx.createLinearGradient(len * 0.8, -30 * s, len, 6 * s);
      scg.addColorStop(0, '#ffffff'); scg.addColorStop(0.5, col); scg.addColorStop(1, color2(col, -70));
      ctx.fillStyle = scg;
      ctx.beginPath(); ctx.moveTo(len * 0.78, 0);
      ctx.quadraticCurveTo(len * 1.06, -38 * s, len * 0.62, -44 * s);
      ctx.quadraticCurveTo(len * 0.88, -22 * s, len * 0.78, 0);
      ctx.closePath(); ctx.fill();
    } else if (visual === 'hammer') {
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-10 * s, -2.5 * s, len * 1.0, 5 * s);
      var hg = ctx.createLinearGradient(len * 0.78, -20 * s, len * 1.02, 20 * s);
      hg.addColorStop(0, '#e8eefc'); hg.addColorStop(0.4, col); hg.addColorStop(1, color2(col, -70));
      ctx.fillStyle = hg;
      ctx.fillRect(len * 0.78, -20 * s, 26 * s, 40 * s);
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;
      ctx.strokeRect(len * 0.78, -20 * s, 26 * s, 40 * s);
    } else if (visual === 'clock') {
      ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 4 * s;
      ctx.beginPath(); ctx.moveTo(-8 * s, 0); ctx.lineTo(len * 0.72, 0); ctx.stroke();
      ctx.fillStyle = '#e8eefc';
      ctx.beginPath(); ctx.arc(len * 0.86, 0, 16 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2.5 * s; ctx.stroke();
      ctx.strokeStyle = '#1b2338'; ctx.lineWidth = 1.6 * s;
      ctx.beginPath(); ctx.moveTo(len * 0.86, 0); ctx.lineTo(len * 0.86, -10 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(len * 0.86, 0); ctx.lineTo(len * 0.86 + 8 * s, 2 * s); ctx.stroke();
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4;
      ctx.strokeStyle = col; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(len * 0.86, 0, 20 * s, 0, Math.PI * 2); ctx.stroke();
    } else if (visual === 'wraps') {
      ctx.strokeStyle = '#c9c2b0'; ctx.lineWidth = 5 * s;
      for (var wi = 0; wi < 3; wi++) {
        ctx.beginPath(); ctx.arc(10 * s + wi * 9 * s, 0, 9 * s, -1.2, 1.2); ctx.stroke();
      }
      var wg = ctx.createRadialGradient(32 * s, 0, 0, 32 * s, 0, 18 * s);
      wg.addColorStop(0, U.hexA(col, 0.8)); wg.addColorStop(1, U.hexA(col, 0));
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = wg;
      ctx.beginPath(); ctx.arc(32 * s, 0, 18 * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };

  function color2(hex, amt) {
    if (!hex || hex[0] !== '#') return hex;
    var h = hex.slice(1); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = U.clamp(parseInt(h.slice(0, 2), 16) + amt, 0, 255);
    var g = U.clamp(parseInt(h.slice(2, 4), 16) + amt, 0, 255);
    var b = U.clamp(parseInt(h.slice(4, 6), 16) + amt, 0, 255);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  C.Art.color2 = color2;

  Art.drawHero = function (ctx, x, y, facing, clubAngle, weapon, lv, tr, opts) {
    opts = opts || {};
    var scale = opts.scale || 1;
    var t = opts.t || 0, walk = opts.walk || 0;
    var ghost = opts.ghost;
    ctx.save();
    ctx.translate(x, y);
    if (!ghost) Art.shadow(ctx, 0, 20 * scale, 17 * scale, 0.32);
    ctx.scale(facing * scale, scale);
    var bob = Math.sin(t * 8) * (walk > 0.1 ? 1.6 : 0.6);
    ctx.translate(0, bob - (opts.dash ? 3 : 0));

    var col = Art.tierColor(lv, tr, weapon ? weapon.color : '#c98a4b');
    var job = D.JOBS[(opts.jobId || 'apprentice')] || D.JOBS.apprentice;
    /* 커스터마이즈 외형 (opts.app 이 없으면 기존 기본 외형 그대로) */
    var A = (!ghost && opts.app && C.Look && C.Look.resolve) ? C.Look.resolve(opts.app) : null;
    var SKIN = A ? A.skin : '#f0c9a0';
    if (A && Art.drawAuraBack) Art.drawAuraBack(ctx, A, t, col);

    /* 오라 링 */
    if (!ghost && (lv >= 20 || tr > 0)) {
      var ga = 0.12 + Math.min(0.28, lv / 260) + tr * 0.06;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var rg = ctx.createRadialGradient(0, 16, 2, 0, 16, 34 + lv * 0.12);
      rg.addColorStop(0, U.hexA(col, ga)); rg.addColorStop(1, U.hexA(col, 0));
      ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(0, 16, 34 + lv * 0.12, 12 + lv * 0.04, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = col; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(0, 16, 24 + Math.sin(t * 2) * 2, 8, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    if (ghost) { ctx.globalAlpha = 0.5; }

    function drawWeaponArm() {
      ctx.save();
      ctx.translate(9, -6);
      ctx.rotate(clubAngle);
      ctx.strokeStyle = ghost ? opts.color : SKIN; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(8, 0); ctx.stroke();
      ctx.translate(8, 0);
      if (!ghost) Art.drawWeapon(ctx, weapon || D.WMAP.wooden_club, lv, tr, { t: t, scale: 0.7 });
      ctx.restore();
    }
    if (!opts.swing) drawWeaponArm();

    /* 다리 */
    var legA = Math.sin(t * 12) * (walk > 0.1 ? 7 : 1.5);
    ctx.strokeStyle = ghost ? opts.color : '#2a3550'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(-4 + legA * 0.6, 17); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, 6); ctx.lineTo(5 - legA * 0.6, 17); ctx.stroke();
    ctx.fillStyle = ghost ? opts.color : '#1b2335';
    ctx.beginPath(); ctx.ellipse(-4 + legA * 0.6, 18, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5 - legA * 0.6, 18, 5, 3, 0, 0, Math.PI * 2); ctx.fill();

    /* 망토 */
    if (A && Art.drawCape) {
      Art.drawCape(ctx, A, t, opts.dash, job);
    } else if (!ghost) {
      var cape = Math.sin(t * 4) * 2 + (opts.dash ? 6 : 0);
      ctx.fillStyle = U.hexA(job.color || '#5b4a8a', 0.55);
      ctx.beginPath(); ctx.moveTo(-7, -12);
      ctx.quadraticCurveTo(-18 - cape, 0, -10 - cape * 0.5, 16);
      ctx.lineTo(-2, 10); ctx.closePath(); ctx.fill();
    }

    /* 몸통 */
    var bodyGrad = ctx.createLinearGradient(-8, -12, 8, 8);
    bodyGrad.addColorStop(0, ghost ? opts.color : (A ? A.outfitColor : '#3d4f78'));
    bodyGrad.addColorStop(1, ghost ? opts.color : (A ? A.outfitDark : '#26324c'));
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-8, -10); ctx.quadraticCurveTo(0, -14, 8, -10);
    ctx.lineTo(7, 7); ctx.quadraticCurveTo(0, 10, -7, 7); ctx.closePath(); ctx.fill();
    /* 벨트 */
    ctx.fillStyle = '#c9a24a'; ctx.fillRect(-7, 3, 14, 3);
    ctx.fillStyle = '#ffe9a3'; ctx.fillRect(-1.5, 2.5, 3.5, 4);
    if (A && Art.drawOutfit) Art.drawOutfit(ctx, A, t, job);

    /* 어깨 */
    ctx.fillStyle = job.color || '#5b6a8f';
    ctx.beginPath(); ctx.ellipse(-8, -8, 4.5, 4, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8, -8, 4.5, 4, -0.3, 0, Math.PI * 2); ctx.fill();

    /* 머리 */
    ctx.fillStyle = ghost ? opts.color : SKIN;
    ctx.beginPath(); ctx.arc(1, -20, 9, 0, Math.PI * 2); ctx.fill();
    /* 헤어 */
    if (A && Art.drawHair) {
      Art.drawHair(ctx, A, t);
    } else {
    ctx.fillStyle = ghost ? opts.color : '#2b2233';
    ctx.beginPath();
    ctx.arc(1, -22, 9, Math.PI, Math.PI * 2);
    ctx.lineTo(10, -20); ctx.quadraticCurveTo(4, -26, -8, -19); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8, -22); ctx.lineTo(-13, -28); ctx.lineTo(-6, -27); ctx.closePath(); ctx.fill();
    }
    /* 눈 */
    if (A && Art.drawEyes) {
      Art.drawEyes(ctx, A, t);
    } else if (!ghost) {
      ctx.fillStyle = '#1a2030';
      ctx.beginPath(); ctx.ellipse(4, -19, 1.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(8, -19, 1.3, 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(3.6, -20, 1, 1); ctx.fillRect(7.7, -20, .9, 1);
    }

    if (opts.swing) drawWeaponArm();

    /* 왼팔 */
    ctx.strokeStyle = ghost ? opts.color : SKIN; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(-11, 2 + Math.sin(t * 5) * 1.5); ctx.stroke();

    /* 강화 오라 파티클 */
    if (!ghost && lv >= 40) {
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 3; i++) {
        var a = t * 1.4 + i * 2.1;
        ctx.globalAlpha = 0.25 + 0.2 * Math.sin(a * 2);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(Math.cos(a) * (16 + lv * 0.05), -12 + Math.sin(a * 1.3) * 14, 1.6 + (lv > 80 ? 1.4 : 0), 0, Math.PI * 2); ctx.fill();
      }
    }
    if (A && Art.drawAuraFront) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; Art.drawAuraFront(ctx, A, t, col); }
    ctx.restore();
  };

  Art.shadow = function (ctx, x, y, r, a) {
    ctx.save(); ctx.globalAlpha = a == null ? 0.3 : a;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,.65)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  /* 몬스터 */
  Art.drawMonster = function (ctx, m, t) {
    var def = m.def, s = def.size * 1.42, col = def.color;
    Art.shadow(ctx, m.x, m.y + s * 0.9, s * 0.8, 0.3);
    ctx.save();
    ctx.translate(m.x, m.y);
    if (m.hitFlash > 0) { ctx.globalCompositeOperation = 'lighter'; }
    var bob = Math.sin(t * 3 + m.ph) * 3;
    var squash = m.state === 'attack' ? 1.12 : 1 + Math.sin(t * 4 + m.ph) * 0.04;
    ctx.translate(0, bob);
    ctx.scale(m.facing || 1, 1);
    var drawCol = m.hitFlash > 0 ? '#ffffff' : col;

    switch (def.shape) {
      case 'slime':
        var sh = s * 1.05;
        var g = ctx.createRadialGradient(-s * 0.3, -sh * 0.5, 2, 0, 0, sh);
        g.addColorStop(0, color2(drawCol, 55)); g.addColorStop(0.7, drawCol); g.addColorStop(1, color2(drawCol, -45));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, 0, s * squash, sh * (2 - squash) * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.4)';
        ctx.beginPath(); ctx.ellipse(-s * 0.3, -s * 0.45, s * 0.28, s * 0.16, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0d1a14';
        ctx.beginPath(); ctx.arc(-s * 0.25, -s * 0.1, s * 0.1, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.25, -s * 0.1, s * 0.1, 0, Math.PI * 2); ctx.fill();
        if (def.name.indexOf('가시') >= 0) {
          ctx.fillStyle = '#d9c9ff';
          for (var sp = 0; sp < 5; sp++) {
            var sa = -Math.PI / 2 + (sp - 2) * 0.4;
            ctx.beginPath(); ctx.moveTo(Math.cos(sa) * s * 0.7, Math.sin(sa) * s * 0.7);
            ctx.lineTo(Math.cos(sa) * s * 1.2, Math.sin(sa) * s * 1.2);
            ctx.lineTo(Math.cos(sa + 0.15) * s * 0.75, Math.sin(sa + 0.15) * s * 0.75); ctx.fill();
          }
        }
        break;
      case 'goblin': case 'archer': case 'brute':
        var big = def.shape === 'brute';
        var bw = big ? s * 0.75 : s * 0.55;
        var bh = big ? s * 1.25 : s;
        ctx.fillStyle = drawCol;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-bw, -bh, bw * 2, bh * 1.25, 4) : ctx.rect(-bw, -bh, bw * 2, bh * 1.25);
        ctx.fill();
        /* 다리 */
        ctx.strokeStyle = color2(drawCol, -40); ctx.lineWidth = big ? 7 : 4;
        ctx.beginPath(); ctx.moveTo(-bw * 0.5, bh * 0.25); ctx.lineTo(-bw * 0.6, bh * 0.55); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bw * 0.5, bh * 0.25); ctx.lineTo(bw * 0.6, bh * 0.55); ctx.stroke();
        /* 머리 */
        ctx.fillStyle = color2(drawCol, 20);
        ctx.beginPath(); ctx.arc(0, -bh - 2, s * 0.5, 0, Math.PI * 2); ctx.fill();
        /* 귀 */
        ctx.beginPath(); ctx.moveTo(-s * 0.45, -bh - 4); ctx.lineTo(-s * 0.95, -bh - 12); ctx.lineTo(-s * 0.4, -bh + 6); ctx.fill();
        ctx.beginPath(); ctx.moveTo(s * 0.45, -bh - 4); ctx.lineTo(s * 0.95, -bh - 12); ctx.lineTo(s * 0.4, -bh + 6); ctx.fill();
        /* 눈 */
        ctx.fillStyle = '#fff7c2'; ctx.beginPath(); ctx.arc(-s * 0.18, -bh - 3, 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.18, -bh - 3, 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2a1a0a'; ctx.beginPath(); ctx.arc(-s * 0.16, -bh - 3, 1.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.2, -bh - 3, 1.2, 0, Math.PI * 2); ctx.fill();
        /* 무기 */
        if (def.shape === 'archer') {
          ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(bw + 6, -bh * 0.4, 11, -1.2, 1.2); ctx.stroke();
        } else if (def.shape === 'brute') {
          ctx.fillStyle = '#8a8f9c'; ctx.fillRect(bw + 2, -bh * 0.7, 6, 26);
          ctx.fillStyle = '#5c616e'; ctx.fillRect(bw - 2, -bh * 0.75, 14, 8);
        } else {
          ctx.strokeStyle = '#b8b0a0'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(bw, -bh * 0.3); ctx.lineTo(bw + 15, -bh * 0.7); ctx.stroke();
        }
        break;
      case 'wolf':
        ctx.fillStyle = drawCol;
        ctx.beginPath(); ctx.ellipse(0, -s * 0.35, s * 1.1, s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.9, -s * 0.7, s * 0.42, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(s * 0.75, -s * 0.95); ctx.lineTo(s * 0.7, -s * 1.3); ctx.lineTo(s * 0.95, -s * 1.0); ctx.fill();
        ctx.beginPath(); ctx.moveTo(s * 1.05, -s * 0.95); ctx.lineTo(s * 1.15, -s * 1.3); ctx.lineTo(s * 1.2, -s * 0.9); ctx.fill();
        ctx.strokeStyle = color2(drawCol, -40); ctx.lineWidth = 5;
        [[-0.7, 1], [-0.2, 1], [0.5, -1]].forEach(function (p) {
          ctx.beginPath(); ctx.moveTo(p[0] * s, -s * 0.05); ctx.lineTo(p[0] * s + Math.sin(t * 8 + p[1]) * 3, s * 0.35); ctx.stroke();
        });
        ctx.fillStyle = '#ff9b52'; ctx.beginPath(); ctx.arc(s * 0.95, -s * 0.78, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 1.18, -s * 0.78, 2.4, 0, Math.PI * 2); ctx.fill();
        break;
      case 'wraith':
        var wg = ctx.createLinearGradient(0, -s * 1.4, 0, s * 0.6);
        wg.addColorStop(0, color2(drawCol, 30)); wg.addColorStop(1, U.hexA(drawCol, 0.1));
        ctx.fillStyle = wg;
        ctx.beginPath(); ctx.moveTo(0, -s * 1.5);
        ctx.quadraticCurveTo(s * 0.9, -s * 0.8, s * 0.5, s * 0.4 + Math.sin(t * 3) * 4);
        ctx.quadraticCurveTo(0, s * 0.7, -s * 0.5, s * 0.4 + Math.cos(t * 3) * 4);
        ctx.quadraticCurveTo(-s * 0.9, -s * 0.8, 0, -s * 1.5); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-s * 0.22, -s * 0.95, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.22, -s * 0.95, 3, 0, Math.PI * 2); ctx.fill();
        break;
      case 'treant':
        ctx.fillStyle = '#4a3524'; ctx.fillRect(-s * 0.24, -s * 1.1, s * 0.48, s * 1.2);
        ctx.fillStyle = drawCol;
        ctx.beginPath(); ctx.arc(0, -s * 1.2, s * 0.85, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-s * 0.7, -s * 1.0, s * 0.55, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.7, -s * 1.05, s * 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.beginPath(); ctx.arc(-s * 0.2, -s * 0.9, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.2, -s * 0.9, 3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#3d2a1c'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(-s * 0.6, -s * 0.5); ctx.lineTo(-s * 0.9, -s * 0.1); ctx.stroke();
        break;
      case 'imp':
        ctx.fillStyle = drawCol;
        ctx.beginPath(); ctx.ellipse(0, -s * 0.4, s * 0.5, s * 0.7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(0, -s * 1.0, s * 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = color2(drawCol, -40);
        ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 1.25); ctx.lineTo(-s * 0.45, -s * 1.6); ctx.lineTo(-s * 0.1, -s * 1.3); ctx.fill();
        ctx.beginPath(); ctx.moveTo(s * 0.3, -s * 1.25); ctx.lineTo(s * 0.45, -s * 1.6); ctx.lineTo(s * 0.1, -s * 1.3); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = U.hexA('#ffb03d', 0.5 + Math.sin(t * 5) * 0.15);
        ctx.beginPath(); ctx.arc(0, -s * 0.4, s * 0.75, 0, Math.PI * 2); ctx.fill();
        break;
      case 'golem':
        ctx.fillStyle = color2(drawCol, -30);
        ctx.beginPath(); ctx.rect(-s * 0.8, -s * 1.2, s * 1.6, s * 1.3); ctx.fill();
        ctx.fillStyle = drawCol;
        ctx.beginPath(); ctx.rect(-s * 0.55, -s * 0.95, s * 0.45, s * 0.55); ctx.fill();
        ctx.beginPath(); ctx.rect(s * 0.1, -s * 0.95, s * 0.45, s * 0.55); ctx.fill();
        ctx.strokeStyle = '#ffb03d'; ctx.lineWidth = 2.5; ctx.globalCompositeOperation = 'lighter';
        ctx.beginPath(); ctx.moveTo(-s * 0.6, -s * 0.2); ctx.lineTo(-s * 0.2, -s * 0.5); ctx.lineTo(s * 0.3, -s * 0.15); ctx.lineTo(s * 0.7, -s * 0.45); ctx.stroke();
        ctx.fillStyle = '#ff7a3d';
        ctx.beginPath(); ctx.arc(-s * 0.25, -s * 0.98, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.25, -s * 0.98, 3, 0, Math.PI * 2); ctx.fill();
        break;
      case 'hound':
        ctx.fillStyle = drawCol;
        ctx.beginPath(); ctx.ellipse(0, -s * 0.4, s * 1.05, s * 0.45, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.9, -s * 0.65, s * 0.38, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = U.hexA('#ff8a3d', 0.55);
        ctx.beginPath(); ctx.ellipse(-s * 0.2, -s * 0.55, s * 0.6, s * 0.2, 0.2, 0, Math.PI * 2); ctx.fill();
        break;
      case 'rift':
        ctx.fillStyle = drawCol;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.2);
        for (var ra = 0; ra < 10; ra++) {
          var ang = ra * Math.PI / 5;
          var rr = s * (ra % 2 === 0 ? 0.85 : 0.55);
          ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr - s * 0.3);
        }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#0a0a18'; ctx.beginPath(); ctx.arc(0, -s * 0.3, s * 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c3aaff'; ctx.beginPath(); ctx.arc(0, -s * 0.3, s * 0.15, 0, Math.PI * 2); ctx.fill();
        break;
      case 'knight':
        ctx.fillStyle = color2(drawCol, -50);
        ctx.beginPath(); ctx.rect(-s * 0.5, -s * 1.2, s, s * 1.1); ctx.fill();
        ctx.fillStyle = drawCol;
        ctx.beginPath(); ctx.arc(0, -s * 1.25, s * 0.42, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0a0a18'; ctx.fillRect(-s * 0.35, -s * 1.3, s * 0.7, s * 0.16);
        ctx.fillStyle = '#c3aaff'; ctx.fillRect(-s * 0.3, -s * 1.27, s * 0.16, s * 0.08);
        ctx.fillRect(s * 0.12, -s * 1.27, s * 0.16, s * 0.08);
        ctx.strokeStyle = '#8fe8ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(s * 0.5, -s * 0.9); ctx.lineTo(s * 1.1, -s * 1.35); ctx.stroke();
        break;
      case 'wisp':
        ctx.globalCompositeOperation = 'lighter';
        var wg2 = ctx.createRadialGradient(0, -s * 0.8, 0, 0, -s * 0.8, s);
        wg2.addColorStop(0, '#fff'); wg2.addColorStop(0.35, drawCol); wg2.addColorStop(1, U.hexA(drawCol, 0));
        ctx.fillStyle = wg2; ctx.beginPath(); ctx.arc(0, -s * 0.8, s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(-s * 0.2, -s * 0.85, 2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.2, -s * 0.85, 2, 0, Math.PI * 2); ctx.fill();
        break;
      case 'spider':
        ctx.fillStyle = drawCol;
        ctx.beginPath(); ctx.ellipse(0, -s * 0.3, s * 0.8, s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(0, -s * 0.8, s * 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = color2(drawCol, -40); ctx.lineWidth = 2;
        for (var li = 0; li < 4; li++) {
          var la = -0.9 + li * 0.55;
          ctx.beginPath(); ctx.moveTo(0, -s * 0.3);
          ctx.lineTo(Math.cos(la) * s * 1.1, Math.sin(la) * s * 0.8 + s * 0.3 + Math.sin(t * 6 + li) * 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, -s * 0.3);
          ctx.lineTo(-Math.cos(la) * s * 1.1, Math.sin(la) * s * 0.8 + s * 0.3 + Math.cos(t * 6 + li) * 2); ctx.stroke();
        }
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath(); ctx.arc(-s * 0.15, -s * 0.85, 2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.15, -s * 0.85, 2, 0, Math.PI * 2); ctx.fill();
        break;
      case 'dummy':
        ctx.fillStyle = '#8a6a42'; ctx.fillRect(-3, -s * 1.6, 6, s * 2);
        ctx.fillStyle = drawCol;
        ctx.beginPath(); ctx.ellipse(0, -s * 1.1, s * 0.62, s * 0.75, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#d9c9a0'; ctx.fillRect(-s * 0.62, -s * 0.9, s * 1.24, s * 0.15);
        ctx.fillRect(-s * 0.15, -s * 1.5, s * 0.3, s * 0.12);
        ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, -s * 1.15, s * 0.3, 0, Math.PI * 2); ctx.stroke();
        break;
    }
    ctx.restore();

    /* HP 바 */
    if (m.hp < m.maxHp && !m.dead) {
      var bw2 = Math.max(30, s * 2.2), by = m.y - s * 2.05;
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(m.x - bw2 / 2, by, bw2, 4);
      ctx.fillStyle = m.elite ? '#ffb347' : '#ff5d6c';
      ctx.fillRect(m.x - bw2 / 2, by, bw2 * U.clamp(m.hp / m.maxHp, 0, 1), 4);
      if (m.elite) {
        ctx.fillStyle = '#ffb347'; ctx.font = '700 9px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('★' + def.name, m.x, by - 5);
      }
    }
  };

  Art.drawBoss = function (ctx, b, t) {
    var s = b.def.r, col = b.def.color, shape = b.def.shape;
    Art.shadow(ctx, b.x, b.y + s * 0.95, s * 1.25, 0.45);
    ctx.save();
    ctx.translate(b.x, b.y);
    var bob = Math.sin(t * 1.6) * 4;
    ctx.translate(0, bob);
    var hurt = b.hitFlash > 0;
    var c = hurt ? '#ffffff' : col;

    /* 위험 오라 */
    ctx.globalCompositeOperation = 'lighter';
    var aura = ctx.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 1.9);
    aura.addColorStop(0, U.hexA(col, b.enraged ? 0.28 : 0.14)); aura.addColorStop(1, U.hexA(col, 0));
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, 0, s * 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    var bodyG = ctx.createLinearGradient(0, -s * 1.6, 0, s);
    bodyG.addColorStop(0, color2(c, 40)); bodyG.addColorStop(0.6, c); bodyG.addColorStop(1, color2(c, -60));

    switch (shape) {
      case 'slimeking': {
        ctx.fillStyle = bodyG;
        ctx.beginPath(); ctx.ellipse(0, -s * 0.1, s * 1.05, s * 1.0, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        ctx.beginPath(); ctx.ellipse(-s * 0.35, -s * 0.55, s * 0.28, s * 0.15, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0e2418';
        ctx.beginPath(); ctx.ellipse(-s * 0.3, -s * 0.15, s * 0.12, s * 0.17, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * 0.3, -s * 0.15, s * 0.12, s * 0.17, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe9a3'; ctx.beginPath(); ctx.arc(-s * 0.26, -s * 0.2, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.34, -s * 0.2, 3, 0, Math.PI * 2); ctx.fill();
        /* 왕관 */
        ctx.fillStyle = '#f5c451'; ctx.strokeStyle = '#a87b1f'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-s * 0.5, -s * 0.95); ctx.lineTo(-s * 0.62, -s * 1.5); ctx.lineTo(-s * 0.25, -s * 1.15);
        ctx.lineTo(0, -s * 1.62); ctx.lineTo(s * 0.25, -s * 1.15); ctx.lineTo(s * 0.62, -s * 1.5);
        ctx.lineTo(s * 0.5, -s * 0.95); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.arc(0, -s * 1.18, s * 0.09, 0, Math.PI * 2); ctx.fill();
        /* 입 */
        ctx.strokeStyle = '#0e2418'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, s * 0.05, s * 0.22, 0.2, Math.PI - 0.2); ctx.stroke();
        break;
      }
      case 'goblinking': {
        ctx.fillStyle = bodyG;
        ctx.beginPath(); ctx.ellipse(0, -s * 0.3, s * 0.95, s * 1.1, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3c2a14'; ctx.fillRect(-s * 0.7, s * 0.45, s * 0.35, s * 0.55);
        ctx.fillRect(s * 0.35, s * 0.45, s * 0.35, s * 0.55);
        ctx.fillStyle = color2(c, 30);
        ctx.beginPath(); ctx.arc(0, -s * 1.25, s * 0.62, 0, Math.PI * 2); ctx.fill();
        /* 귀 */
        ctx.beginPath(); ctx.moveTo(-s * 0.55, -s * 1.3); ctx.lineTo(-s * 1.25, -s * 1.55); ctx.lineTo(-s * 0.5, -s * 1.05); ctx.fill();
        ctx.beginPath(); ctx.moveTo(s * 0.55, -s * 1.3); ctx.lineTo(s * 1.25, -s * 1.55); ctx.lineTo(s * 0.5, -s * 1.05); ctx.fill();
        /* 왕관(작은) */
        ctx.fillStyle = '#f5c451';
        ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 1.75); ctx.lineTo(-s * 0.2, -s * 2.0); ctx.lineTo(-s * 0.05, -s * 1.8);
        ctx.lineTo(s * 0.05, -s * 2.05); ctx.lineTo(s * 0.2, -s * 1.8); ctx.lineTo(s * 0.3, -s * 1.75); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff7c2'; ctx.beginPath(); ctx.ellipse(-s * 0.22, -s * 1.3, s * 0.1, s * 0.12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * 0.22, -s * 1.3, s * 0.1, s * 0.12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1a1206';
        ctx.beginPath(); ctx.arc(-s * 0.2, -s * 1.28, s * 0.045, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.24, -s * 1.28, s * 0.045, 0, Math.PI * 2); ctx.fill();
        /* 금화 자루 */
        ctx.fillStyle = '#c9a24a';
        ctx.beginPath(); ctx.ellipse(s * 0.85, -s * 0.1, s * 0.32, s * 0.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe08a'; ctx.font = '900 ' + Math.round(s * 0.3) + 'px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('₩', s * 0.85, s * 0.0);
        break;
      }
      case 'guardian': {
        ctx.fillStyle = color2(c, -30);
        ctx.beginPath(); ctx.rect(-s * 0.7, -s * 1.35, s * 1.4, s * 1.6); ctx.fill();
        ctx.fillStyle = bodyG;
        ctx.beginPath(); ctx.arc(0, -s * 1.42, s * 0.48, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0c0818'; ctx.fillRect(-s * 0.34, -s * 1.48, s * 0.68, s * 0.14);
        ctx.fillStyle = '#c3aaff'; ctx.fillRect(-s * 0.27, -s * 1.45, s * 0.13, s * 0.07);
        ctx.fillRect(s * 0.12, -s * 1.45, s * 0.13, s * 0.07);
        /* 새겨진 얼굴들 */
        ctx.fillStyle = 'rgba(0,0,0,.25)';
        for (var fi = 0; fi < 4; fi++) {
          ctx.beginPath(); ctx.arc(-s * 0.35 + (fi % 2) * s * 0.7, -s * 0.9 + Math.floor(fi / 2) * s * 0.5, s * 0.14, 0, Math.PI * 2); ctx.fill();
        }
        /* 거대 팔 */
        ctx.strokeStyle = color2(c, -20); ctx.lineWidth = s * 0.24; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-s * 0.7, -s * 0.9); ctx.lineTo(-s * 1.1, -s * 0.2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(s * 0.7, -s * 0.9); ctx.lineTo(s * 1.05, -s * 0.25); ctx.stroke();
        /* 룬 회전 */
        ctx.globalCompositeOperation = 'lighter';
        ctx.save(); ctx.translate(0, -s * 0.6); ctx.rotate(t * 0.6);
        for (var gi = 0; gi < 6; gi++) {
          ctx.rotate(Math.PI / 3);
          ctx.fillStyle = '#c3aaff'; ctx.globalAlpha = 0.4 + 0.2 * Math.sin(t * 2 + gi);
          ctx.fillRect(s * 0.9, -2, s * 0.18, 4);
        }
        ctx.restore();
        break;
      }
      case 'ifrit': {
        /* 불꽃 몸체 */
        ctx.globalCompositeOperation = 'lighter';
        var fg = ctx.createRadialGradient(0, -s * 0.6, s * 0.1, 0, -s * 0.2, s * 1.5);
        fg.addColorStop(0, '#fff2b0'); fg.addColorStop(0.3, '#ffb03d'); fg.addColorStop(0.7, U.hexA('#ff3d1f', 0.7)); fg.addColorStop(1, U.hexA('#ff3d1f', 0));
        ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, -s * 0.3, s * 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        /* 몸통 */
        ctx.fillStyle = color2(c, -40);
        ctx.beginPath(); ctx.ellipse(0, -s * 0.2, s * 0.66, s * 1.05, 0, 0, Math.PI * 2); ctx.fill();
        /* 뿔 */
        ctx.fillStyle = '#2a0d06';
        ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 1.3); ctx.quadraticCurveTo(-s * 0.9, -s * 1.9, -s * 0.6, -s * 2.1);
        ctx.quadraticCurveTo(-s * 0.4, -s * 1.7, -s * 0.2, -s * 1.35); ctx.fill();
        ctx.beginPath(); ctx.moveTo(s * 0.4, -s * 1.3); ctx.quadraticCurveTo(s * 0.9, -s * 1.9, s * 0.6, -s * 2.1);
        ctx.quadraticCurveTo(s * 0.4, -s * 1.7, s * 0.2, -s * 1.35); ctx.fill();
        /* 눈 */
        ctx.fillStyle = '#fff2b0';
        ctx.beginPath(); ctx.ellipse(-s * 0.22, -s * 1.05, s * 0.11, s * 0.07, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * 0.22, -s * 1.05, s * 0.11, s * 0.07, 0, 0, Math.PI * 2); ctx.fill();
        /* 불꽃 파티클 */
        ctx.globalCompositeOperation = 'lighter';
        for (var fp = 0; fp < 7; fp++) {
          var fa = t * 1.2 + fp;
          ctx.globalAlpha = 0.35 + 0.3 * Math.sin(fa * 3);
          ctx.fillStyle = fp % 2 ? '#ffb03d' : '#ff5a2d';
          ctx.beginPath(); ctx.arc(Math.sin(fa) * s * 0.9, -s * 0.4 - (fa % 1) * s * 1.2, 3 + (fp % 3), 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'prophet': {
        /* 거대한 눈 */
        ctx.fillStyle = '#0a0618'; ctx.beginPath(); ctx.ellipse(0, -s * 0.7, s * 1.25, s * 0.9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.stroke();
        var eg = ctx.createRadialGradient(0, -s * 0.7, 0, 0, -s * 0.7, s * 0.7);
        eg.addColorStop(0, '#ffffff'); eg.addColorStop(0.3, c); eg.addColorStop(1, U.hexA(c, 0.1));
        ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(0, -s * 0.7, s * 0.62, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0a0618'; ctx.beginPath(); ctx.arc(0, -s * 0.7, s * 0.26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-s * 0.08, -s * 0.8, s * 0.07, 0, Math.PI * 2); ctx.fill();
        /* 촉수 */
        ctx.strokeStyle = color2(c, -50); ctx.lineWidth = 5; ctx.lineCap = 'round';
        for (var ti = 0; ti < 6; ti++) {
          var ta = (ti / 6) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(Math.cos(ta) * s * 0.9, Math.sin(ta) * s * 0.55 - s * 0.7);
          ctx.quadraticCurveTo(Math.cos(ta) * s * 1.6, Math.sin(ta) * s * 1.2 - s * 0.5, Math.cos(ta + 0.3) * s * 1.9, Math.sin(ta + 0.3) * s * 1.5 - s * 0.2);
          ctx.stroke();
        }
        break;
      }
      case 'dragon': {
        /* 날개 */
        ctx.fillStyle = U.hexA(color2(c, -40), 0.85);
        ctx.beginPath(); ctx.moveTo(0, -s * 0.9);
        ctx.quadraticCurveTo(-s * 2.1, -s * 2.0, -s * 2.4, -s * 0.4);
        ctx.quadraticCurveTo(-s * 1.3, -s * 0.5, 0, -s * 0.3); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, -s * 0.9);
        ctx.quadraticCurveTo(s * 2.1, -s * 2.0, s * 2.4, -s * 0.4);
        ctx.quadraticCurveTo(s * 1.3, -s * 0.5, 0, -s * 0.3); ctx.fill();
        /* 몸통 */
        ctx.fillStyle = bodyG;
        ctx.beginPath(); ctx.ellipse(0, -s * 0.1, s * 0.85, s * 1.15, 0, 0, Math.PI * 2); ctx.fill();
        /* 목/머리 */
        ctx.beginPath(); ctx.ellipse(0, -s * 1.45, s * 0.55, s * 0.7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 1.6); ctx.lineTo(-s * 0.55, -s * 2.05); ctx.lineTo(-s * 0.1, -s * 1.75); ctx.fill();
        ctx.beginPath(); ctx.moveTo(s * 0.4, -s * 1.6); ctx.lineTo(s * 0.55, -s * 2.05); ctx.lineTo(s * 0.1, -s * 1.75); ctx.fill();
        /* 눈 */
        ctx.fillStyle = '#ff6bd6';
        ctx.beginPath(); ctx.ellipse(-s * 0.22, -s * 1.5, s * 0.1, s * 0.06, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * 0.22, -s * 1.5, s * 0.1, s * 0.06, 0, 0, Math.PI * 2); ctx.fill();
        /* 뿔 */
        ctx.fillStyle = '#e8eefc';
        ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 2.0); ctx.lineTo(-s * 0.5, -s * 2.6); ctx.lineTo(-s * 0.05, -s * 2.15); ctx.fill();
        ctx.beginPath(); ctx.moveTo(s * 0.2, -s * 2.0); ctx.lineTo(s * 0.5, -s * 2.6); ctx.lineTo(s * 0.05, -s * 2.15); ctx.fill();
        /* 시간 균열 */
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#8fe8ff'; ctx.lineWidth = 3; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 3);
        ctx.beginPath(); ctx.ellipse(0, -s * 0.3, s * 1.3, s * 0.5, t * 0.4, 0, Math.PI * 2); ctx.stroke();
        break;
      }
      case 'jelly': {
        ctx.fillStyle = bodyG;
        ctx.beginPath(); ctx.ellipse(0, -s * 0.1, s * 1.15, s * 0.95, 0, 0, Math.PI * 2); ctx.fill();
        /* 대장 모자 */
        ctx.fillStyle = '#e8eefc';
        ctx.beginPath(); ctx.ellipse(0, -s * 1.02, s * 0.5, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(-s * 0.32, -s * 1.5, s * 0.64, s * 0.5);
        ctx.fillStyle = '#f5c451'; ctx.fillRect(-s * 0.34, -s * 1.12, s * 0.68, s * 0.12);
        ctx.fillStyle = '#0e2418';
        ctx.beginPath(); ctx.ellipse(-s * 0.28, -s * 0.15, s * 0.11, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * 0.28, -s * 0.15, s * 0.11, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0e2418'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, s * 0.05, s * 0.2, 1.6, 3.2); ctx.stroke();
        break;
      }
      case 'miner': {
        ctx.fillStyle = bodyG;
        ctx.beginPath(); ctx.ellipse(0, -s * 0.3, s * 0.85, s * 1.0, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = color2(c, 20); ctx.beginPath(); ctx.arc(0, -s * 1.25, s * 0.55, 0, Math.PI * 2); ctx.fill();
        /* 안전모 */
        ctx.fillStyle = '#f5c451';
        ctx.beginPath(); ctx.arc(0, -s * 1.45, s * 0.62, Math.PI, Math.PI * 2); ctx.fill();
        ctx.fillRect(-s * 0.7, -s * 1.47, s * 1.4, s * 0.1);
        /* 헤드랜턴 */
        ctx.globalCompositeOperation = 'lighter';
        var lg = ctx.createRadialGradient(0, -s * 1.55, 0, 0, -s * 1.55, s * 0.5);
        lg.addColorStop(0, '#fff'); lg.addColorStop(0.4, 'rgba(255,220,120,.7)'); lg.addColorStop(1, 'rgba(255,200,80,0)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, -s * 1.55, s * 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#1a1206';
        ctx.beginPath(); ctx.arc(-s * 0.2, -s * 1.25, s * 0.07, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 0.2, -s * 1.25, s * 0.07, 0, Math.PI * 2); ctx.fill();
        /* 다이너마이트 */
        ctx.fillStyle = '#c0392b'; ctx.fillRect(s * 0.7, -s * 0.4, s * 0.22, s * 0.5);
        ctx.strokeStyle = '#f5c451'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(s * 0.8, -s * 0.4); ctx.quadraticCurveTo(s * 0.95, -s * 0.7, s * 0.8, -s * 0.85); ctx.stroke();
        break;
      }
      case 'fogwolf': {
        ctx.fillStyle = U.hexA(color2(c, 10), 0.9);
        ctx.beginPath(); ctx.ellipse(0, -s * 0.35, s * 1.35, s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 1.05, -s * 0.75, s * 0.52, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(s * 0.8, -s * 1.1); ctx.lineTo(s * 0.75, -s * 1.6); ctx.lineTo(s * 1.05, -s * 1.15); ctx.fill();
        ctx.beginPath(); ctx.moveTo(s * 1.2, -s * 1.1); ctx.lineTo(s * 1.4, -s * 1.55); ctx.lineTo(s * 1.42, -s * 1.05); ctx.fill();
        ctx.fillStyle = '#cfe0ff';
        ctx.beginPath(); ctx.arc(s * 1.0, -s * 0.85, s * 0.06, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 1.3, -s * 0.85, s * 0.06, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = U.hexA('#cfe0ff', 0.35); ctx.lineWidth = 2;
        for (var wi2 = 0; wi2 < 4; wi2++) {
          ctx.beginPath(); ctx.arc(0, -s * 0.4, s * (0.8 + wi2 * 0.35), t * 0.5 + wi2, t * 0.5 + wi2 + 1.2); ctx.stroke();
        }
        break;
      }
      case 'lavaturtle': {
        /* 등껍질 */
        ctx.fillStyle = color2(c, -50);
        ctx.beginPath(); ctx.ellipse(0, -s * 0.4, s * 1.35, s * 0.95, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffb03d'; ctx.lineWidth = 3;
        for (var ci = 0; ci < 6; ci++) {
          var ca2 = ci * Math.PI / 3;
          ctx.beginPath(); ctx.ellipse(Math.cos(ca2) * s * 0.65, -s * 0.4 + Math.sin(ca2) * s * 0.45, s * 0.28, s * 0.22, ca2, 0, Math.PI * 2); ctx.stroke();
        }
        /* 용암 균열 */
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#ff5a2d'; ctx.lineWidth = 4; ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.moveTo(-s * 0.8, -s * 0.7); ctx.lineTo(-s * 0.2, -s * 0.4); ctx.lineTo(s * 0.4, -s * 0.75); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
        /* 머리 */
        ctx.fillStyle = color2(c, 10);
        ctx.beginPath(); ctx.ellipse(s * 1.2, -s * 0.35, s * 0.42, s * 0.34, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1a0805';
        ctx.beginPath(); ctx.arc(s * 1.32, -s * 0.45, s * 0.07, 0, Math.PI * 2); ctx.fill();
        /* 다리 */
        ctx.strokeStyle = color2(c, -30); ctx.lineWidth = s * 0.28; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-s * 0.8, s * 0.35); ctx.lineTo(-s * 1.0, s * 0.8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(s * 0.8, s * 0.35); ctx.lineTo(s * 1.0, s * 0.8); ctx.stroke();
        break;
      }
      case 'timespider': {
        ctx.fillStyle = bodyG;
        ctx.beginPath(); ctx.ellipse(0, -s * 0.35, s * 0.9, s * 0.7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(0, -s * 1.05, s * 0.45, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = color2(c, -40); ctx.lineWidth = 4;
        for (var li2 = 0; li2 < 4; li2++) {
          var la2 = -1.0 + li2 * 0.55;
          for (var side = -1; side <= 1; side += 2) {
            ctx.beginPath(); ctx.moveTo(0, -s * 0.4);
            ctx.quadraticCurveTo(side * s * 1.1, Math.sin(la2) * s * 0.9, side * s * 1.8, Math.sin(la2) * s * 1.4 + s * 0.2);
            ctx.stroke();
          }
        }
        ctx.fillStyle = '#ff6bd6';
        for (var ey = 0; ey < 4; ey++) {
          ctx.beginPath(); ctx.arc(-s * 0.25 + (ey % 2) * s * 0.5, -s * 1.15 + Math.floor(ey / 2) * s * 0.22, 3.5, 0, Math.PI * 2); ctx.fill();
        }
        /* 시계 문자판 */
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#c3aaff'; ctx.lineWidth = 2; ctx.globalAlpha = 0.6;
        ctx.beginPath(); ctx.arc(0, -s * 0.35, s * 0.55, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -s * 0.35); ctx.lineTo(0, -s * 0.8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -s * 0.35); ctx.lineTo(s * 0.35, -s * 0.25); ctx.stroke();
        break;
      }
    }
    ctx.restore();

    /* 방패 */
    if (b.shield > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#8fe8ff'; ctx.lineWidth = 4;
      ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.arc(b.x, b.y - s * 0.4, s * 1.5, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.15; ctx.fillStyle = '#8fe8ff';
      ctx.beginPath(); ctx.arc(b.x, b.y - s * 0.4, s * 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    /* 기절 */
    if (b.stun > 0) {
      ctx.save(); ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
      for (var st = 0; st < 3; st++) {
        var sa2 = t * 4 + st * 2.1;
        ctx.fillStyle = '#ffe9a3';
        ctx.fillText('★', b.x + Math.cos(sa2) * 28, b.y - s * 2.1 + Math.sin(sa2) * 8);
      }
      ctx.restore();
    }
  };

  /* ════════════════════════════════════════════════════
     STATS
     ════════════════════════════════════════════════════ */
  C.Stats = {
    compute: function (p) {
      var job = D.JOBS[p.jobId] || D.JOBS.apprentice;
      var w = C.W.equipped(p), ws = C.W.state(p, w.id);
      var lv = p.level || 1;
      var rb = p.rebirth ? p.rebirth.count : 0;
      var hid = C.Jobs ? C.Jobs.passive(p) : {};
      var st = p.stats || { str: 0, dex: 0, int: 0, vit: 0 };
      var str = 12 + lv * 2.1 + rb * 4 + (st.str || 0);
      var vit = 10 + lv * 1.6 + rb * 2 + (st.vit || 0);
      var int = 8 + lv * 1.1 + (st.int || 0);
      var dex = 8 + lv * 1.2 + (st.dex || 0);
      var jb = job.bonus || {};
      var gear = p.gear || { armor: 0, gloves: 0, boots: 0 };
      var gt = p.gearTier || { armor: 0, gloves: 0, boots: 0 };
      var gMul = function (slot, per) {
        var tier = (D.GEAR_TIERS[slot] && D.GEAR_TIERS[slot][gt[slot] || 0]);
        return 1 + (gear[slot] || 0) * per * (tier ? tier.mul : 1);
      };
      var wpass = w.passive || {};
      var gb = C.Guild && C.Guild.buffs ? C.Guild.buffs(p) : { atk: 0, gold: 0, exp: 0, drop: 0 };
      var atk = (14 + str * 1.65) * (jb.atk || 1) * C.W.mult(ws.lv, ws.tr, ws.broken) * w.atk *
        (1 + (hid.atk || 0) + (wpass.atk || 0) + rb * 0.05 + (gb.atk || 0)) * gMul('gloves', 0.02);
      var hpMax = (150 + lv * 24 + vit * 9) * (jb.hp || 1) * (1 + (hid.hp || 0) + rb * 0.02);
      var def = (6 + lv * 1.5 + vit * 0.85) * (jb.def || 1) * gMul('armor', 0.03) * (1 + (hid.def || 0) + (wpass.def || 0));
      var spd = 250 * (jb.spd || 1) * (1 + (hid.spd || 0) + (wpass.spd || 0)) * gMul('boots', 0.012);
      var crit = 0.06 + (jb.crit || 0) + (hid.crit || 0) + (wpass.crit || 0);
      var critDmg = 1.8 + (wpass.critDmg || 0);
      var mpMax = (70 + lv * 5 + int * 3.2) * (1 + (wpass.mp || 0));
      var cdr = U.clamp((jb.cd ? 1 - jb.cd : 0) + (hid.cdr || 0) + (wpass.cdr || 0), 0, 0.65);
      return {
        atk: atk, hpMax: hpMax, def: def, spd: spd, crit: U.clamp(crit, 0, 0.85), critDmg: critDmg,
        mpMax: mpMax, mpregen: 3.5 + int * 0.12,
        dodge: U.clamp((hid.dodge || 0), 0, 0.6),
        lifesteal: (hid.lifesteal || 0) + (wpass.lifesteal || 0) + (jb.lifesteal || 0),
        regen: (hid.regen || 0) + (wpass.regen || 0),
        goldMul: 1 + (hid.gold || 0) + (wpass.gold || 0) + (gb.gold || 0),
        expMul: 1 + (hid.exp || 0) + (wpass.exp || 0) + (gb.exp || 0),
        dropMul: 1 + (hid.drop || 0) + (wpass.drop || 0) + (gb.drop || 0),
        skillMul: 1 + (hid.skill || 0) + (wpass.skill || 0),
        cdr: cdr, burn: wpass.burn || 0, poison: wpass.poison || 0, chain: wpass.chain || 0,
        pierce: wpass.pierce || 0, slowHit: wpatch(wpass), knock: wpass.knock || 0,
        enhance: (hid.enhance || 0) + (wpass.enhance || 0) + (jb.enhanceDiscount || 0),
        mp: (wpass.mp || 0)
      };
    }
  };
  function wpatch(w) { return w.slow || 0; }

  /* ════════════════════════════════════════════════════
     PLAYER
     ════════════════════════════════════════════════════ */
  var Player = (C.Player = {});

  Player.create = function (world) {
    var p = world.pdata;
    var st = C.Stats.compute(p);
    var pl = {
      data: p, x: world.w / 2, y: world.h / 2, vx: 0, vy: 0, facing: 1,
      clubAngle: -0.55, walk: 0, t: 0, swing: 0, swingPhase: 0, combo: 0, comboT: 0,
      atkCd: 0, dashCd: 0, dashT: 0, dashDir: { x: 1, y: 0 }, iframe: 0, hitFlash: 0,
      buffs: [], cds: {}, stats: st, hp: p.hp, mp: p.mp, dead: false,
      r: 18, scale: world.kind === 'boss' ? 2.06 : 1.95,
      pending: [], q: 0
    };
    if (pl.hp == null || pl.hp <= 0) pl.hp = st.hpMax;
    pl.hp = Math.min(pl.hp, st.hpMax);
    if (pl.mp == null) pl.mp = st.mpMax;
    pl.mp = Math.min(pl.mp, st.mpMax);
    world.player = pl;
    return pl;
  };

  Player.restat = function (pl) {
    var st = C.Stats.compute(pl.data);
    var oldMax = pl.stats.hpMax;
    pl.stats = st;
    if (pl.hp > st.hpMax) pl.hp = st.hpMax;
    if (pl.mp > st.mpMax) pl.mp = st.mpMax;
    if (pl.hp <= 0) pl.hp = oldMax > 0 ? 1 : st.hpMax;
  };

  Player.buffMul = function (pl, key) {
    var m = 1;
    for (var i = 0; i < pl.buffs.length; i++) {
      var b = pl.buffs[i];
      if (b[key]) m *= b[key];
    }
    return m;
  };
  Player.dodgeChance = function (pl) {
    var d = pl.stats.dodge;
    for (var i = 0; i < pl.buffs.length; i++) if (pl.buffs[i].dodge) d += pl.buffs[i].dodge;
    return U.clamp(d, 0, 0.85);
  };
  Player.lifesteal = function (pl) {
    var l = pl.stats.lifesteal;
    for (var i = 0; i < pl.buffs.length; i++) if (pl.buffs[i].lifesteal) l += pl.buffs[i].lifesteal;
    return l;
  };

  Player.heal = function (pl, amount, silent) {
    var before = pl.hp;
    pl.hp = Math.min(pl.stats.hpMax, pl.hp + amount);
    var gained = pl.hp - before;
    if (gained > 1 && !silent) {
      FX.text(pl.x, pl.y - 42, '+' + Math.round(gained), '#7dffb0', { size: 14 });
      FX.burst(pl.x, pl.y - 10, '#7dffb0', 5, { smin: 20, smax: 80, up: 40 });
    }
    return gained;
  };

  Player.addBuff = function (pl, buff, dur) {
    var b = {};
    for (var k in buff) b[k] = buff[k];
    b.dur = dur; b.t = dur;
    pl.buffs.push(b);
  };

  Player.update = function (world, pl, dt) {
    var g = C.Game, inp = g.input;
    pl.t += dt;
    pl.stats = C.Stats.compute(pl.data);
    var spdMul = Player.buffMul(pl, 'spd');
    pl.mp = Math.min(pl.stats.mpMax, pl.mp + (pl.stats.mpregen * dt));
    if (pl.stats.regen) pl.hp = Math.min(pl.stats.hpMax, pl.hp + pl.stats.hpMax * pl.stats.regen * dt);

    for (var i = pl.buffs.length - 1; i >= 0; i--) {
      pl.buffs[i].t -= dt;
      if (pl.buffs[i].t <= 0) pl.buffs.splice(i, 1);
    }

    /* 이동 */
    var mx = inp.moveX, my = inp.moveY;
    var len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    pl.walk = len;
    var speed = pl.stats.spd * spdMul;
    if (pl.dashT > 0) {
      pl.dashT -= dt;
      pl.vx = pl.dashDir.x * speed * 3.6;
      pl.vy = pl.dashDir.y * speed * 3.6;
      if (Math.random() < 0.6) FX.particle({ x: pl.x, y: pl.y - 6, vx: U.rand(-20, 20), vy: U.rand(-40, 0), life: 0.3, size: 3, color: '#a9d8ff', glow: true });
    } else {
      pl.vx = mx * speed; pl.vy = my * speed;
    }
    pl.x += pl.vx * dt; pl.y += pl.vy * dt;
    var pad = 30;
    pl.x = U.clamp(pl.x, pad, world.w - pad);
    pl.y = U.clamp(pl.y, pad, world.h - pad);
    if (world.kind === 'boss') {
      var acx = world.w / 2, acy = world.h / 2;
      var adx = pl.x - acx, ady = pl.y - acy, ad = Math.hypot(adx, ady);
      var lim = world.arenaR - 26;
      if (ad > lim) { pl.x = acx + adx / ad * lim; pl.y = acy + ady / ad * lim; }
    }
    if (Math.abs(mx) > 0.1) pl.facing = mx > 0 ? 1 : -1;

    if (inp.attack) Player.attack(world, pl);
    for (var s = 0; s < 5; s++) if (inp.skills[s]) Player.cast(world, pl, s);
    if (inp.dash) Player.dash(world, pl);

    pl.atkCd = Math.max(0, pl.atkCd - dt);
    pl.dashCd = Math.max(0, pl.dashCd - dt);
    for (var ck in pl.cds) { if (pl.cds[ck] > 0) pl.cds[ck] = Math.max(0, pl.cds[ck] - dt); }
    pl.iframe = Math.max(0, pl.iframe - dt);
    pl.hitFlash = Math.max(0, pl.hitFlash - dt);
    pl.comboT = Math.max(0, pl.comboT - dt);
    if (pl.comboT <= 0) pl.combo = 0;

    /* 스윙 애니메이션 */
    if (pl.swing > 0) {
      pl.swing = Math.max(0, pl.swing - dt);
      var k = 1 - pl.swing / 0.24;
      pl.clubAngle = U.lerp(-1.9, 1.35, U.ease.outCubic(Math.min(1, k)));
    } else {
      pl.clubAngle = U.lerp(pl.clubAngle, -0.2 + Math.sin(pl.t * 2.4) * 0.05, 0.18);
    }

    /* 패시브 오라 파티클 */
    if (pl.stats.burn && Math.random() < 0.15) FX.particle({ x: pl.x + U.rand(-12, 12), y: pl.y - U.rand(0, 24), vx: 0, vy: -20, life: 0.4, size: 2, color: '#ff8a3d', glow: true });

    if (pl.hp <= 0 && !pl.dead) {
      pl.dead = true;
      world.dead = true;
      world.deathT = 0;
      FX.burst(pl.x, pl.y, '#ff5d6c', 30, { smin: 60, smax: 320, lmin: 0.4, lmax: 1.2 });
      C.Audio.play('defeat');
      if (C.Game.onPlayerDeath) C.Game.onPlayerDeath();
    }
  };

  Player.dash = function (world, pl) {
    if (pl.dashCd > 0) return;
    var inp = C.Game.input;
    var dx = inp.moveX, dy = inp.moveY;
    if (Math.hypot(dx, dy) < 0.1) { dx = pl.facing; dy = 0; }
    var l = Math.hypot(dx, dy);
    pl.dashDir = { x: dx / l, y: dy / l };
    pl.dashT = 0.16; pl.dashCd = 1.15; pl.iframe = 0.24;
    C.Audio.play('dash');
    for (var i = 0; i < 4; i++) {
      (function (i) {
        world.timers.push({ t: i * 0.03, fn: function () {
          FX.ghost({ x: pl.x, y: pl.y, facing: pl.facing, clubAngle: pl.clubAngle, weapon: C.W.equipped(pl.data), level: C.W.equippedState(pl.data).lv, transcend: C.W.equippedState(pl.data).tr, scale: pl.scale }, '#8fd8ff');
        } });
      })(i);
    }
  };

  Player.attack = function (world, pl) {
    if (pl.atkCd > 0 || pl.dead) return;
    var w = C.W.equipped(pl.data), ws = C.W.state(pl.data, w.id);
    var spd = w.spd * (1 + (C.W.equipped(pl.data).passive.spd || 0));
    var atkSpd = 1;
    for (var i = 0; i < pl.buffs.length; i++) if (pl.buffs[i].atkSpeed) atkSpd *= pl.buffs[i].atkSpeed;
    pl.atkCd = 0.4 / (spd * atkSpd);
    pl.combo = (pl.combo % 3) + 1;
    pl.comboT = 0.9;
    pl.swing = 0.24; pl.swingPhase = 1;

    var ang = Math.atan2((C.Game.aimY || 0), (C.Game.aimX || pl.facing));
    if (C.Game.input.aimActive) ang = Math.atan2(C.Game.input.aimY, C.Game.input.aimX);
    else ang = pl.facing > 0 ? 0 : Math.PI;

    if (w.ranged) {
      var dmg = pl.stats.atk * (pl.combo === 3 ? 1.7 : 1.0) * (1 + (w.passive.skill || 0));
      if (w.ranged === 'arrow') {
        C.Proj.spawn(world, {
          x: pl.x + pl.facing * 18, y: pl.y - 14, ang: ang, speed: 760, dmg: dmg, r: 6,
          color: w.color, from: 'player', kind: 'arrow', pierce: w.passive.pierce || 0, life: 0.9
        });
        FX.particle({ x: pl.x + pl.facing * 20, y: pl.y - 14, vx: pl.facing * 60, vy: 0, life: 0.15, size: 4, color: w.color });
        C.Audio.play('swing');
      } else {
        C.Proj.spawn(world, {
          x: pl.x + pl.facing * 18, y: pl.y - 20, ang: ang, speed: 520, dmg: dmg * 1.05, r: 9,
          color: w.color, from: 'player', kind: 'bolt', explode: 34, life: 1.1
        });
        FX.burst(pl.x + pl.facing * 20, pl.y - 20, w.color, 5, { smin: 20, smax: 90 });
        C.Audio.play('swing');
      }
    } else {
      var range = 112 * w.range, arc = 2.05 * w.arc;
      var pow = pl.combo === 3 ? 1.75 : 1.0;
      var hits = C.Combat.hitArc(world, pl.x, pl.y - 10, ang, range, arc, pow, { source: 'player' });
      var fxCol = Art.tierColor(ws.lv, ws.tr, w.color);
      FX.slash(pl.x, pl.y - 10, ang, range * 0.92, arc, fxCol, { width: pl.combo === 3 ? 20 : 12, shake: pl.combo === 3 ? 7 : 2.5, parts: pl.combo === 3 ? 18 : 6 });
      if (pl.combo === 3) { FX.ring(pl.x, pl.y - 10, range * 0.3, range, fxCol, { life: 0.26, width: 3 }); FX.stop(0.04); }
      C.Audio.play('swing');
      if (hits > 0) { FX.stop(0.035); }
      if (w.passive.chain && hits > 0) C.Combat.chain(world, pl, w.passive.chain, fxCol);
    }
    C.bus.emit('tutorial:attack', {});
  };

  Player.cast = function (world, pl, slot) {
    var skills = C.Jobs.skills(pl.data);
    var id = skills[slot];
    if (!id) return;
    var sk = D.SKILLS[id];
    if (!sk) return;
    var cdKey = slot + ':' + id;
    if (pl.cds[cdKey] > 0) return;
    var cost = Math.round(7 + sk.cd * 1.25);
    if (pl.mp < cost) {
      FX.text(pl.x, pl.y - 50, 'MP 부족', '#8fa0c0', { size: 12 });
      C.Audio.play('error');
      return;
    }
    pl.mp -= cost;
    pl.cds[cdKey] = sk.cd * (1 - pl.stats.cdr);
    C.Skills.cast(world, pl, sk);
    C.bus.emit('tutorial:skill', { id: id });
  };

  Player.draw = function (ctx, pl) {
    var w = C.W.equipped(pl.data), ws = C.W.state(pl.data, w.id);
    var dashing = pl.dashT > 0;
    if (pl.hitFlash > 0) { ctx.save(); ctx.globalAlpha = 0.5; }
    Art.drawHero(ctx, pl.x, pl.y, pl.facing, pl.clubAngle, w, ws.lv, ws.tr, {
      t: pl.t, walk: pl.walk, dash: dashing, scale: pl.scale, jobId: pl.data.jobId, swing: pl.swing > 0,
      app: pl.data.appearance || null
    });
    if (pl.hitFlash > 0) ctx.restore();
    if (pl.iframe > 0 && pl.dashT <= 0) {
      ctx.save(); ctx.globalAlpha = 0.25; ctx.strokeStyle = '#8fe8ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pl.x, pl.y - 6, 26, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
  };

  /* ════════════════════════════════════════════════════
     MONSTERS
     ════════════════════════════════════════════════════ */
  var Mon = (C.Mon = {});

  Mon.spawn = function (world, id, x, y, opts) {
    opts = opts || {};
    var def = D.MONSTERS[id];
    if (!def) return null;
    var m = {
      id: id, def: def, x: x, y: y, vx: 0, vy: 0, hp: def.hp * (opts.hpMul || 1),
      maxHp: def.hp * (opts.hpMul || 1), r: def.size * 1.05, facing: 1, t: 0,
      ph: Math.random() * 6.28, atkCd: U.rand(0.3, 1.2), hitFlash: 0, knockX: 0, knockY: 0,
      state: 'idle', slow: 0, slowT: 0, poison: 0, poisonT: 0, burn: 0, burnT: 0,
      elite: opts.elite || false, summon: opts.summon || false, dead: false,
      isBossAdd: !!opts.bossAdd
    };
    if (opts.elite) {
      m.hp *= 3.2; m.maxHp *= 3.2; m.def.size *= 1.35; m.r *= 1.35;
    }
    world.monsters.push(m);
    return m;
  };

  Mon.update = function (world, m, dt) {
    if (m.dead) return;
    m.t += dt;
    m.hitFlash = Math.max(0, m.hitFlash - dt);
    if (m.slowT > 0) { m.slowT -= dt; if (m.slowT <= 0) m.slow = 0; }
    if (m.poisonT > 0) {
      m.poisonT -= dt;
      m.hp -= m.poison * dt;
      if (Math.random() < 0.2) FX.particle({ x: m.x, y: m.y - 10, vx: 0, vy: -18, life: 0.4, size: 2, color: '#7dff9b' });
      if (m.hp <= 0) { C.Combat.killMonster(world, m); return; }
    }
    if (m.burnT > 0) {
      m.burnT -= dt;
      m.hp -= m.burn * dt;
      if (Math.random() < 0.3) FX.particle({ x: m.x, y: m.y - 8, vx: U.rand(-20, 20), vy: -30, life: 0.35, size: 2.4, color: '#ff8a3d' });
      if (m.hp <= 0) { C.Combat.killMonster(world, m); return; }
    }
    var pl = world.player;
    var dx = pl.x - m.x, dy = pl.y - m.y;
    var dist = Math.hypot(dx, dy) || 1;
    m.facing = dx > 0 ? 1 : -1;
    var spd = m.def.spd * (1 - m.slow);
    if (m.def.spd > 0) {
      if (m.def.ranged) {
        var want = m.def.ranged.range * 0.7;
        if (dist > want + 20) { m.vx = dx / dist * spd; m.vy = dy / dist * spd; }
        else if (dist < want - 60) { m.vx = -dx / dist * spd * 0.8; m.vy = -dy / dist * spd * 0.8; }
        else { m.vx *= 0.8; m.vy *= 0.8; }
        m.atkCd -= dt;
        if (m.atkCd <= 0 && dist < m.def.ranged.range) {
          m.atkCd = m.def.ranged.cd;
          m.state = 'attack';
          C.Proj.spawn(world, {
            x: m.x, y: m.y - 12, ang: Math.atan2(dy, dx), speed: m.def.ranged.speed,
            dmg: m.def.atk * (m.elite ? 1.5 : 1), r: 7, color: m.def.color, from: 'enemy', kind: 'orb', life: 2.2
          });
        }
      } else if (!m.summon && dist > m.r + pl.r + 6) {
        m.vx = dx / dist * spd; m.vy = dy / dist * spd;
        m.state = 'walk';
      } else {
        m.vx *= 0.8; m.vy *= 0.8;
        m.atkCd -= dt;
        if (m.atkCd <= 0 && dist < m.r + pl.r + 18) {
          m.atkCd = 1.25;
          m.state = 'attack';
          C.Combat.damagePlayer(world, m.def.atk * (m.elite ? 1.6 : 1), { source: m });
          FX.slash(m.x, m.y - 10, Math.atan2(dy, dx), 34, 1.4, '#ff6b6b', { width: 6, parts: 3 });
        }
      }
    }
    var kd = Math.pow(0.82, dt * 60);
    m.knockX *= kd; m.knockY *= kd;
    m.x += (m.vx + m.knockX) * dt; m.y += (m.vy + m.knockY) * dt;
    m.x = U.clamp(m.x, 20, world.w - 20); m.y = U.clamp(m.y, 20, world.h - 20);
    if (Math.hypot(m.vx, m.vy) > 5 && Math.random() < 0.05) {
      FX.particle({ x: m.x, y: m.y + m.def.size * 0.6, vx: U.rand(-10, 10), vy: -8, life: 0.3, size: 2, color: 'rgba(200,200,200,.5)', glow: false });
    }
    /* 몬스터 간 분리 */
    for (var i = 0; i < world.monsters.length; i++) {
      var o = world.monsters[i];
      if (o === m || o.dead) continue;
      var d2 = Math.hypot(o.x - m.x, o.y - m.y);
      if (d2 > 0 && d2 < m.r + o.r) {
        var push = (m.r + o.r - d2) * 0.5;
        m.x -= (o.x - m.x) / d2 * push; m.y -= (o.y - m.y) / d2 * push;
      }
    }
  };

  Mon.draw = function (ctx, m, t) { Art.drawMonster(ctx, m, t); };

  /* ════════════════════════════════════════════════════
     PROJECTILES
     ════════════════════════════════════════════════════ */
  var Proj = (C.Proj = {});
  Proj.spawn = function (world, o) {
    o.t = 0;
    o.vx = Math.cos(o.ang) * o.speed;
    o.vy = Math.sin(o.ang) * o.speed;
    o.trail = [];
    world.projs.push(o);
    return o;
  };
  Proj.update = function (world, p, dt) {
    p.t += dt;
    var prevX = p.x, prevY = p.y;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.trail.push({ x: p.x, y: p.y }); if (p.trail.length > 6) p.trail.shift();
    if (p.t > (p.life || 2)) { p.dead = true; return; }
    if (p.x < 0 || p.x > world.w || p.y < 0 || p.y > world.h) { p.dead = true; return; }

    if (p.from === 'player') {
      /* 몬스터 */
      for (var i = 0; i < world.monsters.length; i++) {
        var m = world.monsters[i];
        if (m.dead) continue;
        if (Math.hypot(m.x - p.x, m.y - p.y - 8) < m.r + p.r) {
          C.Combat.hitMonster(world, m, p.dmg, { crit: Math.random() < world.player.stats.crit, color: p.color, knock: 90 });
          if (p.explode) { C.Combat.hitCircle(world, p.x, p.y, p.explode, 0.55, { color: p.color }); FX.impact(p.x, p.y, p.explode, p.color, { shake: 3 }); }
          if (p.pierce > 0) { p.pierce--; } else { p.dead = true; }
          break;
        }
      }
      /* 보스 */
      if (!p.dead && world.boss && !world.boss.dead) {
        var b = world.boss;
        if (Math.hypot(b.x - p.x, b.y - p.y - b.def.r * 0.3) < b.def.r * 0.9 + p.r) {
          C.Combat.hitBoss(world, b, p.dmg, { color: p.color, knock: 0 });
          if (p.explode) { FX.impact(p.x, p.y, p.explode, p.color, { shake: 3 }); }
          if (p.pierce > 0) p.pierce--; else p.dead = true;
        }
      }
    } else {
      /* 적 투사체 → 플레이어 */
      if (!world.player.dead && Math.hypot(world.player.x - p.x, world.player.y - 10 - p.y) < world.player.r + p.r + 4) {
        C.Combat.damagePlayer(world, p.dmg, { source: null });
        p.dead = true;
        FX.burst(p.x, p.y, p.color, 8, { smin: 40, smax: 150 });
      }
    }
  };
  Proj.draw = function (ctx, p) {
    ctx.save();
    for (var i = 0; i < p.trail.length; i++) {
      var tr = p.trail[i], a = (i / p.trail.length) * 0.5;
      ctx.globalAlpha = a; ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(tr.x, tr.y, p.r * (0.4 + a), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (p.kind === 'arrow') {
      ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.strokeStyle = '#e8d7b8'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(8, 0); ctx.stroke();
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(2, -4); ctx.lineTo(2, 4); ctx.fill();
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6;
      ctx.strokeStyle = p.color; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-4, 0); ctx.stroke();
    } else {
      ctx.globalCompositeOperation = 'lighter';
      var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.6);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, p.color); g.addColorStop(1, U.hexA(p.color, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };

  /* ════════════════════════════════════════════════════
     LOOT
     ════════════════════════════════════════════════════ */
  var Loot = (C.Loot = {});
  Loot.drop = function (world, x, y, kind, id, qty) {
    world.loot.push({
      x: x, y: y, vx: U.rand(-80, 80), vy: U.rand(-150, -70), kind: kind, id: id, qty: qty || 1,
      t: 0, landed: false, r: 10
    });
  };
  Loot.update = function (world, l, dt) {
    l.t += dt;
    if (!l.landed) {
      l.vy += 420 * dt;
      l.x += l.vx * dt; l.y += l.vy * dt;
      if (l.y >= world.h - 24 || (l.vy > 0 && l.t > 0.5 && l.y > world.player.y + 10)) { l.landed = true; l.y = Math.min(l.y, world.h - 24); }
      if (l.t > 1.2) l.landed = true;
    }
    var pl = world.player;
    var d = Math.hypot(pl.x - l.x, pl.y - l.y);
    if (l.landed && d < 190) {
      var sp = 420;
      l.x += (pl.x - l.x) / d * sp * dt;
      l.y += (pl.y - 10 - l.y) / d * sp * dt;
    }
    if (l.landed && d < 34) {
      l.dead = true;
      C.Combat.collect(world, l);
    }
  };
  Loot.draw = function (ctx, l, t) {
    var bob = l.landed ? Math.sin(t * 4 + l.x) * 2 : 0;
    var col = l.kind === 'gold' ? '#f5c451' : l.kind === 'stone' ? '#9fd8ff' : l.kind === 'weapon' ? '#ff9de0' : '#7dffb0';
    if (l.id && D.ITEMS[l.id] && D.ITEMS[l.id].color) col = D.ITEMS[l.id].color;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var g = ctx.createRadialGradient(l.x, l.y + bob, 0, l.x, l.y + bob, 20);
    g.addColorStop(0, U.hexA(col, 0.75)); g.addColorStop(1, U.hexA(col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(l.x, l.y + bob, 20, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = col;
    if (l.kind === 'gold') {
      ctx.beginPath(); ctx.arc(l.x, l.y + bob, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff2b0'; ctx.beginPath(); ctx.arc(l.x - 1.5, l.y + bob - 1.5, 1.6, 0, Math.PI * 2); ctx.fill();
    } else if (l.kind === 'stone') {
      ctx.beginPath();
      ctx.moveTo(l.x, l.y + bob - 7); ctx.lineTo(l.x + 6, l.y + bob); ctx.lineTo(l.x, l.y + bob + 7); ctx.lineTo(l.x - 6, l.y + bob);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
    } else {
      ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(kindIcon(l), l.x, l.y + bob + 5);
    }
    ctx.restore();
  };
  function kindIcon(l) { if (l.kind === 'weapon') return '⚔️'; var it = D.ITEMS[l.id]; return it ? it.icon : '❔'; }

  /* ════════════════════════════════════════════════════
     COMBAT
     ════════════════════════════════════════════════════ */
  var Combat = (C.Combat = {});

  Combat.hitMonster = function (world, m, baseDmg, opts) {
    opts = opts || {};
    if (!m || m.dead) return 0;
    if (m.isBoss || m === world.boss) return Combat.hitBoss(world, m, baseDmg, opts);
    var pl = world.player;
    var crit = opts.crit != null ? opts.crit : (Math.random() < pl.stats.crit);
    var dmg = baseDmg * U.rand(0.92, 1.08) * (crit ? pl.stats.critDmg : 1);
    m.hp -= dmg;
    m.hitFlash = 0.06;
    FX.text(m.x + U.rand(-10, 10), m.y - m.def.size * 1.6, (crit ? '' : '') + U.fmt(Math.round(dmg)), crit ? '#ffe9a3' : '#ffffff', { size: 15, crit: crit });
    FX.burst(m.x, m.y - 8, opts.color || '#ffd166', crit ? 14 : 7, { smin: 60, smax: crit ? 320 : 200, lmin: 0.15, lmax: 0.42 });
    FX.ring(m.x, m.y - 8, 4, crit ? 46 : 26, opts.color || '#fff', { life: 0.22, width: 2.5 });
    if (opts.knock) {
      var a = opts.ang != null ? opts.ang : Math.atan2(m.y - world.player.y, m.x - world.player.x);
      m.knockX += Math.cos(a) * opts.knock * 3;
      m.knockY += Math.sin(a) * opts.knock * 3;
    }
    var ls = Player.lifesteal(pl);
    if (ls > 0) Player.heal(pl, dmg * ls, true);
    if (m.def && m.def.explode && m.hp <= 0) {
      C.Combat.hitCircle(world, m.x, m.y, 120, 1.2, { color: '#8fe8ff' });
      FX.impact(m.x, m.y, 120, '#8fe8ff', { shake: 10 });
    }
    if (m.hp <= 0) Combat.killMonster(world, m);
    C.Audio.play(crit ? 'crit' : 'hit');
    return dmg;
  };

  Combat.killMonster = function (world, m) {
    if (m.dead) return;
    m.dead = true;
    var p = world.pdata;
    FX.burst(m.x, m.y - 10, m.def.color, 20, { smin: 60, smax: 320, lmin: 0.3, lmax: 0.9, szmin: 2, szmax: 6 });
    FX.ring(m.x, m.y - 10, 4, m.def.size * 2.4, m.def.color, { life: 0.35, width: 3 });
    world.kills++;
    var mid = m.id;
    p.kills = p.kills || {};
    p.kills[mid] = (p.kills[mid] || 0) + 1;
    if (!p.zoneKills) p.zoneKills = {};
    if (world.zone) p.zoneKills[world.zone.id] = (p.zoneKills[world.zone.id] || 0) + 1;

    var exp = m.def.exp * (m.elite ? 2.4 : 1);
    var gold = m.def.gold * (m.elite ? 2.2 : 1);
    if (exp > 0) C.Prog.addExp(p, Math.round(exp * world.player.stats.expMul));
    if (gold > 0) Loot.drop(world, m.x, m.y, 'gold', null, Math.round(gold * world.player.stats.goldMul));
    var stones = 1 + (D.ZONES.findIndex(function (z) { return z.id === (world.zone && world.zone.id); }) * 0.5);
    if (stones < 0) stones = 1;
    if (Math.random() < 0.75) Loot.drop(world, m.x + U.rand(-14, 14), m.y, 'stone', null, Math.max(1, Math.round(stones * U.rand(0.7, 1.4) * (m.elite ? 2 : 1))));
    (m.def.drops || []).forEach(function (d) {
      if (Math.random() < d.c * world.player.stats.dropMul) Loot.drop(world, m.x + U.rand(-16, 16), m.y + U.rand(-10, 10), 'item', d.id, d.n || 1);
    });
    if (world.zone) {
      var wid = C.W.rollDrop(p, world.zone.id);
      if (wid) Loot.drop(world, m.x, m.y - 10, 'weapon', wid, 1);
    }
    if (m.elite) FX.text(m.x, m.y - 40, '정예 처치!', '#ffb347', { size: 16 });

    if (C.Jobs) C.Jobs.check(p);
    C.bus.emit('kill', { id: mid, world: world });
    if (world.onKill) world.onKill(m);
  };

  Combat.hitBoss = function (world, b, baseDmg, opts) {
    opts = opts || {};
    if (b.dead) return 0;
    var pl = world.player;
    if (b.invuln > 0 || b.shield > 0) {
      if (b.shield > 0) {
        var critS = Math.random() < pl.stats.crit;
        var dd = baseDmg * (critS ? pl.stats.critDmg : 1);
        b.shield -= dd;
        FX.text(b.x + U.rand(-30, 30), b.y - b.def.r * 1.5, U.fmt(Math.round(dd)), '#8fe8ff', { size: 13 });
        FX.burst(b.x, b.y - b.def.r * 0.5, '#8fe8ff', 5, { smin: 60, smax: 200 });
        if (b.shield <= 0) {
          b.shield = 0;
          FX.impact(b.x, b.y, b.def.r * 1.5, '#8fe8ff', { shake: 16 });
          FX.text(b.x, b.y - b.def.r * 1.8, '방패 파괴!', '#8fe8ff', { size: 20 });
          C.Audio.play('great');
        }
        return dd;
      }
      FX.text(b.x, b.y - b.def.r * 1.4, '무효', '#8fa0c0', { size: 12 });
      return 0;
    }
    var crit = Math.random() < pl.stats.crit;
    var dmg = baseDmg * U.rand(0.92, 1.08) * (crit ? pl.stats.critDmg : 1) * (b.vuln > 0 ? 1.5 : 1);
    b.hp -= dmg;
    b.hitFlash = 0.05;
    FX.text(b.x + U.rand(-24, 24), b.y - b.def.r * 1.2 + U.rand(-8, 8), U.fmt(Math.round(dmg)), crit ? '#ffe9a3' : '#ffffff', { size: 17, crit: crit });
    FX.burst(b.x + U.rand(-20, 20), b.y - b.def.r * 0.4, opts.color || b.def.color, crit ? 14 : 7, { smin: 60, smax: 260 });
    var ls = Player.lifesteal(pl);
    if (ls > 0) Player.heal(pl, dmg * ls, true);
    C.Audio.play(crit ? 'crit' : 'hit');
    if (b.hp <= 0 && !b.dead) C.Boss.kill(world, b);
    return dmg;
  };

  Combat.damagePlayer = function (world, amount, opts) {
    var pl = world.player;
    if (pl.dead) return;
    if (C.GM && C.GM.god) { FX.text(pl.x, pl.y - 44, '무적', '#8fe8ff', { size: 12 }); return; }
    if (pl.iframe > 0) return;
    if (Math.random() < Player.dodgeChance(pl)) {
      FX.text(pl.x, pl.y - 44, '회피!', '#8fe8ff', { size: 15 });
      pl.iframe = 0.25;
      return;
    }
    var def = pl.stats.def * Player.buffMul(pl, 'def');
    var dmg = amount * (110 / (110 + def)) * U.rand(0.9, 1.1);
    if (world.boss && world.boss.def.gimmick && world.boss.def.gimmick.dmgMul) dmg *= world.boss.def.gimmick.dmgMul;
    dmg = Math.max(1, Math.round(dmg));
    pl.hp -= dmg;
    pl.iframe = 0.55;
    pl.hitFlash = 0.12;
    world.damageTaken += dmg;
    FX.text(pl.x, pl.y - 46, '-' + U.fmt(dmg), '#ff8a95', { size: 16 });
    FX.burst(pl.x, pl.y - 14, '#ff5d6c', 10, { smin: 50, smax: 200 });
    FX.shake(6, 0.25); FX.flash('#ff3d4d', 0.12);
    C.Audio.play('hurt');
    if (pl.hp <= 0) { pl.hp = 0; pl.dead = true; world.dead = true; world.deathT = 0; C.Audio.play('defeat'); if (C.Game.onPlayerDeath) C.Game.onPlayerDeath(); }
  };

  Combat.collect = function (world, l) {
    var p = world.pdata;
    if (l.kind === 'gold') {
      p.gold += l.qty;
      FX.text(world.player.x, world.player.y - 56, '+' + U.fmt(l.qty) + ' G', '#f5c451', { size: 12, life: 0.6, vy: -40 });
      C.Audio.play('coin');
    } else if (l.kind === 'stone') {
      p.stones += l.qty;
      FX.text(world.player.x, world.player.y - 56, '+' + l.qty + ' 강화석', '#9fd8ff', { size: 12, life: 0.6, vy: -40 });
      C.Audio.play('pickup');
    } else if (l.kind === 'weapon') {
      if (C.W.grant(p, l.id)) {
        var w = D.WMAP[l.id];
        FX.text(world.player.x, world.player.y - 58, '무기 획득! ' + w.name, D.RARITY[w.rarity].color, { size: 16, life: 1.6 });
        C.UI.toast('무기 획득: ' + w.name, 'gold');
        C.bus.emit('weapon', { id: l.id });
      } else {
        p.gold += C.W.sellPrice(p, l.id) || 500;
      }
      C.Audio.play('great');
    } else {
      C.Prog.giveItem(p, l.id, l.qty);
      var it = D.ITEMS[l.id];
      if (it && (it.rare || l.id === 'scroll_restore' || l.id === 'scroll_protect')) {
        C.UI.toast(it.icon + ' ' + it.name + ' 획득!', 'gold');
        C.Audio.play('great');
      } else {
        FX.text(world.player.x, world.player.y - 56, '+ ' + (it ? it.name : l.id) + (l.qty > 1 ? ' x' + l.qty : ''), '#b8f0ff', { size: 11.5, life: 0.7 });
      }
    }
  };

  Combat.chain = function (world, pl, amt, color) {
    var targets = world.monsters.filter(function (m) { return !m.dead; })
      .sort(function (a, b) { return U.dist(a, pl) - U.dist(b, pl); }).slice(0, 3);
    targets.forEach(function (m, i) {
      if (U.dist(m, pl) > 260) return;
      FX.bolt(pl.x, pl.y - 14, m.x, m.y - 10, color || '#9fd8ff');
      setTimeout(function () { if (!m.dead) Combat.hitMonster(world, m, pl.stats.atk * 0.35 * amt, { color: '#9fd8ff' }); }, 70 + i * 60);
    });
  };

  Combat.hitArc = function (world, x, y, ang, range, arc, pow, opts) {
    opts = opts || {};
    var pl = world.player, hits = 0;
    var list = world.monsters.slice();
    if (world.boss && !world.boss.dead) list.push(world.boss);
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.dead) continue;
      var mx = m.x, my = m.y - (m.def ? 10 : 0);
      var d = Math.hypot(mx - x, my - y);
      var rr = range + (m.r || m.def.r || 20) * 0.8;
      if (d > rr) continue;
      if (!U.inArc({ x: x, y: y }, { x: mx, y: my }, ang, arc)) continue;
      var dmg = pl.stats.atk * pow * pl.stats.skillMul;
      if (m.isBoss || m === world.boss) Combat.hitBoss(world, m, dmg, { color: opts.color, knock: 0 });
      else Combat.hitMonster(world, m, dmg, { color: opts.color, knock: (opts.knock || 0) + 70, ang: ang });
      hits++;
    }
    /* 필드 오브젝트는 없음 */
    return hits;
  };

  Combat.hitCircle = function (world, x, y, radius, pow, opts) {
    opts = opts || {};
    var pl = world.player, hits = 0;
    var list = world.monsters.slice();
    if (world.boss && !world.boss.dead) list.push(world.boss);
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.dead) continue;
      var d = Math.hypot(m.x - x, m.y - 10 - y);
      if (d > radius + (m.r || m.def.r || 20)) continue;
      var dmg = pl.stats.atk * pow * pl.stats.skillMul;
      if (m === world.boss) Combat.hitBoss(world, m, dmg, { color: opts.color });
      else Combat.hitMonster(world, m, dmg, { color: opts.color, knock: 90, ang: Math.atan2(m.y - y, m.x - x) });
      if (opts.slow && m.def) { m.slow = Math.max(m.slow, opts.slow); m.slowT = opts.slowDur || 3; }
      if (opts.poison && m.def) { m.poison = pl.stats.atk * opts.poison * 0.2; m.poisonT = 4; }
      if (opts.burn && m.def) { m.burn = pl.stats.atk * 0.15; m.burnT = 3; }
      hits++;
    }
    return hits;
  };

  Combat.hitLine = function (world, x, y, ang, len, width, pow, opts) {
    opts = opts || {};
    /* 선분-원 충돌 */
    var ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
    var pl = world.player, hits = 0;
    var list = world.monsters.slice();
    if (world.boss && !world.boss.dead) list.push(world.boss);
    for (var i = 0; i < list.length; i++) {
      var m = list[i]; if (m.dead) continue;
      var r = m.r || m.def.r || 20;
      var t = ((m.x - x) * (ex - x) + (m.y - y) * (ey - y)) / (len * len || 1);
      t = U.clamp(t, 0, 1);
      var px = x + (ex - x) * t, py = y + (ey - y) * t;
      var d = Math.hypot(m.x - px, m.y - 10 - py);
      if (d > width / 2 + r * 0.8) continue;
      var dmg = pl.stats.atk * pow * pl.stats.skillMul;
      if (m === world.boss) Combat.hitBoss(world, m, dmg, { color: opts.color });
      else Combat.hitMonster(world, m, dmg, { color: opts.color, knock: 60 });
      hits++;
    }
    return hits;
  };

  Combat.hitCone = function (world, x, y, ang, len, arc, pow, opts) {
    opts = opts || {};
    var pl = world.player, hits = 0;
    var list = world.monsters.slice();
    if (world.boss && !world.boss.dead) list.push(world.boss);
    for (var i = 0; i < list.length; i++) {
      var m = list[i]; if (m.dead) continue;
      var d = Math.hypot(m.x - x, m.y - 10 - y);
      if (d > len) continue;
      if (U.angDiff(Math.atan2(m.y - 10 - y, m.x - x), ang) > arc / 2) continue;
      var dmg = pl.stats.atk * pow * pl.stats.skillMul;
      if (m === world.boss) Combat.hitBoss(world, m, dmg, { color: opts.color });
      else Combat.hitMonster(world, m, dmg, { color: opts.color, knock: 40 });
      if (opts.slow && m.def) { m.slow = Math.max(m.slow, opts.slow); m.slowT = opts.slowDur || 3; }
      hits++;
    }
    return hits;
  };

  /* ════════════════════════════════════════════════════
     SKILLS
     ════════════════════════════════════════════════════ */
  var Skills = (C.Skills = {});

  Skills.cast = function (world, pl, sk) {
    var ang = pl.facing > 0 ? 0 : Math.PI;
    if (C.Game.input.aimActive) ang = Math.atan2(C.Game.input.aimY, C.Game.input.aimX);
    var col = sk.color || '#ffffff';
    var powBase = sk.pow || 1;
    var hits;

    C.Audio.play(sk.pow >= 4 ? 'bigskill' : 'skill');

    switch (sk.type) {
      case 'arc':
        hits = Combat.hitArc(world, pl.x, pl.y - 10, ang, sk.range || 130, sk.arc || 2.0, powBase, { color: col, knock: sk.knock || 90 });
        fxArc(world, pl, sk, ang, col);
        break;
      case 'nova':
        hits = Combat.hitCircle(world, pl.x, pl.y - 10, sk.radius || 160, powBase, { color: col, slow: sk.slow, slowDur: sk.slowDur, poison: sk.poison });
        if (sk.hits && sk.hits > 1) {
          for (var h = 1; h < sk.hits; h++) scheduleHit(world, h * 0.12, function () {
            Combat.hitCircle(world, pl.x, pl.y - 10, sk.radius || 160, powBase * 0.8, { color: col });
            FX.nova(pl.x, pl.y - 10, (sk.radius || 160) * 0.85, col, { shake: 2, parts: 10 });
          });
        }
        if (sk.buff) Player.addBuff(pl, sk.buff, sk.dur || 8);
        fxNova(world, pl, sk, col);
        break;
      case 'dash':
        var dx = Math.cos(ang), dy = Math.sin(ang);
        pl.dashDir = { x: dx, y: dy }; pl.dashT = 0.26; pl.iframe = 0.3;
        world.timers.push({ t: 0.02, fn: function () {
          Combat.hitLine(world, pl.x, pl.y - 10, ang, sk.dist || 300, (sk.radius || 50) * 2, powBase, { color: col });
          FX.ghost({ x: pl.x, y: pl.y, facing: pl.facing, clubAngle: pl.clubAngle, weapon: C.W.equipped(pl.data), level: C.W.equippedState(pl.data).lv, transcend: C.W.equippedState(pl.data).tr, scale: pl.scale }, col);
        } });
        FX.burst(pl.x, pl.y, col, 18, { ang: ang, spread: 0.6, smin: 80, smax: 340 });
        FX.shake(sk.shake || 8, 0.3);
        FX.stop(sk.hitstop || 0.05);
        break;
      case 'buff':
        Player.addBuff(pl, sk.buff || {}, sk.dur || 8);
        if (sk.heal) Player.heal(pl, pl.stats.hpMax * sk.heal);
        if (sk.slowBurst) {
          Combat.hitCircle(world, pl.x, pl.y, sk.slowBurst, 0.4, { color: col, slow: 0.5, slowDur: 3 });
          FX.nova(pl.x, pl.y, sk.slowBurst, col, { shake: 4 });
        }
        FX.ring(pl.x, pl.y - 10, 10, 70, col, { life: 0.5, width: 5 });
        FX.ring(pl.x, pl.y - 10, 10, 50, '#ffffff', { life: 0.35, width: 2 });
        FX.burst(pl.x, pl.y, col, 20, { smin: 30, smax: 140, up: 60, lmin: 0.4, lmax: 1.0 });
        FX.text(pl.x, pl.y - 60, sk.name, col, { size: 14, life: 0.8 });
        break;
      case 'projectile':
        var n = sk.count || 1;
        for (var i = 0; i < n; i++) {
          var a = ang + (n > 1 ? (i - (n - 1) / 2) * (sk.spread || 0.25) : 0);
          (function (a, i) {
            world.timers.push({ t: i * 0.06, fn: function () {
              C.Proj.spawn(world, {
                x: pl.x + Math.cos(a) * 20, y: pl.y - 16 + Math.sin(a) * 10, ang: a, speed: sk.speed || 520,
                dmg: pl.stats.atk * powBase * pl.stats.skillMul, r: sk.type === 'projectile' ? 10 : 8,
                color: col, from: 'player', kind: 'orb', explode: sk.radius ? sk.radius * 0.7 : 0, life: 1.4, pierce: 0, poison: sk.poison
              });
              FX.burst(pl.x, pl.y - 16, col, 6, { smin: 30, smax: 120 });
            } });
          })(a, i);
        }
        FX.flash(col, 0.06);
        FX.shake(sk.shake || 4, 0.25);
        break;
      case 'meteor':
        var pts = [];
        for (var k = 0; k < (sk.count || 1); k++) {
          var tx, ty;
          if (world.boss && !world.boss.dead) {
            tx = world.boss.x + U.rand(-120, 120); ty = world.boss.y + U.rand(-80, 80);
          } else {
            var target = nearestMonster(world, pl.x, pl.y, 460);
            tx = (target ? target.x : pl.x + Math.cos(ang) * (sk.dist || 160)) + U.rand(-90, 90);
            ty = (target ? target.y : pl.y) + U.rand(-70, 70);
          }
          pts.push({ x: U.clamp(tx, 40, world.w - 40), y: U.clamp(ty, 40, world.h - 40) });
        }
        pts.forEach(function (pt, idx) {
          var delay = 0.45 + idx * 0.09;
          FX.meteor(pt.x, pt.y, sk.radius || 100, col, delay);
          scheduleHit(world, delay, function () {
            Combat.hitCircle(world, pt.x, pt.y, sk.radius || 100, powBase, { color: col, slow: sk.slow, slowDur: sk.slowDur });
            FX.impact(pt.x, pt.y, sk.radius || 100, col, { shake: 6, parts: 14 });
            if (sk.burn) Combat.hitCircle(world, pt.x, pt.y, (sk.radius || 100) * 0.7, 0.2, { color: '#ff8a3d', burn: true });
          });
        });
        FX.shake(sk.shake || 8, 0.3);
        break;
      case 'beam':
        hits = Combat.hitLine(world, pl.x, pl.y - 10, ang, sk.range || 420, sk.width || 90, powBase, { color: col });
        if (sk.cross) {
          Combat.hitLine(world, pl.x, pl.y - 10, ang + Math.PI / 2, sk.range || 420, sk.width || 90, powBase * 0.7, { color: col });
          Combat.hitLine(world, pl.x, pl.y - 10, ang - Math.PI / 2, sk.range || 420, sk.width || 90, powBase * 0.7, { color: col });
          FX.beam(pl.x, pl.y - 10, ang + Math.PI / 2, sk.range || 420, sk.width || 90, col, { life: 0.3, shake: 6 });
          FX.beam(pl.x, pl.y - 10, ang - Math.PI / 2, sk.range || 420, sk.width || 90, col, { life: 0.3 });
        }
        fxBeam(world, pl, sk, ang, col);
        break;
      case 'multi':
        fxMulti(world, pl, sk, ang, col);
        var totalHits = sk.hits || 5;
        for (var mh = 0; mh < totalHits; mh++) {
          (function (mh) {
            scheduleHit(world, mh * ((sk.dur || 0.8) / totalHits), function () {
              var a2 = ang + Math.sin(mh * 2.4) * 0.6;
              Combat.hitArc(world, pl.x, pl.y - 10, a2, sk.range || 110, sk.arc || 2.2, powBase, { color: col });
              FX.slash(pl.x, pl.y - 10, a2, (sk.range || 110) * 0.95, sk.arc || 2.2, col, { width: 10, parts: 5 });
              if (mh % 2 === 0) { FX.shake(2, 0.1); }
            });
          })(mh);
        }
        FX.stop(0.03);
        break;
      case 'blink':
        var tgt = nearestMonster(world, pl.x, pl.y, sk.range || 300);
        if (tgt) {
          FX.warp(pl.x, pl.y, col);
          pl.x = tgt.x - Math.sign(tgt.x - pl.x || 1) * 30;
          pl.y = tgt.y + 20;
          pl.facing = tgt.x > pl.x ? 1 : -1;
          FX.warp(pl.x, pl.y, col);
          var blinkDmg = pl.stats.atk * powBase * pl.stats.skillMul;
          if (tgt.isBoss || tgt === world.boss) Combat.hitBoss(world, tgt, blinkDmg, { color: col, crit: true, knock: 0 });
          else Combat.hitMonster(world, tgt, blinkDmg, { color: col, crit: true, knock: 120 });
          FX.slash(pl.x, pl.y - 10, pl.facing > 0 ? 0 : Math.PI, 90, 2.2, col, { width: 18, shake: 8 });
          FX.flash(col, 0.12); FX.stop(0.06);
        } else {
          FX.burst(pl.x, pl.y, col, 10);
        }
        break;
      case 'field':
        var fx = pl.x + Math.cos(ang) * 40, fy = pl.y + Math.sin(ang) * 40;
        var f = { x: fx, y: fy, r: sk.radius || 180, color: col, life: sk.dur || 4, max: sk.dur || 4, pow: powBase, owner: 'player', tick: 0, slow: sk.slow, heal: sk.heal };
        world.fields.push(f);
        FX.field(fx, fy, f.r, col, f.life);
        FX.ring(fx, fy, 10, f.r, col, { life: 0.5, width: 5 });
        if (sk.buff) Player.addBuff(pl, sk.buff, sk.dur || 6);
        if (sk.heal) Player.heal(pl, pl.stats.hpMax * sk.heal);
        FX.shake(sk.shake || 3, 0.25);
        break;
      case 'heal':
        Player.heal(pl, pl.stats.hpMax * (sk.heal || 0.3));
        FX.ring(pl.x, pl.y - 10, 10, 90, col, { life: 0.5, width: 6 });
        FX.burst(pl.x, pl.y, col, 20, { smin: 30, smax: 120, up: 80 });
        break;
    }
    if (sk.shake) FX.shake(sk.shake, 0.28);
    if (sk.hitstop) FX.stop(sk.hitstop);
    FX.text(pl.x, pl.y - 74, sk.name, col, { size: sk.pow >= 4 ? 17 : 13, life: 0.75, vy: -34 });
    /* 상태이상 부여 (무기) */
    if (world.player.stats.burn && (sk.type === 'arc' || sk.type === 'nova')) {
      world.monsters.forEach(function (m) { if (!m.dead && U.dist(m, pl) < 200) { m.burn = pl.stats.atk * 0.12; m.burnT = 3; } });
    }
  };

  function scheduleHit(world, delay, fn) { world.timers.push({ t: delay, fn: fn }); }

  function nearestMonster(world, x, y, range) {
    var best = null, bd = range;
    world.monsters.forEach(function (m) { if (m.dead) return; var d = U.dist(m, { x: x, y: y }); if (d < bd) { bd = d; best = m; } });
    if (world.boss && !world.boss.dead && U.dist(world.boss, { x: x, y: y }) < bd) best = world.boss;
    return best;
  }
  C.nearestMonster = nearestMonster;

  /* ── 스킬별 연출 ── */
  function fxArc(world, pl, sk, ang, col) {
    var fx = sk.fx;
    var range = sk.range || 130;
    if (fx === 'holy') {
      FX.pillar(pl.x + Math.cos(ang) * range * 0.45, pl.y - 10, 70, 340, col, { life: 0.4 });
      FX.slash(pl.x, pl.y - 10, ang, range, sk.arc || 2.2, col, { width: 26, shake: 10 });
      FX.burst(pl.x, pl.y - 10, ['#ffffff', col], 24, { ang: ang, spread: 1.0, smin: 100, smax: 380 });
    } else if (fx === 'frost') {
      FX.cone(pl.x, pl.y - 10, ang, sk.arc || 1.1, range, col, { life: 0.5, parts: 26 });
      FX.slash(pl.x, pl.y - 10, ang, range, sk.arc || 1.1, '#ffffff', { width: 14 });
      for (var i = 0; i < 12; i++) {
        FX.particle({ x: pl.x + Math.cos(ang) * U.rand(40, range), y: pl.y - 10 + U.rand(-60, 60), vx: U.rand(-30, 30), vy: U.rand(-50, 10), life: U.rand(0.4, 0.9), size: U.rand(2, 5), color: '#c9f4ff', drag: 0.94 });
      }
      FX.shake(8); FX.stop(0.05);
    } else if (fx === 'fist') {
      var fx2 = pl.x + Math.cos(ang) * 90, fy2 = pl.y - 10 + Math.sin(ang) * 40;
      FX.fist(fx2, fy2, ang, 1.5, col);
      FX.cone(pl.x, pl.y - 10, ang, sk.arc || 2.2, range * 1.2, col, { life: 0.4 });
      FX.flash('#ffffff', 0.5);
    } else {
      FX.slash(pl.x, pl.y - 10, ang, range, sk.arc || 2.0, col, { width: 22, shake: sk.shake || 6, parts: 16 });
      if (sk.pow >= 3) {
        FX.ring(pl.x + Math.cos(ang) * range * 0.55, pl.y - 10 + Math.sin(ang) * range * 0.55, 6, 60, col, { life: 0.3, width: 4 });
        FX.burst(pl.x + Math.cos(ang) * range * 0.6, pl.y - 10, col, 8, { smin: 40, smax: 180 });
      }
    }
  }

  function fxNova(world, pl, sk, col) {
    FX.nova(pl.x, pl.y - 10, sk.radius || 160, col, { shake: sk.shake || 6, parts: 26, stop: sk.hitstop });
    if (sk.fx === 'whirl') {
      for (var i = 0; i < 3; i++) FX.ring(pl.x, pl.y - 10, 20, (sk.radius || 160) * (0.6 + i * 0.2), col, { life: 0.4 + i * 0.05, width: 3 });
      FX.slash(pl.x, pl.y - 10, 0, (sk.radius || 160) * 0.9, Math.PI * 2, '#ffffff', { width: 8, life: 0.25 });
    } else if (sk.fx === 'spark') {
      for (var s = 0; s < 18; s++) {
        var a = s / 18 * Math.PI * 2;
        FX.particle({ x: pl.x, y: pl.y - 10, vx: Math.cos(a) * U.rand(220, 480), vy: Math.sin(a) * U.rand(220, 480), life: 0.6, size: U.rand(2, 5), color: s % 2 ? '#ffd166' : '#ff8a3d', drag: 0.9 });
      }
    } else if (sk.fx === 'roar') {
      FX.ring(pl.x, pl.y - 10, 20, (sk.radius || 200) * 1.2, '#ffffff', { life: 0.5, width: 8 });
      FX.cone(pl.x, pl.y - 10, pl.facing > 0 ? 0 : Math.PI, 2.4, (sk.radius || 200) * 1.1, col, { life: 0.5, parts: 30 });
      FX.shake((sk.shake || 10) + 4, 0.4);
    } else if (sk.fx === 'divine') {
      FX.pillar(pl.x, pl.y - 10, 150, 520, col, { life: 0.6 });
      FX.ring(pl.x, pl.y - 10, 30, (sk.radius || 230) * 1.15, '#ffffff', { life: 0.5, width: 10 });
      FX.flash('#ffffff', 0.3);
    }
  }

  function fxBeam(world, pl, sk, ang, col) {
    var len = sk.range || 420, w = sk.width || 90;
    FX.beam(pl.x, pl.y - 10, ang, len, w, col, { life: 0.45, shake: sk.shake || 10 });
    FX.pillar(pl.x + Math.cos(ang) * len * 0.5, pl.y - 10 + Math.sin(ang) * len * 0.5, w * 1.4, 420, col, { life: 0.45 });
    FX.burst(pl.x + Math.cos(ang) * len * 0.8, pl.y - 10 + Math.sin(ang) * len * 0.8, col, 24, { smin: 80, smax: 380 });
    if (sk.fx === 'judgement') {
      FX.pillar(pl.x + Math.cos(ang) * len * 0.85, pl.y - 10, 130, 700, '#ffffff', { life: 0.5 });
      FX.flash('#fff6cf', 0.25);
    }
  }

  function fxMulti(world, pl, sk, ang, col) {
    var n = sk.hits || 5;
    for (var i = 0; i < n; i++) {
      (function (i) {
        scheduleHit(world, i * ((sk.dur || 0.8) / n) + 0.01, function () {
          var a = ang + Math.sin(i * 1.7) * 0.9;
          FX.slash(pl.x, pl.y - 10, a, (sk.range || 110) * U.rand(0.8, 1.1), sk.arc || 2.4, i % 2 ? col : '#ffffff', { width: 8 + (i % 3) * 3, life: 0.18, parts: 4 });
          if (i % 3 === 0) FX.burst(pl.x, pl.y - 10, col, 6, { smin: 40, smax: 160 });
        });
      })(i);
    }
    FX.ring(pl.x, pl.y - 10, 10, 120, col, { life: 0.4, width: 3 });
    if (sk.fx === 'flurry') FX.flash(col, 0.1);
  }

  /* ════════════════════════════════════════════════════
     BOSS
     ════════════════════════════════════════════════════ */
  var Boss = (C.Boss = {});

  Boss.spawn = function (world, bdef, x, y, hpMul) {
    var b = {
      def: bdef, x: x, y: y, hp: bdef.hp * (hpMul || 1), maxHp: bdef.hp * (hpMul || 1),
      r: bdef.r, t: 0, state: 'idle', timer: 1.2, pat: null, patIdx: 0,
      target: { x: x, y: y }, phase: 1, hitFlash: 0, shield: 0, invuln: 0, stun: 0, vuln: 0,
      enraged: false, dead: false, cds: {}, telegraph: 0, meteors: [], orbs: [], flags: {},
      facing: -1, atkTimer: 0, say: null, sayT: 0
    };
    world.boss = b;
    world.bossMaxHp = b.maxHp;
    if (bdef.gimmick && bdef.gimmick.shellCycle) b.shellTimer = 12;
    if (bdef.gimmick && bdef.gimmick.lavaFloor) b.lavaTimer = 5;
    return b;
  };

  Boss.update = function (world, b, dt) {
    if (b.dead) return;
    b.t += dt;
    b.hitFlash = Math.max(0, b.hitFlash - dt);
    b.invuln = Math.max(0, b.invuln - dt);
    b.stun = Math.max(0, b.stun - dt);
    b.vuln = Math.max(0, b.vuln - dt);
    b.sayT = Math.max(0, b.sayT - dt);
    var pl = world.player;
    var g = b.def.gimmick || {};
    var dx = pl.x - b.x, dy = pl.y - b.y, dist = Math.hypot(dx, dy) || 1;
    b.facing = dx > 0 ? 1 : -1;
    if (b.hp / b.maxHp < 0.5 && b.phase === 1) {
      b.phase = 2; b.invuln = 1.2; b.enraged = true;
      FX.nova(b.x, b.y, 280, '#ff5d6c', { shake: 16, parts: 30 });
      FX.text(b.x, b.y - b.r * 2, '2단계!', '#ff8a95', { size: 24, life: 1.4 });
      C.Audio.play('boss');
      toastBoss(b, '분노의 2단계!');
      if (g.orbs && !b.orbsSpawned) { b.orbsSpawned = true; Boss.spawnOrbs(world, b, 3); }
    }
    if (g.rewindAt && !b.rewound && b.hp / b.maxHp <= g.rewindAt) {
      b.rewound = true;
      b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.1);
      world.fields.push({ x: b.x, y: b.y, r: 300, color: '#c3aaff', life: 4, max: 4, pow: 0, owner: 'boss', tick: 0, slow: 0.35 });
      FX.field(b.x, b.y, 300, '#c3aaff', 4);
      FX.text(b.x, b.y - b.r * 2, '시간이 되감긴다!', '#c3aaff', { size: 20, life: 1.6 });
      b.invuln = 1.0;
    }
    if (g.splitAt) {
      for (var si = 0; si < g.splitAt.length; si++) {
        var th = g.splitAt[si];
        if (!b.flags['split' + si] && b.hp / b.maxHp <= th) {
          b.flags['split' + si] = true;
          for (var s = 0; s < 3; s++) Mon.spawn(world, 'slime_small', b.x + U.rand(-90, 90), b.y + U.rand(-60, 60), { bossAdd: true, summon: true });
          FX.nova(b.x, b.y, 180, '#7dff9b', { shake: 8 });
          FX.text(b.x, b.y - b.r * 2, '몸이 분열했다!', '#7dff9b', { size: 17, life: 1.3 });
        }
      }
    }
    /* 기믹 */
    if (g.shellCycle) {
      b.shellTimer -= dt;
      if (b.shellTimer <= 0) {
        b.shell = !b.shell;
        b.shellTimer = b.shell ? 3.2 : 5.0;
        if (b.shell) { b.invuln = 99; FX.ring(b.x, b.y, 20, b.r * 1.6, '#ffb03d', { life: 0.5, width: 8 }); toastBoss(b, '등껍질에 숨었다!'); }
        else { b.invuln = 0; b.vuln = 2.5; FX.text(b.x, b.y - b.r * 2, '머리 노출!', '#7dffb0', { size: 18, life: 1.2 }); toastBoss(b, '지금 공격하라!'); }
      }
    }
    if (g.lavaFloor) {
      b.lavaTimer -= dt;
      if (b.lavaTimer <= 0) {
        b.lavaTimer = 6;
        for (var lf = 0; lf < 3; lf++) {
          var lx = U.rand(100, world.w - 100), ly = U.rand(100, world.h - 100);
          world.fields.push({ x: lx, y: ly, r: 95, color: '#ff5a2d', life: 6, max: 6, pow: 0.4, owner: 'boss', tick: 0 });
          FX.field(lx, ly, 95, '#ff5a2d', 6);
        }
      }
    }
    if (g.eatMinion) {
      b.eatTimer = (b.eatTimer == null ? 9 : b.eatTimer) - dt;
      if (b.eatTimer <= 0) {
        b.eatTimer = 10;
        var mins = world.monsters.filter(function (m) { return !m.dead && m.bossAdd; });
        if (mins.length) {
          var mm = mins[0]; mm.dead = true;
          b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.06);
          FX.warp(mm.x, mm.y, b.def.color);
          FX.text(b.x, b.y - b.r * 2, '부하를 먹고 회복!', '#7dffb0', { size: 16, life: 1.2 });
          toastBoss(b, '냠냠!');
        }
      }
    }
    if (g.overheat && b.pat && b.patCount >= g.overheat && b.stun <= 0 && !b.overheated) {
      b.overheated = true;
      b.stun = g.overheatStun || 2.2;
      b.vuln = b.stun;
      FX.text(b.x, b.y - b.r * 2, '과열! 기절!', '#ffb03d', { size: 20, life: 1.6 });
      toastBoss(b, '과열로 기절했다!');
    }
    if (b.stun > 0) {
      b.state = 'stun';
      return;
    }

    if (b.state === 'idle') {
      b.timer -= dt;
      /* 접근 */
      var moveSpd = (b.def.atk * 0.7 + 40) * (b.enraged ? 1.35 : 1);
      if (dist > b.r * 1.6) {
        b.x += dx / dist * moveSpd * dt; b.y += dy / dist * moveSpd * dt;
      }
      if (b.timer <= 0) Boss.choosePattern(world, b);
    } else if (b.state === 'windup') {
      b.timer -= dt;
      b.telegraph = 1 - b.timer / b.pat.windup;
      if (b.pat.type === 'charge' && b.pat.targeting !== false) {
        /* 돌진은 시작 시점 방향 고정 */
      }
      if (b.timer <= 0) Boss.fire(world, b);
    } else if (b.state === 'active') {
      b.timer -= dt;
      if (b.pat.type === 'charge') {
        b.x += b.chargeVX * dt; b.y += b.chargeVY * dt;
        b.x = U.clamp(b.x, b.r, world.w - b.r); b.y = U.clamp(b.y, b.r, world.h - b.r);
        if (world.kind === 'boss') {
          var bcx = world.w / 2, bcy = world.h / 2, bdx = b.x - bcx, bdy = b.y - bcy, bd = Math.hypot(bdx, bdy);
          var blim = world.arenaR - b.r;
          if (bd > blim) { b.x = bcx + bdx / bd * blim; b.y = bcy + bdy / bd * blim; }
        }
        if (Math.random() < 0.5) FX.burst(b.x, b.y, b.def.color, 2, { smin: 20, smax: 80 });
        if (Math.hypot(pl.x - b.x, pl.y - b.y) < b.r + pl.r + 14) Combat.damagePlayer(world, b.pat.dmg, {});
      }
      if (b.timer <= 0) {
        b.state = 'recover'; b.timer = 0.55; b.patCount = (b.patCount || 0) + 1;
        if (b.pat.stun) { b.stun = b.pat.stun; b.vuln = b.pat.stun; b.overheated = false; FX.text(b.x, b.y - b.r * 2, '휘청!', '#ffe9a3', { size: 18 }); }
      }
    } else if (b.state === 'recover') {
      b.timer -= dt;
      if (b.timer <= 0) { b.state = 'idle'; b.timer = 0.7 / (b.enraged ? 1.5 : 1) + Math.random() * 0.6; }
    }

    /* 필드 오브젝트 */
    bossOrbs(world, b, dt);
    /* 접촉 피해 */
    if (dist < b.r * 0.9 + pl.r && b.state === 'idle') {
      b.atkTimer -= dt;
      if (b.atkTimer <= 0) { b.atkTimer = 1.4; Combat.damagePlayer(world, b.def.atk * 0.5, {}); }
    }
  };

  function toastBoss(b, msg) { b.say = msg; b.sayT = 2.2; }

  Boss.choosePattern = function (world, b) {
    var pl = world.player;
    var avail = b.def.patterns.filter(function (p) {
      if (p.phase && p.phase > b.phase) return false;
      return true;
    });
    /* 거리 기반 가중치 */
    var dist = U.dist(pl, b);
    var weights = avail.map(function (p) {
      var w = 1;
      if (p.type === 'projectiles' || p.type === 'beam') w += dist > 260 ? 1.2 : 0;
      if (p.type === 'charge' || p.type === 'line' || p.type === 'cone') w += dist > 180 ? 0.8 : 0.2;
      if (p.type === 'circle' || p.type === 'nova') w += dist < 260 ? 1 : 0;
      if (p.type === 'summon' || p.type === 'shield') w *= 0.55;
      return w;
    });
    var total = weights.reduce(function (a, c) { return a + c; }, 0);
    var r = Math.random() * total, pick = avail[0];
    for (var i = 0; i < avail.length; i++) { r -= weights[i]; if (r <= 0) { pick = avail[i]; break; } }
    b.pat = pick;
    b.pat.t = 0;
    b.state = 'windup';
    b.timer = pick.windup || 0.8;
    b.telegraph = 0;
    b.aimAng = Math.atan2(pl.y - b.y, pl.x - b.x);
    b.target = { x: pl.x, y: pl.y };
    if (pick.type === 'meteor') {
      b.meteorPts = [];
      for (var k = 0; k < (pick.count || 3); k++) {
        b.meteorPts.push({ x: U.clamp(pl.x + U.rand(-190, 190), 50, world.w - 50), y: U.clamp(pl.y + U.rand(-150, 150), 50, world.h - 50) });
      }
    }
    b.say = pick.name;
    b.sayT = Math.max(0.9, b.timer + 0.2);
  };

  Boss.fire = function (world, b) {
    var p = b.pat, pl = world.player;
    var col = p.color || b.def.color;
    b.state = 'active'; b.timer = p.active || 0.3;
    C.Audio.play(p.type === 'nova' || p.type === 'beam' ? 'bigskill' : 'skill');
    switch (p.type) {
      case 'circle':
        FX.impact(b.target.x, b.target.y, p.radius, col, { shake: 12, parts: 20 });
        if (U.dist(pl, b.target) < p.radius + pl.r) Combat.damagePlayer(world, p.dmg, {});
        b.state = 'recover'; b.timer = 0.6; b.patCount = (b.patCount || 0) + 1;
        break;
      case 'line':
        FX.beam(b.x, b.y, b.aimAng, p.length, p.width, col, { life: 0.3, shake: 10 });
        FX.burst(b.x + Math.cos(b.aimAng) * p.length * 0.7, b.y + Math.sin(b.aimAng) * p.length * 0.7, col, 18, { smin: 60, smax: 260 });
        if (segDist(pl, b.x, b.y, b.x + Math.cos(b.aimAng) * p.length, b.y + Math.sin(b.aimAng) * p.length) < p.width / 2 + pl.r) Combat.damagePlayer(world, p.dmg, {});
        b.state = 'recover'; b.timer = 0.6; b.patCount = (b.patCount || 0) + 1;
        break;
      case 'cone':
        FX.cone(b.x, b.y, b.aimAng, p.arc, p.length, col, { life: 0.5, parts: 30 });
        if (U.dist(pl, b) < p.length && U.angDiff(Math.atan2(pl.y - b.y, pl.x - b.x), b.aimAng) < p.arc / 2) Combat.damagePlayer(world, p.dmg, {});
        FX.shake(12);
        b.state = 'recover'; b.timer = 0.6; b.patCount = (b.patCount || 0) + 1;
        break;
      case 'beam':
        if (p.cross) {
          for (var ci = 0; ci < 4; ci++) {
            var ca = b.aimAng + ci * Math.PI / 2;
            FX.beam(b.x, b.y, ca, p.length, p.width, col, { life: 0.4 });
            if (segDist(pl, b.x, b.y, b.x + Math.cos(ca) * p.length, b.y + Math.sin(ca) * p.length) < p.width / 2 + pl.r) Combat.damagePlayer(world, p.dmg, {});
          }
        } else {
          FX.beam(b.x, b.y, b.aimAng, p.length, p.width, col, { life: 0.4, shake: 12 });
          if (segDist(pl, b.x, b.y, b.x + Math.cos(b.aimAng) * p.length, b.y + Math.sin(b.aimAng) * p.length) < p.width / 2 + pl.r) Combat.damagePlayer(world, p.dmg, {});
        }
        b.state = 'recover'; b.timer = 0.6; b.patCount = (b.patCount || 0) + 1;
        break;
      case 'projectiles':
        for (var i = 0; i < p.count; i++) {
          var a = (i / p.count) * Math.PI * 2 + (p.spin ? b.t : 0);
          if (b.phase === 2) a += b.t;
          C.Proj.spawn(world, {
            x: b.x, y: b.y - b.r * 0.3, ang: a, speed: p.speed, dmg: p.dmg, r: p.prad || 10,
            color: col, from: 'enemy', kind: 'orb', life: 3
          });
        }
        FX.ring(b.x, b.y, b.r * 0.5, b.r * 1.3, col, { life: 0.3, width: 4 });
        b.state = 'recover'; b.timer = 0.5; b.patCount = (b.patCount || 0) + 1;
        break;
      case 'meteor':
        (b.meteorPts || []).forEach(function (pt, idx) {
          FX.meteor(pt.x, pt.y, p.radius, col, 0.5 + idx * 0.08);
          world.timers.push({ t: 0.5 + idx * 0.08, fn: function () {
            FX.impact(pt.x, pt.y, p.radius, col, { shake: 7 });
            if (U.dist(pl, pt) < p.radius + pl.r) Combat.damagePlayer(world, p.dmg, {});
            if (p.coin) Loot.drop(world, pt.x, pt.y, 'gold', null, U.randInt(30, 120));
          } });
        });
        b.state = 'recover'; b.timer = 0.7; b.patCount = (b.patCount || 0) + 1;
        break;
      case 'nova':
        FX.nova(b.x, b.y, p.radius, col, { shake: 14, parts: 30 });
        if (U.dist(pl, b) < p.radius + pl.r) Combat.damagePlayer(world, p.dmg, {});
        if (p.heal) { b.hp = Math.min(b.maxHp, b.hp + b.maxHp * p.heal); FX.text(b.x, b.y - b.r * 2, '체력 회복', '#7dffb0', { size: 14 }); }
        b.state = 'recover'; b.timer = 0.7; b.patCount = (b.patCount || 0) + 1;
        break;
      case 'summon':
        for (var s = 0; s < p.count; s++) {
          var mon = D.MONSTERS[p.mon] ? p.mon : 'slime';
          Mon.spawn(world, mon, b.x + U.rand(-140, 140), b.y + U.rand(-100, 100), { bossAdd: true, summon: true });
          FX.warp(b.x + U.rand(-140, 140), b.y + U.rand(-100, 100), col);
        }
        b.state = 'recover'; b.timer = 0.6; b.patCount = (b.patCount || 0) + 1;
        break;
      case 'shield':
        b.shield = p.shieldHp || b.maxHp * 0.15;
        b.say = '방패 전개!'; b.sayT = 1.6;
        FX.ring(b.x, b.y, 10, b.r * 2, '#8fe8ff', { life: 0.5, width: 8 });
        FX.text(b.x, b.y - b.r * 2, '방패!', '#8fe8ff', { size: 16 });
        b.state = 'recover'; b.timer = 0.6; b.patCount = (b.patCount || 0) + 1;
        break;
      case 'field':
        world.fields.push({ x: b.target.x, y: b.target.y, r: p.radius, color: col, life: p.dur || 4, max: p.dur || 4, pow: p.dmg / 100, owner: 'boss', tick: 0, slow: p.slow });
        FX.field(b.target.x, b.target.y, p.radius, col, p.dur || 4);
        b.state = 'recover'; b.timer = 0.6; b.patCount = (b.patCount || 0) + 1;
        break;
      case 'charge':
        var sp = 620 + (b.enraged ? 160 : 0);
        b.chargeVX = Math.cos(b.aimAng) * sp; b.chargeVY = Math.sin(b.aimAng) * sp;
        FX.ring(b.x, b.y, 10, b.r * 1.4, col, { life: 0.3, width: 5 });
        b.timer = p.active || 0.4;
        b.state = 'active';
        break;
    }
  };

  Boss.spawnOrbs = function (world, b, n) {
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2;
      var ox = b.x + Math.cos(a) * 280, oy = b.y + Math.sin(a) * 200;
      var orb = { x: ox, y: oy, hp: b.maxHp * 0.05, maxHp: b.maxHp * 0.05, r: 26, t: 0, dead: false, color: '#c3aaff' };
      world.orbs.push(orb);
      FX.warp(ox, oy, '#c3aaff');
    }
    if (!b.orbsActive) { b.orbsActive = true; b.invuln = 999; b.say = '기억의 구슬을 부숴라!'; b.sayT = 3; }
  };

  function bossOrbs(world, b, dt) {
    if (!b.orbsActive) return;
    var alive = 0;
    world.orbs.forEach(function (o) {
      if (o.dead) return;
      o.t += dt; alive++;
      if (Math.random() < 0.05) FX.particle({ x: o.x, y: o.y, vx: U.rand(-20, 20), vy: U.rand(-30, 0), life: 0.5, size: 2.5, color: o.color });
      var d = U.dist(o, world.player);
      if (d < 26 + world.player.r) {
        o.hp -= C.Stats.compute(world.pdata).atk * 0.9 * dt;
        if (o.hp <= 0) {
          o.dead = true; FX.impact(o.x, o.y, 90, o.color, { shake: 8 });
          C.Audio.play('great');
        }
      }
      if (alive > 0) b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.004 * dt);
    });
    if (alive === 0) {
      b.orbsActive = false; b.invuln = 0; b.vuln = 3.5; b.stun = 2.2;
      FX.text(b.x, b.y - b.r * 2, '구슬 파괴! 무방비!', '#8fe8ff', { size: 20, life: 2 });
      toastBoss(b, '기억이 부서졌다!');
      world.orbs.length = 0;
    }
  }

  Boss.drawTelegraph = function (ctx, b, world, t) {
    if (!b.pat || (b.state !== 'windup' && b.state !== 'active')) return;
    var p = b.pat, k = b.state === 'windup' ? U.clamp(b.telegraph, 0, 1) : 1;
    var col = p.color || b.def.color;
    ctx.save();
    ctx.globalAlpha = 0.12 + k * 0.16;
    ctx.fillStyle = '#ff2d4d';
    ctx.strokeStyle = '#ff5d6c';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -t * 30;
    if (p.type === 'circle') {
      var tx = b.target.x, ty = b.target.y;
      ctx.beginPath(); ctx.arc(tx, ty, p.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 0.5 * k; ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(tx, ty, p.radius * k, 0, Math.PI * 2); ctx.globalAlpha = 0.12 + k * 0.2; ctx.fill();
      /* 내부 표시 */
    } else if (p.type === 'line' || p.type === 'beam') {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.aimAng);
      ctx.fillRect(0, -p.width / 2, p.length, p.width);
      ctx.strokeRect(0, -p.width / 2, p.length, p.width);
      ctx.globalAlpha = 0.25 * k; ctx.fillStyle = '#fff';
      ctx.fillRect(0, -p.width / 2, p.length * k, p.width);
      if (p.cross) {
        ctx.rotate(Math.PI / 2);
        ctx.globalAlpha = 0.1 + k * 0.15; ctx.fillStyle = '#ff2d4d';
        ctx.fillRect(0, -p.width / 2, p.length, p.width);
        ctx.strokeRect(0, -p.width / 2, p.length, p.width);
      }
      ctx.restore();
    } else if (p.type === 'cone') {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.aimAng);
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.arc(0, 0, p.length, -p.arc / 2, p.arc / 2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 0.2 * k; ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, p.length * k, -p.arc / 2, p.arc / 2); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (p.type === 'meteor') {
      (b.meteorPts || []).forEach(function (pt, i) {
        var kk = U.clamp(k * 1.2 - i * 0.06, 0, 1);
        ctx.globalAlpha = 0.12 + kk * 0.2; ctx.fillStyle = '#ff2d4d';
        ctx.beginPath(); ctx.arc(pt.x, pt.y, p.radius, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.7; ctx.strokeStyle = '#ff5d6c'; ctx.stroke();
      });
    } else if (p.type === 'nova') {
      ctx.beginPath(); ctx.arc(b.x, b.y, p.radius * k, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(b.x, b.y, p.radius, 0, Math.PI * 2); ctx.stroke();
    } else if (p.type === 'charge') {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.aimAng);
      ctx.fillRect(0, -p.width / 2, p.length, p.width);
      ctx.globalAlpha = 0.35; ctx.strokeStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.length, 0); ctx.stroke();
      ctx.restore();
    } else if (p.type === 'field') {
      var fx = b.target.x, fy = b.target.y;
      ctx.beginPath(); ctx.arc(fx, fy, p.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  };

  Boss.kill = function (world, b) {
    if (b.dead) return;
    b.dead = true;
    world.bossDead = true;
    var p = world.pdata;
    FX.nova(b.x, b.y, b.r * 3, b.def.color, { shake: 22, parts: 60 });
    FX.flash('#ffffff', 0.5);
    FX.impact(b.x, b.y, b.r * 2, '#ffffff', { shake: 18 });
    C.Audio.play('victory');
    var exp = b.def.exp * world.player.stats.expMul;
    C.Prog.addExp(p, Math.round(exp));
    p.gold += b.def.gold;
    p.stones += b.def.stones;
    (b.def.drops || []).forEach(function (d) {
      if (Math.random() < d.c) C.Prog.giveItem(p, d.id, d.n || 1);
    });
    /* 보스 전용 무기 */
    var got = [];
    (b.def.weapons || []).forEach(function (wid) {
      if (Math.random() < 0.6 || b.firstClear) {
        if (C.W.grant(p, wid)) got.push(wid);
      }
    });
    if (!got.length) {
      var saleable = (b.def.weapons || []).filter(function (wid) { return C.W.owned(p, wid); });
      if (saleable.length) { p.gold += 5000; }
    }
    /* 진행 기록 */
    p.bosses = p.bosses || {};
    var rec = p.bosses[b.def.id] || { clears: 0, best: 0, noHit: false };
    rec.clears++;
    var clearTime = world.time;
    if (!rec.best || clearTime < rec.best) rec.best = clearTime;
    if (world.damageTaken === 0) rec.noHit = true;
    p.bosses[b.def.id] = rec;
    if (world.damageTaken === 0) p.noHitClears = (p.noHitClears || 0) + 1;
    if (clearTime <= 30) p.speedClears = (p.speedClears || 0) + 1;
    if (C.W.equippedState(p).broken) p.brokenBossClears = (p.brokenBossClears || 0) + 1;
    if (C.Guild) C.Guild.onBoss(p);
    if (C.Jobs) C.Jobs.check(p);
    world.rewards = { exp: Math.round(exp), gold: b.def.gold, stones: b.def.stones, weapons: got, time: clearTime };
    if (C.Game.onBossKill) C.Game.onBossKill(b);
  };

  Boss.draw = function (ctx, b, t) {
    Art.drawBoss(ctx, b, t);
    if (b.say && b.sayT > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, b.sayT);
      ctx.font = '800 13px "Pretendard","Malgun Gothic",sans-serif';
      ctx.textAlign = 'center';
      var w = ctx.measureText(b.say).width + 24;
      ctx.fillStyle = 'rgba(8,10,18,.8)';
      ctx.beginPath(); ctx.arc(b.x, b.y - b.r * 2.6, w / 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = b.def.color;
      ctx.fillText(b.say, b.x, b.y - b.r * 2.55);
      ctx.restore();
    }
  };

  function segDist(p, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    var t = U.clamp(((p.x - x1) * dx + (p.y - y1) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(p.x - (x1 + dx * t), p.y - (y1 + dy * t));
  }
})();
