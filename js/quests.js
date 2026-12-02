/* quests.js — 《크로노 RPG》 v2.4.0 · 1) 일일 · 주간 · 메인 퀘스트
   ------------------------------------------------------------
   · 기존 지역 퀘스트(킬 마일스톤, Prog.questState)는 그대로 두고 '지역' 탭으로 함께 보여 준다.
   · 일일(매일 자정 초기화) 6종 + 올클리어 보너스 · 주간(매주 월요일 초기화) 6종 + 올클리어 보너스
   · 메인 퀘스트 18장: 스토리·진행도(레벨·보스·전직·탑·한계 돌파·장비)와 연계, 순서대로 수령
   · 진행도는 세이브 필드 p.questBook 에 저장 → 로컬 + /api/save 클라우드 동기화 (기존 세이브는 자동 생성)
   · 다이아 보상은 플레이 보상(획득 전용) — 현금 결제 없음
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, UI = C.UI, V6 = C.V6;
  var Q = (C.Quests = {});
  function P() { return C.Game && C.Game.player; }
  function clears(p, id) { return (p.bosses && p.bosses[id] && p.bosses[id].clears) || 0; }
  function tier(p) { var j = D.JOBS[p.jobId]; return j ? j.tier : 1; }
  function zk(p, id) { return (p.zoneKills && p.zoneKills[id]) || 0; }

  Q.DAILY = [
    { id: 'd_kill', name: '오늘의 사냥', desc: '몬스터 150마리 처치', ev: 'kill', max: 150, reward: { gold: 3000, stones: 15 } },
    { id: 'd_elite', name: '정예 토벌', desc: '정예 몬스터 5마리 처치', ev: 'elite', max: 5, reward: { gold: 2500, stones: 12, item: 'scroll_luck', n: 1 } },
    { id: 'd_boss', name: '보스 도전', desc: '보스 1회 처치 (던전·필드·탑 수호자·레이드)', ev: 'boss', max: 1, reward: { gold: 5000, stones: 20 } },
    { id: 'd_enh', name: '대장간 단골', desc: '무기 강화 15회 시도', ev: 'enhance', max: 15, reward: { gold: 2000, stones: 25 } },
    { id: 'd_gear', name: '장비 손질', desc: '장비 강화 3회 시도', ev: 'gear', max: 3, reward: { gold: 2500, item: 'mat_slime', n: 10 } },
    { id: 'd_tower', name: '탑 오르기', desc: '무한의 탑 1개 층 돌파', ev: 'tower', max: 1, reward: { gold: 3000, item: 'relic_shard', n: 2 } }
  ];
  Q.DAILY_BONUS = { gold: 10000, stones: 60, dia: 5 };
  Q.WEEKLY = [
    { id: 'w_kill', name: '주간 대토벌', desc: '몬스터 1,500마리 처치', ev: 'kill', max: 1500, reward: { gold: 30000, stones: 150 } },
    { id: 'w_boss', name: '보스 사냥 주간', desc: '보스 10회 처치', ev: 'boss', max: 10, reward: { gold: 40000, stones: 180, item: 'scroll_protect', n: 1 } },
    { id: 'w_enh', name: '불꽃의 주간', desc: '무기 강화 120회 시도', ev: 'enhance', max: 120, reward: { gold: 25000, stones: 250 } },
    { id: 'w_tower', name: '탑 정복 주간', desc: '무한의 탑 8개 층 돌파', ev: 'tower', max: 8, reward: { gold: 30000, item: 'relic_shard', n: 10 } },
    { id: 'w_raid', name: '레이드 원정', desc: '보스 레이드 2회 클리어', ev: 'raid', max: 2, reward: { gold: 50000, item: 'relic_core', n: 1 } },
    { id: 'w_gear', name: '장인의 손길', desc: '장비 강화 20회 시도', ev: 'gear', max: 20, reward: { gold: 30000, item: 'scroll_luck', n: 3 } }
  ];
  Q.WEEKLY_BONUS = { gold: 80000, stones: 400, dia: 20, item: 'scroll_awaken', n: 1 };

  /* 메인 퀘스트 — 스토리 · 진행도 연계 (cur(p) / max) */
  Q.MAIN = [
    { id: 'm01', ch: 1, name: '몽둥이꾼의 첫 사냥', story: '촌장: "그 나무토막으로 슬라임부터 혼내 주거라."', desc: '슬라임 초원 몬스터 30마리 처치', cur: function (p) { return zk(p, 'slime'); }, max: 30, reward: { gold: 600, stones: 10, exp: 300 } },
    { id: 'm02', ch: 1, name: '쫀득한 폭군', story: '초원을 점령한 젤리 대장을 몰아내라.', desc: '필드 보스 젤리 대장 처치', cur: function (p) { return clears(p, 'jellycaptain'); }, max: 1, reward: { gold: 1500, stones: 20, exp: 900 } },
    { id: 'm03', ch: 1, name: '첫 번째 전직', story: '몽둥이 하나로는 부족하다. 새로운 길을 선택하라.', desc: '2차 전직 (Lv.10)', cur: function (p) { return tier(p); }, max: 2, reward: { gold: 3000, stones: 30, exp: 1500 } },
    { id: 'm04', ch: 1, name: '젤리 왕좌', story: '왕관이 흘러내리는 왕을 쓰러뜨려라.', desc: '던전 보스 슬라임 대왕 처치', cur: function (p) { return clears(p, 'slimeking'); }, max: 1, reward: { gold: 5000, stones: 40, exp: 3000, dia: 5 } },
    { id: 'm05', ch: 2, name: '폐광의 울림', story: '버려진 광산에서 다시 망치 소리가 들린다.', desc: 'Lv.15 달성 · 고블린 폐광 100마리 처치', cur: function (p) { return Math.min(p.level >= 15 ? 1 : 0, 1) * Math.min(zk(p, 'mine'), 100); }, max: 100, reward: { gold: 9000, stones: 60, exp: 6000 } },
    { id: 'm06', ch: 2, name: '금화 자루의 왕', story: '고블린 대왕의 금화 폭탄을 피하라.', desc: '던전 보스 고블린 대왕 처치', cur: function (p) { return clears(p, 'goblinlord'); }, max: 1, reward: { gold: 15000, stones: 90, exp: 12000, dia: 5 } },
    { id: 'm07', ch: 2, name: '얼어붙은 숲', story: '망각의 숲 입구가 얼음으로 막혔다. 여제를 만나라.', desc: '신규 던전 보스 빙결의 여제 처치', cur: function (p) { return clears(p, 'frostqueen'); }, max: 1, reward: { gold: 30000, stones: 150, exp: 30000, dia: 10 } },
    { id: 'm08', ch: 3, name: '기억을 먹는 석상', story: '숲의 기억을 지키는 석상이 깨어났다.', desc: '던전 보스 망각의 수호자 처치', cur: function (p) { return clears(p, 'guardian'); }, max: 1, reward: { gold: 40000, stones: 200, exp: 45000 } },
    { id: 'm09', ch: 3, name: '세 번째 길', story: '한 단계 더 높은 경지로.', desc: '3차 전직 (Lv.40)', cur: function (p) { return tier(p); }, max: 3, reward: { gold: 50000, stones: 220, exp: 60000, dia: 10 } },
    { id: 'm10', ch: 3, name: '멈추지 않는 톱니', story: '폐광 최심부의 태엽 소리가 멈추지 않는다.', desc: '신규 던전 보스 태엽 거신 처치', cur: function (p) { return clears(p, 'clockwork'); }, max: 1, reward: { gold: 120000, stones: 600, exp: 180000, dia: 10 } },
    { id: 'm11', ch: 4, name: '과열된 분노', story: '화산 군주가 다시 화를 내고 있다.', desc: '던전 보스 화산 군주 이프리트 처치', cur: function (p) { return clears(p, 'ifrit'); }, max: 1, reward: { gold: 150000, stones: 700, exp: 220000 } },
    { id: 'm12', ch: 4, name: '거짓말하는 눈', story: '예언자의 예언을 틀리게 만들어라.', desc: '던전 보스 심연의 예언자 처치', cur: function (p) { return clears(p, 'prophet'); }, max: 1, reward: { gold: 260000, stones: 1200, exp: 420000, dia: 10 } },
    { id: 'm13', ch: 5, name: '시간을 삼킨 용', story: '모든 시대를 삼킨 용과 마주하라.', desc: '던전 보스 크로노 드래곤 처치', cur: function (p) { return clears(p, 'chronodragon'); }, max: 1, reward: { gold: 600000, stones: 3000, exp: 900000, dia: 20 } },
    { id: 'm14', ch: 5, name: '한계를 넘어', story: '레벨의 벽을 처음으로 깨뜨린다.', desc: '한계 돌파 I 완료', cur: function (p) { return (p.limitBreak && p.limitBreak.stage) || 0; }, max: 1, reward: { gold: 900000, stones: 4000, exp: 1500000, dia: 20 } },
    { id: 'm15', ch: 6, name: '빛을 삼키는 왕관', story: '균열 너머 심연에서 군주가 기어 나왔다.', desc: '신규 던전 보스 심연의 군주 처치', cur: function (p) { return clears(p, 'abyssking'); }, max: 1, reward: { gold: 2000000, stones: 9000, exp: 4000000, dia: 30 } },
    { id: 'm16', ch: 6, name: '탑의 중턱', story: '무한의 탑 30층에서 바람이 바뀐다.', desc: '무한의 탑 30층 돌파', cur: function (p) { return (p.tower && p.tower.best) || 0; }, max: 30, reward: { gold: 2500000, stones: 10000, exp: 5000000, item: 'relic_core', n: 2 } },
    { id: 'm17', ch: 7, name: '실을 끊는 자', story: '시간의 직조자가 엉킨 실을 끊으려 한다.', desc: '신규 던전 보스 시간의 직조자 처치', cur: function (p) { return clears(p, 'timeweaver'); }, max: 1, reward: { gold: 6000000, stones: 20000, exp: 12000000, dia: 40 } },
    { id: 'm18', ch: 7, name: '무한의 길', story: '레벨 상한이 사라지는 마지막 돌파.', desc: '한계 돌파 IV(초월) 완료', cur: function (p) { return (p.limitBreak && p.limitBreak.stage) || 0; }, max: 4, reward: { gold: 20000000, stones: 50000, dia: 100, item: 'scroll_awaken', n: 3 } }
  ];

  /* ── 세이브 ── */
  Q.fresh = function () { return { prog: {}, claimed: {}, bonus: false }; };
  V6.onEnsure(function (p) {
    if (!V6.isObj(p.questBook)) p.questBook = { day: '', week: '', daily: Q.fresh(), weekly: Q.fresh(), main: { claimed: [] }, stats: { daily: 0, weekly: 0, main: 0 } };
    var qb = p.questBook;
    ['daily', 'weekly'].forEach(function (k) {
      if (!V6.isObj(qb[k])) qb[k] = Q.fresh();
      if (!V6.isObj(qb[k].prog)) qb[k].prog = {};
      if (!V6.isObj(qb[k].claimed)) qb[k].claimed = {};
      qb[k].bonus = !!qb[k].bonus;
    });
    if (!V6.isObj(qb.main)) qb.main = { claimed: [] };
    if (!Array.isArray(qb.main.claimed)) qb.main.claimed = [];
    if (!V6.isObj(qb.stats)) qb.stats = { daily: 0, weekly: 0, main: 0 };
    if (typeof qb.day !== 'string') qb.day = '';
    if (typeof qb.week !== 'string') qb.week = '';
    Q.roll(p);
  });
  /* 날짜가 바뀌면 일일/주간 초기화 */
  Q.roll = function (p) {
    var qb = p.questBook; if (!qb) return;
    var d = V6.today(), w = V6.week();
    if (qb.day !== d) { qb.day = d; qb.daily = Q.fresh(); }
    if (qb.week !== w) { qb.week = w; qb.weekly = Q.fresh(); }
  };
  Q.book = function (p) { V6.ensure(p); Q.roll(p); return p.questBook; };

  /* ── 진행도 ── */
  Q.track = function (ev, n, p) {
    p = p || P(); if (!p) return;
    var qb = Q.book(p);
    n = n || 1;
    [['daily', Q.DAILY], ['weekly', Q.WEEKLY]].forEach(function (pair) {
      pair[1].forEach(function (q) {
        if (q.ev !== ev) return;
        qb[pair[0]].prog[q.id] = Math.min(q.max, (qb[pair[0]].prog[q.id] || 0) + n);
      });
    });
    Q.dirty = true;
  };
  Q.state = function (p, kind, q) {
    var qb = Q.book(p);
    var cur = Math.min(q.max, qb[kind].prog[q.id] || 0);
    return { cur: cur, max: q.max, done: cur >= q.max, claimed: !!qb[kind].claimed[q.id] };
  };
  Q.mainIndex = function (p) { var qb = Q.book(p); for (var i = 0; i < Q.MAIN.length; i++) if (qb.main.claimed.indexOf(Q.MAIN[i].id) < 0) return i; return Q.MAIN.length; };
  Q.mainState = function (p, q) {
    var c = Math.max(0, Math.min(q.max, Number(q.cur(p)) || 0));
    return { cur: c, max: q.max, done: c >= q.max, claimed: Q.book(p).main.claimed.indexOf(q.id) >= 0 };
  };
  Q.scale = function (p, kind) { return kind === 'main' ? 1 : 1 + Math.max(0, (p.level || 1) - 1) * 0.12; };
  Q.grant = function (p, rw, mul) {
    mul = mul || 1;
    var out = [];
    if (rw.gold) { var g = Math.round(rw.gold * mul); p.gold += g; out.push('🪙' + U.fmt(g)); }
    if (rw.stones) { var s = Math.round(rw.stones * mul); p.stones += s; out.push('💎' + U.fmt(s)); }
    if (rw.exp) { C.Prog.addExp(p, Math.round(rw.exp * mul)); out.push('EXP ' + U.fmt(Math.round(rw.exp * mul))); }
    if (rw.item && D.ITEMS[rw.item]) { C.Prog.giveItem(p, rw.item, rw.n || 1); out.push(D.ITEMS[rw.item].icon + '×' + (rw.n || 1)); }
    if (rw.dia) { if (C.V4 && C.V4.addDia) C.V4.addDia(p, rw.dia, '퀘스트'); else p.diamonds = (p.diamonds || 0) + rw.dia; out.push('💠' + rw.dia); }
    return out;
  };
  Q.claim = function (p, kind, id) {
    p = p || P();
    var qb = Q.book(p);
    if (kind === 'main') {
      var idx = Q.mainIndex(p), q = Q.MAIN[idx];
      if (!q || q.id !== id) return { ok: false, msg: '이전 장을 먼저 완료하세요.' };
      var ms = Q.mainState(p, q);
      if (!ms.done) return { ok: false, msg: '아직 목표를 달성하지 않았습니다.' };
      qb.main.claimed.push(q.id); qb.stats.main++;
      return { ok: true, got: Q.grant(p, q.reward, 1), quest: q };
    }
    var list = kind === 'weekly' ? Q.WEEKLY : Q.DAILY;
    if (kind === 'daily_bonus' || kind === 'weekly_bonus') {
      var k2 = kind === 'weekly_bonus' ? 'weekly' : 'daily', l2 = k2 === 'weekly' ? Q.WEEKLY : Q.DAILY;
      if (qb[k2].bonus) return { ok: false, msg: '이미 받은 보너스입니다.' };
      if (!l2.every(function (x) { return qb[k2].claimed[x.id]; })) return { ok: false, msg: '모든 퀘스트 보상을 받아야 합니다.' };
      qb[k2].bonus = true;
      return { ok: true, got: Q.grant(p, k2 === 'weekly' ? Q.WEEKLY_BONUS : Q.DAILY_BONUS, Q.scale(p, k2)) };
    }
    var qq = list.find(function (x) { return x.id === id; });
    if (!qq) return { ok: false, msg: '알 수 없는 퀘스트입니다.' };
    var st = Q.state(p, kind, qq);
    if (st.claimed) return { ok: false, msg: '이미 보상을 받았습니다.' };
    if (!st.done) return { ok: false, msg: '아직 목표를 달성하지 않았습니다.' };
    qb[kind].claimed[qq.id] = true; qb.stats[kind]++;
    return { ok: true, got: Q.grant(p, qq.reward, Q.scale(p, kind)), quest: qq };
  };
  Q.claimable = function (p) {
    if (!p) return 0;
    var n = 0;
    Q.DAILY.forEach(function (q) { var s = Q.state(p, 'daily', q); if (s.done && !s.claimed) n++; });
    Q.WEEKLY.forEach(function (q) { var s = Q.state(p, 'weekly', q); if (s.done && !s.claimed) n++; });
    var m = Q.MAIN[Q.mainIndex(p)]; if (m && Q.mainState(p, m).done) n++;
    return n;
  };

  /* ── 이벤트 연결 ── */
  var origKill = C.Combat.killMonster;
  C.Combat.killMonster = function (world, m) {
    var was = m && !m.dead;
    var r = origKill.apply(C.Combat, arguments);
    try {
      if (was && m && m.dead && world && world.pdata && !(m.def && (m.def.v5chest || m.def.v5mimicBox)) && m.id !== 'dummy' && world.kind !== 'tutorial') {
        Q.track('kill', 1, world.pdata);
        if (m.elite) Q.track('elite', 1, world.pdata);
      }
    } catch (e) { }
    return r;
  };
  var origBossKill = C.Boss.kill;
  C.Boss.kill = function (world, b) {
    var was = b && !b.dead;
    var r = origBossKill.apply(C.Boss, arguments);
    try { if (was && world && world.pdata) Q.track('boss', 1, world.pdata); } catch (e) { }
    return r;
  };
  C.bus.on('enhanced', function () { Q.track('enhance', 1); });
  C.bus.on('gear:enhanced', function () { Q.track('gear', 1); });
  C.bus.on('tower:clear', function () { Q.track('tower', 1); });
  if (C.V5 && C.V5.Raid) {
    var origGrant = C.V5.Raid.grant;
    C.V5.Raid.grant = function (world) {
      var was = world && world.raid && !world.raid.granted;
      var r = origGrant.apply(C.V5.Raid, arguments);
      try { if (was) Q.track('raid', 1, world.pdata); } catch (e) { }
      return r;
    };
  }

  /* ── UI ── */
  Q.tab = 'daily';
  function rwText(p, rw, mul) {
    var a = [];
    if (rw.gold) a.push('🪙' + U.fmt(Math.round(rw.gold * mul)));
    if (rw.stones) a.push('💎' + U.fmt(Math.round(rw.stones * mul)));
    if (rw.exp) a.push('EXP ' + U.fmt(Math.round(rw.exp * mul)));
    if (rw.item && D.ITEMS[rw.item]) a.push(D.ITEMS[rw.item].icon + ' ' + D.ITEMS[rw.item].name + '×' + (rw.n || 1));
    if (rw.dia) a.push('💠' + rw.dia);
    return a.join(' · ');
  }
  function row(kind, q, st, mul, p, extra) {
    var pct = Math.min(100, st.cur / st.max * 100);
    var btn = st.claimed ? '<span class="tag green">완료</span>' : '<button class="btn ' + (st.done ? 'btn-primary' : 'btn-ghost') + ' btn-sm q6-claim" data-claim="' + q.id + '"' + (st.done ? '' : ' disabled') + ' onclick="C.Quests.claimUI(\'' + kind + '\',\'' + q.id + '\')">' + (st.done ? '보상 받기' : '진행 중') + '</button>';
    return '<div class="q6-row' + (st.claimed ? ' claimed' : st.done ? ' ready' : '') + '" data-q="' + q.id + '"><div class="q6-txt"><b>' + (extra || '') + q.name + '</b><span>' + q.desc + '</span>' +
      (q.story ? '<span class="q6-story">' + q.story + '</span>' : '') +
      '<div class="q6-bar"><i style="width:' + pct + '%"></i></div><span class="q6-num">' + U.fmt(st.cur) + ' / ' + U.fmt(st.max) + '</span>' +
      '<span class="q6-rw">보상: ' + rwText(p, q.reward, mul) + '</span></div>' + btn + '</div>';
  }
  Q.body = function () {
    var p = P(); var qb = Q.book(p);
    var tabs = [['daily', '📅 일일'], ['weekly', '🗓️ 주간'], ['main', '📖 메인'], ['zone', '🗺️ 지역']];
    var html = '<div class="tabs q6-tabs">' + tabs.map(function (t) { return '<button class="' + (Q.tab === t[0] ? 'on' : '') + '" data-qtab="' + t[0] + '" onclick="C.Quests.tab=\'' + t[0] + '\';C.UI.refresh()">' + t[1] + '</button>'; }).join('') + '</div>';
    if (Q.tab === 'daily' || Q.tab === 'weekly') {
      var kind = Q.tab, list = kind === 'daily' ? Q.DAILY : Q.WEEKLY, mul = Q.scale(p, kind);
      var all = list.every(function (q) { return qb[kind].claimed[q.id]; });
      html += '<p class="tiny dim" style="margin-bottom:8px">' + (kind === 'daily' ? '매일 자정 초기화 · ' + qb.day : '매주 월요일 초기화 · ' + qb.week) + ' · 보상은 레벨에 비례 (×' + mul.toFixed(2) + ')</p>';
      html += list.map(function (q) { return row(kind, q, Q.state(p, kind, q), mul, p); }).join('');
      var bonus = kind === 'daily' ? Q.DAILY_BONUS : Q.WEEKLY_BONUS;
      html += '<div class="q6-row bonus' + (qb[kind].bonus ? ' claimed' : '') + '"><div class="q6-txt"><b>🎉 ' + (kind === 'daily' ? '일일' : '주간') + ' 올클리어 보너스</b><span>보상: ' + rwText(p, bonus, mul) + '</span></div>' +
        (qb[kind].bonus ? '<span class="tag green">완료</span>' : '<button class="btn ' + (all ? 'btn-primary' : 'btn-ghost') + ' btn-sm" id="q6-bonus-' + kind + '"' + (all ? '' : ' disabled') + ' onclick="C.Quests.claimUI(\'' + kind + '_bonus\')">보너스 받기</button>') + '</div>';
    } else if (Q.tab === 'main') {
      var idx = Q.mainIndex(p);
      html += '<p class="tiny dim" style="margin-bottom:8px">메인 스토리 ' + Math.min(idx, Q.MAIN.length) + ' / ' + Q.MAIN.length + ' 장 완료 · 순서대로 진행됩니다.</p>';
      html += Q.MAIN.map(function (q, i) {
        if (i > idx) return '<div class="q6-row locked" data-q="' + q.id + '"><div class="q6-txt"><b>🔒 ' + q.ch + '장 · ???</b><span>이전 이야기를 완료하면 공개됩니다.</span></div></div>';
        return row('main', q, Q.mainState(p, q), 1, p, q.ch + '장 · ');
      }).join('');
    } else {
      html += '<p class="tiny dim" style="margin-bottom:8px">사냥터별 처치 마일스톤 (기존 지역 퀘스트 · 자동 수령)</p>' + UI.questList(p);
    }
    return { body: html, footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' };
  };
  Q.open = function (tab) { if (tab) Q.tab = tab; V6.ensure(P()); UI.open({ title: '퀘스트', sub: '일일 · 주간 · 메인 · 지역', wide: true, build: Q.body }); };
  Q.claimUI = function (kind, id) {
    var p = P(), r = Q.claim(p, kind, id);
    if (!r.ok) { UI.toast(r.msg, 'red'); return r; }
    C.Audio.play('coin');
    UI.toast('📜 ' + (r.quest ? r.quest.name : '보너스') + ' 보상: ' + r.got.join(' '), 'gold');
    var w = C.Game.world; if (w && w.player && w.pdata === p) C.Player.restat(w.player);
    V6.save(p);
    UI.refresh();
    if (UI.screen === 'lobby') UI.renderLobby();
    return r;
  };
  /* 진행도 저장 (전투 중 잦은 갱신은 디바운스) */
  setInterval(function () { if (Q.dirty) { Q.dirty = false; var p = P(); if (p && C.Game.autosave) { try { C.Game.autosave(); } catch (e) { } } } }, 15000);

  V6.addLobbyButton('btn-quests', function (p) { var n = Q.claimable(p); return '<button class="btn btn-ghost btn-sm' + (n ? ' btn-glow' : '') + '" id="btn-quests" onclick="C.Quests.open()">📋 퀘스트' + (n ? ' <span class="q6-dot">' + n + '</span>' : '') + '</button>'; }, 10);
})();
