/* ally.js — AI 동료 (전투 · 힐 · 버프) + v2.3 동료 업그레이드(레벨업 · 강화 · 진화) */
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
        atk: 1, moving: 0, swing: 0, clubAngle: -0.6, idx: i,
        support: 1, evo: 0, enh: 0
      });
    }
    Ally.restat(world);
    return world.allies;
  };

  Ally.restat = function (world) {
    if (!world.allies) return;
    var st = world.player.stats;
    var p = world.pdata;
    world.allies.forEach(function (a) {
      var lvMul = 1 + Math.min(1, a.level / 120);
      if (a.role === 'healer') a.atk = st.atk * 0.16 * lvMul;
      else if (a.role === 'mage') a.atk = st.atk * 0.26 * lvMul;
      else a.atk = st.atk * 0.34 * lvMul;
      /* v2.3 업그레이드 배율 (업그레이드 기록이 없으면 1 → 기존 수치 그대로) */
      var pw = Ally.power(p, a.key, a.level);
      a.atk *= pw.atk;
      a.support = pw.support;
      a.evo = pw.evo; a.enh = pw.enh;
    });
  };

  /* ══════════════ v2.3 동료 업그레이드 ══════════════
     p.allyLv[id]  : 추가 레벨 (기존 GM 필드 재사용 — 로스터 레벨에 합산, 최대 200)
     p.allyUp[id]  : { enh: 강화 단계(0~20), evo: 진화 단계(0~3) }
     세이브(p)에 포함되어 로컬 + 클라우드(/api/save)로 동기화된다. */
  Ally.UP = {
    MAX_LV: 200, MAX_ENH: 20, MAX_EVO: 3,
    ENH_ATK: 0.06, ENH_SUP: 0.04,                 /* 강화 1단계당 공격 +6% · 지원 +4% */
    EVO_ATK: [1, 1.3, 1.7, 2.2], EVO_SUP: [1, 1.2, 1.45, 1.8],
    OVER_LV_ATK: 0.004,                           /* Lv.120 초과 1레벨당 공격 +0.4% (업그레이드한 동료만) */
    lvCost: function (lv) { return Math.floor(400 * Math.pow(lv + 1, 1.6)); },
    enhCost: function (enh) { return { stones: 20 + enh * 15, gold: 2000 * (enh + 1) }; },
    EVO: [
      { lv: 30, enh: 5, gold: 20000, mats: { mat_slime: 20, mat_goblin: 10 } },
      { lv: 60, enh: 10, gold: 100000, mats: { mat_forest: 15, mat_lava: 8 } },
      { lv: 90, enh: 15, gold: 500000, mats: { mat_lava: 15, mat_rift: 10 } }
    ]
  };
  Ally.upOf = function (p, id) {
    var u = p && p.allyUp && p.allyUp[id];
    return { enh: (u && u.enh) || 0, evo: (u && u.evo) || 0, has: !!u };
  };
  Ally.power = function (p, id, level) {
    var u = Ally.upOf(p, id), K = Ally.UP;
    if (!u.has) return { atk: 1, support: 1, enh: 0, evo: 0 };
    var over = Math.max(0, (level || 0) - 120);
    return {
      atk: (1 + K.ENH_ATK * u.enh) * K.EVO_ATK[u.evo] * (1 + K.OVER_LV_ATK * over),
      support: (1 + K.ENH_SUP * u.enh) * K.EVO_SUP[u.evo],
      enh: u.enh, evo: u.evo
    };
  };
  Ally.member = function (p, id) { return C.Guild.roster(p).find(function (m) { return m.id === id; }) || null; };
  Ally.touch = function (p, id) {
    if (!p.allyUp || typeof p.allyUp !== 'object') p.allyUp = {};
    if (!p.allyUp[id]) p.allyUp[id] = { enh: 0, evo: 0 };
    return p.allyUp[id];
  };
  Ally.levelUp = function (p, id) {
    var m = Ally.member(p, id);
    if (!m) return { ok: false, msg: '동료를 찾을 수 없습니다.' };
    if (m.level >= Ally.UP.MAX_LV) return { ok: false, msg: '최대 레벨입니다.' };
    var cost = Ally.UP.lvCost(m.level);
    if ((p.gold || 0) < cost) return { ok: false, msg: '골드가 부족합니다. (' + U.fmt(cost) + ')' };
    p.gold -= cost;
    if (!p.allyLv) p.allyLv = {};
    var before = m.level;
    p.allyLv[id] = (p.allyLv[id] || 0) + 1;
    var after = Ally.member(p, id);
    /* 가챠 동료는 allyLv 를 절대 레벨로 해석(v4) → 실제 레벨이 오르지 않았으면 절대값으로 보정 */
    if (after && after.level <= before) p.allyLv[id] = before + 1;
    Ally.touch(p, id);
    return { ok: true, level: before + 1, cost: cost };
  };
  Ally.enhance = function (p, id) {
    var m = Ally.member(p, id);
    if (!m) return { ok: false, msg: '동료를 찾을 수 없습니다.' };
    var u = Ally.touch(p, id);
    if (u.enh >= Ally.UP.MAX_ENH) return { ok: false, msg: '최대 강화입니다.' };
    var c = Ally.UP.enhCost(u.enh);
    if ((p.stones || 0) < c.stones || (p.gold || 0) < c.gold) return { ok: false, msg: '강화석 ' + c.stones + ' · 골드 ' + U.fmt(c.gold) + ' 필요' };
    p.stones -= c.stones; p.gold -= c.gold;
    u.enh++;
    return { ok: true, enh: u.enh };
  };
  Ally.evolveReq = function (p, id) {
    var m = Ally.member(p, id), u = Ally.upOf(p, id);
    var req = Ally.UP.EVO[u.evo];
    if (!m || !req) return null;
    var lack = [];
    if (m.level < req.lv) lack.push('Lv.' + req.lv);
    if (u.enh < req.enh) lack.push('+' + req.enh + ' 강화');
    if ((p.gold || 0) < req.gold) lack.push('골드 ' + U.fmt(req.gold));
    Object.keys(req.mats).forEach(function (k) { if (C.Prog.countItem(p, k) < req.mats[k]) lack.push((D.ITEMS[k] ? D.ITEMS[k].name : k) + ' ×' + req.mats[k]); });
    return { req: req, lack: lack };
  };
  Ally.evolve = function (p, id) {
    var u0 = Ally.upOf(p, id);
    if (u0.evo >= Ally.UP.MAX_EVO) return { ok: false, msg: '최종 진화 단계입니다.' };
    var r = Ally.evolveReq(p, id);
    if (!r) return { ok: false, msg: '동료를 찾을 수 없습니다.' };
    if (r.lack.length) return { ok: false, msg: '부족: ' + r.lack.join(', ') };
    p.gold -= r.req.gold;
    Object.keys(r.req.mats).forEach(function (k) { C.Prog.takeItem(p, k, r.req.mats[k]); });
    var u = Ally.touch(p, id);
    u.evo++;
    return { ok: true, evo: u.evo };
  };
  /* 업그레이드 후: 전투 중이면 즉시 반영 + 저장(로컬·클라우드) */
  Ally.after = function (p) {
    var w = C.Game && C.Game.world;
    if (w && w.allies && w.kind !== 'tutorial') {
      var lv = {};
      C.Guild.roster(p).forEach(function (m) { lv[m.id] = m.level; });
      w.allies.forEach(function (a) { if (lv[a.key]) a.level = lv[a.key]; });
      if (w.player) Ally.restat(w);
    }
    if (C.Game && C.Game.autosave) C.Game.autosave();
    try { if (C.Auth && C.Auth.flushCloud) C.Auth.flushCloud(); } catch (e) { }
  };
  Ally.act = function (kind, id) {
    var p = C.Game && C.Game.player;
    if (!p) return null;
    var r = kind === 'lv' ? Ally.levelUp(p, id) : kind === 'enh' ? Ally.enhance(p, id) : Ally.evolve(p, id);
    if (!r.ok) { C.UI.toast(r.msg, 'red'); return r; }
    C.Audio.play(kind === 'evo' ? 'great' : 'enhance');
    C.UI.toast(kind === 'lv' ? '동료 레벨 업! Lv.' + r.level : kind === 'enh' ? '동료 강화 +' + r.enh : '동료 진화! ' + Ally.stars(r.evo), kind === 'evo' ? 'violet' : 'gold');
    Ally.after(p);
    C.UI.refresh();
    return r;
  };
  Ally.stars = function (evo) { var s = ''; for (var i = 0; i < 3; i++) s += i < evo ? '★' : '☆'; return s; };
  Ally.upgradeBody = function () {
    var p = C.Game.player;
    var roster = C.Guild.roster(p);
    var roleName = { dps: '근접 딜러', mage: '원거리 마법', healer: '치유 · 보호' };
    var html = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px">' +
      '<span class="res-pill"><span class="ico">🪙</span>' + U.fmt(p.gold) + '</span><span class="res-pill stone"><span class="ico">💎</span>' + U.fmt(p.stones) + '</span>' +
      '<span class="tiny dim">레벨업(골드) · 강화(강화석+골드, 공격 +6%/지원 +4%) · 진화(재료, ★ 단계별 대폭 상승)</span></div>' +
      '<div class="ally-up-grid">' + roster.map(function (m) {
        var job = D.JOBS[m.job] || D.JOBS.apprentice;
        var pw = Ally.power(p, m.id, m.level), u = Ally.upOf(p, m.id);
        var er = Ally.evolveReq(p, m.id);
        var inParty = (p.party || []).indexOf(m.id) >= 0;
        var ec = Ally.UP.enhCost(u.enh);
        return '<div class="codex-card ally-up" data-ally="' + U.esc(m.id) + '"' + (inParty ? ' style="border-color:#7dffb0"' : '') + '>' +
          '<div class="cc-top"><span class="cc-ico">' + job.icon + '</span><div style="flex:1"><div class="cc-name">' + U.esc(m.name) + ' <span class="ally-stars" style="color:#ffd166">' + Ally.stars(u.evo) + '</span></div>' +
          '<div class="cc-tier"><span class="ally-lv">Lv.' + m.level + '</span> · +<span class="ally-enh">' + u.enh + '</span> · ' + (roleName[m.role] || '딜러') + '</div></div>' + (inParty ? '<span class="tag green">파티</span>' : '') + '</div>' +
          '<div class="tiny" style="margin:6px 0;color:#9df3c8">공격 배율 ×<b class="ally-atk">' + pw.atk.toFixed(2) + '</b> · 지원 배율 ×<b class="ally-sup">' + pw.support.toFixed(2) + '</b></div>' +
          '<div class="ally-up-btns">' +
          '<button class="btn btn-sm btn-primary" data-up="lv" onclick="C.Ally.act(\'lv\',\'' + m.id + '\')"' + (m.level >= Ally.UP.MAX_LV ? ' disabled' : '') + '>레벨업 🪙' + U.fmt(Ally.UP.lvCost(m.level)) + '</button>' +
          '<button class="btn btn-sm btn-cyan" data-up="enh" onclick="C.Ally.act(\'enh\',\'' + m.id + '\')"' + (u.enh >= Ally.UP.MAX_ENH ? ' disabled' : '') + '>강화 💎' + ec.stones + '</button>' +
          '<button class="btn btn-sm" data-up="evo" style="background:linear-gradient(180deg,#c3aaff,#7b4fd6);color:#1a0e2e" onclick="C.Ally.act(\'evo\',\'' + m.id + '\')"' + (u.evo >= Ally.UP.MAX_EVO ? ' disabled' : '') + '>진화</button></div>' +
          (er ? '<div class="tiny dim" style="margin-top:5px">다음 진화: Lv.' + er.req.lv + ' · +' + er.req.enh + ' · 🪙' + U.fmt(er.req.gold) + ' · ' + Object.keys(er.req.mats).map(function (k) { return (D.ITEMS[k] ? D.ITEMS[k].icon : '') + '×' + er.req.mats[k]; }).join(' ') + '</div>' : '<div class="tiny" style="margin-top:5px;color:#ffd166">최종 진화 완료</div>') +
          '</div>';
      }).join('') + '</div>';
    return { body: html, footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button><button class="btn btn-primary" onclick="C.UI.openParty()">파티 편성</button>' };
  };
  Ally.openUpgrade = function () {
    C.UI.open({ title: '동료 강화', sub: '레벨업 · 강화 · 진화 — 공격력·지원력 상승', wide: true, build: function () { return Ally.upgradeBody(); } });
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
      var amt = pl.stats.hpMax * 0.09 * (a.support || 1);
      C.Player.heal(pl, amt);
      FX.beam(a.x, a.y - 14, Math.atan2(pl.y - a.y, pl.x - a.x), Math.hypot(pl.x - a.x, pl.y - a.y), 18, '#7dffb0', { life: 0.4 });
      FX.ring(pl.x, pl.y, 10, 60, '#7dffb0', { life: 0.5, width: 4 });
      FX.text(a.x, a.y - 46, '치유', '#7dffb0', { size: 12 });
    }
    /* 버프 */
    if (a.buffCd <= 0) {
      a.buffCd = 14;
      if (a.role === 'healer') {
        C.Player.addBuff(pl, { atk: 1 + 0.12 * (a.support || 1), def: 1 + 0.25 * (a.support || 1) }, 8);
        FX.ring(a.x, a.y, 10, 100, '#7dffb0', { life: 0.5, width: 4 });
        FX.text(a.x, a.y - 46, '수호의 기도', '#7dffb0', { size: 12 });
      } else if (a.role === 'mage') {
        C.Player.addBuff(pl, { atk: 1 + 0.15 * (a.support || 1) }, 8);
        FX.ring(a.x, a.y, 10, 90, '#c3aaff', { life: 0.5, width: 4 });
        FX.text(a.x, a.y - 46, '마력 주입', '#c3aaff', { size: 12 });
      } else {
        C.Player.addBuff(pl, { atk: 1 + 0.1 * (a.support || 1), spd: 1 + 0.08 * (a.support || 1) }, 8);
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
