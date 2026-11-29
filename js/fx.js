/* fx.js — 화려한 2D 이펙트 엔진 (파티클 · 슬래시 · 충격파 · 빔 · 유성 · 번개) */
(function () {
  'use strict';
  var C = window.C, U = C.U;

  var FX = (C.FX = {
    list: [],
    parts: [],
    texts: [],
    shakeMag: 0, shakeT: 0, shakeDur: 0.3,
    stopT: 0,
    flashA: 0, flashColor: '#ffffff',
    time: 0,

    reset: function () {
      this.list.length = 0; this.parts.length = 0; this.texts.length = 0;
      this.shakeMag = 0; this.shakeT = 0; this.stopT = 0; this.flashA = 0;
    },
    shake: function (m, d) {
      if (!C.Settings.data.shake) return;
      this.shakeMag = Math.max(this.shakeMag, m);
      this.shakeT = Math.max(this.shakeT, d || 0.3);
      this.shakeDur = Math.max(this.shakeDur, d || 0.3);
    },
    stop: function (s) { if (!C.Settings.data.lowFx) this.stopT = Math.max(this.stopT, s); },
    flash: function (color, a) {
      this.flashColor = color || '#fff';
      this.flashA = Math.max(this.flashA, a == null ? 0.35 : a);
    },
    add: function (e) { e.t = 0; e.life = e.life || 0.3; this.list.push(e); if (this.list.length > 240) this.list.shift(); return e; },

    /* ── 파티클 ── */
    particle: function (o) {
      if (!C.Settings.data.particles || C.Settings.data.lowFx) { if (Math.random() > 0.35) return; }
      o.max = o.life || 0.6; o.life = o.max;
      o.size = o.size || 3; o.color = o.color || '#fff';
      o.vx = o.vx || 0; o.vy = o.vy || 0; o.grav = o.grav || 0; o.drag = o.drag == null ? 0.9 : o.drag;
      o.glow = o.glow !== false;
      this.parts.push(o);
      if (this.parts.length > 520) this.parts.shift();
      return o;
    },
    burst: function (x, y, color, n, opts) {
      opts = opts || {};
      n = n || 10;
      for (var i = 0; i < n; i++) {
        var a = opts.ang != null ? opts.ang + U.rand(-(opts.spread || Math.PI), (opts.spread || Math.PI)) : U.rand(0, Math.PI * 2);
        var sp = U.rand(opts.smin || 60, opts.smax || 260);
        this.particle({
          x: x + U.rand(-4, 4), y: y + U.rand(-4, 4),
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opts.up || 0),
          life: U.rand(opts.lmin || 0.25, opts.lmax || 0.7), size: U.rand(opts.szmin || 2, opts.szmax || 6),
          color: Array.isArray(color) ? U.pick(color) : color, grav: opts.grav || 0, drag: opts.drag || 0.9
        });
      }
    },
    trailPuff: function (x, y, color, size) {
      this.particle({ x: x, y: y, vx: U.rand(-14, 14), vy: U.rand(-26, -6), life: U.rand(0.25, 0.5), size: size || 4, color: color, drag: 0.92 });
    },

    /* ── 기본 도형 이펙트 ── */
    slash: function (x, y, ang, radius, arc, color, opts) {
      opts = opts || {};
      this.add({ type: 'slash', x: x, y: y, ang: ang, radius: radius, arc: arc, color: color, life: opts.life || 0.22, width: opts.width || 16, follow: opts.follow || null });
      this.burst(x + Math.cos(ang) * radius * 0.6, y + Math.sin(ang) * radius * 0.6, color, opts.parts || 9, { ang: ang, spread: 0.9, smin: 50, smax: 240, lmin: 0.15, lmax: 0.42 });
      if (opts.shake) this.shake(opts.shake, 0.22);
    },
    ring: function (x, y, r0, r1, color, opts) {
      opts = opts || {};
      this.add({ type: 'ring', x: x, y: y, r0: r0 || 8, r1: r1 || 120, color: color, life: opts.life || 0.42, width: opts.width || 6, fill: !!opts.fill, dash: opts.dash || 0 });
    },
    nova: function (x, y, radius, color, opts) {
      opts = opts || {};
      this.ring(x, y, radius * 0.25, radius * 1.05, color, { life: 0.38, width: opts.width || 10 });
      this.ring(x, y, radius * 0.1, radius * 0.72, '#ffffff', { life: 0.24, width: 4 });
      this.burst(x, y, color, opts.parts || 22, { smin: 120, smax: 420, lmin: 0.25, lmax: 0.7, szmin: 2, szmax: 7 });
      this.add({ type: 'flashDisc', x: x, y: y, r: radius, color: color, life: 0.2 });
      if (opts.shake) this.shake(opts.shake, 0.3);
      if (opts.stop) this.stop(opts.stop);
    },
    cone: function (x, y, ang, arc, len, color, opts) {
      opts = opts || {};
      this.add({ type: 'cone', x: x, y: y, ang: ang, arc: arc, len: len, color: color, life: opts.life || 0.34 });
      this.burst(x + Math.cos(ang) * len * 0.5, y + Math.sin(ang) * len * 0.5, color, opts.parts || 16, { ang: ang, spread: arc / 2, smin: 90, smax: 380, lmin: 0.2, lmax: 0.55 });
    },
    beam: function (x, y, ang, len, width, color, opts) {
      opts = opts || {};
      this.add({ type: 'beam', x: x, y: y, ang: ang, len: len, width: width, color: color, life: opts.life || 0.32 });
      this.burst(x + Math.cos(ang) * len * 0.6, y + Math.sin(ang) * len * 0.6, color, opts.parts || 18, { ang: ang, spread: 0.3, smin: 100, smax: 300 });
      if (opts.shake) this.shake(opts.shake, 0.3);
    },
    pillar: function (x, y, w, h, color, opts) {
      opts = opts || {};
      this.add({ type: 'pillar', x: x, y: y, w: w, h: h, color: color, life: opts.life || 0.55 });
      this.ring(x, y, 10, w * 0.9, color, { life: 0.4, width: 6 });
      this.burst(x, y, color, 14, { smin: 40, smax: 200, up: 120, lmin: 0.3, lmax: 0.8 });
    },
    meteor: function (x, y, radius, color, delay, opts) {
      opts = opts || {};
      this.add({ type: 'meteor', x: x, y: y, r: radius, color: color, life: (delay || 0.5) + 0.45, delay: delay || 0.5, done: false });
    },
    impact: function (x, y, r, color, opts) {
      opts = opts || {};
      this.add({ type: 'impact', x: x, y: y, r: r, color: color, life: 0.5 });
      this.ring(x, y, r * 0.2, r, color, { life: 0.45, width: 8 });
      this.ring(x, y, r * 0.05, r * 0.6, '#fff', { life: 0.22, width: 3 });
      this.burst(x, y, color, opts.parts || 16, { smin: 100, smax: 420, up: 80, lmin: 0.3, lmax: 0.8 });
      if (opts.shake) this.shake(opts.shake, 0.4);
      if (opts.stop) this.stop(opts.stop);
    },
    field: function (x, y, r, color, life) {
      this.add({ type: 'field', x: x, y: y, r: r, color: color, life: life || 3 });
    },
    bolt: function (x1, y1, x2, y2, color, opts) {
      opts = opts || {};
      this.add({ type: 'bolt', x1: x1, y1: y1, x2: x2, y2: y2, color: color, life: opts.life || 0.22, seed: Math.random() * 1000, width: opts.width || 3 });
    },
    warp: function (x, y, color) {
      this.ring(x, y, 4, 58, color, { life: 0.3, width: 5 });
      this.burst(x, y, color, 12, { smin: 40, smax: 200, lmin: 0.2, lmax: 0.5 });
    },
    fist: function (x, y, ang, scale, color) {
      this.add({ type: 'fist', x: x, y: y, ang: ang, scale: scale || 1, color: color, life: 0.42 });
      this.ring(x, y, 20, 200 * (scale || 1), color, { life: 0.5, width: 12 });
      this.burst(x, y, [color, '#ffffff'], 30, { smin: 150, smax: 560, lmin: 0.3, lmax: 0.9, szmin: 2, szmax: 8 });
      this.shake(26, 0.5); this.stop(0.12); this.flash(color, 0.35);
    },
    ghost: function (pose, color) {
      this.add({ type: 'ghost', pose: pose, color: color || '#ffffff', life: 0.28 });
    },
    text: function (x, y, str, color, opts) {
      opts = opts || {};
      this.texts.push({ x: x, y: y, str: str, color: color || '#fff', t: 0, life: opts.life || 0.85, size: opts.size || 15, vy: opts.vy == null ? -64 : opts.vy, crit: !!opts.crit, sub: opts.sub || '' });
      if (this.texts.length > 60) this.texts.shift();
    },

    /* ── 업데이트 ── */
    update: function (dt) {
      if (this.stopT > 0) { this.stopT = Math.max(0, this.stopT - dt); dt *= 0.06; }
      this.time += dt;
      if (this.shakeT > 0) { this.shakeT -= dt; if (this.shakeT <= 0) this.shakeMag = 0; }
      if (this.flashA > 0) this.flashA = Math.max(0, this.flashA - dt * 2.2);

      var i, e;
      for (i = this.list.length - 1; i >= 0; i--) {
        e = this.list[i]; e.t += dt;
        if (e.type === 'meteor' && !e.done && e.t >= e.delay) {
          e.done = true;
          this.impact(e.x, e.y, e.r, e.color, { shake: 8 });
          if (C.Audio) C.Audio.play('hit');
        }
        if (e.t >= e.life + (e.delay || 0)) this.list.splice(i, 1);
      }
      for (i = this.parts.length - 1; i >= 0; i--) {
        var p = this.parts[i];
        p.life -= dt;
        if (p.life <= 0) { this.parts.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vy += p.grav * dt;
        var d = Math.pow(p.drag, dt * 60);
        p.vx *= d; p.vy *= d;
      }
      for (i = this.texts.length - 1; i >= 0; i--) {
        var t = this.texts[i];
        t.t += dt; t.y += t.vy * dt * (1 - t.t / t.life * 0.6);
        if (t.t >= t.life) this.texts.splice(i, 1);
      }
    },

    shakeOffset: function () {
      if (this.shakeT <= 0) return { x: 0, y: 0 };
      var k = this.shakeMag * (this.shakeT / Math.max(0.01, this.shakeDur));
      return { x: U.rand(-k, k), y: U.rand(-k, k) };
    },

    /* ── 그리기 ── */
    draw: function (ctx) {
      var i, e, p, t;
      ctx.save();

      /* 파티클 (가산) */
      for (i = 0; i < this.parts.length; i++) {
        p = this.parts[i];
        var a = Math.max(0, p.life / p.max);
        ctx.globalAlpha = a;
        ctx.globalCompositeOperation = p.glow ? 'lighter' : 'source-over';
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + a * 0.8), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'lighter';

      for (i = 0; i < this.list.length; i++) {
        e = this.list[i];
        var k = Math.min(1, e.t / e.life), fade = 1 - k;
        switch (e.type) {
          case 'slash': {
            var ax = e.x, ay = e.y;
            if (e.follow && e.t < 0.12) { ax = e.follow.x; ay = e.follow.y; }
            var a0 = e.ang - e.arc / 2, a1 = e.ang + e.arc / 2;
            var prog = U.ease.outCubic(Math.min(1, e.t / (e.life * 0.55)));
            var cur = a0 + (a1 - a0) * prog;
            /* 부채꼴 잔광 */
            var sw = ctx.createRadialGradient(ax, ay, e.radius * 0.25, ax, ay, e.radius);
            sw.addColorStop(0, U.hexA(e.color, 0));
            sw.addColorStop(0.65, U.hexA(e.color, 0.14 * fade));
            sw.addColorStop(1, U.hexA(e.color, 0.02 * fade));
            ctx.globalAlpha = 1; ctx.fillStyle = sw;
            ctx.beginPath(); ctx.moveTo(ax, ay);
            ctx.arc(ax, ay, e.radius, a0, cur); ctx.closePath(); ctx.fill();
            /* 넓은 글로우 */
            ctx.globalAlpha = fade * 0.22;
            ctx.strokeStyle = e.color;
            ctx.lineWidth = e.width * 1.7 * (0.4 + fade);
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.arc(ax, ay, e.radius * (0.9 + k * 0.15), a0, cur); ctx.stroke();
            /* 본체 */
            ctx.globalAlpha = fade * 0.92;
            ctx.lineWidth = e.width * (0.4 + fade * 0.55);
            ctx.strokeStyle = e.color;
            ctx.beginPath(); ctx.arc(ax, ay, e.radius * (0.9 + k * 0.15), a0, cur); ctx.stroke();
            /* 흰 끝단 */
            ctx.globalAlpha = fade * 0.9;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(1.2, e.width * 0.16 * fade);
            ctx.beginPath(); ctx.arc(ax, ay, e.radius * (0.93 + k * 0.15), cur - 0.16, cur + 0.02); ctx.stroke();
            break;
          }
          case 'ring': {
            var rr = U.lerp(e.r0, e.r1, U.ease.outCubic(k));
            ctx.globalAlpha = fade * 0.9;
            ctx.strokeStyle = e.color; ctx.lineWidth = Math.max(1, e.width * fade);
            ctx.beginPath(); ctx.arc(e.x, e.y, rr, 0, Math.PI * 2); ctx.stroke();
            if (e.width > 6) {
              ctx.globalAlpha = fade * 0.35; ctx.lineWidth = e.width * fade * 2;
              ctx.strokeStyle = e.color;
              ctx.beginPath(); ctx.arc(e.x, e.y, rr, 0, Math.PI * 2); ctx.stroke();
            }
            break;
          }
          case 'flashDisc': {
            var g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r);
            g.addColorStop(0, U.hexA(e.color, 0.55 * fade));
            g.addColorStop(0.5, U.hexA(e.color, 0.22 * fade));
            g.addColorStop(1, U.hexA(e.color, 0));
            ctx.globalAlpha = 1; ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
            break;
          }
          case 'cone': {
            ctx.globalAlpha = fade * 0.5;
            var gc = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.len);
            gc.addColorStop(0, U.hexA(e.color, 0.75));
            gc.addColorStop(0.7, U.hexA(e.color, 0.18));
            gc.addColorStop(1, U.hexA(e.color, 0));
            ctx.fillStyle = gc;
            ctx.beginPath(); ctx.moveTo(e.x, e.y);
            ctx.arc(e.x, e.y, e.len, e.ang - e.arc / 2, e.ang + e.arc / 2);
            ctx.closePath(); ctx.fill();
            ctx.globalAlpha = fade * 0.8; ctx.strokeStyle = e.color; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(e.x, e.y, e.len * (0.5 + k * 0.45), e.ang - e.arc / 2, e.ang + e.arc / 2); ctx.stroke();
            break;
          }
          case 'beam': {
            ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang);
            ctx.globalAlpha = fade * 0.85;
            var gb = ctx.createLinearGradient(0, -e.width / 2, 0, e.width / 2);
            gb.addColorStop(0, U.hexA(e.color, 0));
            gb.addColorStop(0.5, e.color);
            gb.addColorStop(1, U.hexA(e.color, 0));
            ctx.fillStyle = gb;
            var wdt = e.width * (0.7 + 0.3 * Math.sin(k * 30));
            ctx.fillRect(0, -wdt / 2, e.len * easeBeam(k), wdt);
            ctx.fillStyle = 'rgba(255,255,255,' + (0.85 * fade) + ')';
            ctx.fillRect(0, -wdt / 8, e.len * easeBeam(k), wdt / 4);
            ctx.restore();
            break;
          }
          case 'pillar': {
            ctx.globalAlpha = fade * 0.85;
            var gp = ctx.createLinearGradient(e.x - e.w / 2, 0, e.x + e.w / 2, 0);
            gp.addColorStop(0, U.hexA(e.color, 0));
            gp.addColorStop(0.5, U.hexA(e.color, 0.95));
            gp.addColorStop(1, U.hexA(e.color, 0));
            ctx.fillStyle = gp;
            var pw = e.w * (0.6 + 0.4 * Math.sin(k * 20));
            ctx.fillRect(e.x - pw / 2, e.y - e.h, pw, e.h);
            ctx.fillStyle = 'rgba(255,255,255,' + 0.7 * fade + ')';
            ctx.fillRect(e.x - pw / 6, e.y - e.h, pw / 3, e.h);
            break;
          }
          case 'meteor': {
            var mk = U.clamp(e.t / e.delay, 0, 1);
            if (e.t < e.delay) {
              var sx = e.x + 220 * (1 - mk), sy = e.y - 460 * (1 - mk);
              ctx.globalAlpha = 0.9;
              var gm = ctx.createLinearGradient(sx, sy, e.x, e.y);
              gm.addColorStop(0, U.hexA(e.color, 0));
              gm.addColorStop(1, e.color);
              ctx.strokeStyle = gm; ctx.lineWidth = 9 + 8 * (1 - mk);
              ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(e.x, e.y); ctx.stroke();
              ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2); ctx.fill();
            }
            break;
          }
          case 'impact': {
            var ig = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * (0.7 + k * 0.6));
            ig.addColorStop(0, 'rgba(255,255,255,' + 0.8 * fade + ')');
            ig.addColorStop(0.35, U.hexA(e.color, 0.55 * fade));
            ig.addColorStop(1, U.hexA(e.color, 0));
            ctx.globalAlpha = 1; ctx.fillStyle = ig;
            ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (0.7 + k * 0.6), 0, Math.PI * 2); ctx.fill();
            break;
          }
          case 'field': {
            var fa = 0.22 + 0.12 * Math.sin(this.time * 6);
            ctx.globalAlpha = Math.min(1, fade * 2) * fa;
            var gf = ctx.createRadialGradient(e.x, e.y, e.r * 0.2, e.x, e.y, e.r);
            gf.addColorStop(0, U.hexA(e.color, 0.05));
            gf.addColorStop(0.8, U.hexA(e.color, 0.55));
            gf.addColorStop(1, U.hexA(e.color, 0.05));
            ctx.fillStyle = gf;
            ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = fade * 0.8; ctx.strokeStyle = e.color; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.stroke();
            /* 룬 링 */
            for (var ri = 0; ri < 6; ri++) {
              var ra = this.time * 1.2 + ri * Math.PI / 3;
              ctx.beginPath(); ctx.arc(e.x + Math.cos(ra) * e.r * 0.72, e.y + Math.sin(ra) * e.r * 0.72, 3, 0, Math.PI * 2); ctx.fill();
            }
            break;
          }
          case 'bolt': {
            ctx.globalAlpha = fade;
            ctx.strokeStyle = e.color; ctx.lineWidth = e.width;
            ctx.beginPath();
            var seg = 9, rnd = U.rng(e.seed);
            ctx.moveTo(e.x1, e.y1);
            for (var si = 1; si < seg; si++) {
              var tt = si / seg;
              ctx.lineTo(U.lerp(e.x1, e.x2, tt) + (rnd() - 0.5) * 26, U.lerp(e.y1, e.y2, tt) + (rnd() - 0.5) * 26);
            }
            ctx.lineTo(e.x2, e.y2); ctx.stroke();
            ctx.strokeStyle = '#fff'; ctx.lineWidth = e.width * 0.4; ctx.stroke();
            break;
          }
          case 'fist': {
            ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang);
            var fs = U.ease.outCubic(Math.min(1, e.t / (e.life * 0.3))) * e.scale;
            ctx.globalAlpha = fade;
            ctx.fillStyle = e.color;
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, 0, 120 * fs, 74 * fs, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            for (var fi = 0; fi < 4; fi++) {
              ctx.beginPath();
              ctx.ellipse(38 * fs, (-48 + fi * 32) * fs, 26 * fs, 16 * fs, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.globalAlpha = fade * 0.6;
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.ellipse(-20 * fs, 0, 50 * fs, 30 * fs, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            break;
          }
          case 'ghost': {
            ctx.globalAlpha = fade * 0.35;
            ctx.globalCompositeOperation = 'source-over';
            C.Art.drawHero(ctx, e.pose.x, e.pose.y, e.pose.facing, e.pose.clubAngle, e.pose.weapon, e.pose.level, e.pose.transcend, { ghost: true, color: e.color, t: 0, walk: 0, scale: e.pose.scale || 1 });
            ctx.globalCompositeOperation = 'lighter';
            break;
          }
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.restore();
    },

    drawTexts: function (ctx) {
      for (var i = 0; i < this.texts.length; i++) {
        var t = this.texts[i];
        var k = t.t / t.life;
        var a = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
        var pop = k < 0.12 ? 0.6 + (k / 0.12) * 0.55 : 1.1 - Math.min(0.1, (k - 0.12) * 0.5);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = '900 ' + Math.round(t.size * pop * (t.crit ? 1.35 : 1)) + 'px "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.72)';
        ctx.strokeText(t.str, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.str, t.x, t.y);
        if (t.crit) {
          ctx.font = '800 10px sans-serif';
          ctx.fillStyle = '#ffe9a3';
          ctx.strokeText('CRITICAL', t.x, t.y - 18);
          ctx.fillText('CRITICAL', t.x, t.y - 18);
        }
        ctx.restore();
      }
    },

    drawFlash: function (ctx, w, h) {
      if (this.flashA <= 0) return;
      ctx.save();
      ctx.globalAlpha = this.flashA;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  });

  function easeBeam(k) { return k < 0.35 ? k / 0.35 : 1; }
})();
