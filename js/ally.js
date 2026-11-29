/* ally.js — AI 동료 (전투 · 힐 · 버프) */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, FX = C.FX;

  var Ally = (C.Ally = {});

  Ally.resolve = function (p) {
    if (!p.party || !p.party.length) return [];
    var out = [];
    for (var i = 0; i < p.party.length && i < 3; i++) {
      var m = C.Guild.allyByKey(p, p.party[i]);
      if (m) out.push(m);
    }
    return out;
  };

  Ally.spawn = function (world) {
    world.allies = [];
    var defs = Ally.resolve(world.pdata);
    for (var i = 0; i < defs.length; i++) {
      var m = defs[i];
      var jd = D.JOBS[m.job] || D.JOBS.apprentice;
      var colors = { dps: '#ff8a95', mage: '#a77bff', healer: '#7dffb0' };
      var wid = m.role === 'mage' ? 'crystal_staff' : m.role === 'healer' ? 'knight_sword' : 'battle_axe';
      if (!D.WMAP[wid]) wid = 'rusty_sword';
      world.allies.push({
        key: m.id, name: m.name, job: m.job, role: m.role, level: m.level,
        x: world.w / 2 + (i === 0 ? -70 : 70), y: world.h / 2 + 50,
        facing: 1, t: 0, atkCd: 0.5 + i * 0.3, healCd: 3, buffCd: 8,
        color: colors[m.role] || '#8fe8ff', weapon: wid,
        atk: 1, moving: 0, swing: 0, clubAngle: -0.6, idx: i
      });
    }
    Ally.restat(world);
    return world.allies;
  };

  Ally.restat = function (world) {
    if (!world.allies) return;
    var st = world.player.stats;
    world.allies.forEach(function (a) {
      var lvMul = 1 + Math.min(1, a.level / 120);
      if (a.role === 'healer') a.atk = st.atk * 0.16 * lvMul;
      else if (a.role === 'mage') a.atk = st.atk * 0.26 * lvMul;
      else a.atk = st.atk * 0.34 * lvMul;
    });
  };

  Ally.update = function (world, a, dt) {
    var pl = world.player;
    a.t += dt;
    a.atkCd = Math.max(0, a.atkCd - dt);
    a.healCd = Math.max(0, a.healCd - dt);
    a.buffCd = Math.max(0, a.buffCd - dt);

    var target = C.nearestMonster(world, a.x, a.y, 520);
    var goalX, goalY;
    if (target && target.x != null) {
      var ang = Math.atan2(target.y - a.y, target.x - a.x);
      var want = a.role === 'mage' ? 230 : 70;
      var dist = Math.hypot(target.x - a.x, target.y - a.y);
      if (dist > want) { goalX = target.x - Math.cos(ang) * want; goalY = target.y - Math.sin(ang) * want; }
      else if (dist < want - 50) { goalX = a.x - Math.cos(ang) * 30; goalY = a.y - Math.sin(ang) * 30; }
      else { goalX = a.x; goalY = a.y; }
      a.facing = target.x > a.x ? 1 : -1;
      /* 공격 */
      if (a.atkCd <= 0 && dist < (a.role === 'mage' ? 420 : 95)) {
        a.atkCd = a.role === 'mage' ? 1.6 : a.role === 'healer' ? 1.8 : 0.85;
        Ally.attack(world, a, target);
      }
    } else {
      /* 플레이어 추종 */
      var idx = a.idx || 0;
      var off = a.role === 'healer' ? -1 : 1;
      goalX = pl.x + off * (52 + idx * 12);
      goalY = pl.y + 42 + idx * 10;
      if (Math.abs(goalX - a.x) > 6) a.facing = goalX > a.x ? 1 : -1;
    }
    var dx = goalX - a.x, dy = goalY - a.y;
    var d = Math.hypot(dx, dy);
    var speed = (230 + (a.level || 1)) * (world.kind === 'boss' ? 1.05 : 1);
    if (d > 4) {
      a.x += dx / d * Math.min(speed * dt, d);
      a.y += dy / d * Math.min(speed * dt, d);
      a.moving = 1;
    } else a.moving = 0;
    a.x = U.clamp(a.x, 24, world.w - 24);
    a.y = U.clamp(a.y, 24, world.h - 24);

    /* 힐러 */
    if (a.role === 'healer' && a.healCd <= 0 && pl.hp < pl.stats.hpMax * 0.75) {
      a.healCd = 7.5;
      var amt = pl.stats.hpMax * 0.09;
      C.Player.heal(pl, amt);
      FX.beam(a.x, a.y - 14, Math.atan2(pl.y - a.y, pl.x - a.x), Math.hypot(pl.x - a.x, pl.y - a.y), 18, '#7dffb0', { life: 0.4 });
      FX.ring(pl.x, pl.y, 10, 60, '#7dffb0', { life: 0.5, width: 4 });
      FX.text(a.x, a.y - 46, '치유', '#7dffb0', { size: 12 });
    }
    /* 버프 */
    if (a.buffCd <= 0) {
      a.buffCd = 14;
      if (a.role === 'healer') {
        C.Player.addBuff(pl, { atk: 1.12, def: 1.25 }, 8);
        FX.ring(a.x, a.y, 10, 100, '#7dffb0', { life: 0.5, width: 4 });
        FX.text(a.x, a.y - 46, '수호의 기도', '#7dffb0', { size: 12 });
      } else if (a.role === 'mage') {
        C.Player.addBuff(pl, { atk: 1.15 }, 8);
        FX.ring(a.x, a.y, 10, 90, '#c3aaff', { life: 0.5, width: 4 });
        FX.text(a.x, a.y - 46, '마력 주입', '#c3aaff', { size: 12 });
      } else {
        C.Player.addBuff(pl, { atk: 1.1, spd: 1.08 }, 8);
        FX.ring(a.x, a.y, 10, 80, a.color, { life: 0.4, width: 3 });
        FX.text(a.x, a.y - 46, '전투 함성', a.color, { size: 12 });
      }
    }

    if (a.swing > 0) a.swing = Math.max(0, a.swing - dt);
    a.clubAngle = a.swing > 0 ? U.lerp(-1.8, 1.2, 1 - a.swing / 0.2) : -0.6 + Math.sin(a.t * 2) * 0.05;
  };

  Ally.attack = function (world, a, target) {
    var w = D.WMAP[a.weapon] || D.WMAP.rusty_sword;
    var ang = Math.atan2((target.y - 10) - (a.y - 12), target.x - a.x);
    if (a.role === 'mage') {
      C.Proj.spawn(world, {
        x: a.x, y: a.y - 16, ang: ang, speed: 520, dmg: a.atk, r: 8,
        color: '#c3aaff', from: 'player', kind: 'orb', explode: 34, life: 1.4
      });
      FX.burst(a.x, a.y - 16, '#c3aaff', 5, { smin: 30, smax: 100 });
      FX.text(a.x, a.y - 48, '마법탄', '#c3aaff', { size: 10 });
    } else if (a.role === 'healer') {
      C.Proj.spawn(world, {
        x: a.x, y: a.y - 16, ang: ang, speed: 480, dmg: a.atk, r: 6,
        color: '#ffe9a3', from: 'player', kind: 'arrow', life: 1.2
      });
    } else {
      a.swing = 0.2;
      if (target && !target.dead) {
        C.Combat.hitMonster(world, target, a.atk, { crit: false, color: a.color, knock: 30, ang: ang });
      }
      FX.slash(a.x, a.y - 12, ang, 86, 2.0, a.color, { width: 9, parts: 4 });
      if (Math.random() < 0.2) FX.text(a.x, a.y - 48, '연격', a.color, { size: 10 });
    }
  };

  Ally.draw = function (ctx, a, t) {
    var w = D.WMAP[a.weapon] || D.WMAP.rusty_sword;
    C.Art.shadow(ctx, a.x, a.y + 16, 14, 0.28);
    C.Art.drawHero(ctx, a.x, a.y, a.facing, a.clubAngle, w, 0, 0, {
      t: a.t, walk: a.moving, scale: 0.86, jobId: a.job
    });
    /* 역할 링 */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.55 + 0.2 * Math.sin(t * 3 + a.idx);
    ctx.strokeStyle = a.color; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(a.x, a.y + 15, 18, 6, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    /* 이름표 */
    ctx.save();
    ctx.font = '700 10px "Pretendard","Malgun Gothic",sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    var tw = ctx.measureText(a.name).width + 10;
    ctx.fillRect(a.x - tw / 2, a.y - 58, tw, 14);
    ctx.fillStyle = a.color;
    ctx.fillText(a.name, a.x, a.y - 47);
    ctx.restore();
  };
})();
