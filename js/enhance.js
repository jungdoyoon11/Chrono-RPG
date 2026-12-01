/* enhance.js — 진행 · 강화 · 직업/히든직업 · 회귀 · 상점 */
(function () {
  'use strict';
  var C = window.C, D = C.DATA, U = C.U;

  /* 추가 아이템 */
  var extra = {
    potion_mp: { name: '마나 물약', icon: '💧', type: 'consumable', desc: '최대 MP의 45%를 회복한다.', color: '#8fd8ff', price: 70, sell: 25 },
    potion_hp2: { name: '중급 회복 물약', icon: '🧴', type: 'consumable', desc: '최대 체력의 60%를 회복한다.', color: '#ff9a7a', price: 320, sell: 110 },
    potion_mp2: { name: '중급 마나 물약', icon: '💦', type: 'consumable', desc: '최대 MP의 70%를 회복한다.', color: '#7fc8ff', price: 360, sell: 120 },
    potion_hp3: { name: '상급 회복 물약', icon: '🍷', type: 'consumable', desc: '체력을 완전히 회복한다.', color: '#ff5d6c', price: 1400, sell: 480 },
    potion_mp3: { name: '상급 마나 물약', icon: '🫧', type: 'consumable', desc: 'MP를 완전히 회복한다.', color: '#9fd8ff', price: 1500, sell: 510 },
    scroll_awaken: { name: '각성의 주문서', icon: '🌟', type: 'consumable', desc: '장착 무기의 강화 단계를 실패 없이 +3 올린다.', color: '#ffe9a3', price: 90000, sell: 18000, rare: true },
    gear_junk_helm: { name: '낡은 투구', icon: '⛑️', type: 'gearjunk', desc: '고블린이 쓰던 낡은 투구. 상점에 팔면 돈이 된다.', color: '#b8c4d8', sell: 220 },
    gear_junk_blade: { name: '녹슨 칼날', icon: '🗡️', type: 'gearjunk', desc: '누군가 버린 칼날. 팔자.', color: '#b8c4d8', sell: 380 },
    gear_junk_boots: { name: '찢어진 장화', icon: '👢', type: 'gearjunk', desc: '구멍이 세 개 뚫린 장화. 팔자.', color: '#b8c4d8', sell: 260 }
  };
  for (var k in extra) D.ITEMS[k] = extra[k];

  D.SELL = {
    potion_hp: 20, potion_mp: 24, potion_hp2: 110, potion_mp2: 120, potion_hp3: 480, potion_mp3: 510,
    scroll_protect: 1800, scroll_restore: 3600, scroll_luck: 500, scroll_awaken: 18000, seed_world: 0,
    mat_slime: 8, mat_goblin: 22, mat_forest: 70, mat_lava: 210, mat_rift: 620
  };

  /* ═══════════════ PROG ═══════════════ */
  var Prog = (C.Prog = {});

  Prog.newPlayer = function (name) {
    var p = {
      name: name || '몽둥이꾼', jobId: 'apprentice', level: 1, exp: 0,
      gold: 300, stones: 10, hp: null, mp: null,
      weapons: { wooden_club: { lv: 0, tr: 0, broken: false, best: 0 } },
      weaponOwned: { wooden_club: true }, weapon: 'wooden_club',
      gear: { armor: 0, gloves: 0, boots: 0 }, gearTier: { armor: 0, gloves: 0, boots: 0 },
      items: { potion_hp: 5, potion_mp: 3 },
      stats: { str: 0, dex: 0, int: 0, vit: 0 },
      kills: {}, zoneKills: {}, quests: {}, bosses: {},
      guild: null, guildPoints: 0, guildStats: { kills: 0, bosses: 0, enhances: 0, claimed: [] }, guildDay: '', party: [],
      hidden: [], destroyCount: 0, brokenBossClears: 0, noHitClears: 0, speedClears: 0,
      rebirth: { count: 0, shards: 0, perks: { exp: 0, gold: 0, luck: 0, start: 0, club: 0 }, best: 0 },
      bestClub: 0, enhanceLog: [], luckBuff: 0, tutorial: { active: false, done: false, step: 0, claimed: {}, replay: false },
      createdAt: Date.now(), playtime: 0, version: 1
    };
    p.hp = null; p.mp = null;
    var st = C.Stats.compute(p);
    p.hp = st.hpMax; p.mp = st.mpMax;
    return p;
  };

  Prog.addExp = function (p, amount) {
    if (p.level >= D.MAX_LEVEL) return;
    p.exp += amount;
    var leveled = 0;
    while (p.exp >= D.expNeed(p.level) && p.level < D.MAX_LEVEL) {
      p.exp -= D.expNeed(p.level);
      p.level++;
      leveled++;
    }
    if (p.level >= D.MAX_LEVEL) p.exp = 0;
    if (leveled > 0) {
      var st = C.Stats.compute(p);
      p.hp = st.hpMax; p.mp = st.mpMax;
      C.bus.emit('levelup', { level: p.level });
      if (C.UI) C.UI.levelBanner(p.level);
      C.Audio.play('levelup');
      if ((p.level >= 10 && p.level < 40 && D.JOBS[p.jobId] && D.JOBS[p.jobId].tier === 1) ||
        (p.level >= 40 && D.JOBS[p.jobId] && D.JOBS[p.jobId].tier === 2)) {
        C.bus.emit('promote:ready', {});
      }
    }
  };

  Prog.countItem = function (p, id) { return (p.items && p.items[id]) || 0; };
  Prog.giveItem = function (p, id, n) {
    if (!p.items) p.items = {};
    p.items[id] = (p.items[id] || 0) + (n || 1);
    if (id === 'seed_world' && C.Jobs) C.Jobs.check(p);
    if (id === 'gear_junk_helm' || id === 'gear_junk_blade' || id === 'gear_junk_boots') { }
  };
  Prog.takeItem = function (p, id, n) {
    n = n || 1;
    if (Prog.countItem(p, id) < n) return false;
    p.items[id] -= n;
    if (p.items[id] <= 0) delete p.items[id];
    return true;
  };

  Prog.useItem = function (p, id) {
    var it = D.ITEMS[id];
    if (!it || !Prog.countItem(p, id)) return { ok: false, msg: '아이템이 없습니다.' };
    var st = C.Stats.compute(p);
    if (id === 'potion_hp') { p.hp = Math.min(st.hpMax, (p.hp || st.hpMax) + st.hpMax * 0.35); Prog.takeItem(p, id); C.Audio.play('heal'); return { ok: true, msg: '체력을 회복했습니다.' }; }
    if (id === 'potion_hp2') { p.hp = Math.min(st.hpMax, (p.hp || st.hpMax) + st.hpMax * 0.6); Prog.takeItem(p, id); C.Audio.play('heal'); return { ok: true, msg: '체력을 크게 회복했습니다.' }; }
    if (id === 'potion_hp3') { p.hp = st.hpMax; Prog.takeItem(p, id); C.Audio.play('heal'); return { ok: true, msg: '체력을 완전히 회복했습니다.' }; }
    if (id === 'potion_mp') { p.mp = Math.min(st.mpMax, (p.mp || st.mpMax) + st.mpMax * 0.45); Prog.takeItem(p, id); C.Audio.play('heal'); return { ok: true, msg: 'MP를 회복했습니다.' }; }
    if (id === 'potion_mp2') { p.mp = Math.min(st.mpMax, (p.mp || st.mpMax) + st.mpMax * 0.7); Prog.takeItem(p, id); C.Audio.play('heal'); return { ok: true, msg: 'MP를 크게 회복했습니다.' }; }
    if (id === 'potion_mp3') { p.mp = st.mpMax; Prog.takeItem(p, id); C.Audio.play('heal'); return { ok: true, msg: 'MP를 완전히 회복했습니다.' }; }
    if (id === 'scroll_luck') { p.luckBuff = 1; Prog.takeItem(p, id); return { ok: true, msg: '다음 강화 성공률 +12% 적용.' }; }
    if (id === 'scroll_restore') {
      var w = C.W.equippedState(p);
      if (!w.broken) return { ok: false, msg: '파괴된 무기가 없습니다.' };
      w.broken = false; w.lv = Math.max(1, w.best);
      Prog.takeItem(p, id);
      return { ok: true, msg: '무기를 복원했습니다. (+' + w.lv + ')' };
    }
    if (id === 'scroll_awaken') {
      var ws = C.W.equippedState(p);
      if (ws.broken) return { ok: false, msg: '파괴된 무기에는 사용할 수 없습니다.' };
      if (ws.lv >= 99) return { ok: false, msg: '이미 +99입니다.' };
      ws.lv = Math.min(99, ws.lv + 3); ws.best = Math.max(ws.best || 0, ws.lv);
      Prog.takeItem(p, id); C.Audio.play('great');
      return { ok: true, msg: '무기가 +' + ws.lv + ' 강화되었습니다.' };
    }
    return { ok: false, msg: '지금은 사용할 수 없습니다.' };
  };

  Prog.questState = function (p, zone) {
    var kills = (p.zoneKills && p.zoneKills[zone.id]) || 0;
    var claimed = (p.quests && p.quests[zone.id]) || 0;
    var ms = zone.quest.milestones;
    var next = claimed < ms.length ? ms[claimed] : null;
    return { kills: kills, claimed: claimed, next: next, total: ms.length, done: claimed >= ms.length };
  };
  Prog.claimQuest = function (p, zone) {
    var q = Prog.questState(p, zone);
    if (!q.next) return false;
    if (q.kills < q.next) return false;
    var idx = q.claimed;
    p.quests[zone.id] = idx + 1;
    p.gold += zone.quest.gold[idx];
    p.stones += zone.quest.stone[idx];
    Prog.addExp(p, zone.quest.exp[idx]);
    if (C.UI) {
      C.UI.toast(zone.name + ' 퀘스트 완료! +' + U.fmt(zone.quest.gold[idx]) + ' G', 'gold');
    }
    return true;
  };
  Prog.checkQuests = function (p) {
    D.ZONES.forEach(function (z) { Prog.claimQuest(p, z); });
  };

  /* ═══════════════ JOBS ═══════════════ */
  var Jobs = (C.Jobs = {});

  /* 직업 기본 스킬 (v2.1 까지의 Jobs.skills 와 동일) */
  Jobs.defaultSkills = function (p) {
    var job = D.JOBS[p.jobId] || D.JOBS.apprentice;
    var arr = job.skills.slice(0, 4);
    var hid = Jobs.hiddenSkill(p);
    if (hid) arr.push(hid);
    return arr;
  };
  /* v2.2 스킬 자유 장착: 해금·습득한 스킬 목록 (현재 직업 + 거쳐 온 직업 + 각성한 히든 직업 고유기 + 기록된 습득 스킬) */
  Jobs.unlockedSkills = function (p) {
    var out = [];
    var add = function (id) { if (id && D.SKILLS[id] && out.indexOf(id) < 0) out.push(id); };
    var chain = [], j = D.JOBS[p.jobId] || D.JOBS.apprentice, guard = 0;
    while (j && guard++ < 6) { chain.unshift(j); j = j.from ? D.JOBS[j.from] : null; }
    chain.forEach(function (jj) { jj.skills.forEach(add); });
    (p.hidden || []).forEach(function (hid) {
      var hj = D.HIDDEN_JOBS.find(function (h) { return h.id === hid; });
      if (hj && hj.skill) add(hj.skill);
    });
    if (Array.isArray(p.unlockedSkills)) p.unlockedSkills.forEach(add);
    return out;
  };
  /* 장착 슬롯(1~5) → 미설정/무효면 직업 기본 스킬 폴백 */
  Jobs.skills = function (p) {
    var eq = p && p.equippedSkills;
    if (!Array.isArray(eq) || !eq.some(Boolean)) return Jobs.defaultSkills(p);
    var unlocked = Jobs.unlockedSkills(p);
    var arr = [], valid = 0;
    for (var i = 0; i < 5; i++) {
      var id = eq[i];
      if (id && unlocked.indexOf(id) >= 0 && arr.indexOf(id) < 0) { arr.push(id); valid++; }
      else arr.push(null);
    }
    if (!valid) return Jobs.defaultSkills(p);
    while (arr.length && !arr[arr.length - 1]) arr.pop();
    return arr;
  };
  Jobs.hiddenSkill = function (p) {
    if (!p.hidden || !p.hidden.length) return null;
    for (var i = p.hidden.length - 1; i >= 0; i--) {
      var hj = D.HIDDEN_JOBS.find(function (h) { return h.id === p.hidden[i]; });
      if (hj && hj.skill) return hj.skill;
    }
    return null;
  };
  Jobs.passive = function (p) {
    var out = {};
    if (!p.hidden) return out;
    p.hidden.forEach(function (id) {
      var hj = D.HIDDEN_JOBS.find(function (h) { return h.id === id; });
      if (!hj) return;
      for (var k in hj.passive) out[k] = (out[k] || 0) + hj.passive[k];
    });
    return out;
  };

  Jobs.progress = function (p, hj) {
    var c = hj.cond, cur = 0;
    if (c.type === 'club') cur = C.W.clubState(p).lv;
    else if (c.type === 'destroy') cur = p.destroyCount || 0;
    else if (c.type === 'noHitBoss') cur = p.noHitClears || 0;
    else if (c.type === 'speedBoss') cur = p.speedClears || 0;
    else if (c.type === 'kills') cur = (p.kills && p.kills[c.id]) || 0;
    else if (c.type === 'item') cur = Prog.countItem(p, c.id);
    else if (c.type === 'brokenBoss') cur = p.brokenBossClears || 0;
    return { cur: Math.min(cur, c.value), max: c.value, done: cur >= c.value, raw: cur };
  };

  Jobs.check = function (p) {
    if (!p.hidden) p.hidden = [];
    D.HIDDEN_JOBS.forEach(function (hj) {
      if (p.hidden.indexOf(hj.id) >= 0) return;
      var pr = Jobs.progress(p, hj);
      if (pr.done) {
        p.hidden.push(hj.id);
        if (C.UI) {
          C.UI.toast((hj.secret ? '???' : hj.name) + ' 히든 직업 해금!', 'violet');
          C.UI.hiddenUnlock(hj);
        }
        C.Audio.play('levelup');
        C.bus.emit('hidden:unlock', { id: hj.id, secret: !!hj.secret });
      }
    });
  };

  Jobs.promote = function (p, jobId) {
    var job = D.JOBS[jobId];
    if (!job) return false;
    if (job.tier === 2) {
      if (p.level < 10) return false;
      if (D.JOBS[p.jobId] && D.JOBS[p.jobId].tier !== 1) return false;
    } else if (job.tier === 3) {
      if (p.level < 40) return false;
      if (D.JOBS[p.jobId] && D.JOBS[p.jobId].tier !== 2) return false;
    } else return false;
    /* 거쳐 온 직업 스킬을 습득 기록에 남기고, 새 직업은 기본 배치로 시작 */
    try {
      var learned = Jobs.unlockedSkills(p);
      p.unlockedSkills = learned.concat(job.skills.filter(function (x) { return learned.indexOf(x) < 0; }));
    } catch (e) { }
    p.equippedSkills = null;
    p.jobId = jobId;
    var st = C.Stats.compute(p);
    p.hp = st.hpMax; p.mp = st.mpMax;
    return true;
  };

  Jobs.canPromote = function (p) {
    var job = D.JOBS[p.jobId];
    if (!job) return false;
    if (job.tier === 1 && p.level >= 10) return true;
    if (job.tier === 2 && p.level >= 40) return true;
    return false;
  };
  Jobs.nextChoices = function (p) {
    return (D.JOB_TREE[p.jobId] || []).map(function (id) { return D.JOBS[id]; });
  };

  /* ═══════════════ ENHANCE ═══════════════ */
  var En = (C.Enhance = {});

  En.rates = function (p, wid) {
    wid = wid || p.weapon;
    var ws = C.W.state(p, wid);
    var lv = ws.lv;
    var band = D.ENHANCE.rates.find(function (r) { return lv >= r.from && lv < r.to; }) || D.ENHANCE.rates[D.ENHANCE.rates.length - 1];
    var bonus = 0;
    if (C.Stats) bonus += (C.Stats.compute(p).enhance || 0) * 100 * 0.55;
    if (p.luckBuff) bonus += 12;
    var perk = (p.rebirth && p.rebirth.perks && p.rebirth.perks.luck) || 0;
    bonus += perk * 3;
    var succ = Math.min(97, band.success + bonus);
    var great = Math.min(band.great, 100 - succ);
    var destroy = lv >= 40 ? band.destroy * (1 + Math.max(0, lv - 40) / 100) : 0;
    return {
      success: succ, great: great, fail: Math.max(0, 100 - succ - great), destroy: lv >= 40 ? destroy : 0,
      anchor: Math.floor(lv / 10) * 10, band: band, luck: !!p.luckBuff
    };
  };

  En.cost = function (p, wid) {
    wid = wid || p.weapon;
    var ws = C.W.state(p, wid);
    var c = D.ENHANCE.cost(ws.lv);
    var job = D.JOBS[p.jobId];
    var disc = (job && job.bonus && job.bonus.enhanceDiscount) || 0;
    return { gold: Math.floor(c.gold * (1 - disc)), stone: Math.max(1, Math.floor(c.stone * (1 - disc * 0.5))) };
  };

  En.transcendCost = function (p, wid) {
    var ws = C.W.state(p, wid);
    return D.ENHANCE.transcend(ws.tr);
  };

  En.canAfford = function (p, cost) { return p.gold >= cost.gold && p.stones >= cost.stone; };

  /* v2.3: 0강(기본) 공격력 — 같은 무기를 +0 · 초월 0 · 파괴 없음 상태로 둔 실제 공격력 (C.Stats.compute 그대로 사용)
     · base   : +0 기준 캐릭터 공격력 (레벨·직업·칭호 등 모두 반영, 강화 배율만 1)
     · weapon : 무기 자체 기본 배율(w.atk)
     · cur    : 현재 공격력, bonus = cur - base (강화로 얻은 몫), mult = 현재 강화 배율 */
  En.baseAtk = function (p, wid) {
    wid = wid || p.weapon || 'wooden_club';
    var ws = C.W.state(p, wid), w = D.WMAP[wid] || D.WMAP.wooden_club;
    var keep = { lv: ws.lv, tr: ws.tr, broken: ws.broken, eq: p.weapon };
    var base, cur;
    try {
      p.weapon = wid;
      cur = C.Stats.compute(p).atk;
      ws.lv = 0; ws.tr = 0; ws.broken = false;
      base = C.Stats.compute(p).atk;
    } finally { ws.lv = keep.lv; ws.tr = keep.tr; ws.broken = keep.broken; p.weapon = keep.eq; }
    return {
      wid: wid, name: w.name, weapon: w.atk, lv: ws.lv, tr: ws.tr || 0, broken: !!ws.broken,
      base: Math.round(base), cur: Math.round(cur), bonus: Math.round(cur) - Math.round(base),
      mult: C.W.mult(ws.lv, ws.tr, ws.broken)
    };
  };
  En.baseAtkHtml = function (p, wid, compact) {
    var b = En.baseAtk(p, wid);
    if (compact) return '<span class="tag base-atk" id="base-atk-tag" title="이 무기를 +0(기본)으로 둔 공격력">0강 기본 ' + U.fmt(b.base) + '</span>';
    return '<div class="base-atk-row" id="base-atk"><span class="ap-k">0강(기본) 공격력</span> <b id="base-atk-v">' + U.fmt(b.base) + '</b>' +
      ' <span class="tiny dim">· 무기 기본 배율 ×' + b.weapon.toFixed(2) + ' · 현재 +' + b.lv + (b.tr ? ' 초월 ' + roman(b.tr) : '') + (b.broken ? ' (파괴됨)' : '') +
      ' 강화 보너스 <span id="base-atk-bonus">' + (b.bonus >= 0 ? '+' : '') + U.fmt(b.bonus) + '</span></span></div>';
  };

  En.log = function (p, html) {
    p.enhanceLog = p.enhanceLog || [];
    p.enhanceLog.unshift({ t: Date.now(), html: html });
    if (p.enhanceLog.length > 30) p.enhanceLog.length = 30;
  };

  En.attempt = function (p, wid, opts) {
    wid = wid || p.weapon;
    opts = opts || {};
    var ws = C.W.state(p, wid);
    var w = D.WMAP[wid];
    if (!w) return { ok: false, msg: '무기가 없습니다.' };
    if (ws.broken) return { ok: false, msg: '무기가 파괴되었습니다. 복원의 주문서가 필요합니다.' };
    if (ws.lv >= 99) return { ok: false, msg: '이미 +99입니다. 초월 강화를 시도하세요.', max: true };

    var cost = En.cost(p, wid);
    if (!En.canAfford(p, cost)) return { ok: false, msg: '골드 또는 강화석이 부족합니다.' };
    p.gold -= cost.gold; p.stones -= cost.stone;
    var r = En.rates(p, wid);
    var roll = Math.random() * 100;
    var from = ws.lv;
    var result = { ok: true, w: w, from: from, cost: cost, rh: r };
    var luckUsed = false;
    if (p.luckBuff) { luckUsed = true; p.luckBuff = 0; }

    if (roll < r.success) {
      ws.lv += 1;
      result.outcome = 'success';
    } else if (roll < r.success + r.great) {
      ws.lv = Math.min(99, ws.lv + (from < 20 ? 3 : 2));
      result.outcome = 'great';
    } else {
      /* 파괴 판정 */
      var destroyChance = r.destroy;
      if (Math.random() * 100 < destroyChance) {
        var protect = Prog.countItem(p, 'scroll_protect');
        if (protect > 0 && opts.protect !== false) {
          Prog.takeItem(p, 'scroll_protect');
          result.outcome = 'protected';
          ws.lv = Math.max(0, from - 1);
        } else {
          ws.broken = true; ws.best = Math.max(ws.best || 0, from);
          ws.lv = 0;
          p.destroyCount = (p.destroyCount || 0) + 1;
          result.outcome = 'destroy';
          result.destroyedAt = from;
        }
      } else {
        result.outcome = 'fail';
        var drop = from >= 70 ? 2 : 1;
        var anchor = Math.floor((from - 1) / 10) * 10;
        ws.lv = Math.max(anchor, from - drop);
      }
    }
    if (ws.lv > (ws.best || 0)) { ws.best = ws.lv; }
    if (wid === 'wooden_club' && ws.lv > (p.bestClub || 0)) p.bestClub = ws.lv;
    result.to = ws.lv;

    /* 로그 */
    var nm = w.name + ' +' + from;
    if (result.outcome === 'success') En.log(p, '<span class="s">성공!</span> ' + nm + ' → +' + ws.lv);
    else if (result.outcome === 'great') En.log(p, '<span class="g">대성공!!</span> ' + nm + ' → +' + ws.lv);
    else if (result.outcome === 'fail') En.log(p, '<span class="f">실패</span> ' + nm + ' → +' + ws.lv);
    else if (result.outcome === 'destroy') En.log(p, '<span class="d">파괴...</span> ' + nm + ' → 무기가 부서졌다');
    else if (result.outcome === 'protected') En.log(p, '<span class="i">보호</span> ' + nm + ' → +' + ws.lv + ' (주문서 소모)');

    if (C.Guild) C.Guild.onEnhance(p);
    if (C.Jobs) C.Jobs.check(p);
    C.bus.emit('enhanced', { wid: wid, outcome: result.outcome, lv: ws.lv });
    Prog.checkQuests(p);
    return result;
  };

  En.transcend = function (p, wid) {
    wid = wid || p.weapon;
    var ws = C.W.state(p, wid);
    if (ws.lv < 99) return { ok: false, msg: '+99가 되어야 초월할 수 있습니다.' };
    if (ws.tr >= D.ENHANCE.transcendMax) return { ok: false, msg: '최대 초월 단계입니다.' };
    var cost = En.transcendCost(p, wid);
    if (!En.canAfford(p, cost)) return { ok: false, msg: '골드 또는 강화석이 부족합니다.' };
    p.gold -= cost.gold; p.stones -= cost.stone;
    var chance = 32 + ((p.rebirth && p.rebirth.perks.luck) || 0) * 3;
    if (p.luckBuff) { chance += 12; p.luckBuff = 0; }
    if (Math.random() * 100 < chance) {
      ws.tr += 1; ws.best = 99;
      En.log(p, '<span class="g">초월 성공!!!</span> ' + D.WMAP[wid].name + ' 초월 ' + roman(ws.tr));
      C.bus.emit('enhanced', { wid: wid, outcome: 'transcend', tr: ws.tr });
      return { ok: true, outcome: 'transcend', tr: ws.tr };
    }
    ws.lv = 90;
    En.log(p, '<span class="f">초월 실패</span> ' + D.WMAP[wid].name + ' → +90');
    return { ok: true, outcome: 'transcendFail' };
  };

  function roman(n) { return ['I', 'II', 'III', 'IV', 'V', 'VI'][n - 1] || String(n); }
  En.roman = roman;

  /* 전용 파괴 의식 */
  En.shatter = function (p, wid) {
    wid = wid || p.weapon;
    var ws = C.W.state(p, wid);
    if (ws.broken) return { ok: false, msg: '이미 파괴된 무기입니다.' };
    if (ws.lv < 20) return { ok: false, msg: '+20 이상이어야 파괴 의식을 할 수 있습니다.' };
    ws.broken = true; ws.best = ws.lv; ws.lv = 0;
    p.destroyCount = (p.destroyCount || 0) + 1;
    En.log(p, '<span class="d">파괴 의식</span> ' + D.WMAP[wid].name + ' +' + ws.best + ' → 파괴');
    if (C.Jobs) C.Jobs.check(p);
    C.bus.emit('enhanced', { wid: wid, outcome: 'destroy', lv: 0 });
    return { ok: true };
  };

  /* 장비 강화 */
  En.gearCost = function (p, slot) {
    var lv = p.gear[slot] || 0;
    var tier = (p.gearTier && p.gearTier[slot]) || 0;
    return { gold: Math.floor(180 * Math.pow(lv + 1, 1.5) * (1 + tier * 0.9)), mat: 1 + Math.floor(lv / 2) };
  };
  En.gearMat = function (slot) {
    var t = { armor: 0, gloves: 0, boots: 0 };
    return 'mat_slime';
  };
  En.gearAttempt = function (p, slot) {
    var max = D.GEAR[slot].max;
    var lv = p.gear[slot] || 0;
    if (lv >= max) return { ok: false, msg: '최대 강화입니다.' };
    var c = En.gearCost(p, slot);
    var mat = ['mat_slime', 'mat_goblin', 'mat_forest', 'mat_lava', 'mat_rift'][Math.min(4, Math.floor(lv / 3))];
    if (p.gold < c.gold) return { ok: false, msg: '골드가 부족합니다.' };
    if (Prog.countItem(p, mat) < c.mat) return { ok: false, msg: D.ITEMS[mat].name + '이(가) 부족합니다.' };
    p.gold -= c.gold;
    Prog.takeItem(p, mat, c.mat);
    if (Math.random() < 0.9) {
      p.gear[slot] = lv + 1;
      return { ok: true, outcome: 'success', lv: lv + 1 };
    }
    return { ok: true, outcome: 'fail', lv: lv };
  };

  /* ═══════════════ REBIRTH ═══════════════ */
  En.rebirthReady = function (p) {
    return C.W.clubState(p).lv >= 99 || C.W.clubState(p).tr > 0;
  };
  En.perks = [
    { id: 'exp', name: '시간의 가속', icon: '⏩', desc: '경험치 획득 +10% (최대 5)', max: 5, cost: 3 },
    { id: 'gold', name: '황금의 손길', icon: '💰', desc: '골드 획득 +10% (최대 5)', max: 5, cost: 3 },
    { id: 'luck', name: '강화의 축복', icon: '🍀', desc: '강화 성공률 +3% (최대 5)', max: 5, cost: 4 },
    { id: 'start', name: '시작의 축복', icon: '🌅', desc: '회귀 시 시작 레벨 +5 (최대 5)', max: 5, cost: 4 },
    { id: 'club', name: '몽둥이의 기억', icon: '🪵', desc: '회귀 시 몽둥이 시작 강화 +3 (최대 5)', max: 5, cost: 4 }
  ];
  En.perkCost = function (p, perk) {
    var lv = (p.rebirth.perks[perk.id] || 0);
    return perk.cost + lv * perk.cost;
  };
  En.buyPerk = function (p, perkId) {
    var perk = En.perks.find(function (x) { return x.id === perkId; });
    if (!perk) return false;
    var lv = p.rebirth.perks[perkId] || 0;
    if (lv >= perk.max) return false;
    var cost = En.perkCost(p, perk);
    if (p.rebirth.shards < cost) return false;
    p.rebirth.shards -= cost;
    p.rebirth.perks[perkId] = lv + 1;
    return true;
  };
  En.rebirthGain = function (p) {
    var lv = p.level, tr = C.W.clubState(p).tr;
    return 10 + Math.floor(lv / 10) + tr * 5 + (p.rebirth.count * 2);
  };
  En.doRebirth = function (p) {
    if (!En.rebirthReady(p)) return false;
    var gain = En.rebirthGain(p);
    var best = C.W.clubState(p).lv;
    p.rebirth.shards += gain;
    p.rebirth.count++;
    p.rebirth.best = Math.max(p.rebirth.best || 0, p.level);
    /* 초기화 */
    var startLv = 1 + (p.rebirth.perks.start || 0) * 5;
    var startClub = (p.rebirth.perks.club || 0) * 3;
    p.level = Math.min(50, startLv);
    p.exp = 0;
    p.jobId = 'apprentice';
    Object.keys(p.weapons).forEach(function (id) {
      p.weapons[id] = { lv: 0, tr: 0, broken: false, best: 0 };
    });
    p.weapons.wooden_club.lv = startClub;
    p.weapons.wooden_club.best = startClub;
    p.weapon = 'wooden_club';
    p.gear = { armor: 0, gloves: 0, boots: 0 };
    p.gold = Math.floor(p.gold * 0.2);
    p.stones = Math.floor(p.stones * 0.25);
    p.luckBuff = 0;
    var st = C.Stats.compute(p);
    p.hp = st.hpMax; p.mp = st.mpMax;
    p.enhanceLog = [];
    En.log(p, '<span class="g">크로노 회귀 #' + p.rebirth.count + '</span> 시간의 파편 +' + gain);
    C.bus.emit('rebirth', { count: p.rebirth.count, gain: gain, best: best });
    if (C.Jobs) C.Jobs.check(p);
    return true;
  };

  /* ═══════════════ 상점 ═══════════════ */
  var Shop = (C.Shop = {});
  Shop.reqText = function (req, p) {
    if (!req) return '';
    var parts = [];
    if (req.level) parts.push('Lv.' + req.level);
    if (req.tier) parts.push(req.tier + '차 전직');
    if (req.boss && p) {
      var b = D.BMAP[req.boss];
      parts.push(b ? b.name + ' 처치' : req.boss);
    }
    return parts.join(' · ');
  };
  Shop.canBuy = function (entry, p) {
    var req = entry.req || {};
    if (req.level && p.level < req.level) return false;
    if (req.tier) {
      var job = D.JOBS[p.jobId];
      if (!job || job.tier < req.tier) return false;
    }
    if (req.boss) {
      var rec = p.bosses && p.bosses[req.boss];
      if (!rec || !rec.clears) return false;
    }
    if (entry.kind === 'weapon' && C.W.owned(p, entry.id)) return false;
    if (entry.kind === 'gear') {
      var tier = (p.gearTier && p.gearTier[entry.slot]) || 0;
      if (tier >= 3 && !entry.next) return false;
    }
    return true;
  };
  Shop.price = function (entry) { return { gold: entry.price || 0, shards: entry.shards || 0 }; };
  Shop.buy = function (p, entry) {
    if (!Shop.canBuy(entry, p)) return { ok: false, msg: '아직 구매할 수 없습니다.' };
    var pr = Shop.price(entry);
    if (pr.gold && p.gold < pr.gold) return { ok: false, msg: '골드가 부족합니다.' };
    if (pr.shards && p.rebirth.shards < pr.shards) return { ok: false, msg: '시간의 파편이 부족합니다.' };
    if (pr.gold) p.gold -= pr.gold;
    if (pr.shards) p.rebirth.shards -= pr.shards;
    if (entry.kind === 'item') Prog.giveItem(p, entry.id, entry.qty || 1);
    else if (entry.kind === 'stone') p.stones += entry.amount;
    else if (entry.kind === 'weapon') C.W.grant(p, entry.id);
    else if (entry.kind === 'gear') {
      var tier2 = (p.gearTier[entry.slot] || 0);
      if (tier2 < 3) p.gearTier[entry.slot] = tier2 + 1;
    }
    C.Audio.play('coin');
    return { ok: true };
  };
  Shop.sellItem = function (p, id, qty) {
    qty = Math.min(qty || 1, Prog.countItem(p, id));
    if (qty <= 0) return { ok: false, msg: '아이템이 없습니다.' };
    var unit = D.SELL[id] || 0;
    if (!unit) return { ok: false, msg: '판매할 수 없는 아이템입니다.' };
    p.gold += unit * qty;
    Prog.takeItem(p, id, qty);
    return { ok: true, gold: unit * qty };
  };
  Shop.sellWeapon = function (p, id) {
    if (id === p.weapon) return { ok: false, msg: '장착 중인 무기는 판매할 수 없습니다.' };
    if (id === 'wooden_club') return { ok: false, msg: '훈련용 몽둥이는 팔 수 없습니다.' };
    if (!C.W.owned(p, id)) return { ok: false, msg: '보유하지 않은 무기입니다.' };
    var price = C.W.sellPrice(p, id);
    p.gold += price;
    delete p.weaponOwned[id];
    delete p.weapons[id];
    return { ok: true, gold: price };
  };
  Shop.gearEntry = function (p, slot) {
    var tier = (p.gearTier && p.gearTier[slot]) || 0;
    var def = D.GEAR_TIERS[slot][tier];
    return { slot: slot, tier: tier, def: def, next: tier < 3 ? D.GEAR_TIERS[slot][tier + 1] : null };
  };
  Shop.buyGear = function (p, slot) {
    var g = Shop.gearEntry(p, slot);
    if (!g.next) return { ok: false, msg: '최대 티어입니다.' };
    if (p.level < g.next.req) return { ok: false, msg: 'Lv.' + g.next.req + ' 필요' };
    if (p.gold < g.next.cost) return { ok: false, msg: '골드가 부족합니다.' };
    p.gold -= g.next.cost;
    p.gearTier[slot] = g.tier + 1;
    C.Audio.play('great');
    return { ok: true };
  };
})();
