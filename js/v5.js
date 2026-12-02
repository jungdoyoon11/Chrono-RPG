/* v5.js — 《크로노 RPG》 v5 (v2.3.0)
   ------------------------------------------------------------
   3) 대장간 0강(기본) 공격력 표시 (C.Enhance.baseAtk — enhance.js)
   5) 레벨 제한 해제: 한계 돌파 퀘스트 4단계 (100 → 120 → 150 → 200 → 초월/무한) + 초월 성장
   6) 비밀번호 변경 UI (설정 · 캐릭터 선택 화면) → POST /api/auth/change-password
   8) 반복감 해소: 무한의 탑 · 돌발 필드 이벤트(보물상자/미믹/황금 러시/균열 도전) · 일일/주간 보스 레이드 · 유물 제작
   9) 길드 멤버 탭: 서버(/api/guilds?id=)의 실제 가입 멤버(닉네임·레벨·역할·기여도·접속 상태)
   + 로비 v5 버튼 · 세이브 하위 호환(신규 필드만 보정)
   - 기존 함수는 감싸기(wrap)만 하고 원본 로직은 그대로 둔다. 다이아는 획득 전용(현금 결제 없음).
   v2.4.0: 무한의 탑 템포 개선(Tower.goal 감소 · 스폰 수/빈도 증가) — Tower.SPAWN_*
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, UI = C.UI, FX = C.FX;
  var V5 = (C.V5 = { VERSION: '2.3.0' });

  function P() { return C.Game && C.Game.player; }
  function save(p) { if (C.V4 && C.V4.save) C.V4.save(p); else if (C.Game.autosave) C.Game.autosave(); }
  V5.today = function () { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  V5.week = function () {
    var d = new Date(); d.setHours(0, 0, 0, 0);
    var day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day + 3);
    var w1 = new Date(d.getFullYear(), 0, 4);
    return d.getFullYear() + '-W' + (1 + Math.round(((d - w1) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7));
  };

  /* ══════════════ 신규 아이템 ══════════════ */
  var NEW_ITEMS = {
    relic_shard: { name: '유물 파편', icon: '🧩', type: 'material', desc: '고대 유물의 조각. 유물 제작·강화에 쓰인다.', color: '#ffd166' },
    relic_core: { name: '유물 핵', icon: '🔶', type: 'material', desc: '유물 파편을 압축한 핵. 상급 유물 제작에 쓰인다.', color: '#ffb347', rare: true }
  };
  Object.keys(NEW_ITEMS).forEach(function (k) { if (!D.ITEMS[k]) D.ITEMS[k] = NEW_ITEMS[k]; });
  if (D.SELL) { D.SELL.relic_shard = D.SELL.relic_shard || 150; D.SELL.relic_core = D.SELL.relic_core || 4000; }

  /* 보물상자 / 미믹 (필드 이벤트 전용 몬스터 — spd 0 이면 이동·공격하지 않음) */
  D.MONSTERS.v5_chest = { name: '보물상자', shape: 'chest', color: '#ffd166', hp: 30, atk: 0, spd: 0, size: 20, exp: 0, gold: 0, drops: [], v5chest: true };
  D.MONSTERS.v5_mimic_box = { name: '보물상자', shape: 'chest', color: '#ffd166', hp: 160, atk: 0, spd: 0, size: 20, exp: 0, gold: 0, drops: [], v5mimicBox: true };
  D.MONSTERS.v5_mimic = { name: '미믹', shape: 'mimic', color: '#ff6b78', hp: 160, atk: 14, spd: 150, size: 22, exp: 60, gold: 40, drops: [], v5mimic: true };

  /* ══════════════ 세이브 하위 호환 (신규 필드만 보정) ══════════════ */
  V5.ensure = function (p) {
    if (!p) return p;
    if (!p.limitBreak || typeof p.limitBreak !== 'object') p.limitBreak = { stage: 0 };
    if (typeof p.limitBreak.stage !== 'number' || !isFinite(p.limitBreak.stage)) p.limitBreak.stage = 0;
    if (!p.allyUp || typeof p.allyUp !== 'object' || Array.isArray(p.allyUp)) p.allyUp = {};
    if (!p.tower || typeof p.tower !== 'object') p.tower = { best: 0, clears: 0 };
    if (typeof p.tower.best !== 'number') p.tower.best = 0;
    if (typeof p.tower.clears !== 'number') p.tower.clears = 0;
    if (!p.raids || typeof p.raids !== 'object') p.raids = { daily: '', weekly: '', clears: 0 };
    if (typeof p.raids.clears !== 'number') p.raids.clears = 0;
    if (!p.relics || typeof p.relics !== 'object' || Array.isArray(p.relics)) p.relics = {};
    if (!p.fieldEvents || typeof p.fieldEvents !== 'object') p.fieldEvents = { chests: 0, mimics: 0, events: 0 };
    return p;
  };
  var origNormalize = C.Auth.normalize;
  C.Auth.normalize = function () { return V5.ensure(origNormalize.apply(C.Auth, arguments)); };
  var origNewPlayer = C.Prog.newPlayer;
  C.Prog.newPlayer = function () { return V5.ensure(origNewPlayer.apply(C.Prog, arguments)); };

  /* ══════════════════════════════════════════════
     5. 레벨 제한 해제 — 한계 돌파 퀘스트
     ══════════════════════════════════════════════ */
  var LB = (V5.LB = {});
  LB.CAPS = [100, 120, 150, 200, 9999];     /* stage → 레벨 상한 (4 = 초월: 사실상 무한) */
  LB.TRANS_START = 200;                     /* 초월 성장 시작 레벨 */
  LB.TRANS_PER = { atk: 0.003, hp: 0.003 }; /* 초월 단계에서 Lv.200 초과 1레벨당 */
  function tierOf(p) { var j = D.JOBS[p.jobId]; return j ? j.tier : 1; }
  function bossClears(p, id) { return (p.bosses && p.bosses[id] && p.bosses[id].clears) || 0; }
  function relicCount(p) { return Object.keys(p.relics || {}).filter(function (k) { return p.relics[k] > 0; }).length; }
  LB.QUESTS = [
    {
      stage: 1, name: '승급 시험 · 한계 돌파 I', icon: '🔓', cap: 120, gold: 1000000,
      desc: '몽둥이꾼의 한계를 처음으로 깨뜨린다. 레벨 상한 100 → 120',
      goals: [
        { id: 'lv', name: 'Lv.100 달성', cur: function (p) { return p.level; }, max: 100 },
        { id: 'dragon', name: '크로노 드래곤 처치', cur: function (p) { return bossClears(p, 'chronodragon'); }, max: 1 },
        { id: 'tier', name: '3차 이상 전직', cur: function (p) { return tierOf(p); }, max: 3 }
      ]
    },
    {
      stage: 2, name: '돌파 시련 · 한계 돌파 II', icon: '🗝️', cap: 150, gold: 5000000,
      desc: '탑과 레이드에서 증명하라. 레벨 상한 120 → 150',
      goals: [
        { id: 'lv', name: 'Lv.120 달성', cur: function (p) { return p.level; }, max: 120 },
        { id: 'tower', name: '무한의 탑 20층 돌파', cur: function (p) { return (p.tower && p.tower.best) || 0; }, max: 20 },
        { id: 'raid', name: '보스 레이드 2회 클리어', cur: function (p) { return (p.raids && p.raids.clears) || 0; }, max: 2 }
      ]
    },
    {
      stage: 3, name: '극한 돌파 · 한계 돌파 III', icon: '💠', cap: 200, gold: 20000000,
      desc: '유물의 힘으로 육체의 벽을 넘는다. 레벨 상한 150 → 200',
      goals: [
        { id: 'lv', name: 'Lv.150 달성', cur: function (p) { return p.level; }, max: 150 },
        { id: 'tower', name: '무한의 탑 40층 돌파', cur: function (p) { return (p.tower && p.tower.best) || 0; }, max: 40 },
        { id: 'relic', name: '유물 3종 보유', cur: relicCount, max: 3 }
      ]
    },
    {
      stage: 4, name: '초월 · 무한의 길', icon: '♾️', cap: 9999, gold: 100000000,
      desc: '레벨 상한이 사라진다. Lv.200 이후 레벨마다 공격력·체력 +0.3% (초월 성장)',
      goals: [
        { id: 'lv', name: 'Lv.200 달성', cur: function (p) { return p.level; }, max: 200 },
        { id: 'tower', name: '무한의 탑 60층 돌파', cur: function (p) { return (p.tower && p.tower.best) || 0; }, max: 60 },
        { id: 'tier', name: '5차 이상 전직', cur: function (p) { return tierOf(p); }, max: 5 }
      ]
    }
  ];
  LB.stage = function (p) { return (p && p.limitBreak && p.limitBreak.stage) || 0; };
  LB.cap = function (p) { return LB.CAPS[Math.max(0, Math.min(LB.CAPS.length - 1, LB.stage(p)))]; };
  LB.next = function (p) { return LB.QUESTS[LB.stage(p)] || null; };
  LB.progress = function (p, q) {
    q = q || LB.next(p);
    if (!q) return null;
    var goals = q.goals.map(function (g) { var c = g.cur(p) || 0; return { id: g.id, name: g.name, cur: Math.min(c, g.max), max: g.max, done: c >= g.max }; });
    var ready = goals.every(function (g) { return g.done; });
    return { quest: q, goals: goals, ready: ready, gold: (p.gold || 0) >= q.gold };
  };
  LB.sync = function (p) { p = p || P(); if (p) D.MAX_LEVEL = LB.cap(p); return D.MAX_LEVEL; };
  LB.claim = function (p) {
    p = p || P();
    var pr = LB.progress(p);
    if (!pr) return { ok: false, msg: '이미 초월 단계입니다.' };
    if (!pr.ready) return { ok: false, msg: '돌파 조건을 모두 달성해야 합니다.' };
    if (!pr.gold) return { ok: false, msg: '골드 ' + U.fmt(pr.quest.gold) + ' 필요합니다.' };
    p.gold -= pr.quest.gold;
    p.limitBreak.stage = pr.quest.stage;
    p.limitBreak.at = Date.now();
    LB.sync(p);
    /* 상한에 막혀 있던 경험치 재개: 상한 도달 시 0이었으므로 그대로 이어서 성장 */
    var st = C.Stats.compute(p); p.hp = st.hpMax; p.mp = st.mpMax;
    C.bus.emit('limitbreak', { stage: p.limitBreak.stage, cap: LB.cap(p) });
    if (C.V4 && C.V4.addDia) C.V4.addDia(p, 30, '한계 돌파');
    return { ok: true, stage: p.limitBreak.stage, cap: LB.cap(p) };
  };
  /* 레벨 상한을 캐릭터별로 적용 (D.MAX_LEVEL 은 기존 코드 전역에서 쓰이므로 현재 캐릭터 기준으로 갱신) */
  var origAddExp = C.Prog.addExp;
  C.Prog.addExp = function (p) { if (p) D.MAX_LEVEL = LB.cap(p); return origAddExp.apply(C.Prog, arguments); };
  var origSetPlayer = C.Game.setPlayer;
  C.Game.setPlayer = function (p) { var r = origSetPlayer.apply(C.Game, arguments); try { V5.ensure(p); LB.sync(p); } catch (e) { } return r; };

  LB.body = function () {
    var p = P();
    var st = LB.stage(p), cap = LB.cap(p);
    var html = '<div class="rebirth-hero"><div class="rh-lbl">LIMIT BREAK</div><div class="rh-num">' + (st >= 4 ? '♾️ 초월' : '레벨 상한 ' + cap) + '</div>' +
      '<p class="tiny dim" style="margin-top:6px">현재 Lv.' + p.level + ' · 돌파 단계 <b id="lb-stage">' + st + '</b> / 4' + (st >= 4 ? ' · 초월 성장 +' + (Math.max(0, p.level - LB.TRANS_START) * LB.TRANS_PER.atk * 100).toFixed(1) + '%' : '') + '</p></div>';
    html += LB.QUESTS.map(function (q) {
      var done = st >= q.stage, cur = st + 1 === q.stage;
      var pr = LB.progress(p, q);
      return '<div class="perk-row lb-q' + (done ? ' done' : cur ? ' cur' : ' lock') + '" data-lb="' + q.stage + '"><span class="pk-ico">' + (done ? '✅' : q.icon) + '</span>' +
        '<div class="pk-txt"><b>' + q.name + ' <span class="tag ' + (done ? 'green' : 'dim') + '">상한 ' + (q.cap >= 9999 ? '∞' : q.cap) + '</span></b><span>' + q.desc + '</span>' +
        '<div class="lb-goals">' + pr.goals.map(function (g) { return '<span class="tag ' + (g.done || done ? 'green' : 'dim') + '">' + (g.done || done ? '✓ ' : '') + g.name + ' ' + U.fmt(g.cur) + '/' + U.fmt(g.max) + '</span>'; }).join('') + '</div></div>' +
        (cur ? '<button class="btn ' + (pr.ready && pr.gold ? 'btn-primary' : 'btn-ghost') + ' btn-sm" id="lb-claim"' + (pr.ready && pr.gold ? '' : ' disabled') + ' onclick="C.V5.LB.claimUI()">🔓 돌파 · 🪙' + U.fmt(q.gold) + '</button>' : '') + '</div>';
    }).join('');
    return { body: html, footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' };
  };
  LB.open = function () { UI.open({ title: '한계 돌파', sub: '승급/돌파 퀘스트 · 레벨 상한 해제 · 초월 성장', wide: true, build: LB.body }); };
  LB.claimUI = function () {
    var r = LB.claim(P());
    if (!r.ok) { UI.toast(r.msg, 'red'); return; }
    C.Audio.play('levelup');
    UI.toast(r.stage >= 4 ? '♾️ 초월! 레벨 상한이 사라졌습니다.' : '🔓 한계 돌파! 레벨 상한 ' + r.cap, 'violet');
    save(); UI.refresh(); if (UI.screen === 'lobby') UI.renderLobby();
  };

  /* ══════════════════════════════════════════════
     8-4. 유물 · 제작
     ══════════════════════════════════════════════ */
  var Relic = (V5.Relic = {});
  Relic.MAX = 10;
  Relic.LIST = [
    { id: 'r_sun', name: '태양의 파편', icon: '☀️', stat: 'atk', per: 0.03, desc: '공격력 +3% / Lv', mats: { mat_slime: 10 } },
    { id: 'r_moon', name: '달의 눈물', icon: '🌙', stat: 'hp', per: 0.04, desc: '최대 체력 +4% / Lv', mats: { mat_goblin: 8 } },
    { id: 'r_coin', name: '탐욕의 금화', icon: '🪙', stat: 'gold', per: 0.05, desc: '골드 획득 +5% / Lv', mats: { mat_goblin: 6, mat_slime: 6 } },
    { id: 'r_glass', name: '시간의 모래시계', icon: '⌛', stat: 'exp', per: 0.04, desc: '경험치 +4% / Lv', mats: { mat_forest: 6 } },
    { id: 'r_fang', name: '맹수의 송곳니', icon: '🦷', stat: 'crit', per: 0.01, desc: '치명타 +1% / Lv', mats: { mat_forest: 8 } },
    { id: 'r_shell', name: '거북 등껍질', icon: '🐢', stat: 'def', per: 0.05, desc: '방어력 +5% / Lv', mats: { mat_lava: 5 } },
    { id: 'r_feather', name: '바람의 깃털', icon: '🪶', stat: 'spd', per: 0.015, desc: '이동속도 +1.5% / Lv', mats: { mat_lava: 4, mat_forest: 4 } },
    { id: 'r_crown', name: '망각의 왕관', icon: '👑', stat: 'drop', per: 0.03, desc: '드롭률 +3% / Lv', mats: { mat_rift: 5 }, core: 1 }
  ];
  Relic.MAP = {}; Relic.LIST.forEach(function (r) { Relic.MAP[r.id] = r; });
  Relic.cost = function (r, lv) {
    var mats = {};
    Object.keys(r.mats).forEach(function (k) { mats[k] = Math.ceil(r.mats[k] * (1 + lv * 0.5)); });
    var c = { gold: Math.floor(5000 * Math.pow(lv + 1, 1.7)), shards: 3 + lv * 2, mats: mats };
    if (r.core) c.core = r.core + Math.floor(lv / 3);
    return c;
  };
  Relic.lack = function (p, c) {
    var out = [];
    if ((p.gold || 0) < c.gold) out.push('골드 ' + U.fmt(c.gold));
    if (C.Prog.countItem(p, 'relic_shard') < c.shards) out.push('유물 파편 ×' + c.shards);
    if (c.core && C.Prog.countItem(p, 'relic_core') < c.core) out.push('유물 핵 ×' + c.core);
    Object.keys(c.mats).forEach(function (k) { if (C.Prog.countItem(p, k) < c.mats[k]) out.push(D.ITEMS[k].name + ' ×' + c.mats[k]); });
    return out;
  };
  Relic.forge = function (p, id) {
    V5.ensure(p);
    var r = Relic.MAP[id];
    if (!r) return { ok: false, msg: '알 수 없는 유물입니다.' };
    var lv = p.relics[id] || 0;
    if (lv >= Relic.MAX) return { ok: false, msg: '최대 강화 유물입니다.' };
    var c = Relic.cost(r, lv);
    var lack = Relic.lack(p, c);
    if (lack.length) return { ok: false, msg: '부족: ' + lack.join(', ') };
    p.gold -= c.gold;
    C.Prog.takeItem(p, 'relic_shard', c.shards);
    if (c.core) C.Prog.takeItem(p, 'relic_core', c.core);
    Object.keys(c.mats).forEach(function (k) { C.Prog.takeItem(p, k, c.mats[k]); });
    p.relics[id] = lv + 1;
    return { ok: true, lv: lv + 1, made: lv === 0 };
  };
  Relic.bonus = function (p) {
    var b = { atk: 0, hp: 0, gold: 0, exp: 0, crit: 0, def: 0, spd: 0, drop: 0 };
    if (!p || !p.relics) return b;
    Object.keys(p.relics).forEach(function (id) { var r = Relic.MAP[id]; var lv = p.relics[id] || 0; if (r && lv > 0) b[r.stat] += r.per * lv; });
    return b;
  };
  /* 제작(소모품) 레시피 */
  Relic.RECIPES = [
    { id: 'c_potion', out: 'potion_hp2', n: 3, gold: 600, mats: { mat_slime: 5 } },
    { id: 'c_mana', out: 'potion_mp2', n: 3, gold: 700, mats: { mat_slime: 4, mat_goblin: 1 } },
    { id: 'c_luck', out: 'scroll_luck', n: 1, gold: 3000, mats: { mat_forest: 3, relic_shard: 1 } },
    { id: 'c_protect', out: 'scroll_protect', n: 1, gold: 20000, mats: { mat_lava: 5, relic_shard: 3 } },
    { id: 'c_core', out: 'relic_core', n: 1, gold: 50000, mats: { relic_shard: 20, mat_rift: 5 } }
  ];
  Relic.craft = function (p, rid) {
    var r = Relic.RECIPES.find(function (x) { return x.id === rid; });
    if (!r) return { ok: false, msg: '레시피가 없습니다.' };
    var lack = [];
    if ((p.gold || 0) < r.gold) lack.push('골드 ' + U.fmt(r.gold));
    Object.keys(r.mats).forEach(function (k) { if (C.Prog.countItem(p, k) < r.mats[k]) lack.push(D.ITEMS[k].name + ' ×' + r.mats[k]); });
    if (lack.length) return { ok: false, msg: '부족: ' + lack.join(', ') };
    p.gold -= r.gold;
    Object.keys(r.mats).forEach(function (k) { C.Prog.takeItem(p, k, r.mats[k]); });
    C.Prog.giveItem(p, r.out, r.n);
    return { ok: true, item: r.out, n: r.n };
  };
  function matsHtml(p, mats) { return Object.keys(mats).map(function (k) { var ok = C.Prog.countItem(p, k) >= mats[k]; return '<span class="cost ' + (ok ? 'ok' : 'no') + '">' + D.ITEMS[k].icon + '×' + mats[k] + '</span>'; }).join(' '); }
  Relic.tab = 'relic';
  Relic.body = function () {
    var p = P(); V5.ensure(p);
    var b = Relic.bonus(p);
    var html = '<div class="tabs"><button class="' + (Relic.tab === 'relic' ? 'on' : '') + '" data-rtab="relic" onclick="C.V5.Relic.tab=\'relic\';C.UI.refresh()">🏺 유물</button><button class="' + (Relic.tab === 'craft' ? 'on' : '') + '" data-rtab="craft" onclick="C.V5.Relic.tab=\'craft\';C.UI.refresh()">⚒️ 제작</button></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><span class="res-pill"><span class="ico">🪙</span>' + U.fmt(p.gold) + '</span><span class="res-pill"><span class="ico">🧩</span><span id="relic-shards">' + C.Prog.countItem(p, 'relic_shard') + '</span></span><span class="res-pill"><span class="ico">🔶</span>' + C.Prog.countItem(p, 'relic_core') + '</span>' +
      '<span class="tiny dim">유물 파편: 보물상자 · 미믹 · 무한의 탑 · 레이드 · 정예 몬스터</span></div>';
    if (Relic.tab === 'craft') {
      html += Relic.RECIPES.map(function (r) {
        var it = D.ITEMS[r.out];
        return '<div class="gear-row" data-recipe="' + r.id + '"><span class="gico">' + it.icon + '</span><div class="gtxt"><div class="gn">' + it.name + ' ×' + r.n + '</div><div class="gd">' + matsHtml(p, r.mats) + ' <span class="cost ' + (p.gold >= r.gold ? 'ok' : 'no') + '">🪙' + U.fmt(r.gold) + '</span></div></div>' +
          '<button class="btn btn-primary btn-sm" onclick="C.V5.Relic.craftUI(\'' + r.id + '\')">제작</button></div>';
      }).join('');
    } else {
      html += '<div class="tiny" style="margin-bottom:8px;color:#9df3c8">유물 효과 합계: ' + ['atk', 'hp', 'def', 'gold', 'exp', 'crit', 'spd', 'drop'].filter(function (k) { return b[k]; }).map(function (k) { return k + ' +' + (b[k] * 100).toFixed(1) + '%'; }).join(' · ') + (Object.keys(b).some(function (k) { return b[k]; }) ? '' : '없음') + '</div>' +
        Relic.LIST.map(function (r) {
          var lv = p.relics[r.id] || 0, c = Relic.cost(r, lv);
          return '<div class="gear-row relic-row" data-relic="' + r.id + '"><span class="gico">' + r.icon + '</span><div class="gtxt"><div class="gn">' + r.name + ' <span class="tag ' + (lv ? 'gold' : 'dim') + '">' + (lv ? 'Lv.' + lv : '미보유') + '</span></div>' +
            '<div class="gd">' + r.desc + ' · ' + (lv >= Relic.MAX ? '최대' : '🧩×' + c.shards + (c.core ? ' 🔶×' + c.core : '') + ' ' + matsHtml(p, c.mats) + ' 🪙' + U.fmt(c.gold)) + '</div></div>' +
            '<button class="btn ' + (lv ? 'btn-cyan' : 'btn-primary') + ' btn-sm"' + (lv >= Relic.MAX ? ' disabled' : '') + ' onclick="C.V5.Relic.forgeUI(\'' + r.id + '\')">' + (lv ? '강화' : '제작') + '</button></div>';
        }).join('');
    }
    return { body: html, footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' };
  };
  Relic.open = function (tab) { if (tab) Relic.tab = tab; UI.open({ title: '유물 · 제작', sub: '재료를 모아 영구 유물과 소모품을 만든다', wide: true, build: Relic.body }); };
  Relic.forgeUI = function (id) {
    var p = P(), r = Relic.forge(p, id);
    if (!r.ok) { UI.toast(r.msg, 'red'); return; }
    C.Audio.play('great');
    UI.toast((r.made ? '🏺 유물 제작: ' : '🏺 유물 강화: ') + Relic.MAP[id].name + ' Lv.' + r.lv, 'gold');
    var w = C.Game.world; if (w && w.player) C.Player.restat(w.player);
    save(p); UI.refresh();
  };
  Relic.craftUI = function (rid) {
    var p = P(), r = Relic.craft(p, rid);
    if (!r.ok) { UI.toast(r.msg, 'red'); return; }
    C.Audio.play('coin');
    UI.toast('⚒️ 제작 완료: ' + D.ITEMS[r.item].name + ' ×' + r.n, 'green');
    save(p); UI.refresh();
  };

  /* ── 스탯 주입: 유물 · 초월 성장 (신규 필드가 없으면 원본과 완전히 동일) ── */
  var origCompute = C.Stats.compute;
  C.Stats.compute = function (p) {
    var st = origCompute.apply(C.Stats, arguments);
    if (!p) return st;
    if (p.relics) {
      var b = Relic.bonus(p);
      if (b.atk) st.atk *= 1 + b.atk;
      if (b.hp) st.hpMax *= 1 + b.hp;
      if (b.def) st.def *= 1 + b.def;
      if (b.spd) st.spd *= 1 + b.spd;
      if (b.crit) st.crit = U.clamp(st.crit + b.crit, 0, 0.85);
      if (b.gold) st.goldMul += b.gold;
      if (b.exp) st.expMul += b.exp;
      if (b.drop) st.dropMul += b.drop;
    }
    if (LB.stage(p) >= 4 && p.level > LB.TRANS_START) {
      var over = p.level - LB.TRANS_START;
      st.atk *= 1 + over * LB.TRANS_PER.atk;
      st.hpMax *= 1 + over * LB.TRANS_PER.hp;
    }
    return st;
  };

  /* ══════════════════════════════════════════════
     8-1. 무한의 탑 (도전 던전)
     ══════════════════════════════════════════════ */
  var Tower = (V5.Tower = {});
  Tower.TIME = 120;                /* 층 제한 시간(초) */
  /* v2.4: 필요 처치 수 감소 (기존 min(30, 8+floor(f/3)) → min(20, 5+floor(f/4))) */
  Tower.goal = function (f) { return Math.min(20, 5 + Math.floor(f / 4)); };
  Tower.goalV23 = function (f) { return Math.min(30, 8 + Math.floor(f / 3)); };
  /* v2.4: 한 층에서 더 많이 · 더 자주 생성 (기존 최대 14 · 간격 1.0~2.2초) */
  Tower.SPAWN_MAX = 22;              /* 층 동시 생존 최대 */
  Tower.SPAWN_BONUS = 6;             /* 사냥터 기본 spawn + 6 */
  Tower.SPAWN_GAP = [0.3, 0.65];     /* 재생성 간격(초) */
  Tower.SPAWN_BURST = 2;             /* 재생성 시 한 번에 생성되는 수 */
  Tower.spawnCount = function (base) { return Math.min(Tower.SPAWN_MAX, (base.spawn || 9) + Tower.SPAWN_BONUS); };
  Tower.scale = function (f) {
    var band = (f - 1) % 10, cycle = Math.floor((f - 1) / 50);
    return { hp: (1 + 0.15 * band) * Math.pow(1.6, cycle), atk: (1 + 0.08 * band) * Math.pow(1.4, cycle), reward: 1 + 0.1 * band };
  };
  Tower.zoneFor = function (f) { return D.ZONES[Math.min(D.ZONES.length - 1, Math.floor((f - 1) / 10))] || D.ZONES[0]; };
  Tower.isBoss = function (f) { return f % 10 === 0; };
  Tower.bossFor = function (f) { return D.BOSSES[Math.max(0, Math.min(D.BOSSES.length - 1, Math.floor(f / 10) - 1))]; };
  Tower.reward = function (f) {
    var sc = Tower.scale(f);
    return { gold: Math.floor(600 * Math.pow(f, 1.35) * sc.reward), stones: 5 + f * 2, shards: 1 + Math.floor(f / 5) + (Tower.isBoss(f) ? 3 : 0), dia: Tower.isBoss(f) ? 5 : 0 };
  };
  Tower.start = function (floor) {
    var p = P(); if (!p) return false;
    V5.ensure(p);
    floor = Math.max(1, Math.min((p.tower.best || 0) + 1, parseInt(floor, 10) || ((p.tower.best || 0) + 1)));
    var base = Tower.zoneFor(floor);
    var zone = U.clone(base);
    zone.name = '무한의 탑 ' + floor + '층';
    zone.towerBase = base.id;
    zone.spawn = Tower.isBoss(floor) ? 4 : Tower.spawnCount(base);
    var boss = Tower.isBoss(floor) ? Tower.bossFor(floor) : null;
    var world = C.Game.makeWorld('hunt', zone, boss);
    world.tower = { floor: floor, kills: 0, goal: boss ? 1 : Tower.goal(floor), time: 0, limit: Tower.TIME + (boss ? 60 : 0), done: false, scale: Tower.scale(floor), boss: !!boss };
    C.Game.enterWorld(world);
    if (boss) {
      var bb = C.Boss.spawn(world, boss, world.w / 2, 240, world.tower.scale.hp * 0.8);
      FX.text(world.w / 2, 320, '🗼 ' + floor + '층 수호자 · ' + boss.name, boss.color, { size: 24, life: 2.2 });
      void bb;
    } else FX.text(world.w / 2, world.h / 2 - 140, '🗼 무한의 탑 ' + floor + '층 — ' + world.tower.goal + '마리 처치', '#ffe9a3', { size: 22, life: 2 });
    world.onKill = function (m) { if (world.tower && !world.tower.done && !m.def.v5chest && !m.def.v5mimicBox) { world.tower.kills++; Tower.check(world); } };
    V5.renderGoal();
    return true;
  };
  Tower.check = function (world) {
    var t = world.tower;
    if (!t || t.done) return;
    if (!t.boss && t.kills >= t.goal) Tower.finish(world, true);
  };
  Tower.finish = function (world, win) {
    var t = world.tower, p = world.pdata;
    if (!t || t.done) return;
    t.done = true; t.win = win;
    V5.ensure(p);
    var rw = null;
    if (win) {
      rw = Tower.reward(t.floor);
      p.gold += rw.gold; p.stones += rw.stones;
      C.Prog.giveItem(p, 'relic_shard', rw.shards);
      if (rw.dia && C.V4) C.V4.addDia(p, rw.dia, '탑 ' + t.floor + '층');
      var first = t.floor > (p.tower.best || 0);
      p.tower.best = Math.max(p.tower.best || 0, t.floor);
      p.tower.clears = (p.tower.clears || 0) + 1;
      t.reward = rw; t.first = first;
      C.Audio.play('victory');
      FX.text(world.player.x, world.player.y - 90, '🗼 ' + t.floor + '층 돌파!', '#ffe9a3', { size: 26, life: 2 });
      C.bus.emit('tower:clear', { floor: t.floor });
    }
    save(p);
    V5.renderGoal();
    setTimeout(function () { Tower.result(world); }, win ? 900 : 600);
  };
  Tower.result = function (world) {
    var t = world.tower;
    if (C.Game.world !== world) return;
    UI.open({
      title: t.win ? '🗼 ' + t.floor + '층 돌파!' : '🗼 ' + t.floor + '층 실패', narrow: true,
      build: function () {
        var rw = t.reward;
        return {
          body: '<div style="text-align:center"><div style="font-size:46px">' + (t.win ? '🏆' : '💫') + '</div>' +
            '<p class="tiny dim" style="margin-top:6px">최고 기록 ' + (P().tower.best || 0) + '층 · 처치 ' + t.kills + (t.boss ? '' : '/' + t.goal) + ' · ' + U.time(t.time) + '</p></div>' +
            (rw ? '<div class="reward-list" id="tower-reward"><div><span>🪙 골드</span><b>+' + U.fmt(rw.gold) + '</b></div><div><span>💎 강화석</span><b>+' + U.fmt(rw.stones) + '</b></div><div><span>🧩 유물 파편</span><b>+' + rw.shards + '</b></div>' + (rw.dia ? '<div><span>💠 다이아</span><b>+' + rw.dia + '</b></div>' : '') + '</div>' : '<p style="text-align:center;margin-top:8px">' + (t.timeout ? '제한 시간이 지났습니다.' : '쓰러졌습니다.') + '</p>'),
          footer: '<button class="btn btn-ghost" onclick="C.UI.close();C.Game.toLobby()">마을로</button>' +
            (t.win ? '<button class="btn btn-primary" id="tower-next" onclick="C.UI.close();C.V5.Tower.start(' + (t.floor + 1) + ')">다음 층 (' + (t.floor + 1) + '층)</button>' : '<button class="btn btn-primary" id="tower-retry" onclick="C.UI.close();C.V5.Tower.start(' + t.floor + ')">재도전</button>')
        };
      }
    });
  };
  Tower.body = function () {
    var p = P(); V5.ensure(p);
    var next = (p.tower.best || 0) + 1;
    var rw = Tower.reward(next);
    var floors = [];
    for (var f = Math.max(1, next - 4); f <= next; f++) floors.push(f);
    return {
      body: '<div class="rebirth-hero"><div class="rh-lbl">INFINITE TOWER</div><div class="rh-num">최고 ' + (p.tower.best || 0) + '층</div>' +
        '<p class="tiny dim" style="margin-top:6px">일반 층: 제한 시간 ' + Tower.TIME + '초 안에 목표 수 처치 · 10층마다 수호자(보스) · 층이 오를수록 몬스터 체력/공격 증가</p></div>' +
        '<div class="card-h"><span class="ico">🗼</span> 도전할 층 <span class="line"></span><span class="tiny dim">다음 층 보상: 🪙' + U.fmt(rw.gold) + ' · 💎' + rw.stones + ' · 🧩' + rw.shards + (rw.dia ? ' · 💠' + rw.dia : '') + '</span></div>' +
        '<div class="tower-floors">' + floors.map(function (f) {
          return '<button class="btn ' + (f === next ? 'btn-primary' : 'btn-ghost') + ' btn-sm" data-floor="' + f + '" onclick="C.UI.close();C.V5.Tower.start(' + f + ')">' + (Tower.isBoss(f) ? '👑 ' : '') + f + '층' + (f === next ? ' (도전)' : '') + '</button>';
        }).join('') + '</div>',
      footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button><button class="btn btn-primary" id="tower-go" onclick="C.UI.close();C.V5.Tower.start(' + next + ')">🗼 ' + next + '층 도전</button>'
    };
  };
  Tower.open = function () { UI.open({ title: '무한의 탑', sub: '끝없는 도전 던전 · 층별 보상', wide: true, build: Tower.body }); };

  /* 탑 몬스터 스케일링 (체력·공격·보상) — 탑 밖에서는 원본 그대로 */
  var origSpawn = C.Mon.spawn;
  C.Mon.spawn = function (world, id, x, y, opts) {
    var m = origSpawn.apply(C.Mon, arguments);
    if (m && world && world.tower && !m.def.v5chest) {
      var sc = world.tower.scale;
      m.hp *= sc.hp; m.maxHp *= sc.hp;
      m.def = Object.assign({}, m.def, { atk: m.def.atk * sc.atk, exp: Math.round(m.def.exp * sc.reward), gold: Math.round(m.def.gold * sc.reward) });
    }
    return m;
  };

  /* ══════════════════════════════════════════════
     8-3. 일일 · 주간 보스 레이드
     ══════════════════════════════════════════════ */
  var Raid = (V5.Raid = {});
  Raid.DEF = {
    daily: { name: '일일 레이드', icon: '⚔️', hp: 1.6, gold: 2, stones: 2, shards: 4, dia: 10 },
    weekly: { name: '주간 레이드', icon: '🐲', hp: 3.0, gold: 5, stones: 5, shards: 12, dia: 30, core: 1 }
  };
  Raid.key = function (kind) { return kind === 'weekly' ? V5.week() : V5.today(); };
  Raid.bossFor = function (p, kind) {
    var list = D.BOSSES.filter(function (b) { return b.reqLevel <= Math.max(8, p.level); });
    if (!list.length) list = [D.BOSSES[0]];
    if (kind === 'weekly') return list[list.length - 1];
    var d = new Date();
    return list[(d.getDate() + d.getMonth()) % list.length];
  };
  Raid.done = function (p, kind) { V5.ensure(p); return p.raids[kind] === Raid.key(kind); };
  Raid.start = function (kind) {
    var p = P(); if (!p) return false;
    kind = kind === 'weekly' ? 'weekly' : 'daily';
    if (Raid.done(p, kind)) { UI.toast(Raid.DEF[kind].name + '는 이미 클리어했습니다. (' + (kind === 'weekly' ? '매주 월요일' : '매일 자정') + ' 초기화)', 'dim'); return false; }
    var b = Raid.bossFor(p, kind), R = Raid.DEF[kind];
    var world = C.Game.makeWorld('boss', null, b);
    world.raid = { id: kind, kind: kind, name: R.name + ' · ' + b.name, boss: b.id };
    C.Game.enterWorld(world);
    C.Boss.spawn(world, b, world.w / 2, world.h * 0.3, R.hp);
    FX.text(world.w / 2, world.h * 0.3 - 150, R.icon + ' ' + R.name + ' — ' + b.name, b.color, { size: 26, life: 2.4 });
    C.Audio.play('boss');
    V5.renderGoal();
    return true;
  };
  Raid.grant = function (world) {
    var r = world.raid, p = world.pdata;
    if (!r || r.granted) return;
    r.granted = true;
    var b = D.BMAP[r.boss] || world.boss.def, R = Raid.DEF[r.kind];
    var rw = { gold: Math.round(b.gold * R.gold), stones: Math.round(b.stones * R.stones), shards: R.shards, dia: R.dia, core: R.core || 0 };
    p.gold += rw.gold; p.stones += rw.stones;
    C.Prog.giveItem(p, 'relic_shard', rw.shards);
    if (rw.core) C.Prog.giveItem(p, 'relic_core', rw.core);
    if (C.V4) C.V4.addDia(p, rw.dia, R.name);
    V5.ensure(p);
    p.raids[r.kind] = Raid.key(r.kind);
    p.raids.clears = (p.raids.clears || 0) + 1;
    r.reward = rw;
    world.rewards = world.rewards || {};
    world.rewards.gold = (world.rewards.gold || 0) + rw.gold;
    world.rewards.stones = (world.rewards.stones || 0) + rw.stones;
    UI.toast(R.icon + ' ' + R.name + ' 클리어! 🪙+' + U.fmt(rw.gold) + ' 💎+' + rw.stones + ' 🧩+' + rw.shards, 'gold');
    save(p);
  };
  Raid.body = function () {
    var p = P(); V5.ensure(p);
    return {
      body: ['daily', 'weekly'].map(function (k) {
        var R = Raid.DEF[k], b = Raid.bossFor(p, k), done = Raid.done(p, k);
        return '<div class="perk-row raid-row" data-raid="' + k + '"><span class="pk-ico">' + R.icon + '</span><div class="pk-txt"><b>' + R.name + ' · ' + b.emoji + ' ' + b.name + ' <span class="tag ' + (done ? 'green' : 'dim') + '">' + (done ? '클리어' : '도전 가능') + '</span></b>' +
          '<span>보스 체력 ×' + R.hp + ' · 보상: 골드 ×' + R.gold + ' · 강화석 ×' + R.stones + ' · 🧩' + R.shards + ' · 💠' + R.dia + (R.core ? ' · 🔶' + R.core : '') + ' · ' + (k === 'weekly' ? '매주 월요일 초기화' : '매일 자정 초기화') + '</span></div>' +
          '<button class="btn ' + (done ? 'btn-ghost' : 'btn-primary') + ' btn-sm" id="raid-' + k + '"' + (done ? ' disabled' : '') + ' onclick="C.UI.close();C.V5.Raid.start(\'' + k + '\')">도전</button></div>';
      }).join('') + '<p class="tiny dim" style="margin-top:8px">레이드 보스는 현재 레벨에 맞춰 선정됩니다. 파티원과 함께라면 멀티 보스 방에서 협력 보너스도 받을 수 있습니다.</p>',
      footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>'
    };
  };
  Raid.open = function () { UI.open({ title: '보스 레이드', sub: '일일 · 주간 강화 보스 · 특별 보상', wide: true, build: Raid.body }); };

  /* 보스 처치 / 사망 흐름 연결 */
  var origOnBossKill = C.Game.onBossKill;
  C.Game.onBossKill = function (b) {
    var w = this.world;
    if (w && w.tower) {
      w.bossDead = true; b.dead = true;
      if (w.tower.boss) { w.tower.kills++; Tower.finish(w, true); }
      return;
    }
    if (w && w.raid) Raid.grant(w);
    return origOnBossKill.apply(this, arguments);
  };
  var origOnDeath = C.Game.onPlayerDeath;
  C.Game.onPlayerDeath = function () {
    var w = this.world;
    if (w && w.tower && !w.tower.done) { Tower.finish(w, false); return; }
    return origOnDeath.apply(this, arguments);
  };

  /* ══════════════════════════════════════════════
     8-2. 돌발 필드 이벤트 · 보물상자 · 미믹
     ══════════════════════════════════════════════ */
  var Ev = (V5.Events = {});
  Ev.FIRST = [35, 60];      /* 첫 이벤트까지(초) */
  Ev.GAP = [70, 120];       /* 이후 간격(초) */
  Ev.MIMIC_CHANCE = 0.3;
  Ev.KINDS = ['chest', 'goldrush', 'rift'];
  Ev.zoneIdx = function (w) { var i = D.ZONES.findIndex(function (z) { return z.id === (w.zone && (w.zone.towerBase || w.zone.id)); }); return Math.max(0, i); };
  Ev.eligible = function (w) { return w && w.kind === 'hunt' && w.zone && !w.multi && !w.tower && !w.pvp && !w.boss; };
  Ev.trigger = function (w, kind, opts) {
    w = w || C.Game.world;
    if (!w || !w.player) return null;
    opts = opts || {};
    kind = kind || U.pick(Ev.KINDS);
    var zi = Ev.zoneIdx(w), pl = w.player;
    var ev = { kind: kind, t: 0, dur: kind === 'chest' ? 45 : kind === 'goldrush' ? 40 : 30, kills: 0, goal: 0, done: false };
    if (kind === 'chest') {
      var n = opts.n || 3;
      ev.left = n;
      for (var i = 0; i < n; i++) {
        var mim = opts.mimic != null ? (opts.mimic === true || opts.mimic === i) : Math.random() < Ev.MIMIC_CHANCE;
        var ang = (i / n) * Math.PI * 2 + 0.4;
        var x = U.clamp(pl.x + Math.cos(ang) * 210, 90, w.w - 90), y = U.clamp(pl.y + Math.sin(ang) * 160, 90, w.h - 90);
        var m = C.Mon.spawn(w, mim ? 'v5_mimic_box' : 'v5_chest', x, y, { summon: true });
        if (m) { m.hp = m.maxHp = (mim ? 160 : 30) * Math.pow(3.2, zi); m.v5ev = ev; m.v5zone = zi; FX.warp(x, y, '#ffd166'); }
      }
      ev.text = '📦 보물상자 출현! 열어 보세요 (미믹 주의)';
    } else if (kind === 'goldrush') {
      ev.goal = 4;
      for (var j = 0; j < ev.goal; j++) { var gm = C.Game.spawnMonster(w, false); if (gm) { gm.elite = true; gm.hp *= 3.2; gm.maxHp *= 3.2; gm.v5rush = ev; } }
      ev.text = '💰 황금 러시! 정예 몬스터 처치 시 골드 ×3';
    } else {
      ev.goal = 12;
      ev.text = '🌀 균열 도전! 30초 안에 12마리 처치';
    }
    w.v5event = ev;
    p5().fieldEvents.events++;
    FX.text(pl.x, pl.y - 110, ev.text, '#ffe9a3', { size: 18, life: 2.4 });
    C.Audio.play('boss');
    V5.renderGoal();
    return ev;
  };
  function p5() { return V5.ensure(P()) || {}; }
  Ev.reward = function (w, kind, m) {
    var p = w.pdata, zi = Ev.zoneIdx(w), mul = Math.pow(3, zi);
    var g, s, sh;
    if (kind === 'chest') { g = Math.round(400 * mul * U.rand(0.8, 1.4)); s = 3 + zi * 3; sh = 1 + Math.floor(Math.random() * 2); p.fieldEvents.chests++; }
    else if (kind === 'mimic') { g = Math.round(1500 * mul); s = 10 + zi * 6; sh = 5; p.fieldEvents.mimics++; C.Prog.giveItem(p, Math.random() < 0.5 ? 'scroll_luck' : 'potion_hp2', 1); }
    else if (kind === 'rift') { g = Math.round(1000 * mul); s = 12 + zi * 5; sh = 3; }
    else { g = 0; s = 0; sh = 0; }
    p.gold += g; p.stones += s;
    if (sh) C.Prog.giveItem(p, 'relic_shard', sh);
    var x = m ? m.x : w.player.x, y = m ? m.y : w.player.y;
    FX.text(x, y - 60, '+' + U.fmt(g) + ' G · 💎' + s + (sh ? ' · 🧩' + sh : ''), '#ffd166', { size: 15, life: 1.6 });
    Ev.last = { kind: kind, gold: g, stones: s, shards: sh };
    return Ev.last;
  };
  Ev.end = function (w, win) {
    var ev = w.v5event;
    if (!ev || ev.done) return;
    ev.done = true;
    if (ev.kind === 'rift' && win) { Ev.reward(w, 'rift'); UI.toast('🌀 균열 도전 성공!', 'violet'); }
    else if (ev.kind === 'rift') UI.toast('🌀 균열이 닫혔습니다…', 'dim');
    setTimeout(function () { if (w.v5event === ev) { w.v5event = null; V5.renderGoal(); } }, 1500);
    V5.renderGoal();
  };
  /* 미믹: 첫 타격에 정체를 드러낸다 */
  var origHit = C.Combat.hitMonster;
  C.Combat.hitMonster = function (world, m) {
    if (m && m.def && m.def.v5mimicBox && !m.dead) {
      var zi = m.v5zone || 0, mul = Math.pow(3.2, zi);
      m.def = Object.assign({}, D.MONSTERS.v5_mimic, { atk: D.MONSTERS.v5_mimic.atk * Math.pow(2.6, zi), spd: 150 });
      m.summon = false;
      FX.text(m.x, m.y - 50, '미믹이다!', '#ff6b78', { size: 20, life: 1.4 });
      FX.ring(m.x, m.y, 10, 90, '#ff6b78', { life: 0.5, width: 5 });
      m.v5revealed = true;
      void mul;
    }
    return origHit.apply(C.Combat, arguments);
  };
  var origKill = C.Combat.killMonster;
  C.Combat.killMonster = function (world, m) {
    var was = m && !m.dead;
    var r = origKill.apply(C.Combat, arguments);
    if (!was || !world || !m) return r;
    try {
      var ev = m.v5ev || world.v5event;
      if (m.def.v5chest) { Ev.reward(world, 'chest', m); if (ev) { ev.left--; if (ev.left <= 0) Ev.end(world, true); } }
      else if (m.def.v5mimic) { Ev.reward(world, 'mimic', m); UI.toast('👹 미믹 처치! 큰 보상 획득', 'gold'); if (ev) { ev.left--; if (ev.left <= 0) Ev.end(world, true); } }
      else {
        if (m.v5rush && !m.v5rush.done) {
          var bonus = Math.round(m.def.gold * 2.2 * 2 * (world.player.stats.goldMul || 1));
          world.pdata.gold += bonus;
          FX.text(m.x, m.y - 70, '💰 +' + U.fmt(bonus), '#ffd166', { size: 16 });
          m.v5rush.kills++;
          if (m.v5rush.kills >= m.v5rush.goal) Ev.end(world, true);
        }
        if (world.v5event && world.v5event.kind === 'rift' && !world.v5event.done) {
          world.v5event.kills++;
          if (world.v5event.kills >= world.v5event.goal) Ev.end(world, true);
        }
        /* 정예 몬스터는 유물 파편을 떨어뜨린다 */
        if (m.elite && Math.random() < 0.35) C.Prog.giveItem(world.pdata, 'relic_shard', 1);
      }
    } catch (e) { }
    V5.renderGoal();
    return r;
  };
  /* 보물상자 · 미믹 그리기 */
  var origDraw = C.Mon.draw;
  C.Mon.draw = function (ctx, m, t) {
    if (!m || !m.def || (m.def.shape !== 'chest' && m.def.shape !== 'mimic')) return origDraw.apply(C.Mon, arguments);
    var s = 22, flash = m.hitFlash > 0;
    C.Art.shadow(ctx, m.x, m.y + 16, 22, 0.3);
    ctx.save();
    ctx.translate(m.x, m.y + Math.sin(t * 3 + (m.ph || 0)) * (m.def.shape === 'mimic' ? 3 : 1));
    var wood = flash ? '#ffffff' : (m.def.shape === 'mimic' ? '#7a3b2a' : '#8a5a2b'), gold = '#ffd166';
    ctx.fillStyle = wood; ctx.fillRect(-s, -s * 0.6, s * 2, s * 1.4);
    ctx.fillStyle = gold; ctx.fillRect(-s, -s * 0.15, s * 2, 4); ctx.fillRect(-3, -s * 0.3, 6, 10);
    if (m.def.shape === 'mimic') {
      var open = 0.35 + Math.abs(Math.sin(t * 6)) * 0.4;
      ctx.fillStyle = flash ? '#fff' : '#5a1f1f'; ctx.beginPath(); ctx.moveTo(-s, -s * 0.6); ctx.lineTo(s, -s * 0.6); ctx.lineTo(s * 0.9, -s * 0.6 - s * open); ctx.lineTo(-s * 0.9, -s * 0.6 - s * open); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (var i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 6 - 3, -s * 0.6); ctx.lineTo(i * 6, -s * 0.6 - 7); ctx.lineTo(i * 6 + 3, -s * 0.6); ctx.fill(); }
      ctx.fillStyle = '#ff3d5e'; ctx.beginPath(); ctx.arc(-7, -s * 0.6 - s * open * 0.6, 3, 0, 7); ctx.arc(7, -s * 0.6 - s * open * 0.6, 3, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = flash ? '#fff' : '#a8703a'; ctx.beginPath(); ctx.ellipse(0, -s * 0.6, s, s * 0.45, 0, Math.PI, 0); ctx.fill();
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 4);
      ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(0, -s * 0.4, s * 1.2, 0, 7); ctx.fill();
    }
    ctx.restore();
    if (m.hp < m.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(m.x - 22, m.y - 46, 44, 4);
      ctx.fillStyle = m.def.shape === 'mimic' ? '#ff5d6c' : '#ffd166'; ctx.fillRect(m.x - 22, m.y - 46, 44 * U.clamp(m.hp / m.maxHp, 0, 1), 4);
    }
  };

  /* 프레임 훅: 탑 제한 시간 · 이벤트 타이머 · 목표 HUD */
  var origUpdate = C.Game.update;
  C.Game.update = function (dt) {
    var r = origUpdate.apply(this, arguments);
    var w = this.world;
    if (!w || UI.screen !== 'game' || UI.modalOpen || (UI.storyOpen && UI.storyOpen())) return r;
    var gdt = dt * ((C.GM && C.GM.speed) || 1);
    try {
      if (w.tower && !w.tower.done) {
        /* v2.4: 탑 일반 층은 재생성 간격 단축 + 버스트 생성 */
        if (!w.tower.boss && w.zone) {
          var aliveT = 0; for (var ai = 0; ai < w.monsters.length; ai++) if (!w.monsters[ai].dead) aliveT++;
          if (w.spawnT > Tower.SPAWN_GAP[1]) {
            w.spawnT = U.rand(Tower.SPAWN_GAP[0], Tower.SPAWN_GAP[1]);
            for (var bi = 1; bi < Tower.SPAWN_BURST && aliveT + bi < (w.zone.spawn || 8); bi++) C.Game.spawnMonster(w, false);
          }
          w.tower.spawned = (w.tower.spawned || 0);
        }
        w.tower.time += gdt;
        if (w.tower.time >= w.tower.limit) { w.tower.timeout = true; Tower.finish(w, false); }
      }
      if (Ev.eligible(w) && Ev.enabled) {
        if (w.v5evT == null) w.v5evT = U.rand(Ev.FIRST[0], Ev.FIRST[1]);
        if (!w.v5event) { w.v5evT -= gdt; if (w.v5evT <= 0) { w.v5evT = U.rand(Ev.GAP[0], Ev.GAP[1]); Ev.trigger(w); } }
      }
      if (w.v5event && !w.v5event.done) {
        w.v5event.t += gdt;
        if (w.v5event.t >= w.v5event.dur) Ev.end(w, false);
      }
      V5._goalT = (V5._goalT || 0) + dt;
      if (V5._goalT > 0.25) { V5._goalT = 0; V5.renderGoal(); }
    } catch (e) { }
    return r;
  };
  Ev.enabled = true;

  V5.goalText = function () {
    var w = C.Game.world;
    if (!w) return '';
    var parts = [];
    if (w.tower) {
      var t = w.tower;
      parts.push('🗼 ' + t.floor + '층 · ' + (t.boss ? '수호자 처치' : '처치 ' + Math.min(t.kills, t.goal) + '/' + t.goal) + ' · ⏱ ' + Math.max(0, Math.ceil(t.limit - t.time)) + 's' + (t.done ? (t.win ? ' · 돌파!' : ' · 실패') : ''));
    }
    if (w.raid) parts.push((Raid.DEF[w.raid.kind] || {}).icon + ' ' + w.raid.name);
    if (w.v5event) {
      var e = w.v5event;
      parts.push(e.text + (e.kind === 'rift' ? ' (' + e.kills + '/' + e.goal + ')' : e.kind === 'goldrush' ? ' (' + e.kills + '/' + e.goal + ')' : '') + (e.done ? ' · 종료' : ' · ' + Math.max(0, Math.ceil(e.dur - e.t)) + 's'));
    }
    return parts.join('<br>');
  };
  V5.renderGoal = function () {
    var hud = document.getElementById('hud');
    if (!hud) return;
    var el = document.getElementById('v5-goal');
    var txt = V5.goalText();
    if (!txt) { if (el) el.remove(); return; }
    if (!el) { hud.insertAdjacentHTML('beforeend', '<div class="v5-goal" id="v5-goal"></div>'); el = document.getElementById('v5-goal'); }
    if (el._t !== txt) { el.innerHTML = txt; el._t = txt; }
  };

  /* ══════════════════════════════════════════════
     6. 비밀번호 변경 (계정 · 설정)
     ══════════════════════════════════════════════ */
  var Acc = (V5.Account = {});
  Acc.ACCOUNTS_KEY = 'chrono.accounts.v1';
  Acc.change = async function (cur, next, next2) {
    cur = String(cur || ''); next = String(next || ''); next2 = next2 == null ? next : String(next2);
    var sess = C.Auth.session;
    if (!sess || !sess.username) return { ok: false, msg: '로그인이 필요합니다.' };
    if (!cur) return { ok: false, msg: '현재 비밀번호를 입력하세요.' };
    if (next.length < 4) return { ok: false, msg: '새 비밀번호는 4자 이상이어야 합니다.' };
    if (next !== next2) return { ok: false, msg: '새 비밀번호 확인이 일치하지 않습니다.' };
    if (next === cur) return { ok: false, msg: '현재 비밀번호와 다른 비밀번호를 입력하세요.' };
    var username = sess.username;
    var acc = C.Auth.accounts[username];
    var curH = await C.sha256(cur), newH = await C.sha256(next);
    if (C.Auth.isOnline() && C.Net && C.Net.online && C.Net.token) {
      var r = await C.Net.api('/api/auth/change-password', { currentPasswordHash: curH, newPasswordHash: newH }, 'POST');
      if (!r.ok) {
        if (r.netError) return { ok: false, msg: '서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.' };
        return { ok: false, msg: r.msg || '비밀번호를 변경하지 못했습니다.', code: r.code };
      }
      /* Net.api 가 새 토큰을 저장함 → 오프라인 폴백 자격 증명도 새 비밀번호로 교체 */
      if (acc) {
        var s = Acc.salt();
        acc.salt = s;
        acc.hash = await C.sha256(s + ':' + newH);
        acc.offlineHash = acc.hash;
        acc.passwordChangedAt = Date.now();
        U.store.set(Acc.ACCOUNTS_KEY, C.Auth.accounts);
      }
      return { ok: true, online: true, synced: !!(r.data && r.data.synced), revoked: r.data && r.data.revokedSessions };
    }
    /* 오프라인 로컬 계정 */
    if (!acc) return { ok: false, msg: '계정을 찾을 수 없습니다.' };
    var okPw = await C.Auth._verifyLocal(acc, cur);
    if (!okPw) return { ok: false, msg: '현재 비밀번호가 올바르지 않습니다.', code: 'wrong_password' };
    var s2 = Acc.salt();
    acc.salt = s2;
    acc.hash = await C.sha256(s2 + ':' + newH);
    acc.passwordChangedAt = Date.now();
    U.store.set(Acc.ACCOUNTS_KEY, C.Auth.accounts);
    return { ok: true, offline: true };
  };
  Acc.salt = function () {
    var arr = new Uint8Array(16), s = '';
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(arr); else for (var i = 0; i < 16; i++) arr[i] = Math.floor(Math.random() * 256);
    for (var j = 0; j < arr.length; j++) s += ('0' + arr[j].toString(16)).slice(-2);
    return s;
  };
  Acc.formHtml = function () {
    var online = C.Auth.isOnline();
    return '<div class="card-h" style="margin-top:14px"><span class="ico">🔑</span> 비밀번호 변경 <span class="line"></span><span class="tiny dim">' + (online ? '서버 계정 · 변경 즉시 다른 기기 로그아웃' : '이 브라우저(오프라인) 계정') + '</span></div>' +
      '<div class="pw-form" id="pw-form"><input class="input" type="password" id="pw-cur" maxlength="64" placeholder="현재 비밀번호" autocomplete="current-password">' +
      '<input class="input" type="password" id="pw-new" maxlength="64" placeholder="새 비밀번호 (4자 이상)" autocomplete="new-password">' +
      '<input class="input" type="password" id="pw-new2" maxlength="64" placeholder="새 비밀번호 확인" autocomplete="new-password">' +
      '<button class="btn btn-primary btn-sm" id="pw-change" onclick="C.V5.Account.submit()">변경</button></div>' +
      '<div class="tiny" id="pw-msg" style="margin-top:6px;min-height:16px"></div>';
  };
  Acc.submit = async function () {
    var g = function (id) { var e = document.getElementById(id); return e ? e.value : ''; };
    var msg = document.getElementById('pw-msg');
    var btn = document.getElementById('pw-change');
    if (btn) btn.disabled = true;
    if (msg) { msg.style.color = '#9fb0cf'; msg.textContent = '확인 중…'; }
    var r;
    try { r = await Acc.change(g('pw-cur'), g('pw-new'), g('pw-new2')); } catch (e) { r = { ok: false, msg: '오류: ' + e.message }; }
    Acc.last = r;
    msg = document.getElementById('pw-msg'); btn = document.getElementById('pw-change');
    if (btn) btn.disabled = false;
    if (r.ok) {
      ['pw-cur', 'pw-new', 'pw-new2'].forEach(function (id) { var e = document.getElementById(id); if (e) e.value = ''; });
      if (msg) { msg.style.color = '#7dffb0'; msg.textContent = '✓ 비밀번호가 변경되었습니다.' + (r.online ? ' (새 토큰 발급 · 다른 기기 세션 종료' + (r.synced ? ' · 클라우드 동기화 완료' : '') + ')' : ''); }
      UI.toast('🔑 비밀번호가 변경되었습니다.', 'green');
    } else if (msg) { msg.style.color = '#ff9aa3'; msg.textContent = r.msg; }
    return r;
  };
  Acc.open = function () {
    UI.open({ title: '계정 · 비밀번호 변경', narrow: true, build: function () {
      var u = C.Auth.session ? C.Auth.session.username : '';
      return { body: '<div class="account-box"><div class="ab-ico">👤</div><div><div class="ab-name">' + U.esc(u) + '</div><div class="ab-sub">' + (C.Auth.isOnline() ? '서버 계정' : '오프라인 계정') + '</div></div></div>' + Acc.formHtml(), footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' };
    } });
  };
  var origSettings = UI.settingsBody;
  UI.settingsBody = function () {
    var out = origSettings.apply(this, arguments);
    try {
      var marker = '<div class="card-h"><span class="ico">🎛️</span> 게임 설정';
      if (out && out.body && out.body.indexOf(marker) >= 0) out.body = out.body.replace(marker, Acc.formHtml() + marker);
      else if (out && out.body) out.body += Acc.formHtml();
      out.body = out.body.replace('크로노 RPG v1.0<br>', '크로노 RPG v' + V5.VERSION + '<br>');
    } catch (e) { }
    return out;
  };
  /* 캐릭터 선택 화면 상단에도 계정 버튼 */
  var origShow = UI.show;
  UI.show = function (name) {
    var r = origShow.apply(this, arguments);
    if (name === 'slots') {
      try {
        var top = document.querySelector('#scr-slots .page-top');
        if (top && !document.getElementById('slots-account')) top.insertAdjacentHTML('beforeend', '<button class="btn btn-ghost btn-sm" id="slots-account" onclick="C.V5.Account.open()">🔑 계정</button>');
      } catch (e) { }
    }
    if (name === 'lobby') { var p = P(); if (p) { V5.ensure(p); LB.sync(p); } }
    return r;
  };

  /* ══════════════════════════════════════════════
     9. 길드 멤버 탭 — 서버의 실제 가입 멤버
     ══════════════════════════════════════════════ */
  var GM5 = (C.GuildMembers = { cache: {}, loading: {}, THROTTLE: 2000 });
  GM5.fetch = function (gid, force) {
    if (!gid || !C.Net || !C.Net.online) return Promise.resolve(null);
    var c = GM5.cache[gid];
    if (!force && c && Date.now() - c.at < GM5.THROTTLE) return Promise.resolve(c);
    if (GM5.loading[gid]) return GM5.loading[gid];
    GM5.loading[gid] = C.Net.api('/api/guilds?id=' + encodeURIComponent(gid), null, 'GET').then(function (r) {
      GM5.loading[gid] = null;
      if (r && r.ok && r.data && Array.isArray(r.data.members)) {
        GM5.cache[gid] = { at: Date.now(), members: r.data.members, guild: r.data.guild, online: r.data.online };
      } else GM5.cache[gid] = { at: Date.now(), members: null, error: (r && r.msg) || 'error', status: r && r.status };
      if (UI.modalOpen && UI.guildTab === 'members' && GM5._open) UI.refresh();
      return GM5.cache[gid];
    }).catch(function () { GM5.loading[gid] = null; return null; });
    return GM5.loading[gid];
  };
  GM5.html = function (p, g) {
    var c = GM5.cache[g.id];
    var roleTag = function (m) { return m.role === 'leader' ? '<span class="tag gold" style="font-size:9px">👑 길드장</span>' : m.role === 'officer' ? '<span class="tag violet" style="font-size:9px">부길드장</span>' : '<span class="tag dim" style="font-size:9px">길드원</span>'; };
    var head = '<div class="card-h"><span class="ico">👥</span> 길드 멤버 <span class="line"></span><span class="tiny dim" id="gm-src">';
    if (!C.Net || !C.Net.online) {
      return head + '오프라인</span></div><div class="gm-list" id="guild-members"><div class="gear-row gm-row" data-member="me"><span class="gico">' + (D.JOBS[p.jobId] || D.JOBS.apprentice).icon + '</span><div class="gtxt"><div class="gn">' + U.esc(p.name) + ' <span class="tag gold" style="font-size:9px">나</span></div><div class="gd">Lv.' + p.level + '</div></div></div></div>' +
        '<p class="tiny dim" style="margin-top:8px">오프라인 모드입니다. 서버에 연결하면 이 길드의 실제 가입 멤버 목록을 불러옵니다.</p>';
    }
    if (!c || (c.members == null && !c.error)) {
      return head + '서버에서 불러오는 중…</span></div><div class="gm-list loading" id="guild-members"><div class="gx-empty">⏳ 실제 가입 멤버를 불러오는 중…</div></div>';
    }
    if (c.members == null) {
      return head + '불러오기 실패</span></div><div class="gm-list" id="guild-members"><div class="gx-empty">' + (c.status === 404 ? '서버에 등록되지 않은 길드입니다. (로비로 돌아가면 자동 등록됩니다)' : '멤버 목록을 불러오지 못했습니다.') + ' <button class="btn btn-ghost btn-sm" onclick="C.GuildMembers.fetch(\'' + g.id + '\', true)">다시 시도</button></div></div>';
    }
    var me = C.Net.user && C.Net.user.username;
    return head + '서버 · 실제 가입 ' + c.members.length + '명 · 접속 ' + (c.online || 0) + '명</span><button class="btn btn-ghost btn-sm" onclick="C.GuildMembers.fetch(\'' + g.id + '\', true)">새로고침</button></div>' +
      '<div class="gm-list" id="guild-members">' + c.members.map(function (m) {
        var job = D.JOBS[m.jobId] || D.JOBS.apprentice;
        return '<div class="gear-row gm-row" data-member="' + U.esc(m.username) + '"><span class="gico">' + job.icon + '</span>' +
          '<div class="gtxt"><div class="gn"><span class="gm-nick">' + U.esc(m.nickname) + '</span> ' + roleTag(m) + (m.username === me ? ' <span class="tag gold" style="font-size:9px">나</span>' : '') + '</div>' +
          '<div class="gd"><span class="gm-lv">Lv.' + m.level + '</span> · ' + U.esc(job.name || '') + ' · 기여도 🏅<span class="gm-contrib">' + U.fmt(m.contribution) + '</span> · @' + U.esc(m.username) + '</div></div>' +
          '<span class="gm-on ' + (m.online ? 'on' : 'off') + '">' + (m.online ? '🟢 접속 중' + (m.map ? ' · ' + U.esc(m.map) : '') : '⚫ 오프라인') + '</span></div>';
      }).join('') + '</div><p class="tiny dim" style="margin-top:8px">서버(/api/guilds)가 관리하는 실제 가입 멤버입니다. 기여도는 길드 경험치 기여량, 접속 상태는 실시간입니다.</p>';
  };
  var origGuildBody = UI.guildBody;
  UI.guildBody = function () {
    var out = origGuildBody.apply(this, arguments);
    var p = P();
    GM5._open = true;
    try {
      var g = p && C.Guild.guildOf(p);
      if (g && UI.guildTab === 'members' && out && out.body) {
        var marker = '<div style="display:flex;flex-direction:column;gap:6px">';
        var i = out.body.lastIndexOf(marker);
        var html = GM5.html(p, g);
        out.body = i >= 0 ? out.body.slice(0, i) + html : out.body + html;
        GM5.fetch(g.id);
      }
    } catch (e) { }
    return out;
  };
  var origCloseUI = UI.close;
  UI.close = function () { GM5._open = false; return origCloseUI.apply(this, arguments); };
  /* 클랜 목록의 멤버 수: 서버 값이 있으면 서버 값(실제 인원) 우선 */
  if (C.GuildX && C.GuildX.results) {
    var origResults = C.GuildX.results;
    C.GuildX.results = function () {
      var list = origResults.apply(C.GuildX, arguments);
      var remote = {};
      (C.GuildX.remote || []).forEach(function (g) { remote[g.id] = g.members; });
      list.forEach(function (g) { if (remote[g.id] != null) g.members = remote[g.id]; var c = GM5.cache[g.id]; if (c && c.members) g.members = c.members.length; });
      return list;
    };
  }
  /* 기여도 누적 (세이브의 guild.contrib → 서버가 멤버 기여도로 사용) */
  var origAddXp = C.Guild.addXp;
  C.Guild.addXp = function (p, amt) {
    var r = origAddXp.apply(C.Guild, arguments);
    try { if (p && p.guild && amt > 0) p.guild.contrib = (p.guild.contrib || 0) + amt; } catch (e) { }
    return r;
  };

  /* ══════════════════════════════════════════════
     3. 대장간 0강(기본) 공격력 표시
     ══════════════════════════════════════════════ */
  var origForge = UI.forgeBody;
  UI.forgeBody = function (p) {
    var out = origForge.apply(this, arguments);
    try {
      var wid = p.weapon || 'wooden_club';
      /* 현재 무기 정보: 공격력 태그 옆에 0강 기본 공격력 */
      var tagMk = '<div class="frate">';
      if (out.body.indexOf(tagMk) >= 0) out.body = out.body.replace(tagMk, tagMk + C.Enhance.baseAtkHtml(p, wid, true));
      /* 강화 미리보기: 현재 → 강화 후 (+증가량) 아래에 0강 기준 */
      var pvMk = '<div class="atk-preview';
      var i = out.body.indexOf(pvMk);
      if (i >= 0) {
        var j = out.body.indexOf('<div class="rate-grid"', i);
        if (j > i) {
        var pre = out.body.slice(0, j);
        var k = pre.lastIndexOf('</div>');
        /* 미리보기 박스 안쪽(마지막 줄)에 0강 기준을 넣는다 */
        if (k > i) out.body = pre.slice(0, k) + C.Enhance.baseAtkHtml(p, wid, false) + pre.slice(k) + out.body.slice(j);
        else out.body = pre + C.Enhance.baseAtkHtml(p, wid, false) + out.body.slice(j);
        } else out.body = out.body.slice(0, i) + C.Enhance.baseAtkHtml(p, wid, false) + out.body.slice(i);
      } else out.body = C.Enhance.baseAtkHtml(p, wid, false) + out.body;
    } catch (e) { }
    return out;
  };
  /* 무기 목록(인벤토리)에도 +0 기본 표시는 baseAtk 로 언제든 계산 가능 */

  /* ══════════════════════════════════════════════
     로비 버튼 · 한계 돌파 표시
     ══════════════════════════════════════════════ */
  var origRenderLobby = UI.renderLobby;
  UI.renderLobby = function () {
    var p = P();
    if (p) { V5.ensure(p); LB.sync(p); }
    var r = origRenderLobby.apply(this, arguments);
    if (!p) return r;
    try {
      var body = document.querySelector('#lobby-main .char-card .char-body');
      if (body && !document.getElementById('v5-btns')) {
        var lbq = LB.progress(p);
        body.insertAdjacentHTML('beforeend',
          '<div class="v4-btns v5-btns" id="v5-btns">' +
          '<button class="btn btn-ghost btn-sm" id="btn-party" onclick="C.Party.open()">👥 파티' + (C.Party && C.Party.inParty() ? ' <span class="tiny" style="color:#7dffb0">' + C.Party.members.length + '</span>' : '') + '</button>' +
          '<button class="btn btn-ghost btn-sm" id="btn-jobs" onclick="C.J5.open()">📚 직업 ' + C.J5.catalog().length + '</button>' +
          '<button class="btn btn-ghost btn-sm" id="btn-ally-up" onclick="C.Ally.openUpgrade()">🤝 동료 강화</button>' +
          '<button class="btn btn-ghost btn-sm" id="btn-tower" onclick="C.V5.Tower.open()">🗼 탑 <span class="tiny dim">' + (p.tower.best || 0) + '층</span></button>' +
          '<button class="btn btn-ghost btn-sm" id="btn-raid" onclick="C.V5.Raid.open()">⚔️ 레이드</button>' +
          '<button class="btn btn-ghost btn-sm" id="btn-relic" onclick="C.V5.Relic.open()">🏺 유물·제작</button>' +
          '<button class="btn btn-ghost btn-sm' + (lbq && lbq.ready ? ' btn-glow' : '') + '" id="btn-limit" onclick="C.V5.LB.open()">🔓 한계 돌파 <span class="tiny dim">' + (LB.stage(p) >= 4 ? '∞' : 'Lv.' + LB.cap(p)) + '</span></button>' +
          '</div><div class="party-lobby" id="party-lobby"></div>');
        if (C.Party) C.Party.renderLobbyCard();
      }
    } catch (e) { }
    return r;
  };
  /* 레벨 상한 도달 시 안내 */
  C.bus.on('levelup', function (d) {
    var p = P();
    if (!p || !d) return;
    if (p.level >= LB.cap(p) && LB.stage(p) < 4) UI.toast('🔓 레벨 상한 Lv.' + LB.cap(p) + ' 도달 — 한계 돌파 퀘스트로 상한을 해제하세요!', 'violet');
  });
  if (window.CHRONO_CONFIG && window.CHRONO_CONFIG.VERSION !== V5.VERSION) { /* 버전 단일 출처는 config.js */ }
})();
