/* gear6.js — 《크로노 RPG》 v2.4.0 · 4) 장비 업데이트
   ------------------------------------------------------------
   · 장비 티어 확장: 갑옷·장갑·신발 4티어 → 7티어 (심연 · 크로노 · 초월) — 상위 티어는 신규 보스 핵 필요
   · 신규 장비 슬롯 3종: 투구(체력) · 목걸이(치명타) · 반지(치명 피해) — 7티어
   · 강화 한도 +15 → +25 (+16부터 성공률 하락 · 실패해도 파괴 없음)
   · 추가 옵션: 티어에 따라 1~3줄 무작위 옵션 · 옵션 재설정(골드 + 유물 파편)
   · 세트 효과: 같은 티어 이상 장비 3/6부위 → 세트 보너스 (최고 세트 1개씩 적용)
   · 세이브 필드: gear.{helm,neck,ring}, gearTier.{helm,neck,ring}, gearOpts — 없으면 0/빈 값으로 보정(기존 값 유지)
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, UI = C.UI, V6 = C.V6;
  var G = (V6.Gear = {});
  function P() { return C.Game && C.Game.player; }

  G.SLOTS = ['armor', 'gloves', 'boots', 'helm', 'neck', 'ring'];
  G.OLD_SLOTS = ['armor', 'gloves', 'boots'];
  G.MAX_LV = 25;
  G.TIER_NAMES = ['가죽', '사슬', '강철', '용비늘', '심연', '크로노', '초월'];

  /* 신규 보스 핵 (상위 티어 재료) */
  var CORES = {
    core_frost: { name: '빙결 핵', icon: '❄️', type: 'material', desc: '빙결의 여제가 남긴 얼음 핵. 심연 티어 장비 제작에 쓰인다.', color: '#9fe6ff', rare: true },
    core_gear: { name: '태엽 핵', icon: '⚙️', type: 'material', desc: '태엽 거신의 동력원. 심연·크로노 티어 장비에 쓰인다.', color: '#ffcf7a', rare: true },
    core_abyss: { name: '심연 핵', icon: '🌑', type: 'material', desc: '심연의 군주가 품고 있던 어둠. 크로노 티어 장비에 쓰인다.', color: '#b48cff', rare: true },
    core_time: { name: '시간 핵', icon: '⏳', type: 'material', desc: '시간의 직조자가 엮던 실타래. 초월 티어 장비에 쓰인다.', color: '#ffe9a3', rare: true }
  };
  Object.keys(CORES).forEach(function (k) { if (!D.ITEMS[k]) D.ITEMS[k] = CORES[k]; });
  if (D.SELL) { D.SELL.core_frost = 6000; D.SELL.core_gear = 12000; D.SELL.core_abyss = 25000; D.SELL.core_time = 50000; }

  /* 기존 3부위 상위 티어 추가 (기존 0~3 티어 수치는 그대로) */
  var UP = {
    armor: [{ name: '심연 갑옷', icon: '🌑' }, { name: '크로노 갑옷', icon: '⏱️' }, { name: '초월 갑옷', icon: '🌌' }],
    gloves: [{ name: '심연 건틀릿', icon: '🌑' }, { name: '크로노 건틀릿', icon: '⏱️' }, { name: '초월 건틀릿', icon: '🌌' }],
    boots: [{ name: '심연 장화', icon: '🌑' }, { name: '크로노 장화', icon: '⏱️' }, { name: '초월 장화', icon: '🌌' }]
  };
  G.HIGH = [
    { cost: 1500000, req: 75, mul: 5.2, cores: { core_frost: 3, core_gear: 1 } },
    { cost: 6000000, req: 95, mul: 7.0, cores: { core_gear: 3, core_abyss: 2 } },
    { cost: 25000000, req: 110, mul: 9.5, cores: { core_abyss: 3, core_time: 3 } }
  ];
  G.OLD_SLOTS.forEach(function (slot) {
    var arr = D.GEAR_TIERS[slot];
    if (arr.length >= 7) return;
    UP[slot].forEach(function (t, i) { arr.push({ name: t.name, icon: t.icon, cost: G.HIGH[i].cost, req: G.HIGH[i].req, mul: G.HIGH[i].mul, cores: G.HIGH[i].cores }); });
  });
  /* 신규 슬롯 */
  var NEW = {
    helm: { def: { name: '가죽 투구', icon: '⛑️', stat: 'hp', per: 0.025, max: G.MAX_LV, desc: '최대 체력 +2.5% / 강화당' }, names: ['가죽 투구', '사슬 투구', '강철 투구', '용비늘 투구', '심연 투구', '크로노 투구', '초월 투구'], icons: ['⛑️', '🪖', '🪖', '🐲', '🌑', '⏱️', '🌌'] },
    neck: { def: { name: '구리 목걸이', icon: '📿', stat: 'crit', per: 0.003, max: G.MAX_LV, desc: '치명타 +0.3%p / 강화당' }, names: ['구리 목걸이', '은 목걸이', '강철 펜던트', '용비늘 펜던트', '심연 펜던트', '크로노 펜던트', '초월 펜던트'], icons: ['📿', '📿', '🔗', '🐲', '🌑', '⏱️', '🌌'] },
    ring: { def: { name: '구리 반지', icon: '💍', stat: 'critDmg', per: 0.012, max: G.MAX_LV, desc: '치명 피해 +1.2%p / 강화당' }, names: ['구리 반지', '은 반지', '강철 반지', '용비늘 반지', '심연 반지', '크로노 반지', '초월 반지'], icons: ['💍', '💍', '💍', '🐲', '🌑', '⏱️', '🌌'] }
  };
  var LOW = [{ cost: 3000, req: 8, mul: 1.0 }, { cost: 16000, req: 24, mul: 1.7 }, { cost: 75000, req: 42, mul: 2.6 }, { cost: 340000, req: 62, mul: 3.8 }];
  Object.keys(NEW).forEach(function (slot) {
    if (!D.GEAR[slot]) D.GEAR[slot] = NEW[slot].def;
    if (!D.GEAR_TIERS[slot]) {
      D.GEAR_TIERS[slot] = NEW[slot].names.map(function (nm, i) {
        var base = i < 4 ? LOW[i] : G.HIGH[i - 4];
        var t = { name: nm, icon: NEW[slot].icons[i], cost: base.cost, req: base.req, mul: base.mul };
        if (base.cores) t.cores = base.cores;
        return t;
      });
    }
  });
  G.OLD_SLOTS.forEach(function (slot) { D.GEAR[slot].max = G.MAX_LV; D.GEAR[slot].desc = D.GEAR[slot].desc; });
  G.maxTier = function (slot) { return D.GEAR_TIERS[slot].length - 1; };

  /* ── 세이브 보정 ── */
  V6.onEnsure(function (p) {
    if (!V6.isObj(p.gear)) p.gear = { armor: 0, gloves: 0, boots: 0 };
    if (!V6.isObj(p.gearTier)) p.gearTier = { armor: 0, gloves: 0, boots: 0 };
    G.SLOTS.forEach(function (s) {
      if (typeof p.gear[s] !== 'number' || !isFinite(p.gear[s])) p.gear[s] = 0;
      if (typeof p.gearTier[s] !== 'number' || !isFinite(p.gearTier[s])) p.gearTier[s] = 0;
      p.gearTier[s] = U.clamp(Math.floor(p.gearTier[s]), 0, G.maxTier(s));
    });
    if (!V6.isObj(p.gearOpts)) p.gearOpts = {};
  });

  /* ── 추가 옵션 ── */
  G.OPT_POOL = [
    { k: 'atk', name: '공격력', min: 0.01, max: 0.03, pct: true },
    { k: 'hp', name: '최대 체력', min: 0.015, max: 0.04, pct: true },
    { k: 'def', name: '방어력', min: 0.02, max: 0.05, pct: true },
    { k: 'crit', name: '치명타', min: 0.004, max: 0.012, pct: true, p: true },
    { k: 'critDmg', name: '치명 피해', min: 0.02, max: 0.06, pct: true, p: true },
    { k: 'gold', name: '골드 획득', min: 0.02, max: 0.05, pct: true },
    { k: 'exp', name: '경험치', min: 0.01, max: 0.03, pct: true },
    { k: 'drop', name: '드롭률', min: 0.01, max: 0.03, pct: true },
    { k: 'spd', name: '이동속도', min: 0.008, max: 0.02, pct: true }
  ];
  G.OPT_MAP = {}; G.OPT_POOL.forEach(function (o) { G.OPT_MAP[o.k] = o; });
  G.optLines = function (tier) { return tier >= 5 ? 3 : tier >= 3 ? 2 : tier >= 1 ? 1 : 0; };
  G.rerollCost = function (p, slot) {
    var t = p.gearTier[slot] || 0;
    return { gold: Math.floor(4000 * Math.pow(t + 1, 2.1)), shards: 1 + t, stones: 20 * (t + 1) };
  };
  G.rollOpt = function (tier, rnd) {
    rnd = rnd || Math.random;
    var o = G.OPT_POOL[Math.floor(rnd() * G.OPT_POOL.length) % G.OPT_POOL.length];
    var scale = 1 + tier * 0.35;
    var v = (o.min + (o.max - o.min) * rnd()) * scale;
    return { k: o.k, v: Math.round(v * 10000) / 10000 };
  };
  G.reroll = function (p, slot, rnd) {
    V6.ensure(p);
    if (G.SLOTS.indexOf(slot) < 0) return { ok: false, msg: '알 수 없는 부위입니다.' };
    var tier = p.gearTier[slot] || 0, n = G.optLines(tier);
    if (!n) return { ok: false, msg: '티어 2(사슬) 이상부터 추가 옵션이 열립니다.' };
    var c = G.rerollCost(p, slot);
    if ((p.gold || 0) < c.gold) return { ok: false, msg: '골드가 부족합니다. (' + U.fmt(c.gold) + ')' };
    if ((p.stones || 0) < c.stones) return { ok: false, msg: '강화석이 부족합니다. (' + c.stones + ')' };
    if (C.Prog.countItem(p, 'relic_shard') < c.shards) return { ok: false, msg: '유물 파편 ×' + c.shards + ' 필요합니다.' };
    p.gold -= c.gold; p.stones -= c.stones; C.Prog.takeItem(p, 'relic_shard', c.shards);
    var lines = [];
    for (var i = 0; i < n; i++) lines.push(G.rollOpt(tier, rnd));
    p.gearOpts[slot] = lines;
    return { ok: true, opts: lines };
  };
  G.optText = function (o) { var d = G.OPT_MAP[o.k]; if (!d) return ''; return d.name + ' +' + (o.v * 100).toFixed(d.p ? 1 : 1) + (d.p ? '%p' : '%'); };

  /* ── 세트 효과 ── */
  G.SETS = [
    { tier: 1, name: '사슬 세트', s3: { def: 0.05 }, s6: { hp: 0.05 } },
    { tier: 2, name: '강철 세트', s3: { atk: 0.04 }, s6: { def: 0.08, hp: 0.05 } },
    { tier: 3, name: '용비늘 세트', s3: { atk: 0.06, crit: 0.02 }, s6: { atk: 0.06, hp: 0.10 } },
    { tier: 4, name: '심연 세트', s3: { atk: 0.08 }, s6: { critDmg: 0.25, atk: 0.05 } },
    { tier: 5, name: '크로노 세트', s3: { exp: 0.06, gold: 0.06 }, s6: { atk: 0.12, hp: 0.08 } },
    { tier: 6, name: '초월 세트', s3: { atk: 0.10, hp: 0.10 }, s6: { atk: 0.20, crit: 0.05 } }
  ];
  G.setState = function (p) {
    var gt = p.gearTier || {};
    var out = { s3: null, s6: null, counts: {} };
    G.SETS.forEach(function (s) {
      var n = G.SLOTS.filter(function (sl) { return (gt[sl] || 0) >= s.tier; }).length;
      out.counts[s.tier] = n;
      if (n >= 3) out.s3 = s;
      if (n >= 6) out.s6 = s;
    });
    return out;
  };
  G.bonus = function (p) {
    var b = { atk: 0, hp: 0, def: 0, crit: 0, critDmg: 0, gold: 0, exp: 0, drop: 0, spd: 0 };
    if (!p) return b;
    var gear = p.gear || {}, gt = p.gearTier || {};
    /* 신규 슬롯 강화 효과 */
    ['helm', 'neck', 'ring'].forEach(function (slot) {
      var lv = gear[slot] || 0; if (!lv) return;
      var t = D.GEAR_TIERS[slot][gt[slot] || 0];
      b[D.GEAR[slot].stat] += lv * D.GEAR[slot].per * (t ? t.mul : 1);
    });
    /* 추가 옵션 */
    var opts = p.gearOpts || {};
    Object.keys(opts).forEach(function (slot) { (opts[slot] || []).forEach(function (o) { if (o && b[o.k] != null && isFinite(o.v)) b[o.k] += o.v; }); });
    /* 세트 */
    var ss = G.setState(p);
    [ss.s3 && ss.s3.s3, ss.s6 && ss.s6.s6].forEach(function (bon) { if (bon) Object.keys(bon).forEach(function (k) { b[k] += bon[k]; }); });
    return b;
  };
  var origCompute = C.Stats.compute;
  C.Stats.compute = function (p) {
    var st = origCompute.apply(C.Stats, arguments);
    if (!p || (!p.gearOpts && !(p.gear && (p.gear.helm || p.gear.neck || p.gear.ring)) && !(p.gearTier && Math.max(p.gearTier.armor || 0, p.gearTier.gloves || 0, p.gearTier.boots || 0) >= 1))) return st;
    var b = G.bonus(p);
    if (b.atk) st.atk *= 1 + b.atk;
    if (b.hp) st.hpMax *= 1 + b.hp;
    if (b.def) st.def *= 1 + b.def;
    if (b.spd) st.spd *= 1 + b.spd;
    if (b.crit) st.crit = U.clamp(st.crit + b.crit, 0, 0.85);
    if (b.critDmg) st.critDmg += b.critDmg;
    if (b.gold) st.goldMul += b.gold;
    if (b.exp) st.expMul += b.exp;
    if (b.drop) st.dropMul += b.drop;
    return st;
  };

  /* ── 상점 티어: 4티어 상한 해제 + 보스 핵 비용 ── */
  C.Shop.gearEntry = function (p, slot) {
    var tier = (p.gearTier && p.gearTier[slot]) || 0;
    var arr = D.GEAR_TIERS[slot];
    return { slot: slot, tier: tier, def: arr[tier], next: tier < arr.length - 1 ? arr[tier + 1] : null };
  };
  G.coreLack = function (p, t) {
    var out = [];
    Object.keys((t && t.cores) || {}).forEach(function (k) { if (C.Prog.countItem(p, k) < t.cores[k]) out.push(D.ITEMS[k].name + ' ×' + t.cores[k]); });
    return out;
  };
  C.Shop.buyGear = function (p, slot) {
    V6.ensure(p);
    if (G.SLOTS.indexOf(slot) < 0) return { ok: false, msg: '알 수 없는 부위입니다.' };
    var g = C.Shop.gearEntry(p, slot);
    if (!g.next) return { ok: false, msg: '최대 티어입니다.' };
    if (p.level < g.next.req) return { ok: false, msg: 'Lv.' + g.next.req + ' 필요' };
    if (p.gold < g.next.cost) return { ok: false, msg: '골드가 부족합니다.' };
    var lack = G.coreLack(p, g.next);
    if (lack.length) return { ok: false, msg: '보스 핵 부족: ' + lack.join(', ') };
    p.gold -= g.next.cost;
    Object.keys(g.next.cores || {}).forEach(function (k) { C.Prog.takeItem(p, k, g.next.cores[k]); });
    p.gearTier[slot] = g.tier + 1;
    /* 새 옵션 줄이 열리면 빈 줄은 무료로 1회 굴려 준다 */
    var n = G.optLines(p.gearTier[slot]), cur = (p.gearOpts[slot] || []).slice(0, n);
    while (cur.length < n) cur.push(G.rollOpt(p.gearTier[slot]));
    if (n) p.gearOpts[slot] = cur;
    C.Audio.play('great');
    return { ok: true, tier: p.gearTier[slot] };
  };
  var origShopBuy = C.Shop.buy;
  C.Shop.buy = function (p, entry) {
    if (entry && entry.kind === 'gear' && entry.slot) return C.Shop.buyGear(p, entry.slot);
    return origShopBuy.apply(C.Shop, arguments);
  };

  /* ── 장비 강화: +15 → +25 ── */
  G.rate = function (lv) { return lv < 15 ? 0.9 : Math.max(0.35, 0.8 - (lv - 15) * 0.05); };
  var origGearCost = C.Enhance.gearCost;
  C.Enhance.gearCost = function (p, slot) {
    var c = origGearCost.apply(C.Enhance, arguments);
    var lv = (p.gear && p.gear[slot]) || 0;
    if (lv >= 15) { c.gold = Math.floor(c.gold * (1.6 + (lv - 15) * 0.25)); c.mat = c.mat + 2; }
    return c;
  };
  G.mat = function (lv) { return ['mat_slime', 'mat_goblin', 'mat_forest', 'mat_lava', 'mat_rift'][Math.min(4, Math.floor(lv / 3))]; };
  var origGearAttempt = C.Enhance.gearAttempt;
  C.Enhance.gearAttempt = function (p, slot, rnd) {
    V6.ensure(p);
    if (!D.GEAR[slot]) return { ok: false, msg: '알 수 없는 부위입니다.' };
    var lv = p.gear[slot] || 0;
    if (G.OLD_SLOTS.indexOf(slot) >= 0 && lv < 15 && !rnd) return origGearAttempt.apply(C.Enhance, arguments);
    if (lv >= D.GEAR[slot].max) return { ok: false, msg: '최대 강화입니다.' };
    var c = C.Enhance.gearCost(p, slot), mat = G.mat(lv);
    if (p.gold < c.gold) return { ok: false, msg: '골드가 부족합니다.' };
    if (C.Prog.countItem(p, mat) < c.mat) return { ok: false, msg: D.ITEMS[mat].name + '이(가) 부족합니다.' };
    p.gold -= c.gold;
    C.Prog.takeItem(p, mat, c.mat);
    if ((rnd || Math.random)() < G.rate(lv)) { p.gear[slot] = lv + 1; return { ok: true, outcome: 'success', lv: lv + 1 }; }
    return { ok: true, outcome: 'fail', lv: lv };
  };

  /* ── UI: 인벤토리 '장비' 탭 대체 ── */
  G.rowHtml = function (p, slot) {
    var g = C.Shop.gearEntry(p, slot), lv = p.gear[slot] || 0, def = D.GEAR[slot];
    var gc = C.Enhance.gearCost(p, slot), mat = G.mat(lv);
    var opts = (p.gearOpts && p.gearOpts[slot]) || [], nOpt = G.optLines(g.tier), rc = G.rerollCost(p, slot);
    var nx = g.next;
    return '<div class="gear-row v6-gear" data-gear="' + slot + '"><span class="gico">' + g.def.icon + '</span>' +
      '<div class="gtxt"><div class="gn">' + g.def.name + ' <span style="color:#ffe9a3" class="gear-lv">+' + lv + '</span> <span class="tag dim">티어 <span class="gear-tier">' + (g.tier + 1) + '</span>/' + D.GEAR_TIERS[slot].length + '</span></div>' +
      '<div class="gd">' + def.desc + ' · 최대 +' + def.max + ' (+16부터 성공률 하락, 파괴 없음)</div>' +
      '<div class="gd">강화: ' + U.fmt(gc.gold) + ' G + ' + D.ITEMS[mat].icon + ' ' + gc.mat + ' · 성공 ' + Math.round(G.rate(lv) * 100) + '%</div>' +
      (nOpt ? '<div class="gd gear-opts">' + (opts.length ? opts.slice(0, nOpt).map(function (o) { return '<span class="tag violet">' + G.optText(o) + '</span>'; }).join(' ') : '<span class="tag dim">옵션 없음 — 재설정으로 부여</span>') + '</div>' : '<div class="gd dim">추가 옵션: 티어 2부터</div>') +
      (nx ? '<div class="gd">다음 티어: ' + nx.icon + ' ' + nx.name + ' · Lv.' + nx.req + ' · 🪙' + U.fmt(nx.cost) + (nx.cores ? ' · ' + Object.keys(nx.cores).map(function (k) { return D.ITEMS[k].icon + '×' + nx.cores[k]; }).join(' ') : '') + '</div>' : '<div class="gd" style="color:#9df3c8">최고 티어</div>') +
      '</div><div class="v6-gear-btns">' +
      '<button class="btn btn-cyan btn-sm gear-enh" onclick="C.V6.Gear.enhUI(\'' + slot + '\')"' + (lv >= def.max ? ' disabled' : '') + '>강화</button>' +
      (nx ? '<button class="btn btn-primary btn-sm gear-up" onclick="C.V6.Gear.tierUI(\'' + slot + '\')">티어업</button>' : '') +
      (nOpt ? '<button class="btn btn-ghost btn-sm gear-roll" title="🪙' + U.fmt(rc.gold) + ' 💎' + rc.stones + ' 🧩' + rc.shards + '" onclick="C.V6.Gear.rerollUI(\'' + slot + '\')">옵션 재설정</button>' : '') +
      '</div></div>';
  };
  G.STAT_NAME = { atk: '공격력', hp: '체력', def: '방어력', crit: '치명타', critDmg: '치명 피해', gold: '골드', exp: '경험치', drop: '드롭', spd: '이동속도' };
  function sn(k) { return G.STAT_NAME[k] || k; }
  G.panelHtml = function (p) {
    V6.ensure(p);
    var ss = G.setState(p), b = G.bonus(p);
    var setLine = function (s, k) { return s ? '<span class="tag gold">' + s.name + ' ' + (k === 's3' ? '3' : '6') + '세트: ' + Object.keys(s[k]).map(function (x) { return sn(x) + ' +' + Math.round(s[k][x] * 100) + '%'; }).join(' · ') + '</span>' : ''; };
    return '<div class="v6-set" id="gear-set"><b>🛡️ 세트 효과</b> ' + (ss.s3 || ss.s6 ? setLine(ss.s3, 's3') + ' ' + setLine(ss.s6, 's6') : '<span class="tiny dim">같은 티어 이상 장비 3부위 / 6부위를 맞추면 세트 효과가 발동합니다.</span>') +
      '<div class="tiny dim" style="margin-top:4px">장비 추가 효과 합계: ' + (Object.keys(b).filter(function (k) { return b[k]; }).map(function (k) { return sn(k) + ' +' + (b[k] * 100).toFixed(1) + '%'; }).join(' · ') || '없음') + '</div></div>' +
      '<div style="display:flex;flex-direction:column;gap:8px">' + G.SLOTS.map(function (s) { return G.rowHtml(p, s); }).join('') + '</div>' +
      '<p class="tiny dim" style="margin-top:10px">세트: ' + G.SETS.map(function (s) { return s.name + '(' + (ss.counts[s.tier] || 0) + '/6)'; }).join(' · ') + '<br>심연·크로노·초월 티어는 신규 던전 보스의 핵이 필요합니다.</p>';
  };
  var origInvBody = UI.invBody;
  UI.invBody = function () {
    var out = origInvBody.apply(this, arguments);
    try {
      if (this.invTab === 'gear' && out && out.body) {
        var i = out.body.indexOf('<div style="display:flex;flex-direction:column;gap:8px">');
        var head = i >= 0 ? out.body.slice(0, i) : out.body;
        out.body = head + G.panelHtml(P());
      }
    } catch (e) { }
    return out;
  };
  G.open = function () { UI.openInventory('gear'); };
  G.after = function (p) {
    var w = C.Game.world; if (w && w.player && w.pdata === p) C.Player.restat(w.player);
    V6.save(p); UI.changed();
  };
  G.enhUI = function (slot) {
    var p = P(), r = C.Enhance.gearAttempt(p, slot);
    if (!r.ok) { UI.toast(r.msg, 'red'); return r; }
    UI.toast(r.outcome === 'success' ? C.Shop.gearEntry(p, slot).def.name + ' 강화 성공! +' + r.lv : '장비 강화 실패...', r.outcome === 'success' ? 'green' : 'red');
    C.Audio.play(r.outcome === 'success' ? 'enhance' : 'fail');
    C.bus.emit('gear:enhanced', { slot: slot, outcome: r.outcome, lv: r.lv });
    G.after(p); return r;
  };
  G.tierUI = function (slot) {
    var p = P(), r = C.Shop.buyGear(p, slot);
    if (!r.ok) { UI.toast(r.msg, 'red'); return r; }
    UI.toast('🛡️ ' + D.GEAR_TIERS[slot][r.tier].name + ' 획득! (티어 ' + (r.tier + 1) + ')', 'gold');
    C.bus.emit('gear:tier', { slot: slot, tier: r.tier });
    G.after(p); return r;
  };
  G.rerollUI = function (slot) {
    var p = P(), r = G.reroll(p, slot);
    if (!r.ok) { UI.toast(r.msg, 'red'); return r; }
    UI.toast('🎲 옵션 재설정: ' + r.opts.map(G.optText).join(', '), 'violet');
    C.Audio.play('coin');
    G.after(p); return r;
  };

  V6.addLobbyButton('btn-gear6', function (p) { var ss = G.setState(p); return '<button class="btn btn-ghost btn-sm" id="btn-gear6" onclick="C.V6.Gear.open()">🛡️ 장비 <span class="tiny dim">' + (ss.s3 ? ss.s3.name : '세트 없음') + '</span></button>'; }, 40);
})();
