/* jobs500.js — 《크로노 RPG》 v2.3.0 (v5) 직업 500종+ (절차 생성)
   ------------------------------------------------------------
   · 계열(8) × 속성(7) × 티어(4·5·6차) × 등급(숙련·정예·전설) = 504 직업
   · 각 직업: 고유 스탯(계열 3차 직업 기반 + 티어/등급/속성 보정 + 결정적 편차) · 속성 특성 · 스킬 4종 · 비주얼(색/아이콘/오라)
   · D.JOBS / D.SKILLS 는 Proxy 로 감싸 "조회 시에만" 생성 직업을 돌려준다.
     → Object.keys(D.JOBS) 는 기존 17직업 그대로(도감·GM·기존 테스트 호환), 세이브의 jobId 는 그대로 해석
   · 분류/검색/필터 UI: 가상 스크롤(보이는 행만 렌더) + 디바운스 검색, 전직 트리 UI
   · 극비 히든 직업은 목록·검색·트리 어디에도 포함하지 않는다 (스포일러 금지 유지)
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA;

  var J5 = (C.J5 = { VERSION: '2.3.0' });

  /* ── 튜닝 상수 ── */
  J5.TIERS = [
    { tier: 4, name: '4차', req: 60, mul: 1.12, pow: 1.15, roman: 'IV', cost: 60000 },
    { tier: 5, name: '5차', req: 90, mul: 1.26, pow: 1.32, roman: 'V', cost: 300000 },
    { tier: 6, name: '6차', req: 115, mul: 1.42, pow: 1.5, roman: 'VI', cost: 1500000 }
  ];
  J5.GRADES = [
    { id: 'r', key: 'rare', name: '숙련', color: '#5cc8ff', mul: 1.0, pow: 1.0, req: 0, costMul: 1 },
    { id: 'e', key: 'epic', name: '정예', color: '#b48cff', mul: 1.04, pow: 1.05, req: 3, costMul: 2 },
    { id: 'l', key: 'legend', name: '전설', color: '#ffb347', mul: 1.08, pow: 1.1, req: 6, costMul: 4 }
  ];
  J5.ELEMENTS = [
    { id: 'fire', name: '화염', icon: '🔥', color: '#ff7a3d', sk: '홍련', trait: { name: '작열', desc: '타격 시 화상 피해', atk: 0.04, burn: 0.25 } },
    { id: 'frost', name: '빙결', icon: '❄️', color: '#8fe8ff', sk: '빙하', trait: { name: '혹한', desc: '타격 시 둔화 · 방어 +10%', def: 0.1, slow: 0.15 } },
    { id: 'thun', name: '뇌전', icon: '⚡', color: '#ffe066', sk: '뇌광', trait: { name: '연쇄', desc: '치명 +5% · 연쇄 번개', crit: 0.05, chain: 0.2 } },
    { id: 'earth', name: '대지', icon: '🪨', color: '#c9a36b', sk: '대지', trait: { name: '반석', desc: '체력 +10% · 방어 +8%', hp: 0.1, def: 0.08 } },
    { id: 'wind', name: '질풍', icon: '🌪️', color: '#9dffc8', sk: '질풍', trait: { name: '순풍', desc: '이동속도 +8% · 쿨다운 -5%', spd: 0.08, cdr: 0.05 } },
    { id: 'light', name: '성광', icon: '✨', color: '#fff0b8', sk: '성광', trait: { name: '가호', desc: '체력 +6% · 초당 체력 0.6% 회복', hp: 0.06, regen: 0.006 } },
    { id: 'dark', name: '암흑', icon: '🌑', color: '#a77bff', sk: '암흑', trait: { name: '흡혈', desc: '공격력 +6% · 피해 4% 흡수', atk: 0.06, lifesteal: 0.04 } }
  ];
  J5.LINES = [
    { id: 'smith', name: '대장장이 계열', base: 'runesmith', titles: ['룬마스터', '신철공', '창세 대장장이'], icon: '🔨' },
    { id: 'bers', name: '광전사 계열', base: 'warlord', titles: ['혈투사', '파멸전사', '전쟁신'], icon: '🩸' },
    { id: 'pala', name: '성기사 계열', base: 'inquisitor', titles: ['성전사', '천벌기사', '신성군주'], icon: '🛡️' },
    { id: 'mage', name: '마도사 계열', base: 'archmage', titles: ['원소현자', '마도왕', '천계마도사'], icon: '🔮' },
    { id: 'assa', name: '암살자 계열', base: 'shadowlord', titles: ['그림자칼날', '영혼사냥꾼', '밤의 군주'], icon: '🗡️' },
    { id: 'arch', name: '궁수 계열', base: 'sharpshooter', titles: ['신궁', '천공사수', '별빛 궁신'], icon: '🏹' },
    { id: 'lanc', name: '창술사 계열', base: 'dragoon', titles: ['용창기사', '천룡창성', '창천패왕'], icon: '🔱' },
    { id: 'summ', name: '정령술사 계열', base: 'spiritlord', titles: ['정령군주', '원소술황', '세계정령왕'], icon: '🌿' }
  ];
  /* 2~3차 직업 → 계열 */
  J5.LINE_OF = {
    blacksmith: 'smith', runesmith: 'smith', berserker: 'bers', warlord: 'bers', paladin: 'pala', inquisitor: 'pala',
    mage: 'mage', archmage: 'mage', assassin: 'assa', shadowlord: 'assa', archer: 'arch', sharpshooter: 'arch',
    lancer: 'lanc', dragoon: 'lanc', summoner: 'summ', spiritlord: 'summ'
  };

  var LMAP = {}, EMAP = {}, GMAP = {}, TMAP = {};
  J5.LINES.forEach(function (l) { LMAP[l.id] = l; });
  J5.ELEMENTS.forEach(function (e) { EMAP[e.id] = e; });
  J5.GRADES.forEach(function (g) { GMAP[g.id] = g; });
  J5.TIERS.forEach(function (t) { TMAP[t.tier] = t; });

  /* 결정적 해시 → 0..1 (직업별 고유 편차) */
  function hash01(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 10000) / 10000;
  }
  function r2(v) { return Math.round(v * 1000) / 1000; }

  J5.idOf = function (line, elem, tier, grade) { return 'x_' + line + '_' + elem + '_' + tier + grade; };
  var ID_RE = /^x_([a-z]+)_([a-z]+)_([4-6])([rel])$/;
  J5.parse = function (id) {
    var m = ID_RE.exec(String(id || ''));
    if (!m || !LMAP[m[1]] || !EMAP[m[2]] || !TMAP[+m[3]] || !GMAP[m[4]]) return null;
    return { line: m[1], elem: m[2], tier: +m[3], grade: m[4] };
  };

  var CACHE = {}, SKCACHE = {};
  var RAW_JOBS = D.JOBS, RAW_SKILLS = D.SKILLS;

  function build(id) {
    var k = J5.parse(id);
    if (!k) return null;
    var L = LMAP[k.line], E = EMAP[k.elem], T = TMAP[k.tier], G = GMAP[k.grade];
    var base = RAW_JOBS[L.base];
    var bb = base.bonus || {};
    var v = hash01(id) * 0.04 - 0.02; /* ±2% 고유 편차 */
    var tr = E.trait;
    var mul = T.mul * G.mul;
    var bonus = {
      atk: r2((bb.atk || 1) * mul * (1 + (tr.atk || 0)) * (1 + v)),
      hp: r2((bb.hp || 1) * mul * (1 + (tr.hp || 0)) * (1 - v * 0.5)),
      spd: r2((bb.spd || 1) * (1 + (tr.spd || 0)) * (1 + (k.tier - 3) * 0.01)),
      def: r2((bb.def || 1) * (1 + (k.tier - 3) * 0.06) * (1 + (tr.def || 0)))
    };
    if (bb.crit || tr.crit) bonus.crit = r2((bb.crit || 0) + (tr.crit || 0) + (k.grade === 'l' ? 0.02 : 0));
    var cd = (bb.cd || 1) * (1 - (tr.cdr || 0));
    if (cd !== 1) bonus.cd = r2(cd);
    if (bb.enhanceDiscount) bonus.enhanceDiscount = Math.min(0.45, r2(bb.enhanceDiscount + (k.tier - 3) * 0.03));
    if (tr.lifesteal) bonus.lifesteal = tr.lifesteal;
    var traits = [{ name: tr.name, desc: tr.desc }];
    if (k.grade !== 'r') traits.push({ name: G.name + '의 기백', desc: '공격력·체력 +' + Math.round((G.mul - 1) * 100) + '%' + (k.grade === 'l' ? ' · 치명 +2%' : '') });
    traits.push({ name: T.name + ' 각성', desc: '계열 기본 능력 ×' + T.mul.toFixed(2) });
    var title = L.titles[k.tier - 4];
    var name = G.name + ' ' + E.name + ' ' + title;
    var from = k.tier === 4 ? L.base : J5.idOf(k.line, k.elem, k.tier - 1, k.grade);
    var job = {
      id: id, ex: true, name: name, title: title, tier: k.tier, from: from,
      reqLevel: T.req + G.req, cost: Math.round(T.cost * G.costMul),
      icon: E.icon, icon2: L.icon, color: E.color, accent: G.color,
      line: k.line, lineName: L.name, elem: k.elem, elemName: E.name, grade: k.grade, gradeName: G.name, gradeKey: G.key,
      desc: E.name + ' 속성의 ' + T.name + ' ' + title + '. ' + L.name + '의 ' + G.name + ' 등급 전승자.',
      skills: [0, 1, 2, 3].map(function (i) { return id + '_s' + i; }),
      bonus: bonus, trait: tr, traits: traits,
      visual: { color: E.color, accent: G.color, aura: k.elem, emblem: E.icon + L.icon }
    };
    job.search = (name + ' ' + title + ' ' + L.name + ' ' + E.name + ' ' + G.name + ' ' + T.name + ' ' + id).toLowerCase();
    return job;
  }
  J5.get = function (id) {
    if (CACHE[id] !== undefined) return CACHE[id];
    var j = build(id);
    CACHE[id] = j;
    return j;
  };

  function buildSkill(sid) {
    var m = /^(x_[a-z]+_[a-z]+_[4-6][rel])_s([0-3])$/.exec(String(sid || ''));
    if (!m) return null;
    var job = J5.get(m[1]);
    if (!job) return null;
    var base = RAW_JOBS[LMAP[job.line].base];
    var bid = base.skills[+m[2]];
    var b = RAW_SKILLS[bid];
    if (!b) return null;
    var E = EMAP[job.elem], T = TMAP[job.tier], G = GMAP[job.grade];
    var s = U.clone(b);
    s.name = E.sk + ' ' + b.name + ' ' + T.roman;
    s.color = E.color;
    s.elem = job.elem;
    s.desc = '[' + E.name + '] ' + b.desc;
    if (typeof s.pow === 'number' && s.pow > 0) s.pow = Math.round(b.pow * T.pow * G.pow * 10) / 10;
    s.cd = Math.round(b.cd * (1 - (job.tier - 3) * 0.03) * 10) / 10;
    if (s.radius) s.radius = Math.round(b.radius * (1 + (job.tier - 3) * 0.04));
    if (job.elem === 'frost' && (s.type === 'arc' || s.type === 'nova' || s.type === 'projectile')) { s.slow = s.slow || 0.55; s.slowDur = s.slowDur || 2.2; }
    if (job.elem === 'dark' && s.type === 'projectile') s.poison = Math.max(s.poison || 0, 0.45);
    return s;
  }
  J5.skill = function (sid) {
    if (SKCACHE[sid] !== undefined) return SKCACHE[sid];
    var s = buildSkill(sid);
    SKCACHE[sid] = s;
    return s;
  };

  /* ── Proxy: 기존 키는 그대로, x_ 키만 생성 직업으로 해석 ── */
  function wrap(target, resolver) {
    if (typeof Proxy !== 'function') return target;
    return new Proxy(target, {
      get: function (t, key) {
        if (key in t) return t[key];
        if (typeof key === 'string' && key.charCodeAt(0) === 120 && key.charAt(1) === '_') { var v = resolver(key); if (v) return v; }
        return undefined;
      },
      has: function (t, key) {
        if (key in t) return true;
        return typeof key === 'string' && key.indexOf('x_') === 0 && !!resolver(key);
      },
      getOwnPropertyDescriptor: function (t, key) { return Object.getOwnPropertyDescriptor(t, key); }
    });
  }
  D.JOBS = wrap(RAW_JOBS, J5.get);
  D.SKILLS = wrap(RAW_SKILLS, J5.skill);

  /* ── 전체 목록 (504) · 인덱스 ── */
  J5.all = [];
  J5.LINES.forEach(function (l) {
    J5.ELEMENTS.forEach(function (e) {
      J5.TIERS.forEach(function (t) {
        J5.GRADES.forEach(function (g) { J5.all.push(J5.get(J5.idOf(l.id, e.id, t.tier, g.id))); });
      });
    });
  });
  J5.count = function () { return J5.all.length; };
  /* 기본 직업(공개 17종) — 히든 직업은 포함하지 않음 */
  J5.baseList = function () {
    return Object.keys(RAW_JOBS).map(function (id) {
      var j = RAW_JOBS[id];
      return {
        id: id, ex: false, name: j.name, tier: j.tier, icon: j.icon, color: j.color, accent: j.color,
        line: J5.LINE_OF[id] || 'base', lineName: J5.LINE_OF[id] ? LMAP[J5.LINE_OF[id]].name : '공통',
        elem: '', elemName: '무속성', grade: 'b', gradeName: '기본', reqLevel: j.reqLevel || 1, desc: j.desc,
        skills: j.skills, bonus: j.bonus, traits: [], search: (j.name + ' ' + j.tier + '차 기본').toLowerCase()
      };
    });
  };
  J5.catalog = function () {
    if (!J5._catalog) J5._catalog = J5.baseList().concat(J5.all);
    return J5._catalog;
  };

  /* ── 전직 규칙 ── */
  J5.lineOfPlayer = function (p) {
    var j = D.JOBS[p.jobId];
    if (!j) return null;
    return j.ex ? j.line : (J5.LINE_OF[p.jobId] || null);
  };
  /* 다음 전직 후보: 3차 → 같은 계열 4차(7속성×3등급) · n차 → 같은 계열·속성의 n+1차(3등급) */
  J5.nextChoices = function (p) {
    var cur = D.JOBS[p.jobId];
    if (!cur) return [];
    if (!cur.ex) {
      if (cur.tier !== 3) return [];
      var line = J5.LINE_OF[p.jobId];
      if (!line) return [];
      return J5.all.filter(function (j) { return j.line === line && j.tier === 4; });
    }
    if (cur.tier >= 6) return [];
    return J5.all.filter(function (j) { return j.line === cur.line && j.elem === cur.elem && j.tier === cur.tier + 1; });
  };
  J5.check = function (p, id) {
    var j = J5.get(id);
    if (!j) return { ok: false, msg: '알 수 없는 직업입니다.' };
    var valid = J5.nextChoices(p).some(function (x) { return x.id === id; });
    if (!valid) return { ok: false, msg: '현재 직업에서 전직할 수 없는 경로입니다.' };
    if (p.level < j.reqLevel) return { ok: false, msg: 'Lv.' + j.reqLevel + ' 이상 필요합니다.', level: true };
    if ((p.gold || 0) < j.cost) return { ok: false, msg: '골드 ' + U.fmt(j.cost) + ' 필요합니다.', gold: true };
    return { ok: true };
  };
  J5.promote = function (p, id) {
    var chk = J5.check(p, id);
    if (!chk.ok) return chk;
    var job = J5.get(id);
    p.gold -= job.cost;
    try {
      var learned = C.Jobs.unlockedSkills(p);
      p.unlockedSkills = learned.concat(job.skills.filter(function (x) { return learned.indexOf(x) < 0; }));
    } catch (e) { }
    p.equippedSkills = null;
    p.jobId = id;
    if (!Array.isArray(p.jobHistory)) p.jobHistory = [];
    p.jobHistory.push({ id: id, at: Date.now(), lv: p.level });
    if (p.jobHistory.length > 20) p.jobHistory = p.jobHistory.slice(-20);
    var st = C.Stats.compute(p);
    p.hp = st.hpMax; p.mp = st.mpMax;
    C.bus.emit('promote:ex', { id: id });
    return { ok: true, job: job };
  };

  /* 기존 Jobs API 연결 (원본 로직은 그대로, 4차 이상만 확장) */
  var origPromote = C.Jobs.promote;
  C.Jobs.promote = function (p, jobId) {
    if (J5.parse(jobId)) return !!J5.promote(p, jobId).ok;
    return origPromote.apply(C.Jobs, arguments);
  };
  var origCan = C.Jobs.canPromote;
  C.Jobs.canPromote = function (p) {
    if (origCan.apply(C.Jobs, arguments)) return true;
    return J5.nextChoices(p).some(function (j) { return p.level >= j.reqLevel; });
  };
  var origNext = C.Jobs.nextChoices;
  C.Jobs.nextChoices = function (p) {
    var r = origNext.apply(C.Jobs, arguments);
    if (r && r.length) return r;
    return J5.nextChoices(p);
  };

  /* 속성 특성을 실제 전투 스탯에 반영 (생성 직업일 때만 — 기존 직업 수치는 그대로) */
  var origCompute = C.Stats.compute;
  C.Stats.compute = function (p) {
    var st = origCompute.apply(C.Stats, arguments);
    var j = p && J5.parse(p.jobId) ? J5.get(p.jobId) : null;
    if (j && j.trait) {
      var t = j.trait;
      if (t.burn) st.burn = (st.burn || 0) + t.burn;
      if (t.slow) st.slowHit = Math.max(st.slowHit || 0, t.slow);
      if (t.chain) st.chain = (st.chain || 0) + t.chain;
      if (t.regen) st.regen = (st.regen || 0) + t.regen;
    }
    return st;
  };

  /* ══════════════════════════════════════════════
     UI — 분류 · 검색 · 필터 (가상 스크롤) · 전직 트리
     ══════════════════════════════════════════════ */
  var UI = C.UI;
  var ROW_H = 58, BUF = 6;
  var S = (J5.ui = { q: '', line: '', grade: '', elem: '', tier: '', onlyNext: false, tab: 'list', sel: null, treeLine: '', results: null, lastMs: 0, renders: 0, mode: 'browse' });

  J5.filter = function () {
    var t0 = performance.now();
    var q = S.q.trim().toLowerCase();
    var p = C.Game && C.Game.player;
    var next = S.onlyNext && p ? J5.nextChoices(p).map(function (j) { return j.id; }) : null;
    var out = J5.catalog().filter(function (j) {
      if (S.line && j.line !== S.line) return false;
      if (S.grade && j.grade !== S.grade) return false;
      if (S.elem && j.elem !== S.elem) return false;
      if (S.tier && String(j.tier) !== String(S.tier)) return false;
      if (next && next.indexOf(j.id) < 0) return false;
      if (q && j.search.indexOf(q) < 0) return false;
      return true;
    });
    S.results = out;
    S.filterMs = performance.now() - t0;
    return out;
  };

  function sel(id, label, opts, val) {
    return '<label class="j5-f"><span>' + label + '</span><select class="input" id="' + id + '" onchange="C.J5.setFilter(\'' + id.replace('j5-', '') + '\', this.value)">' +
      '<option value="">전체</option>' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(val) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>';
  }
  function bonusText(b) {
    if (!b) return '';
    var out = [];
    if (b.atk && b.atk !== 1) out.push('공격 ' + (b.atk > 1 ? '+' : '') + Math.round((b.atk - 1) * 100) + '%');
    if (b.hp && b.hp !== 1) out.push('체력 ' + (b.hp > 1 ? '+' : '') + Math.round((b.hp - 1) * 100) + '%');
    if (b.def && b.def !== 1) out.push('방어 ' + (b.def > 1 ? '+' : '') + Math.round((b.def - 1) * 100) + '%');
    if (b.spd && b.spd !== 1) out.push('속도 ' + (b.spd > 1 ? '+' : '') + Math.round((b.spd - 1) * 100) + '%');
    if (b.crit) out.push('치명 +' + Math.round(b.crit * 100) + '%');
    if (b.cd && b.cd !== 1) out.push('쿨감 ' + Math.round((1 - b.cd) * 100) + '%');
    if (b.lifesteal) out.push('흡혈 ' + Math.round(b.lifesteal * 100) + '%');
    return out.join(' · ');
  }
  J5.bonusText = bonusText;

  J5.rowHtml = function (j, idx) {
    var p = C.Game && C.Game.player;
    var cur = p && p.jobId === j.id;
    var nextIds = p ? J5._nextIds : [];
    var canNext = nextIds && nextIds.indexOf(j.id) >= 0;
    return '<div class="j5-row' + (S.sel === j.id ? ' sel' : '') + (cur ? ' cur' : '') + '" data-job="' + j.id + '" style="top:' + (idx * ROW_H) + 'px" onclick="C.J5.select(\'' + j.id + '\')">' +
      '<span class="j5-ico" style="background:' + U.hexA(j.color || '#5b6a8f', 0.22) + ';box-shadow:inset 0 0 0 2px ' + (j.accent || j.color) + '">' + j.icon + (j.icon2 ? '<i>' + j.icon2 + '</i>' : '') + '</span>' +
      '<span class="j5-main"><b>' + U.esc(j.name) + '</b><span class="tiny dim">' + j.tier + '차 · ' + U.esc(j.lineName) + ' · ' + j.elemName + ' · <span style="color:' + (j.accent || '#cfd8e6') + '">' + j.gradeName + '</span></span></span>' +
      '<span class="j5-side">' + (cur ? '<span class="tag gold">현재</span>' : canNext ? '<span class="tag green">전직 가능</span>' : '<span class="tiny dim">Lv.' + (j.reqLevel || 1) + '</span>') + '</span></div>';
  };

  /* 가상 스크롤: 보이는 영역 ± BUF 행만 DOM 에 렌더 */
  J5.renderList = function () {
    var host = document.getElementById('j5-scroll');
    var inner = document.getElementById('j5-inner');
    if (!host || !inner) return;
    var list = S.results || J5.filter();
    var p = C.Game && C.Game.player;
    J5._nextIds = p ? J5.nextChoices(p).map(function (j) { return j.id; }) : [];
    inner.style.height = (list.length * ROW_H) + 'px';
    var top = host.scrollTop, h = host.clientHeight || 420;
    var a = Math.max(0, Math.floor(top / ROW_H) - BUF), b = Math.min(list.length, Math.ceil((top + h) / ROW_H) + BUF);
    var html = '';
    for (var i = a; i < b; i++) html += J5.rowHtml(list[i], i);
    inner.innerHTML = html || '<div class="j5-empty">조건에 맞는 직업이 없습니다.</div>';
    S.renders++;
    var cnt = document.getElementById('j5-count');
    if (cnt) cnt.textContent = list.length + ' / ' + J5.catalog().length + '개';
  };
  J5.apply = function () {
    var t0 = performance.now();
    J5.filter();
    var host = document.getElementById('j5-scroll');
    if (host) host.scrollTop = 0;
    J5.renderList();
    S.lastMs = performance.now() - t0;
    var ms = document.getElementById('j5-ms');
    if (ms) ms.textContent = S.lastMs.toFixed(1) + 'ms';
    return S.lastMs;
  };
  J5.setFilter = function (k, v) {
    if (k === 'only') S.onlyNext = !!v; else S[k] = v;
    J5.apply();
  };
  J5.onSearch = function (v) {
    S.q = String(v || '').slice(0, 30);
    clearTimeout(J5._deb);
    J5._deb = setTimeout(J5.apply, J5.DEBOUNCE);
  };
  J5.DEBOUNCE = 120;

  J5.detailHtml = function (id) {
    var p = C.Game && C.Game.player;
    var j = D.JOBS[id];
    if (!j) return '<div class="j5-hint">왼쪽 목록에서 직업을 선택하세요.<br><span class="tiny dim">히든 직업은 이 목록에 표시되지 않습니다.</span></div>';
    var info = j.ex ? j : J5.catalog().find(function (x) { return x.id === id; }) || j;
    var skills = (j.skills || []).map(function (s) { var sk = D.SKILLS[s]; return sk ? '<span class="skill-mini" style="border-color:' + (sk.color || '#5b6a8f') + '">' + sk.icon + ' ' + U.esc(sk.name) + '</span>' : ''; }).join('');
    var chk = p && j.ex ? J5.check(p, id) : null;
    var path = [];
    var x = j, guard = 0;
    while (x && guard++ < 8) { path.unshift(x); x = x.from ? D.JOBS[x.from] : null; }
    return '<div class="j5-detail">' +
      '<div class="j5-dh"><span class="j5-big" style="background:' + U.hexA(j.color || '#5b6a8f', 0.25) + ';box-shadow:0 0 22px ' + U.hexA(j.color || '#5b6a8f', 0.45) + ',inset 0 0 0 2px ' + (info.accent || j.color) + '">' + j.icon + (j.icon2 ? '<i>' + j.icon2 + '</i>' : '') + '</span>' +
      '<div><div class="j5-dn">' + U.esc(j.name) + '</div><div class="tiny dim">' + j.tier + '차 · ' + U.esc(info.lineName || '') + (j.ex ? ' · ' + j.elemName + ' · <span style="color:' + j.accent + '">' + j.gradeName + '</span>' : '') + '</div></div></div>' +
      '<p class="tiny" style="margin:8px 0;line-height:1.6;color:#c8d6ef">' + U.esc(j.desc || '') + '</p>' +
      '<div class="j5-k">능력치</div><div class="tiny" style="color:#9df3c8">' + bonusText(j.bonus) + '</div>' +
      (j.traits && j.traits.length ? '<div class="j5-k">특성</div>' + j.traits.map(function (t) { return '<div class="tiny"><b style="color:#ffe9a3">' + U.esc(t.name) + '</b> — ' + U.esc(t.desc) + '</div>'; }).join('') : '') +
      '<div class="j5-k">스킬</div><div class="skill-mini-list">' + skills + '</div>' +
      (j.visual ? '<div class="j5-k">비주얼</div><div class="tiny"><span class="j5-sw" style="background:' + j.visual.color + '"></span> 의상·망토 ' + j.elemName + ' 색 · <span class="j5-sw" style="background:' + j.visual.accent + '"></span> ' + j.gradeName + ' 테두리 · 문장 ' + j.visual.emblem + '</div>' : '') +
      '<div class="j5-k">전직 경로</div><div class="j5-path">' + path.map(function (s) { return '<span class="tag dim">' + s.icon + ' ' + U.esc(s.name) + '</span>'; }).join(' → ') + '</div>' +
      (j.ex ? '<div class="j5-k">조건</div><div class="tiny">Lv.' + j.reqLevel + ' · 🪙 ' + U.fmt(j.cost) + (j.reqLevel > 100 ? ' · <span style="color:#ffb347">레벨 한계 돌파 필요</span>' : '') + '</div>' : '') +
      (chk ? (chk.ok ? '<button class="btn btn-primary btn-block" id="j5-promote" style="margin-top:10px" onclick="C.J5.doPromote(\'' + id + '\')">⚔️ ' + U.esc(j.name) + ' 전직</button>'
        : '<div class="tiny" style="margin-top:10px;color:#ff9aa3" id="j5-why">' + U.esc(chk.msg) + '</div>') : '') +
      '</div>';
  };
  J5.select = function (id) {
    S.sel = id;
    var d = document.getElementById('j5-detail');
    if (d) d.innerHTML = J5.detailHtml(id);
    var inner = document.getElementById('j5-inner');
    if (inner) Array.prototype.forEach.call(inner.querySelectorAll('.j5-row'), function (r) { r.classList.toggle('sel', r.getAttribute('data-job') === id); });
  };
  J5.doPromote = function (id) {
    var p = C.Game.player;
    var j = D.JOBS[id];
    UI.confirm('전직 확인', '<b>' + U.esc(j.name) + '</b>(으)로 전직할까요? (🪙 ' + U.fmt(j.cost) + ')', function () {
      var r = J5.promote(p, id);
      if (!r.ok) { UI.toast(r.msg, 'red'); return; }
      C.Audio.play('levelup');
      UI.toast(j.name + ' 전직 완료!', 'gold');
      UI.renderLobby();
      try { UI.buildHUD(); } catch (e) { }
      C.Game.autosave();
      try { if (C.Multi && C.Multi.sendProfile) C.Multi.sendProfile(); } catch (e2) { }
    });
  };

  J5.treeHtml = function () {
    var p = C.Game && C.Game.player;
    var lineId = S.treeLine || (p && J5.lineOfPlayer(p)) || 'smith';
    var L = LMAP[lineId];
    var base = RAW_JOBS[L.base];
    var nextIds = p ? J5.nextChoices(p).map(function (j) { return j.id; }) : [];
    var curId = p ? p.jobId : '';
    var html = '<div class="j5-lines">' + J5.LINES.map(function (l) {
      return '<button class="btn btn-sm ' + (l.id === lineId ? 'btn-primary' : 'btn-ghost') + '" data-tline="' + l.id + '" onclick="C.J5.ui.treeLine=\'' + l.id + '\';C.J5.renderTree()">' + l.icon + ' ' + l.name.replace(' 계열', '') + '</button>';
    }).join('') + '</div>' +
      '<div class="j5-tree"><div class="j5-troot"><span class="tag violet">' + base.icon + ' ' + base.name + ' (3차)</span>' + (curId === L.base ? ' <span class="tag gold">현재</span>' : '') + '</div>' +
      '<div class="j5-tgrid"><div class="j5-th">속성</div>' + J5.TIERS.map(function (t) { return '<div class="j5-th">' + t.name + ' · Lv.' + t.req + '+</div>'; }).join('');
    J5.ELEMENTS.forEach(function (e) {
      html += '<div class="j5-te" style="color:' + e.color + '">' + e.icon + ' ' + e.name + '</div>';
      J5.TIERS.forEach(function (t) {
        html += '<div class="j5-tc">' + J5.GRADES.map(function (g) {
          var id = J5.idOf(lineId, e.id, t.tier, g.id);
          var cls = id === curId ? ' cur' : nextIds.indexOf(id) >= 0 ? ' next' : '';
          return '<button class="j5-chip' + cls + '" data-job="' + id + '" style="border-color:' + g.color + '" title="' + U.esc(J5.get(id).name) + '" onclick="C.J5.ui.tab=\'list\';C.J5.ui.sel=\'' + id + '\';C.J5.ui.line=\'' + lineId + '\';C.J5.ui.elem=\'' + e.id + '\';C.J5.ui.tier=\'\';C.J5.ui.grade=\'\';C.J5.ui.q=\'\';C.UI.refresh()">' + g.name + '</button>';
        }).join('') + '</div>';
      });
    });
    html += '</div></div><p class="tiny dim" style="margin-top:8px">3차 직업에서 같은 계열의 4차(7속성 × 3등급)로, 이후 같은 속성의 상위 티어로 전직합니다. 6차는 레벨 한계 돌파가 필요합니다. 히든 직업은 별도의 조건으로 각성하며 이 트리에 표시되지 않습니다.</p>';
    return html;
  };
  J5.renderTree = function () { var h = document.getElementById('j5-treehost'); if (h) h.innerHTML = J5.treeHtml(); };

  J5.body = function () {
    var p = C.Game && C.Game.player;
    var tabs = [['list', '📚 분류 · 검색 · 필터'], ['tree', '🌳 전직 트리']];
    var html = '<div class="tabs">' + tabs.map(function (t) { return '<button class="' + (S.tab === t[0] ? 'on' : '') + '" data-j5tab="' + t[0] + '" onclick="C.J5.ui.tab=\'' + t[0] + '\';C.UI.refresh()">' + t[1] + '</button>'; }).join('') + '</div>';
    if (S.tab === 'tree') return html + '<div id="j5-treehost">' + J5.treeHtml() + '</div>';
    html += '<div class="j5-bar"><input class="input" id="j5-search" maxlength="30" placeholder="직업 이름·계열·속성·등급 검색" value="' + U.esc(S.q) + '" oninput="C.J5.onSearch(this.value)" autocomplete="off">' +
      sel('j5-line', '계열', J5.LINES.map(function (l) { return [l.id, l.name]; }), S.line) +
      sel('j5-grade', '등급', [['b', '기본']].concat(J5.GRADES.map(function (g) { return [g.id, g.name]; })), S.grade) +
      sel('j5-elem', '속성', J5.ELEMENTS.map(function (e) { return [e.id, e.icon + ' ' + e.name]; }), S.elem) +
      sel('j5-tier', '티어', [[1, '1차'], [2, '2차'], [3, '3차']].concat(J5.TIERS.map(function (t) { return [t.tier, t.name]; })), S.tier) +
      '<label class="j5-f j5-only"><input type="checkbox" id="j5-only"' + (S.onlyNext ? ' checked' : '') + ' onchange="C.J5.setFilter(\'only\', this.checked)"> 다음 전직만</label>' +
      '<span class="tiny dim" id="j5-count"></span><span class="tiny dim" id="j5-ms"></span></div>' +
      '<div class="j5-wrap"><div class="j5-scroll" id="j5-scroll" onscroll="C.J5.renderList()"><div class="j5-inner" id="j5-inner"></div></div>' +
      '<div class="j5-dpanel" id="j5-detail">' + J5.detailHtml(S.sel) + '</div></div>';
    return html;
  };
  J5.open = function (opts) {
    opts = opts || {};
    if (opts.tab) S.tab = opts.tab;
    if (opts.onlyNext != null) S.onlyNext = !!opts.onlyNext;
    var p = C.Game && C.Game.player;
    S.results = null;
    UI.open({
      title: '직업 도감 ' + J5.catalog().length + '종', sub: '계열 · 등급 · 속성 · 티어 · 전직 트리 (히든 제외)', wide: true,
      build: function () {
        setTimeout(function () { if (S.tab === 'list') { J5.filter(); J5.renderList(); } }, 0);
        return { body: J5.body(), footer: '<span class="tiny dim" style="margin-right:auto">' + (p ? '현재: ' + U.esc((D.JOBS[p.jobId] || {}).name || '') + ' · Lv.' + p.level : '') + '</span><button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' };
      }
    });
  };

  /* 기존 전직 화면: 3차 이상이면 전직 트리 UI 로 */
  var origOpenPromote = UI.openPromote;
  UI.openPromote = function () {
    var p = C.Game.player;
    var cur = p && D.JOBS[p.jobId];
    if (cur && (cur.ex || cur.tier >= 3) && J5.nextChoices(p).length) {
      S.line = ''; S.elem = ''; S.tier = ''; S.grade = ''; S.q = ''; S.sel = null;
      return J5.open({ tab: 'list', onlyNext: true });
    }
    return origOpenPromote.apply(this, arguments);
  };
})();
