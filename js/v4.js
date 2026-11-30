/* v4.js — 《크로노 RPG》 v4 (v2.2.0)
   ------------------------------------------------------------
   1) 다이아(플레이 보상 전용 재화 · 현금 결제 없음)
   2) 가챠(뽑기): 골드/다이아 배너 · 확률표 공개 · 천장(pity) · 중복 환원 · 연출 모달
   3) 스킬 자유 장착: 해금·습득 스킬을 1~5번 슬롯에 배치 (미설정 시 직업 기본 스킬)
   4) 전투 중 포션 퀵슬롯: HUD 버튼(모바일 터치) + 단축키 Q(HP) / E(MP)
   5) 클랜(길드) 실시간 검색창 + 서버 길드 목록 연동 + 태그
   - 기존 함수는 감싸기(wrap)만 하고 원본 로직은 그대로 둔다.
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, UI = C.UI, FX = C.FX;
  var V4 = (C.V4 = { VERSION: '2.2.0' });

  function P() { return C.Game && C.Game.player; }
  function save(p) {
    p = p || P();
    if (!p || !C.Auth || C.Game.player !== p) return;
    var w = C.Game.world;
    if (w && w.player && w.pdata === p) { p.hp = w.player.hp; p.mp = w.player.mp; }
    try { C.Auth.saveSlot(C.Game.slot || 0, p); } catch (e) { }
  }
  V4.save = save;

  /* ── 세이브 하위 호환: 신규 필드 보정 (기존 값은 절대 덮어쓰지 않음) ── */
  V4.ensure = function (p) {
    if (!p) return p;
    if (typeof p.diamonds !== 'number' || !isFinite(p.diamonds)) p.diamonds = 0;
    if (!p.gacha || typeof p.gacha !== 'object') p.gacha = {};
    var g = p.gacha;
    if (!g.pity || typeof g.pity !== 'object') g.pity = {};
    if (typeof g.pity.gold !== 'number') g.pity.gold = 0;
    if (typeof g.pity.dia !== 'number') g.pity.dia = 0;
    if (typeof g.pityCount !== 'number') g.pityCount = 0;
    if (!g.total || typeof g.total !== 'object') g.total = { gold: 0, dia: 0 };
    if (!Array.isArray(g.history)) g.history = [];
    if (!Array.isArray(p.cosmetics)) p.cosmetics = [];
    if (!Array.isArray(p.gachaAllies)) p.gachaAllies = [];
    if (p.equippedSkills !== null && p.equippedSkills !== undefined && !Array.isArray(p.equippedSkills)) p.equippedSkills = null;
    if (typeof p.pvpWins !== 'number') p.pvpWins = 0;
    if (typeof p.pvpLosses !== 'number') p.pvpLosses = 0;
    return p;
  };
  var origNormalize = C.Auth.normalize;
  C.Auth.normalize = function (data) {
    var p = origNormalize.apply(C.Auth, arguments);
    return V4.ensure(p);
  };
  var origNewPlayer = C.Prog.newPlayer;
  C.Prog.newPlayer = function () { return V4.ensure(origNewPlayer.apply(C.Prog, arguments)); };

  /* ══════════════════════════════════════════════
     1. 다이아 (플레이 보상)
     ══════════════════════════════════════════════ */
  V4.addDia = function (p, n, why) {
    if (!p || !n) return;
    V4.ensure(p);
    p.diamonds += n;
    if (why && UI.toast) UI.toast('💠 다이아 +' + n + ' <span class="tiny">' + U.esc(why) + '</span>', 'cyan');
  };
  C.bus.on('levelup', function () { var p = P(); if (p) V4.addDia(p, 3, '레벨 업'); });
  var origOnBoss = C.Guild.onBoss;
  C.Guild.onBoss = function (p) {
    var r = origOnBoss.apply(C.Guild, arguments);
    try {
      var first = false;
      var w = C.Game.world;
      if (w && w.boss && p.bosses && p.bosses[w.boss.def.id] && p.bosses[w.boss.def.id].clears === 1) first = true;
      V4.addDia(p, first ? 20 : 5, first ? '보스 첫 처치' : '보스 처치');
    } catch (e) { }
    return r;
  };
  V4.today = function () { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  V4.daily = function (p) {
    V4.ensure(p);
    if (p.diaDaily === V4.today()) return false;
    p.diaDaily = V4.today();
    V4.addDia(p, 10, '일일 접속');
    save(p);
    return true;
  };

  /* ══════════════════════════════════════════════
     2. 가챠
     ══════════════════════════════════════════════ */
  var TIERS = ['common', 'rare', 'epic', 'legend'];
  var TIER_NAME = { common: '일반', rare: '희귀', epic: '영웅', legend: '전설' };
  var TIER_COL = { common: '#b8c4d8', rare: '#5cc8ff', epic: '#b48cff', legend: '#ffb347' };
  var BANNERS = {
    gold: {
      id: 'gold', name: '골드 뽑기', icon: '🪙', cur: 'gold', cost1: 5000, cost10: 45000,
      rates: { common: 72, rare: 23, epic: 4.5, legend: 0.5 }, pity: 150,
      desc: '골드로 뽑는 기본 배너. 10연차는 희귀 이상 1개 확정.'
    },
    dia: {
      id: 'dia', name: '다이아 뽑기', icon: '💠', cur: 'diamonds', cost1: 30, cost10: 270,
      rates: { common: 52, rare: 33, epic: 12, legend: 3 }, pity: 70,
      desc: '다이아로 뽑는 고급 배너. 전설 확률 6배 · 천장 70회.'
    }
  };
  /* 가챠 전용 동료 */
  var G_ALLIES = {
    gacha_rin: { id: 'gacha_rin', name: '린', job: 'archer', level: 22, rarity: 'rare', icon: '🏹', note: '가챠 동료 · 궁수' },
    gacha_ark: { id: 'gacha_ark', name: '아크', job: 'lancer', level: 36, rarity: 'epic', icon: '🔱', note: '가챠 동료 · 창술사' },
    gacha_sylph: { id: 'gacha_sylph', name: '실프', job: 'spiritlord', level: 55, rarity: 'legend', icon: '🌳', note: '가챠 동료 · 정령왕' }
  };
  /* 가챠 전용 칭호 */
  var G_TITLES = [
    { id: 'g_lucky', cat: 'gacha', name: '행운의 손', icon: '🍀', color: '#7dffb0', tier: 'rare', cond: '가챠 획득 (희귀)', bonus: { drop: 0.02 }, grantOnly: true },
    { id: 'g_star', cat: 'gacha', name: '별을 뽑은 자', icon: '⭐', color: '#b48cff', tier: 'epic', cond: '가챠 획득 (영웅)', bonus: { atk: 0.02, gold: 0.02 }, grantOnly: true },
    { id: 'g_myth', cat: 'gacha', name: '시간의 총아', icon: '🌟', color: '#ffb347', tier: 'legend', cond: '가챠 획득 (전설)', bonus: { atk: 0.03, exp: 0.03, crit: 0.01 }, grantOnly: true },
    { id: 'pvp_win10', cat: 'special', name: '결투의 달인', icon: '⚔️', color: '#ff6b78', tier: 'epic', cond: 'PvP 결투 10승', bonus: { atk: 0.02, crit: 0.01 } , pvpWins: 10 },
    { id: 'pvp_win1', cat: 'special', name: '첫 승리', icon: '🥊', color: '#ffd166', tier: 'normal', cond: 'PvP 결투 1승', bonus: { atk: 0.01 }, pvpWins: 1 }
  ];
  if (C.Titles) {
    G_TITLES.forEach(function (t) {
      if (C.Titles.MAP[t.id]) return;
      if (t.pvpWins) { var need = t.pvpWins; t.p = function (p) { return { cur: Math.min(p.pvpWins || 0, need), max: need }; }; }
      C.Titles.LIST.push(t); C.Titles.MAP[t.id] = t;
    });
    if (!C.Titles.CATS.some(function (c) { return c[0] === 'gacha'; })) C.Titles.CATS.splice(C.Titles.CATS.length - 1, 0, ['gacha', '가챠']);
  }
  /* 동료 로스터에 가챠 동료 추가 */
  var origRoster = C.Guild.roster;
  C.Guild.roster = function (p) {
    var out = origRoster.apply(C.Guild, arguments);
    if (p && Array.isArray(p.gachaAllies)) {
      p.gachaAllies.forEach(function (id) {
        var a = G_ALLIES[id];
        if (!a || out.some(function (m) { return m.id === id; })) return;
        out.push({ id: a.id, name: a.name, job: a.job, level: Math.max(a.level, (p.allyLv && p.allyLv[a.id]) || 0) || a.level, role: C.Guild.ROLES[a.job] || 'dps', note: a.note });
      });
    }
    return out;
  };

  function weaponsOf(rarities) { return (D.WEAPONS || []).filter(function (w) { return rarities.indexOf(w.rarity) >= 0 && !w.sig; }); }
  /* 등급별 보상 풀 (w: 가중치) */
  V4.POOL = {
    common: [
      { kind: 'stones', n: 15, w: 30, name: '강화석 15개', icon: '💎' },
      { kind: 'stones', n: 30, w: 15, name: '강화석 30개', icon: '💎' },
      { kind: 'item', id: 'potion_hp', n: 3, w: 20, name: '회복 물약 ×3', icon: '🧪' },
      { kind: 'item', id: 'potion_mp', n: 3, w: 20, name: '마나 물약 ×3', icon: '💧' },
      { kind: 'item', id: 'scroll_luck', n: 1, w: 15, name: '축복의 주문서', icon: '✨' }
    ],
    rare: [
      { kind: 'weapon', rar: ['rare'], w: 40 },
      { kind: 'ally', id: 'gacha_rin', w: 12 },
      { kind: 'title', id: 'g_lucky', w: 12 },
      { kind: 'cosmetic', id: 'aura_goldlight', w: 12 },
      { kind: 'item', id: 'scroll_protect', n: 1, w: 24, name: '보호의 주문서', icon: '📜' }
    ],
    epic: [
      { kind: 'weapon', rar: ['epic'], w: 40 },
      { kind: 'ally', id: 'gacha_ark', w: 14 },
      { kind: 'title', id: 'g_star', w: 14 },
      { kind: 'cosmetic', id: 'aura_rainbow', w: 14 },
      { kind: 'item', id: 'scroll_restore', n: 1, w: 18, name: '복원의 주문서', icon: '🧾' }
    ],
    legend: [
      { kind: 'weapon', rar: ['legendary'], w: 34 },
      { kind: 'weapon', rar: ['mythic'], w: 6 },
      { kind: 'ally', id: 'gacha_sylph', w: 15 },
      { kind: 'title', id: 'g_myth', w: 15 },
      { kind: 'cosmetic', id: 'aura_galaxy', w: 15 },
      { kind: 'item', id: 'scroll_awaken', n: 2, w: 15, name: '각성의 주문서 ×2', icon: '🌟' }
    ]
  };
  /* 중복 환원 */
  var DUP = {
    weapon: { rare: { stones: 40 }, epic: { stones: 120 }, legend: { stones: 400 }, mythic: { stones: 800 } },
    ally: { rare: { shards: 5 }, epic: { shards: 15 }, legend: { shards: 50 } },
    title: { rare: { shards: 5 }, epic: { shards: 15 }, legend: { shards: 50 } },
    cosmetic: { rare: { stones: 60 }, epic: { stones: 180 }, legend: { stones: 600 } }
  };
  function wpick(list, rnd) {
    var tot = list.reduce(function (a, x) { return a + (x.w || 1); }, 0), r = rnd() * tot;
    for (var i = 0; i < list.length; i++) { r -= (list[i].w || 1); if (r <= 0) return list[i]; }
    return list[list.length - 1];
  }
  V4.rollTier = function (banner, pityCount, rnd) {
    var b = BANNERS[banner];
    if (pityCount + 1 >= b.pity) return 'legend';
    var r = rnd() * 100, acc = 0;
    for (var i = TIERS.length - 1; i >= 0; i--) {   /* 전설 → 일반 순으로 누적 */
      acc += b.rates[TIERS[i]];
      if (r < acc) return TIERS[i];
    }
    return 'common';
  };
  function applyReward(p, tier, ent, rnd) {
    var res = { tier: tier, kind: ent.kind, dup: false, conv: null };
    if (ent.kind === 'stones') { p.stones += ent.n; res.name = ent.name; res.icon = ent.icon; return res; }
    if (ent.kind === 'item') { C.Prog.giveItem(p, ent.id, ent.n || 1); res.name = ent.name; res.icon = ent.icon; return res; }
    var convKey = null, sub = tier;
    if (ent.kind === 'weapon') {
      var pool = weaponsOf(ent.rar);
      var w = pool[Math.floor(rnd() * pool.length)] || D.WMAP.wooden_club;
      res.name = w.name; res.icon = w.icon; res.id = w.id; res.rarity = w.rarity;
      sub = w.rarity === 'mythic' ? 'mythic' : tier;
      if (C.W.owned(p, w.id)) { res.dup = true; convKey = 'weapon'; } else C.W.grant(p, w.id);
    } else if (ent.kind === 'ally') {
      var a = G_ALLIES[ent.id];
      res.name = '동료 ' + a.name; res.icon = a.icon; res.id = a.id;
      if (p.gachaAllies.indexOf(a.id) >= 0) { res.dup = true; convKey = 'ally'; } else p.gachaAllies.push(a.id);
    } else if (ent.kind === 'title') {
      var t = C.Titles.MAP[ent.id];
      res.name = '칭호 ' + t.name; res.icon = t.icon; res.id = t.id;
      if (C.Titles.has(p, t.id)) { res.dup = true; convKey = 'title'; } else C.Titles.grant(p, t.id, true);
    } else if (ent.kind === 'cosmetic') {
      var part = C.Look.GACHA_PARTS.find(function (x) { return x.id === ent.id; });
      res.name = part.name; res.icon = part.icon; res.id = part.id;
      if (p.cosmetics.indexOf(part.id) >= 0) { res.dup = true; convKey = 'cosmetic'; } else p.cosmetics.push(part.id);
    }
    if (res.dup) {
      var c = (DUP[convKey] && (DUP[convKey][sub] || DUP[convKey][tier])) || { stones: 20 };
      if (c.stones) p.stones += c.stones;
      if (c.shards) { p.rebirth = p.rebirth || { count: 0, shards: 0, perks: {}, best: 0 }; p.rebirth.shards = (p.rebirth.shards || 0) + c.shards; }
      res.conv = c;
    }
    return res;
  }
  /* 뽑기 실행 (rnd 주입 가능 — 테스트용) */
  V4.pull = function (p, bannerId, count, rnd) {
    rnd = rnd || Math.random;
    var b = BANNERS[bannerId];
    if (!p || !b) return { ok: false, msg: '알 수 없는 배너입니다.' };
    V4.ensure(p);
    count = count === 10 ? 10 : 1;
    var cost = count === 10 ? b.cost10 : b.cost1;
    var have = b.cur === 'gold' ? p.gold : p.diamonds;
    if (have < cost) return { ok: false, msg: (b.cur === 'gold' ? '골드' : '다이아') + '가 부족합니다. (' + U.fmt(cost) + ' 필요)' };
    if (b.cur === 'gold') p.gold -= cost; else p.diamonds -= cost;
    var out = [], gotRareUp = false;
    for (var i = 0; i < count; i++) {
      var tier = V4.rollTier(bannerId, p.gacha.pity[bannerId], rnd);
      if (count === 10 && i === 9 && !gotRareUp && tier === 'common') tier = 'rare';   /* 10연차 희귀 이상 확정 */
      if (tier !== 'common') gotRareUp = true;
      if (tier === 'legend') p.gacha.pity[bannerId] = 0; else p.gacha.pity[bannerId]++;
      var r = applyReward(p, tier, wpick(V4.POOL[tier], rnd), rnd);
      out.push(r);
    }
    p.gacha.total[bannerId] = (p.gacha.total[bannerId] || 0) + count;
    p.gacha.pityCount = Math.max(p.gacha.pity.gold, p.gacha.pity.dia);
    out.forEach(function (r) { p.gacha.history.unshift({ at: Date.now(), b: bannerId, tier: r.tier, name: r.name, dup: r.dup }); });
    p.gacha.history = p.gacha.history.slice(0, 30);
    if (C.Titles) C.Titles.check(p, true);
    save(p);
    return { ok: true, results: out, cost: cost, banner: bannerId };
  };

  V4.gachaTab = 'dia';
  V4.openGacha = function () {
    var p = P(); if (!p) return;
    V4.ensure(p);
    UI.open({ title: '가챠', icon: '🎰', sub: '확률 공개 · 천장 · 중복 환원 (현금 결제 없음)', wide: true, build: function () { return V4.gachaBody(); } });
  };
  V4.gachaBody = function () {
    var p = P();
    V4.ensure(p);
    var tabs = [['dia', '💠 다이아 뽑기'], ['gold', '🪙 골드 뽑기'], ['rates', '📊 확률표'], ['history', '🧾 기록']];
    var html = '<div class="gacha-top"><span class="res-pill gold"><span class="ico">🪙</span>' + U.fmt(p.gold) + '</span>' +
      '<span class="res-pill dia" id="gacha-dia"><span class="ico">💠</span>' + U.fmt(p.diamonds) + '</span>' +
      '<span class="tiny dim" style="margin-left:auto">다이아는 레벨 업·보스 처치·PvP 승리·일일 접속으로 획득</span></div>' +
      '<div class="tabs">' + tabs.map(function (t) {
        return '<button class="' + (V4.gachaTab === t[0] ? 'on' : '') + '" data-gtab="' + t[0] + '" onclick="C.V4.gachaTab=\'' + t[0] + '\';C.UI.refresh()">' + t[1] + '</button>';
      }).join('') + '</div>';
    var tab = V4.gachaTab;
    if (tab === 'gold' || tab === 'dia') {
      var b = BANNERS[tab], pity = p.gacha.pity[tab];
      var curName = b.cur === 'gold' ? '골드' : '다이아';
      html += '<div class="gacha-banner ' + tab + '"><div class="gb-ico">' + b.icon + '</div><div class="gb-txt"><b>' + b.name + '</b><span>' + b.desc + '</span>' +
        '<div class="gb-rates">' + TIERS.map(function (t) { return '<span style="color:' + TIER_COL[t] + '">' + TIER_NAME[t] + ' ' + b.rates[t] + '%</span>'; }).join(' · ') + '</div></div></div>' +
        '<div class="gacha-pity"><span>천장까지</span><div class="mini-progress" style="flex:1"><i style="width:' + (pity / b.pity * 100) + '%"></i></div>' +
        '<b id="gacha-pity-' + tab + '">' + pity + ' / ' + b.pity + '</b></div>' +
        '<div class="gacha-btns"><button class="btn btn-primary" id="gacha-pull1" onclick="C.V4.doPull(\'' + tab + '\',1)">1회 · ' + b.icon + ' ' + U.fmt(b.cost1) + '</button>' +
        '<button class="btn btn-cyan" id="gacha-pull10" onclick="C.V4.doPull(\'' + tab + '\',10)">10회 · ' + b.icon + ' ' + U.fmt(b.cost10) + ' <span class="tag gold" style="font-size:9px">10% 할인</span></button></div>' +
        '<p class="tiny dim" style="margin-top:8px;line-height:1.6">전설이 나오면 천장 카운트가 0으로 돌아갑니다. ' + b.pity + '회째는 전설 확정. 중복 무기·코스메틱은 강화석, 중복 동료·칭호는 시간의 파편으로 환원됩니다. 보유 ' + curName + ': ' + U.fmt(b.cur === 'gold' ? p.gold : p.diamonds) + '</p>';
    } else if (tab === 'rates') {
      html += '<table class="rate-table"><thead><tr><th>등급</th><th>골드 배너</th><th>다이아 배너</th><th>보상 예시</th></tr></thead><tbody>' +
        TIERS.map(function (t) {
          var ex = V4.POOL[t].map(function (e) {
            if (e.kind === 'weapon') return '무기(' + e.rar.map(function (r) { return D.RARITY[r].name; }).join('/') + ')';
            if (e.kind === 'ally') return '동료 ' + G_ALLIES[e.id].name;
            if (e.kind === 'title') return '칭호 ' + C.Titles.MAP[e.id].name;
            if (e.kind === 'cosmetic') return C.Look.GACHA_PARTS.find(function (x) { return x.id === e.id; }).name;
            return e.name;
          });
          return '<tr><td style="color:' + TIER_COL[t] + ';font-weight:800">' + TIER_NAME[t] + '</td><td>' + BANNERS.gold.rates[t] + '%</td><td>' + BANNERS.dia.rates[t] + '%</td><td class="tiny">' + ex.join(', ') + '</td></tr>';
        }).join('') + '</tbody></table>' +
        '<p class="tiny dim" style="margin-top:10px;line-height:1.7">· 천장: 골드 ' + BANNERS.gold.pity + '회 / 다이아 ' + BANNERS.dia.pity + '회째 전설 확정 (배너별 별도 카운트, 세이브·서버 DB에 저장)<br>' +
        '· 10연차: 희귀 이상 1개 확정<br>· 같은 등급 안에서는 표의 보상 중 가중치에 따라 하나가 선택됩니다. 무기는 해당 희귀도 무기 중 무작위.<br>' +
        '· 중복 환원 — 무기: 희귀 40/영웅 120/전설 400/신화 800 강화석 · 코스메틱: 60/180/600 강화석 · 동료/칭호: 5/15/50 시간의 파편</p>';
    } else {
      var h = p.gacha.history;
      html += h.length ? '<div class="gacha-hist">' + h.map(function (x) {
        return '<div class="gh-row"><span class="tag" style="color:' + TIER_COL[x.tier] + '">' + TIER_NAME[x.tier] + '</span><b>' + U.esc(x.name || '') + '</b>' + (x.dup ? '<span class="tiny dim">중복 환원</span>' : '') + '<span class="tiny dim" style="margin-left:auto">' + (x.b === 'gold' ? '골드' : '다이아') + '</span></div>';
      }).join('') + '</div>' : '<p class="tiny dim">아직 뽑기 기록이 없습니다.</p>';
      html += '<p class="tiny dim" style="margin-top:8px">누적 — 골드 ' + (p.gacha.total.gold || 0) + '회 · 다이아 ' + (p.gacha.total.dia || 0) + '회</p>';
    }
    return { body: html, footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' };
  };
  V4.doPull = function (banner, n) {
    var p = P(); if (!p) return;
    var r = V4.pull(p, banner, n);
    if (!r.ok) { UI.toast(r.msg, 'red'); C.Audio.play('error'); return; }
    V4.lastPull = r;
    V4.showResults(r);
    if (UI.screen === 'lobby') UI.renderLobby();
  };
  V4.showResults = function (r) {
    var best = 'common';
    r.results.forEach(function (x) { if (TIERS.indexOf(x.tier) > TIERS.indexOf(best)) best = x.tier; });
    C.Audio.play(best === 'legend' ? 'great' : best === 'epic' ? 'levelup' : 'coin');
    UI.open({
      title: '뽑기 결과', icon: '🎁', sub: BANNERS[r.banner].name + ' · ' + r.results.length + '회', wide: true,
      build: function () {
        return {
          body: '<div class="gacha-reveal tier-' + best + '"><div class="gr-flash"></div><div class="gr-grid' + (r.results.length === 1 ? ' one' : '') + '">' + r.results.map(function (x, i) {
            var conv = x.conv ? ('→ ' + (x.conv.stones ? '💎' + x.conv.stones : '') + (x.conv.shards ? '🌌' + x.conv.shards : '')) : '';
            return '<div class="gr-card tier-' + x.tier + '" style="--d:' + (i * 0.12) + 's;--tc:' + TIER_COL[x.tier] + '">' +
              '<div class="gr-inner"><div class="gr-back">?</div><div class="gr-front">' +
              '<div class="gr-tier">' + TIER_NAME[x.tier] + '</div><div class="gr-ico">' + (x.icon || '🎁') + '</div>' +
              '<div class="gr-name">' + U.esc(x.name || '') + '</div>' + (x.dup ? '<div class="gr-dup">중복 ' + conv + '</div>' : '<div class="gr-new">NEW</div>') +
              '</div></div></div>';
          }).join('') + '</div></div>',
          footer: '<button class="btn btn-ghost" onclick="C.V4.openGacha()">뽑기 화면</button>' +
            '<button class="btn btn-primary" id="gacha-again" onclick="C.V4.doPull(\'' + r.banner + '\',' + r.results.length + ')">한 번 더 (' + r.results.length + '회)</button>'
        };
      }
    });
  };

  /* ══════════════════════════════════════════════
     3. 스킬 자유 장착
     ══════════════════════════════════════════════ */
  var SK = { draft: null, sel: 0 };
  V4.Skill = SK;
  function skillSource(p, id) {
    var j = D.JOBS[p.jobId] || D.JOBS.apprentice, guard = 0;
    while (j && guard++ < 6) { if (j.skills.indexOf(id) >= 0) return j.name; j = j.from ? D.JOBS[j.from] : null; }
    var hj = D.HIDDEN_JOBS.find(function (h) { return h.skill === id; });
    if (hj) return hj.secret ? '극비 히든' : '히든 · ' + hj.name;
    return '습득';
  }
  var TYPE_NAME = { arc: '근접 베기', nova: '광역', dash: '돌진', buff: '버프', projectile: '투사체', meteor: '낙하 광역', beam: '직선 관통', multi: '연타', blink: '순간이동', field: '장판', heal: '회복' };
  SK.open = function () {
    var p = P(); if (!p) return;
    var cur = C.Jobs.skills(p);
    SK.draft = [0, 1, 2, 3, 4].map(function (i) { return cur[i] || null; });
    SK.sel = 0;
    UI.open({ title: '스킬 장착', icon: '🧩', sub: '해금한 스킬을 1~5번 슬롯에 자유롭게 배치', wide: true, build: function () { return SK.body(); } });
  };
  SK.body = function () {
    var p = P();
    var unlocked = C.Jobs.unlockedSkills(p);
    var slots = SK.draft.map(function (id, i) {
      var sk = id ? D.SKILLS[id] : null;
      return '<button class="sk-slot' + (SK.sel === i ? ' sel' : '') + (sk ? '' : ' empty') + '" data-sslot="' + i + '" onclick="C.V4.Skill.select(' + i + ')">' +
        '<span class="key">' + (i + 1) + '</span><span class="ico">' + (sk ? sk.icon : '＋') + '</span><span class="nm">' + (sk ? sk.name : '빈 슬롯') + '</span>' +
        (sk ? '<span class="x" title="비우기" onclick="event.stopPropagation();C.V4.Skill.clear(' + i + ')">✕</span>' : '') + '</button>';
    }).join('');
    var list = unlocked.map(function (id) {
      var sk = D.SKILLS[id], at = SK.draft.indexOf(id);
      return '<button class="sk-card' + (at >= 0 ? ' on' : '') + '" data-skill-id="' + id + '" onclick="C.V4.Skill.assign(\'' + id + '\')">' +
        '<span class="ico">' + sk.icon + '</span><span class="txt"><b>' + sk.name + (at >= 0 ? ' <span class="tag cyan" style="font-size:9px">' + (at + 1) + '번</span>' : '') + '</b>' +
        '<span class="meta">' + (TYPE_NAME[sk.type] || sk.type) + ' · 쿨 ' + sk.cd + '초' + (sk.pow ? ' · 위력 ' + sk.pow + 'x' : '') + ' · ' + skillSource(p, id) + '</span>' +
        '<span class="desc">' + sk.desc + '</span></span></button>';
    }).join('');
    return {
      body: '<div class="sk-slots">' + slots + '</div>' +
        '<p class="tiny dim" style="margin:8px 0 12px">슬롯을 고른 뒤 아래 스킬을 누르면 배치됩니다. 이미 다른 슬롯에 있는 스킬은 자리가 서로 바뀝니다. 해금 ' + unlocked.length + '종</p>' +
        '<div class="sk-list">' + list + '</div>',
      footer: '<button class="btn btn-ghost" id="sk-default" onclick="C.V4.Skill.reset()">직업 기본값</button>' +
        '<button class="btn btn-ghost" onclick="C.UI.close()">취소</button><button class="btn btn-primary" id="sk-save" onclick="C.V4.Skill.save()">저장</button>'
    };
  };
  SK.select = function (i) { SK.sel = i; UI.refresh(); };
  SK.clear = function (i) { SK.draft[i] = null; UI.refresh(); };
  SK.assign = function (id) {
    var at = SK.draft.indexOf(id), i = SK.sel;
    if (at === i) return;
    if (at >= 0) { SK.draft[at] = SK.draft[i]; }
    SK.draft[i] = id;
    SK.sel = Math.min(4, i + 1);
    UI.refresh();
  };
  SK.reset = function () {
    var p = P(); var d = C.Jobs.defaultSkills(p);
    SK.draft = [0, 1, 2, 3, 4].map(function (i) { return d[i] || null; });
    UI.refresh();
  };
  /* 저장 (UI 없이도 호출 가능) */
  SK.apply = function (p, arr) {
    var unlocked = C.Jobs.unlockedSkills(p);
    var clean = [0, 1, 2, 3, 4].map(function (i) { var id = arr && arr[i]; return (id && unlocked.indexOf(id) >= 0) ? id : null; });
    var def = C.Jobs.defaultSkills(p);
    var same = clean.every(function (id, i) { return (def[i] || null) === id; });
    p.equippedSkills = same || !clean.some(Boolean) ? null : clean;
    p.unlockedSkills = unlocked;
    if (C.Game.world && C.Game.world.player && C.Game.world.player.cds) C.Game.world.player.cds = {};
    UI.renderSkillbar();
    save(p);
    return p.equippedSkills;
  };
  SK.save = function () {
    var p = P(); if (!p) return;
    SK.apply(p, SK.draft);
    UI.close();
    UI.toast('스킬 배치를 저장했습니다.', 'green');
    if (UI.screen === 'lobby') UI.renderLobby();
  };
  /* 스킬바: 빈 슬롯 표기 */
  var origSkillbar = UI.renderSkillbar;
  UI.renderSkillbar = function () {
    var r = origSkillbar.apply(this, arguments);
    var p = P();
    if (p && Array.isArray(p.equippedSkills)) {
      var host = document.getElementById('skillbar');
      if (host) host.querySelectorAll('.slot-box.locked .sname').forEach(function (el) { el.textContent = '빈 슬롯'; });
    }
    return r;
  };

  /* ══════════════════════════════════════════════
     4. 전투 중 포션 퀵슬롯 (Q: HP · E: MP)
     ══════════════════════════════════════════════ */
  var POT = {
    hp: [{ id: 'potion_hp', r: 0.35 }, { id: 'potion_hp2', r: 0.6 }, { id: 'potion_big', r: 1 }, { id: 'potion_hp3', r: 1 }],
    mp: [{ id: 'potion_mp', r: 0.45 }, { id: 'potion_mp2', r: 0.7 }, { id: 'potion_mp3', r: 1 }]
  };
  V4.POTION_CD = 1.2;
  V4.POTION_KEYS = { hp: 'q', mp: 'e' };
  V4.potionCount = function (p, kind) { return POT[kind].reduce(function (a, x) { return a + C.Prog.countItem(p, x.id); }, 0); };
  /* 부족한 만큼을 가장 적게 낭비하는 물약 선택 (없으면 가장 큰 것) */
  V4.pickPotion = function (p, kind, missRatio) {
    var have = POT[kind].filter(function (x) { return C.Prog.countItem(p, x.id) > 0; });
    if (!have.length) return null;
    var fit = have.filter(function (x) { return x.r >= missRatio - 1e-6; }).sort(function (a, b) { return a.r - b.r; });
    if (fit.length) return fit[0];
    return have.sort(function (a, b) { return b.r - a.r; })[0];
  };
  V4.usePotion = function (kind) {
    var w = C.Game.world, p = P();
    if (!w || !w.player || !p || UI.screen !== 'game') return { ok: false, why: 'no_world' };
    var pl = w.player;
    if (pl.dead) return { ok: false, why: 'dead' };
    w.potionCd = w.potionCd || { hp: 0, mp: 0 };
    if (w.potionCd[kind] > 0) return { ok: false, why: 'cooldown' };
    var duel = C.PvP && C.PvP.duel && C.PvP.duel.state === 'active' && kind === 'hp' ? C.PvP.duel : null;
    var max = kind === 'hp' ? pl.stats.hpMax : pl.stats.mpMax;
    var cur = kind === 'hp' ? pl.hp : pl.mp;
    var miss = duel ? C.PvP.missRatio() : (max - cur) / max;
    if (miss <= 0.001) { FX.text(pl.x, pl.y - 60, kind === 'hp' ? 'HP 가득' : 'MP 가득', '#8fa0c0', { size: 12 }); return { ok: false, why: 'full' }; }
    var pot = V4.pickPotion(p, kind, miss);
    if (!pot) { FX.text(pl.x, pl.y - 60, '물약 없음', '#ff9aa3', { size: 12 }); C.Audio.play('error'); return { ok: false, why: 'empty' }; }
    C.Prog.takeItem(p, pot.id, 1);
    var amt = Math.round(max * pot.r);
    if (kind === 'hp') { pl.hp = Math.min(max, pl.hp + amt); p.hp = pl.hp; }
    else { pl.mp = Math.min(max, pl.mp + amt); p.mp = pl.mp; }
    if (duel) C.PvP.sendPotion(pot.r);
    w.potionCd[kind] = V4.POTION_CD;
    var col = kind === 'hp' ? '#7dffb0' : '#8fd8ff';
    FX.text(pl.x, pl.y - 66, (kind === 'hp' ? '+' : 'MP +') + U.fmt(amt), col, { size: 15, life: 0.9 });
    FX.ring(pl.x, pl.y - 10, 8, 56, col, { life: 0.4, width: 4 });
    FX.burst(pl.x, pl.y, col, 12, { smin: 30, smax: 120, up: 70 });
    C.Audio.play('heal');
    V4.renderPotions();
    save(p);
    C.bus.emit('potion:use', { kind: kind, id: pot.id, amount: amt });
    return { ok: true, id: pot.id, amount: amt };
  };
  V4.renderPotions = function () {
    var p = P(), host = document.getElementById('potion-bar');
    if (!host || !p) return;
    ['hp', 'mp'].forEach(function (k) {
      var el = document.getElementById('qp-' + k);
      if (!el) return;
      var n = V4.potionCount(p, k);
      var cnt = el.querySelector('.qp-n');
      if (cnt && cnt.textContent !== String(n)) cnt.textContent = String(n);
      el.classList.toggle('empty', n <= 0);
    });
  };
  V4.buildPotionBar = function () {
    var hud = document.getElementById('hud');
    if (!hud || document.getElementById('potion-bar')) return;
    hud.insertAdjacentHTML('beforeend',
      '<div class="potion-bar" id="potion-bar">' +
      '<button class="qp-btn hp" id="qp-hp" data-potion="hp" title="HP 물약 (Q)"><span class="qp-ico">🧪</span><span class="qp-n">0</span><span class="qp-key">Q</span><span class="qp-cd" id="qp-cd-hp"></span></button>' +
      '<button class="qp-btn mp" id="qp-mp" data-potion="mp" title="MP 물약 (E)"><span class="qp-ico">💧</span><span class="qp-n">0</span><span class="qp-key">E</span><span class="qp-cd" id="qp-cd-mp"></span></button>' +
      '</div>');
    var bar = document.getElementById('potion-bar');
    bar.addEventListener('pointerdown', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-potion]') : null;
      if (!t) return;
      e.preventDefault(); e.stopPropagation();
      V4.usePotion(t.getAttribute('data-potion'));
    });
    V4.renderPotions();
  };
  var origBuildHUD = UI.buildHUD;
  UI.buildHUD = function () {
    var r = origBuildHUD.apply(this, arguments);
    try { V4.buildPotionBar(); } catch (e) { }
    return r;
  };
  var origUpdateHUD = UI.updateHUD;
  UI.updateHUD = function (world) {
    var r = origUpdateHUD.apply(this, arguments);
    try {
      if (world && world.potionCd) {
        ['hp', 'mp'].forEach(function (k) {
          var el = document.getElementById('qp-cd-' + k);
          if (!el) return;
          var left = world.potionCd[k] || 0;
          el.style.transform = 'scaleY(' + U.clamp(left / V4.POTION_CD, 0, 1) + ')';
        });
      }
      V4._potT = (V4._potT || 0) + 1;
      if (V4._potT % 10 === 0) V4.renderPotions();
    } catch (e) { }
    return r;
  };
  /* 포션 쿨다운 진행 (플레이어 업데이트에 편승) */
  var origPUpdate = C.Player.update;
  C.Player.update = function (world, pl, dt) {
    if (world && world.potionCd) {
      if (world.potionCd.hp > 0) world.potionCd.hp = Math.max(0, world.potionCd.hp - dt);
      if (world.potionCd.mp > 0) world.potionCd.mp = Math.max(0, world.potionCd.mp - dt);
    }
    return origPUpdate.apply(C.Player, arguments);
  };
  /* 단축키: Q / E (기존 WASD·1~5·Space·Shift·T·Enter·Esc 와 겹치지 않음) */
  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
    if (UI.screen !== 'game' || UI.modalOpen || (UI.storyOpen && UI.storyOpen())) return;
    var k = (e.key || '').toLowerCase();
    if (k === V4.POTION_KEYS.hp || e.code === 'KeyQ') { e.preventDefault(); V4.usePotion('hp'); }
    else if (k === V4.POTION_KEYS.mp || e.code === 'KeyE') { e.preventDefault(); V4.usePotion('mp'); }
  });

  /* ══════════════════════════════════════════════
     5. 클랜(길드) 검색 · 태그 · 서버 연동
     ══════════════════════════════════════════════ */
  var GX = (C.GuildX = { q: '', remote: [], _timer: 0, _seq: 0, loading: false, _lastFetchAt: 0, _syncedGuildId: null, showAll: false });
  var NPC_TAGS = { npc_steel: 'STEEL', npc_moon: 'MOON', npc_slime: 'SLIME', npc_chrono: 'CHRN' };
  GX.seedTags = function () {
    var gs = C.Guild.data && C.Guild.data.guilds;
    if (!gs) return;
    Object.keys(NPC_TAGS).forEach(function (id) { if (gs[id] && !gs[id].tag) gs[id].tag = NPC_TAGS[id]; });
  };
  var origGInit = C.Guild.init;
  C.Guild.init = function () { var r = origGInit.apply(C.Guild, arguments); GX.seedTags(); return r; };
  GX.localList = function () {
    GX.seedTags();
    var gs = C.Guild.data.guilds;
    return Object.keys(gs).map(function (id) {
      var g = gs[id];
      return { id: g.id, name: g.name, tag: g.tag || '', emblem: g.emblem, desc: g.desc || '', level: C.Guild.levelOf(g), members: C.Guild.members(g).length, local: true };
    });
  };
  GX.match = function (g, q) {
    if (!q) return true;
    q = q.toLowerCase();
    return (g.name || '').toLowerCase().indexOf(q) >= 0 || (g.tag || '').toLowerCase().indexOf(q) >= 0;
  };
  GX.results = function () {
    var map = {};
    GX.localList().forEach(function (g) { map[g.id] = g; });
    GX.remote.forEach(function (g) {
      if (map[g.id]) { map[g.id].members = Math.max(map[g.id].members, g.members || 0); map[g.id].server = true; if (!map[g.id].tag) map[g.id].tag = g.tag; }
      else map[g.id] = Object.assign({ server: true }, g);
    });
    return Object.keys(map).map(function (k) { return map[k]; }).filter(function (g) { return GX.match(g, GX.q); })
      .sort(function (a, b) { return (b.level - a.level) || (b.members - a.members); });
  };
  GX.listHtml = function () {
    var p = P(), mine = p && p.guild ? p.guild.id : null;
    var list = GX.results();
    if (!list.length) return '<div class="gx-empty">"' + U.esc(GX.q) + '" 에 해당하는 클랜이 없습니다.' + (GX.loading ? ' <span class="tiny dim">서버 검색 중…</span>' : '') + '</div>';
    return '<div class="job-choices gx-list">' + list.map(function (g) {
      var hl = function (s) {
        s = U.esc(s || '');
        if (!GX.q) return s;
        var i = s.toLowerCase().indexOf(U.esc(GX.q).toLowerCase());
        return i < 0 ? s : s.slice(0, i) + '<mark>' + s.slice(i, i + U.esc(GX.q).length) + '</mark>' + s.slice(i + U.esc(GX.q).length);
      };
      var isMine = mine === g.id;
      return '<div class="job-choice gx-card' + (isMine ? ' mine' : '') + '" data-guild="' + U.esc(g.id) + '" style="min-height:120px" onclick="C.GuildX.join(\'' + U.esc(g.id) + '\')">' +
        '<span class="jc-ico">' + (g.emblem || '🏰') + '</span>' +
        '<span class="jc-name">' + hl(g.name) + (g.tag ? ' <span class="tag cyan gx-tag" style="font-size:9px">[' + hl(g.tag) + ']</span>' : '') + ' <span class="tag violet" style="font-size:9px">Lv.' + g.level + '</span></span>' +
        '<span class="jc-desc">' + U.esc(g.desc || '') + '</span>' +
        '<span class="jc-stats"><span class="tag dim">멤버 ' + (g.members || 0) + '명</span>' + (g.server ? '<span class="tag dim">🌐 서버</span>' : '') +
        (isMine ? '<span class="tag gold">가입 중</span>' : mine ? '' : '<span class="tag green">가입하기</span>') + '</span></div>';
    }).join('') + '</div>';
  };
  GX.searchHtml = function () {
    return '<div class="gx-search"><span class="gx-ico">🔍</span><input class="input" id="guild-search" maxlength="20" placeholder="클랜 이름 또는 태그로 검색 (실시간)" value="' + U.esc(GX.q) + '" oninput="C.GuildX.onSearch(this.value)" autocomplete="off">' +
      (GX.q ? '<button class="btn btn-ghost btn-sm" onclick="C.GuildX.onSearch(\'\');var i=document.getElementById(\'guild-search\');if(i){i.value=\'\';i.focus();}">지우기</button>' : '') +
      '<span class="tiny dim gx-count" id="guild-count">' + GX.results().length + '개</span></div>';
  };
  GX.render = function () {
    var host = document.getElementById('guild-results');
    if (host) host.innerHTML = GX.listHtml();
    var cnt = document.getElementById('guild-count');
    if (cnt) cnt.textContent = GX.results().length + '개';
  };
  GX.onSearch = function (v) {
    GX.q = String(v || '').trim().slice(0, 20);
    GX.render();
    clearTimeout(GX._timer);
    GX._timer = setTimeout(GX.fetch, 220);
  };
  GX.fetch = function () {
    if (!C.Net || !C.Net.online) return Promise.resolve([]);
    GX._lastFetchAt = Date.now();
    var seq = ++GX._seq;
    GX.loading = true;
    return C.Net.api('/api/guilds?q=' + encodeURIComponent(GX.q || ''), null, 'GET').then(function (r) {
      if (seq !== GX._seq) return GX.remote;
      GX.loading = false;
      if (r && r.ok && r.data && Array.isArray(r.data.guilds)) GX.remote = r.data.guilds;
      GX.render();
      return GX.remote;
    }).catch(function () { GX.loading = false; return []; });
  };
  GX.join = function (id) {
    var p = P(); if (!p) return;
    if (p.guild) { if (p.guild.id !== id) UI.toast('이미 길드에 가입되어 있습니다. 탈퇴 후 가입하세요.', 'dim'); return; }
    var gs = C.Guild.data.guilds;
    if (!gs[id]) {
      var rg = GX.remote.find(function (g) { return g.id === id; });
      if (!rg) { UI.toast('존재하지 않는 길드입니다.', 'red'); return; }
      gs[id] = { id: rg.id, name: rg.name, tag: rg.tag || '', emblem: rg.emblem || '🏰', xp: Math.max(0, ((rg.level || 1) - 1) * 200), created: Date.now(), npc: [], desc: rg.desc || '', remote: true };
      C.Guild.save();
    }
    UI.joinGuild(id);
    if (C.Net && C.Net.online && C.Net.token) C.Net.api('/api/guilds/join', { id: id }, 'POST');
  };
  /* 다른 기기에서 로그인 / v2.1 오프라인 창설 / 등록 누락: 세이브의 길드 id를 서버 목록과 대조해
     로컬에 없으면 복원하고, 서버에 없으면 자동 등록(POST /api/guilds) 후 목록을 다시 받아온다. */
  GX.restore = function (p) {
    p = p || P();
    if (!p || !p.guild || !p.guild.id) return;
    var gid = p.guild.id;
    if (gid.indexOf('npc_') === 0) return;              /* NPC 길드는 서버 등록 대상 아님 */
    if (GX._syncedGuildId === gid) return;              /* 이미 서버와 일치 확인 완료 */
    if (GX._restoring === gid) return;                  /* 동시 실행 방지 */
    var gs = C.Guild.data.guilds;
    var existed = !!C.Guild.guildOf(p);
    /* 로컬 레지스트리에 없으면(다른 기기 로그인 등) 세이브 정보로 먼저 복원 */
    if (!existed) {
      gs[gid] = { id: gid, name: p.guild.name || '클랜', tag: p.guild.tag || '', emblem: p.guild.emblem || '🏰', xp: 0, created: Date.now(), npc: [], desc: '', remote: true };
      C.Guild.save();
    }
    if (!C.Net || !C.Net.online || !C.Net.token) return;
    if (!/^g_[a-z0-9]{3,20}$/.test(gid)) return;         /* 서버 id 규격이 아니면 등록 불가 */
    if (Date.now() - (GX._restoreAt || 0) < 3000) return; /* 3초 스로틀: lobby 렌더마다 호출 대비 */
    GX._restoreAt = Date.now();
    GX._restoring = gid;
    var done = function () { GX._restoring = null; };
    C.Net.api('/api/guilds', null, 'GET').then(function (r) {
      if (!r || !r.ok || !r.data || !Array.isArray(r.data.guilds)) { done(); return; }
      var rg = r.data.guilds.find(function (g) { return g.id === gid; });
      if (rg) {
        /* 서버에 이미 있음 → 이름/태그/레벨 동기화 */
        if (gs[gid]) {
          gs[gid].name = rg.name || gs[gid].name;
          gs[gid].tag = rg.tag || gs[gid].tag || '';
          gs[gid].emblem = rg.emblem || gs[gid].emblem || '🏰';
          gs[gid].desc = rg.desc || gs[gid].desc || '';
          gs[gid].xp = Math.max(gs[gid].xp || 0, ((rg.level || 1) - 1) * 200);
        }
        GX._syncedGuildId = gid;
        C.Guild.save();
        done();
        if (UI.screen === 'lobby') UI.renderLobby();
        return;
      }
      /* 서버에 없음 → 자동 등록 1회 */
      var local = gs[gid] || C.Guild.guildOf(p);
      if (!local) { done(); return; }
      GX.register(local).then(function (rr) {
        if (rr && rr.ok) GX._syncedGuildId = gid;
        done();
      }).catch(function () { done(); });
    }).catch(function () { done(); });
  };
  var origRenderLobbyGX = UI.renderLobby;
  UI.renderLobby = function () { try { GX.restore(); } catch (e) { } return origRenderLobbyGX.apply(this, arguments); };
  /* 길드 화면: 상단 검색창 + (미가입) 검색 가능한 목록 / (가입) 다른 클랜 검색 */
  var origGuildBody = UI.guildBody;
  UI.guildBody = function () {
    var p = P();
    var out = origGuildBody.apply(this, arguments);
    if (!p) return out;
    /* 가입 여부와 무관하게 창을 열 때마다 서버 클랜 목록 최신화 (1.5초 디바운스로 중복 호출 방지) */
    if (C.Net && C.Net.online && Date.now() - (GX._lastFetchAt || 0) > 1500) GX.fetch();
    if (!C.Guild.guildOf(p)) {
      out.body = '<div class="account-box" style="border-color:rgba(167,123,255,.35)"><div class="ab-ico">🏰</div>' +
        '<div><div class="ab-name">클랜(길드)에 가입하세요</div><div class="ab-sub">길드 레벨이 오르면 모든 멤버에게 공격력·골드·경험치·드롭 버프가 적용됩니다.</div></div></div>' +
        GX.searchHtml() +
        '<div class="card-h"><span class="ico">📜</span> 클랜 목록 <span class="line"></span><span class="tiny dim">클릭하면 즉시 가입 · 서버 클랜 포함</span></div>' +
        '<div id="guild-results">' + GX.listHtml() + '</div>' +
        '<div class="card-h" style="margin-top:18px"><span class="ico">✨</span> 내 클랜 만들기 <span class="line"></span><span class="tiny dim">Lv.5 · 3,000 G</span></div>' +
        '<div class="gx-create"><input class="input" id="guild-name" maxlength="14" placeholder="클랜 이름 (2~14자)" style="flex:1">' +
        '<input class="input" id="guild-tag" maxlength="5" placeholder="태그 2~5자" style="width:120px;text-transform:uppercase">' +
        '<button class="btn btn-primary" onclick="C.UI.createGuild()">창설</button></div>';
    } else {
      var g = C.Guild.guildOf(p);
      out.body = GX.searchHtml() +
        '<div class="gx-browse"><button class="btn btn-ghost btn-sm" onclick="C.GuildX.browseAll()">' + (GX.showAll ? '🙈 다른 클랜 접기' : '🌐 다른 클랜 전체 보기') + '</button></div>' +
        (GX.q || GX.showAll ? '<div id="guild-results" class="gx-inline">' + GX.listHtml() + '</div>' : '<div id="guild-results" class="gx-inline"></div>') +
        (g.tag ? '<div class="tiny dim" style="margin:-4px 0 8px">내 클랜 태그 <span class="tag cyan">[' + U.esc(g.tag) + ']</span></div>' : '') + out.body;
      if (GX.showAll && C.Net && C.Net.online && Date.now() - (GX._lastFetchAt || 0) > 1500) GX.fetch();
    }
    return out;
  };
  /* 검색어가 비면 가입 상태의 인라인 결과는 숨김 ('전체 보기' 중에는 유지) */
  var origRender = GX.render;
  GX.render = function () {
    var p = P();
    if (p && p.guild && !GX.q && !GX.showAll) { var host = document.getElementById('guild-results'); if (host) host.innerHTML = ''; var cnt = document.getElementById('guild-count'); if (cnt) cnt.textContent = ''; return; }
    origRender();
  };
  GX.browseAll = function () {
    GX.showAll = !GX.showAll;
    if (GX.showAll) GX.render();
    if (GX.showAll && C.Net && C.Net.online && Date.now() - (GX._lastFetchAt || 0) > 1500) GX.fetch();
    if (UI.screen === 'lobby' || UI.modalOpen) { try { UI.refresh(); } catch (e) { } }
  };
  var origCreateGuild = UI.createGuild;
  UI.createGuild = function () {
    var p = P();
    var tagEl = document.getElementById('guild-tag');
    var tag = tagEl ? String(tagEl.value || '').trim().toUpperCase() : '';
    if (tag && !/^[A-Z0-9가-힣]{2,5}$/.test(tag)) { this.toast('태그는 영문/숫자/한글 2~5자입니다.', 'red'); return; }
    if (tag && GX.localList().concat(GX.remote).some(function (g) { return (g.tag || '').toUpperCase() === tag; })) { this.toast('이미 사용 중인 태그입니다.', 'red'); return; }
    var before = p && p.guild;
    var r = origCreateGuild.apply(this, arguments);
    var g = p && !before && C.Guild.guildOf(p);
    if (g) {
      if (tag) g.tag = tag;
      C.Guild.save();
      GX.register(g);
    }
    return r;
  };
  GX.register = function (g) {
    if (!C.Net || !C.Net.online || !C.Net.token || !g) return Promise.resolve(null);
    return C.Net.api('/api/guilds', { id: g.id, name: g.name, tag: g.tag || '', emblem: g.emblem, desc: g.desc || '', level: C.Guild.levelOf(g), xp: g.xp || 0 }, 'POST').then(function (r) {
      if (r && r.ok) {
        /* 창설/등록 성공 → 서버 목록을 즉시 다시 받아 다른 클랜까지 바로 노출 */
        GX._syncedGuildId = g.id;
        GX.fetch();
      } else if (r && r.msg) UI.toast('서버 클랜 등록: ' + r.msg, 'dim');
      return r;
    });
  };
  var origLeave = C.Guild.leave;
  C.Guild.leave = function (p) {
    var r = origLeave.apply(C.Guild, arguments);
    if (r && C.Net && C.Net.online && C.Net.token) C.Net.api('/api/guilds/leave', {}, 'POST');
    return r;
  };

  /* ══════════════════════════════════════════════
     6. 로비 연동 (다이아 표시 · v4 버튼)
     ══════════════════════════════════════════════ */
  var origRenderLobby = UI.renderLobby;
  UI.renderLobby = function () {
    var p = P();
    if (p) V4.ensure(p);
    var r = origRenderLobby.apply(this, arguments);
    if (!p) return r;
    try {
      var res = document.querySelector('#lobby-top .lt-res .res-pill.stone');
      if (res && !document.getElementById('dia-pill')) res.insertAdjacentHTML('afterend', '<div class="res-pill dia" id="dia-pill" title="다이아 (플레이 보상)"><span class="ico">💠</span>' + U.fmt(p.diamonds) + '</div>');
      var body = document.querySelector('#lobby-main .char-card .char-body');
      if (body && !document.getElementById('v4-btns')) {
        body.insertAdjacentHTML('beforeend',
          '<div class="v4-btns" id="v4-btns">' +
          '<button class="btn btn-ghost btn-sm" id="btn-gacha" onclick="C.V4.openGacha()">🎰 가챠</button>' +
          '<button class="btn btn-ghost btn-sm" id="btn-skills" onclick="C.V4.Skill.open()">🧩 스킬 장착</button>' +
          '<button class="btn btn-ghost btn-sm" id="btn-pvp" onclick="C.PvP && C.PvP.openArena()">⚔️ 결투장 <span class="tiny dim">' + (p.pvpWins || 0) + '승 ' + (p.pvpLosses || 0) + '패</span></button>' +
          '</div>');
      }
    } catch (e) { }
    return r;
  };
  var origShow = UI.show;
  UI.show = function (name) {
    var r = origShow.apply(this, arguments);
    if (name === 'lobby') { var p = P(); if (p && V4.daily(p)) UI.renderLobby(); }
    return r;
  };


  /* ══════════════════════════════════════════════
     7. 대장간 공격력 미리보기 — '현재 공격력 → 강화 후 공격력 (+증가량)'
        (실제 C.Stats.compute 로 강화 단계만 바꿔 계산 → 실제 결과와 동일)
     ══════════════════════════════════════════════ */
  V4.atkWith = function (p, wid, lv, tr) {
    var ws = C.W.state(p, wid);
    var keep = { lv: ws.lv, tr: ws.tr, broken: ws.broken };
    try {
      ws.lv = lv; ws.tr = tr; ws.broken = false;
      return C.Stats.compute(p).atk;
    } finally { ws.lv = keep.lv; ws.tr = keep.tr; ws.broken = keep.broken; }
  };
  V4.previewAtk = function (p, wid) {
    wid = wid || p.weapon || 'wooden_club';
    var ws = C.W.state(p, wid);
    var cur = Math.round(C.Stats.compute(p).atk);
    if (ws.broken) return { broken: true, cur: cur };
    if (ws.lv >= 99) {
      var tnext = Math.round(V4.atkWith(p, wid, ws.lv, (ws.tr || 0) + 1));
      return { transcend: true, cur: cur, next: tnext, delta: tnext - cur, fromLv: ws.lv, nextLv: ws.lv, tr: (ws.tr || 0) + 1 };
    }
    var next = Math.round(V4.atkWith(p, wid, ws.lv + 1, ws.tr || 0));
    var gLv = Math.min(99, ws.lv + (ws.lv < 20 ? 3 : 2));
    var great = Math.round(V4.atkWith(p, wid, gLv, ws.tr || 0));
    return { cur: cur, next: next, delta: next - cur, fromLv: ws.lv, nextLv: ws.lv + 1, greatLv: gLv, great: great, greatDelta: great - cur };
  };
  V4.previewHtml = function (p) {
    var pv = V4.previewAtk(p);
    if (pv.broken) return '<div class="atk-preview broken" id="atk-preview"><span class="ap-k">공격력 미리보기</span><b>무기가 파괴되어 복원이 필요합니다</b> <span class="tiny dim">현재 ' + U.fmt(pv.cur) + '</span></div>';
    return '<div class="atk-preview" id="atk-preview"><span class="ap-k">' + (pv.transcend ? '초월 성공 시 공격력' : '강화 성공 시 공격력 (+' + pv.fromLv + ' → +' + pv.nextLv + ')') + '</span>' +
      '<div class="ap-row"><span class="ap-cur" id="atk-cur">' + U.fmt(pv.cur) + '</span><span class="ap-arrow">→</span>' +
      '<span class="ap-next" id="atk-next">' + U.fmt(pv.next) + '</span><span class="ap-delta" id="atk-delta">(+' + U.fmt(pv.delta) + ')</span></div>' +
      (pv.great != null && pv.greatLv > pv.nextLv ? '<div class="tiny dim">대성공(+' + pv.greatLv + ') 시 ' + U.fmt(pv.great) + ' (+' + U.fmt(pv.greatDelta) + ')</div>' : '') + '</div>';
  };
  var origForgeBody = UI.forgeBody;
  UI.forgeBody = function (p) {
    var out = origForgeBody.apply(this, arguments);
    try {
      var marker = '<div class="rate-grid" style="margin-top:8px">';
      if (out && out.body && out.body.indexOf(marker) >= 0) out.body = out.body.replace(marker, V4.previewHtml(p) + marker);
      else if (out && out.body) out.body = V4.previewHtml(p) + out.body;
    } catch (e) { }
    return out;
  };
  /* config 버전 표시 */
  if (window.CHRONO_CONFIG && window.CHRONO_CONFIG.VERSION !== V4.VERSION) { /* 버전은 config.js 가 단일 출처 */ }
})();
