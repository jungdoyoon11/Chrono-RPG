/* gmx.js — GM 패널 확장 (v2.1)
   ------------------------------------------------------------
   · 기존 GM 기능(자원/스탯/무기·장비/직업·히든/워프/무적·원킬·드롭·속도/튜토리얼/유저 목록·비번 리셋)을 그대로 유지하고 탭으로 정리
   · 추가: 전투 치트 · 재화/아이템/도감/동료/길드/칭호 · 서버 공지/선물/강퇴/삭제/즉시 동기화
   · game.js(C.GM 정의) 다음에 로드됩니다.
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, UI = C.UI;
  var GM = C.GM;
  if (!GM) return;

  /* ── 전투 치트 상태 ── */
  GM.noCd = false; GM.infMp = false; GM.crit100 = false; GM.moveMul = 1;

  /* C.Stats.compute 후처리 (cosmetic.js 의 래퍼가 호출) — 치트가 꺼져 있으면 아무것도 바꾸지 않음 */
  GM.statHook = function (st) {
    if (this.crit100) st.crit = 1;
    if (this.moveMul && this.moveMul !== 1) st.spd *= this.moveMul;
  };

  var origCast = C.Player.cast;
  C.Player.cast = function (world, pl, slot) {
    if (GM.infMp && pl && pl.stats) pl.mp = Math.max(pl.mp, pl.stats.mpMax);
    var r = origCast.apply(C.Player, arguments);
    if (pl) {
      if (GM.infMp && pl.stats) pl.mp = pl.stats.mpMax;
      if (GM.noCd) { for (var k in pl.cds) pl.cds[k] = 0; }
    }
    return r;
  };
  var origUpdate = C.Player.update;
  if (origUpdate) {
    C.Player.update = function (world, pl, dt) {
      var r = origUpdate.apply(C.Player, arguments);
      if (pl) {
        if (GM.noCd) { pl.dashCd = 0; for (var k in pl.cds) pl.cds[k] = 0; }
        if (GM.infMp && pl.stats) pl.mp = pl.stats.mpMax;
      }
      return r;
    };
  }

  function wp() { var w = C.Game.world; return w && w.player ? w : null; }
  function restat() { var w = wp(); if (w) C.Player.restat(w.player); }
  function int(id, def) { var el = document.getElementById(id); var v = el ? parseInt(el.value, 10) : NaN; return isNaN(v) ? def : v; }
  function val(id) { var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; }
  function save() { GM._refresh(); }

  GM.toggleCombat = function (k) {
    this[k] = !this[k];
    restat();
    UI.toast('GM: ' + ({ noCd: '쿨타임 0', infMp: '무한 마나', crit100: '크리티컬 100%' })[k] + ' ' + (this[k] ? 'ON' : 'OFF'), 'violet');
    UI.refresh();
  };
  GM.setMove = function (m) { this.moveMul = m; restat(); UI.toast('GM: 이동속도 ' + m + 'x', 'violet'); UI.refresh(); };
  GM.fullHeal = function () {
    var p = this._p(); if (!p) return;
    var st = C.Stats.compute(p); p.hp = st.hpMax; p.mp = st.mpMax;
    var w = wp(); if (w) { w.player.hp = w.player.stats.hpMax; w.player.mp = w.player.stats.mpMax; }
    UI.toast('GM: HP/MP 완전 회복', 'violet'); save();
  };
  GM.levelUp = function (n) {
    var p = this._p(); if (!p) return;
    var before = p.level;
    p.level = U.clamp(p.level + n, 1, D.MAX_LEVEL || 100);
    p.exp = 0;
    var st = C.Stats.compute(p); p.hp = st.hpMax; p.mp = st.mpMax;
    restat();
    var w = wp(); if (w) { w.player.hp = w.player.stats.hpMax; w.player.mp = w.player.stats.mpMax; }
    if (p.level !== before) C.bus.emit('levelup', { level: p.level });
    UI.toast('GM: 레벨 ' + before + ' → ' + p.level, 'violet'); save(); UI.refresh();
  };
  GM.killAll = function () {
    var w = C.Game.world;
    if (!w) { UI.toast('전투 맵에서만 사용할 수 있습니다.', 'red'); return; }
    var n = 0;
    (w.monsters || []).slice().forEach(function (m) {
      if (m && !m.dead) { m.hp = 0; try { C.Combat.killMonster(w, m); n++; } catch (e) { } }
    });
    if (w.boss && !w.boss.dead) { try { C.Combat.hitBoss(w, w.boss, 1e15, { gm: true }); n++; } catch (e) { } }
    UI.toast('GM: 현재 맵 ' + n + '개체 일괄 처치', 'violet');
    UI.close();
  };

  /* ── 재화 · 아이템 · 도감 ── */
  GM.applyCurrency = function () {
    var p = this._p(); if (!p) return;
    p.gold = Math.max(0, int('gmx-gold', p.gold));
    p.stones = Math.max(0, int('gmx-stones', p.stones));
    p.rebirth.shards = Math.max(0, int('gmx-shards', p.rebirth.shards));
    p.guildPoints = Math.max(0, int('gmx-gp', p.guildPoints || 0));
    if (p.guild) p.guild.points = p.guildPoints;
    if (document.getElementById('gmx-dia')) p.diamonds = Math.max(0, int('gmx-dia', p.diamonds || 0));
    UI.toast('GM: 재화 적용', 'violet'); save(); UI.refresh();
  };
  GM.addCurrency = function (k, n) {
    var p = this._p(); if (!p) return;
    if (k === 'shards') p.rebirth.shards += n; else if (k === 'guildPoints') { p.guildPoints = (p.guildPoints || 0) + n; if (p.guild) p.guild.points = p.guildPoints; } else p[k] = (p[k] || 0) + n;
    UI.toast('GM: +' + U.fmt(n), 'violet'); save(); UI.refresh();
  };
  GM.giveItem = function (id, n) {
    var p = this._p(); if (!p) return;
    id = id || val('gmx-item'); n = n || int('gmx-item-n', 1);
    if (!D.ITEMS[id] || n <= 0) { UI.toast('아이템/수량을 확인하세요.', 'red'); return; }
    C.Prog.giveItem(p, id, n);
    UI.toast('GM: ' + D.ITEMS[id].icon + ' ' + D.ITEMS[id].name + ' x' + n, 'violet'); save(); UI.refresh();
  };
  GM.consumablePack = function () {
    var p = this._p(); if (!p) return;
    Object.keys(D.ITEMS).forEach(function (id) { if (D.ITEMS[id].type === 'consumable') C.Prog.giveItem(p, id, 50); });
    UI.toast('GM: 소모품 전 종류 x50', 'violet'); save(); UI.refresh();
  };
  GM.codexAll = function () {
    var p = this._p(); if (!p) return;
    if (!p.kills) p.kills = {};
    Object.keys(D.MONSTERS).forEach(function (id) { if (!p.kills[id]) p.kills[id] = 1; });
    if (!p.bosses) p.bosses = {};
    (D.BOSSES || []).forEach(function (b) {
      var rec = p.bosses[b.id] || { clears: 0, best: 0, noHit: false };
      if (!rec.clears) rec.clears = 1;
      p.bosses[b.id] = rec;
    });
    Object.keys(D.ITEMS).forEach(function (id) { if (!C.Prog.countItem(p, id)) C.Prog.giveItem(p, id, 1); });
    UI.toast('GM: 도감 전체 해금 (몬스터·보스 연대기·아이템)', 'violet'); save(); UI.refresh();
  };

  /* ── 동료 · 길드 · 칭호 ── */
  var origRoster = C.Guild.roster;
  C.Guild.roster = function (p) {
    var list = origRoster.apply(C.Guild, arguments);
    var bonus = (p && p.allyLv) || null;
    if (bonus) list.forEach(function (m) { if (bonus[m.id]) m.level = Math.min(200, m.level + bonus[m.id]); });
    return list;
  };
  GM.allyMax = function (p) { return (p.guild && C.Guild.levelOf(C.Guild.guildOf(p) || { xp: 0 }) >= 5) ? 3 : 2; };
  GM.allyUnlock = function () {
    var p = this._p(); if (!p) return;
    var roster = C.Guild.roster(p);
    p.party = p.party || [];
    var max = this.allyMax(p);
    roster.forEach(function (m) { if (p.party.length < max && p.party.indexOf(m.id) < 0) p.party.push(m.id); });
    UI.toast('GM: 동료 ' + p.party.length + '명 편성 (최대 ' + max + ')', 'violet'); save(); UI.refresh();
  };
  GM.allyLevel = function (n) {
    var p = this._p(); if (!p) return;
    if (!p.allyLv) p.allyLv = {};
    C.Guild.roster(p).forEach(function (m) { p.allyLv[m.id] = (p.allyLv[m.id] || 0) + n; });
    var w = C.Game.world;
    if (w && w.allies) w.allies.forEach(function (a) { a.level += n; });
    if (w && w.allies && C.Ally.restat) C.Ally.restat(w);
    UI.toast('GM: 동료 전원 레벨 +' + n, 'violet'); save(); UI.refresh();
  };
  GM.guildSet = function () {
    var p = this._p(); if (!p) return;
    var g = C.Guild.guildOf(p);
    if (!g) { UI.toast('길드에 먼저 가입하세요.', 'red'); return; }
    var lv = U.clamp(int('gmx-glv', C.Guild.levelOf(g)), 1, 10);
    g.xp = (lv - 1) * 200;
    var gp = int('gmx-gfund', p.guildPoints || 0);
    p.guildPoints = Math.max(0, gp); p.guild.points = p.guildPoints;
    C.Guild.save();
    C.bus.emit('guild:levelup', { level: lv });
    restat();
    UI.toast('GM: 길드 Lv.' + lv + ' · 자금 ' + U.fmt(p.guildPoints), 'violet'); save(); UI.refresh();
  };
  GM.titlesAll = function () {
    var p = this._p(); if (!p) return;
    var n = C.Titles.grantAll(p);
    C.Titles.onChanged(p);
    UI.toast('GM: 칭호 ' + n + '개 해금', 'violet'); UI.refresh(); if (UI.screen === 'lobby') UI.renderLobby();
  };
  GM.titleGive = function () {
    var p = this._p(); if (!p) return;
    var id = val('gmx-title');
    if (!C.Titles.MAP[id]) return;
    var ok = C.Titles.grant(p, id, true);
    if (document.getElementById('gmx-title-eq') && document.getElementById('gmx-title-eq').checked) C.Titles.equip(p, id); else C.Titles.onChanged(p);
    UI.toast('GM: 칭호 ' + C.Titles.MAP[id].name + (ok ? ' 지급' : ' (이미 보유)'), 'violet'); UI.refresh(); if (UI.screen === 'lobby') UI.renderLobby();
  };

  /* ── 서버 · 유저 관리 ── */
  function needOnline() {
    if (!C.Net || !C.Net.online) { UI.toast('서버에 연결되어 있지 않습니다.', 'red'); return false; }
    if (!C.Auth.isAdmin()) { UI.toast('관리자만 접근할 수 있습니다.', 'red'); return false; }
    return true;
  }
  function note(t) { var n = document.getElementById('gmx-srv-note'); if (n) n.textContent = t; }
  GM.broadcast = function () {
    if (!needOnline()) return;
    var text = val('gmx-ann'), mode = val('gmx-ann-mode') || 'both';
    if (!text) { UI.toast('공지 내용을 입력하세요.', 'red'); return; }
    C.Net.adminBroadcast(text, mode, int('gmx-ann-dur', 8) * 1000).then(function (r) {
      if (!r.ok) { UI.toast(r.msg || '공지 전송 실패', 'red'); return; }
      note('공지 전송 완료 · ' + r.data.delivered + '명에게 실시간 전달');
      UI.toast('📢 공지 전송 (' + r.data.delivered + '명)', 'violet');
      var el = document.getElementById('gmx-ann'); if (el) el.value = '';
    });
  };
  GM.giftPick = function (username) {
    GM._giftUser = username;
    var el = document.getElementById('gmx-gift-user');
    if (el) { el.value = username; el.focus(); try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { } }
  };
  GM.sendGift = function () {
    if (!needOnline()) return;
    var username = val('gmx-gift-user');
    if (!username) { UI.toast('받을 유저 아이디를 입력하세요.', 'red'); return; }
    var gift = {
      gold: Math.max(0, int('gmx-gift-gold', 0)), stones: Math.max(0, int('gmx-gift-stones', 0)),
      shards: Math.max(0, int('gmx-gift-shards', 0)), guildPoints: Math.max(0, int('gmx-gift-gp', 0)),
      diamonds: Math.max(0, int('gmx-gift-dia', 0)),
      msg: val('gmx-gift-msg')
    };
    var it = val('gmx-gift-item'), itn = int('gmx-gift-item-n', 0);
    if (it && itn > 0) { gift.items = {}; gift.items[it] = itn; }
    var tt = val('gmx-gift-title');
    if (tt) gift.titles = [tt];
    C.Net.adminGift(username, gift).then(function (r) {
      if (!r.ok) { UI.toast(r.msg || '선물 지급 실패', 'red'); return; }
      var live = r.data.live;
      note('@' + username + ' 선물 지급 완료 · ' + (live ? '접속 중 → 실시간 반영' : '오프라인 → 다음 접속 시 자동 수령'));
      UI.toast('🎁 @' + username + ' 선물 지급' + (live ? ' (실시간 반영)' : ' (다음 접속 시 수령)'), 'violet');
    });
  };
  GM.kickUser = function (username) {
    if (!needOnline()) return;
    UI.confirm('유저 강퇴', '<b>@' + U.esc(username) + '</b> 님을 강퇴할까요?<br><span class="tiny dim">모든 세션이 해제되고 접속 중이면 즉시 연결이 끊깁니다. (계정·세이브는 유지)</span>', function () {
      C.Net.adminKick(username).then(function (r) {
        if (!r.ok) { UI.toast(r.msg || '강퇴 실패', 'red'); }
        else UI.toast('⛔ @' + username + ' 강퇴 (세션 ' + r.data.revokedSessions + ' · 접속 ' + r.data.kicked + ')', 'violet');
        GM.reopen('server'); GM.loadUsers();
      });
    }, true);
  };
  GM.deleteUser = function (username) {
    if (!needOnline()) return;
    UI.confirm('계정 삭제', '<b>@' + U.esc(username) + '</b> 계정과 모든 캐릭터 세이브를 <b style="color:#ff9aa3">영구 삭제</b>할까요?<br><span class="tiny dim">되돌릴 수 없습니다. 접속 중이면 즉시 연결이 끊깁니다.</span>', function () {
      C.Net.adminDeleteUser(username).then(function (r) {
        if (!r.ok) { UI.toast(r.msg || '삭제 실패', 'red'); }
        else UI.toast('🗑️ @' + username + ' 계정 삭제 완료', 'violet');
        GM.reopen('server'); GM.loadUsers();
      });
    }, true);
  };
  GM.syncNow = function () {
    if (!needOnline()) return;
    note('구글 시트 동기화 중...');
    C.Net.adminSync().then(function (r) {
      var d = r.data || {};
      if (!r.ok) { note(r.msg || '동기화 실패'); UI.toast(r.msg || '동기화 실패', 'red'); return; }
      note('✅ 동기화 완료 · ' + (d.lastSyncAt ? new Date(d.lastSyncAt).toLocaleTimeString('ko-KR') : '') + ' · 유저 ' + d.users + '명 · source ' + d.syncSource);
      UI.toast('☁️ 서버 DB → 구글 시트 즉시 동기화 완료', 'violet');
    });
  };
  GM.reopen = function (tab) { UI.gmTab = tab || UI.gmTab || 'basic'; UI.openGM(); };

  /* 유저 목록 (기존 비밀번호 리셋 + 선물·강퇴·삭제) */
  UI.gmUsersHtml = function () {
    var list = (C.GM && C.GM._users) || null;
    if (!list) return '<p class="tiny dim">목록을 불러오지 않았습니다.</p>';
    if (!list.length) return '<p class="tiny dim">표시할 계정이 없습니다.</p>';
    var me = C.Net && C.Net.user ? C.Net.user.username : '';
    return '<div class="gm-users">' + list.map(function (u) {
      var slots = (u.slots || []).map(function (s, i) {
        return s ? ('S' + (i + 1) + ' ' + s.name + ' Lv.' + s.level + (s.title ? ' [' + s.title.name + ']' : '')) : null;
      }).filter(Boolean).join(' · ') || '캐릭터 없음';
      var last = u.lastLogin ? new Date(u.lastLogin).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
      var un = U.esc(u.username);
      var self = u.username === me;
      return '<div class="gm-user" data-user="' + un + '">' +
        '<div class="gmu-top"><b>@' + un + '</b>' +
        '<span class="tag ' + (u.role === 'admin' ? 'violet' : 'dim') + '">' + (u.role === 'admin' ? 'ADMIN' : 'USER') + '</span>' +
        (u.online ? '<span class="tag green">접속 중' + (u.room ? ' · ' + U.esc(u.room) : '') + '</span>' : '') +
        (u.pendingGifts ? '<span class="tag gold">🎁 대기 ' + u.pendingGifts + '</span>' : '') +
        '<span class="tiny dim">' + U.esc(u.nickname || '') + ' · 슬롯 ' + (u.slotCount || 0) + '/3 · 최근 ' + last + '</span></div>' +
        '<div class="gmu-slots">' + U.esc(slots) + '</div>' +
        '<div class="gmu-actions">' +
        '<button class="btn btn-ghost btn-sm" onclick="C.GM.resetUserPassword(\'' + un + '\', true)">🔑 기본 리셋 (' + un + '1234!!)</button>' +
        '<input class="input" id="gm-pw-' + un + '" placeholder="직접 입력할 임시 비밀번호" style="max-width:200px;padding:6px 8px">' +
        '<button class="btn btn-danger btn-sm" onclick="C.GM.resetUserPassword(\'' + un + '\', false)">초기화</button>' +
        '</div><div class="gmu-actions">' +
        '<button class="btn btn-ghost btn-sm gmx-gift-btn" onclick="C.GM.giftPick(\'' + un + '\')">🎁 선물</button>' +
        (self ? '' : '<button class="btn btn-ghost btn-sm gmx-kick-btn" onclick="C.GM.kickUser(\'' + un + '\')">⛔ 강퇴</button>') +
        (self || u.role === 'admin' ? '' : '<button class="btn btn-danger btn-sm gmx-del-btn" onclick="C.GM.deleteUser(\'' + un + '\')">🗑️ 계정 삭제</button>') +
        '</div></div>';
    }).join('') + '</div>';
  };

  /* ══════════ 탭형 GM 패널 ══════════ */
  UI.gmTab = 'basic';
  var TABS = [['basic', '💰 기본·자원'], ['combat', '⚔️ 전투 치트'], ['items', '🎒 재화·아이템·도감'], ['social', '🏷️ 동료·길드·칭호'], ['world', '🧭 직업·워프'], ['server', '🌐 서버·유저']];

  UI.openGM = function () {
    var self = this;
    if (!C.Auth.isAdmin()) { this.toast('관리자만 접근할 수 있습니다.', 'red'); return; }
    this.open({ title: 'GM 패널', sub: 'ADMIN ONLY · 즉시 적용', wide: true, build: function () { return self.gmBody(); } });
  };

  UI.gmBody = function () {
    var p = C.Game.player;
    var g = C.GM;
    var tab = this.gmTab || 'basic';
    var sec = function (title, ico, inner) { return '<div class="card-h" style="margin:16px 0 8px"><span class="ico">' + ico + '</span> ' + title + ' <span class="line"></span></div>' + inner; };
    var num = function (id, label, v) {
      return '<label class="field" style="margin:0"><span class="tiny dim">' + label + '</span><input class="input" id="' + id + '" type="number" value="' + v + '" style="padding:8px 10px"></label>';
    };
    var txt = function (id, label, v, ph) {
      return '<label class="field" style="margin:0"><span class="tiny dim">' + label + '</span><input class="input" id="' + id + '" value="' + U.esc(v || '') + '" placeholder="' + U.esc(ph || '') + '" style="padding:8px 10px"></label>';
    };
    var sw = function (key, title, sub, on, fn) {
      return '<div class="set-row"><div class="set-txt"><b>' + title + '</b><span>' + sub + '</span></div><div class="switch ' + (on ? 'on' : '') + '" id="gmx-sw-' + key + '" onclick="' + fn + '"></div></div>';
    };
    var grid = function (inner, min) { return '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(' + (min || 120) + 'px,1fr));gap:8px">' + inner + '</div>'; };
    var itemOpts = Object.keys(D.ITEMS).map(function (id) { return '<option value="' + id + '"' + (id === 'scroll_protect' ? ' selected' : '') + '>' + D.ITEMS[id].icon + ' ' + D.ITEMS[id].name + '</option>'; }).join('');
    var titleOpts = C.Titles.LIST.map(function (t) { return '<option value="' + t.id + '">' + t.icon + ' ' + t.name + ' (' + t.cond + ')</option>'; }).join('');

    var html =
      '<div class="account-box"><div class="ab-ico">🛠️</div><div><div class="ab-name">' + U.esc(p.name) + ' · Lv.' + p.level + '</div>' +
      '<div class="ab-sub">GM 모드 · ' + (D.JOBS[p.jobId] || {}).name + ' · 무기 ' + C.W.equipped(p).name + ' +' + C.W.equippedState(p).lv + '</div></div>' +
      '<span class="tag violet">ADMIN</span></div>' +
      '<div class="tabs gm-tabs" style="margin-top:12px">' + TABS.map(function (t) {
        return '<button class="' + (tab === t[0] ? 'on' : '') + '" data-gmtab="' + t[0] + '" onclick="C.UI.gmTab=\'' + t[0] + '\';C.UI.refresh()">' + t[1] + '</button>';
      }).join('') + '</div>';

    if (tab === 'basic') {
      html +=
        sec('자원 · 레벨', '💰', grid(num('gm-level', '레벨', p.level) + num('gm-gold', '골드', p.gold) + num('gm-stones', '강화석', p.stones) + num('gm-shards', '시간의 파편', p.rebirth.shards)) +
          '<button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="C.GM.applyResources()">적용</button>') +
        sec('스탯 (보너스)', '💪', '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">' +
          num('gm-str', '힘', p.stats.str || 0) + num('gm-dex', '민첩', p.stats.dex || 0) + num('gm-int', '지능', p.stats.int || 0) + num('gm-vit', '체력', p.stats.vit || 0) +
          '</div><button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="C.GM.applyStats()">적용</button>') +
        sec('무기 강화', '🪵', '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end">' +
          '<label class="field" style="margin:0;min-width:180px"><span class="tiny dim">무기</span><select class="input" id="gm-weapon" style="padding:8px">' +
          Object.keys(D.WMAP).map(function (id) { return '<option value="' + id + '"' + (id === p.weapon ? ' selected' : '') + '>' + D.WMAP[id].name + '</option>'; }).join('') +
          '</select></label>' + num('gm-weapon-lv', '강화 (+0~99)', C.W.equippedState(p).lv) + num('gm-weapon-tr', '초월 (0~5)', C.W.equippedState(p).tr) +
          '<button class="btn btn-primary btn-sm" onclick="C.GM.setWeapon()">적용</button></div>' +
          '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px">' +
          num('gm-gear-armor', '갑옷 강화', p.gear.armor) + num('gm-gear-gloves', '장갑 강화', p.gear.gloves) + num('gm-gear-boots', '장화 강화', p.gear.boots) +
          '</div><button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="C.GM.applyGear()">장비 적용</button>') +
        sec('튜토리얼', '🎓', '<div style="display:flex;gap:6px"><button class="btn btn-ghost btn-sm" onclick="C.GM.skipTutorial()">튜토리얼 스킵</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="C.GM.resetTutorial()">튜토리얼 초기화</button></div>');
    } else if (tab === 'combat') {
      html +=
        sec('기본 치트', '⚡',
          '<div class="set-row"><div class="set-txt"><b>무적 (Godmode)</b><span>받는 피해 0</span></div><div class="switch ' + (g.god ? 'on' : '') + '" onclick="C.GM.toggle(\'god\')"></div></div>' +
          '<div class="set-row"><div class="set-txt"><b>원킬 (One-Hit Kill)</b><span>모든 공격이 즉사</span></div><div class="switch ' + (g.oneHit ? 'on' : '') + '" onclick="C.GM.toggle(\'oneHit\')"></div></div>' +
          '<div class="set-row"><div class="set-txt"><b>드롭 배율 ×' + g.dropMul + '</b><span>아이템·무기 드롭 확률</span></div>' +
          '<input type="range" min="1" max="100" value="' + g.dropMul + '" oninput="C.GM.setDrop(this.value)" style="width:150px"></div>' +
          '<div class="set-row"><div class="set-txt"><b>게임 속도</b><span>배속</span></div><div style="display:flex;gap:4px">' +
          [1, 2, 5].map(function (s) { return '<button class="btn ' + (g.speed === s ? 'btn-primary' : 'btn-ghost') + ' btn-sm" onclick="C.GM.setSpeed(' + s + ')">' + s + '×</button>'; }).join('') +
          '</div></div>') +
        sec('전투 치트 (추가)', '🗡️',
          sw('noCd', '쿨타임 0', '스킬·대시 쿨타임 즉시 초기화', g.noCd, 'C.GM.toggleCombat(\'noCd\')') +
          sw('infMp', '무한 마나', 'MP 소모 없음 · 항상 최대', g.infMp, 'C.GM.toggleCombat(\'infMp\')') +
          sw('crit100', '크리티컬 100%', '모든 공격이 치명타', g.crit100, 'C.GM.toggleCombat(\'crit100\')') +
          '<div class="set-row"><div class="set-txt"><b>이동속도 ' + g.moveMul + 'x</b><span>캐릭터 이동속도 배율</span></div><div style="display:flex;gap:4px">' +
          [1, 2, 3].map(function (s) { return '<button class="btn ' + (g.moveMul === s ? 'btn-primary' : 'btn-ghost') + ' btn-sm" id="gmx-mv-' + s + '" onclick="C.GM.setMove(' + s + ')">' + s + 'x</button>'; }).join('') +
          '</div></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">' +
          '<button class="btn btn-primary btn-sm" id="gmx-heal" onclick="C.GM.fullHeal()">❤️ HP/MP 풀회복</button>' +
          '<button class="btn btn-ghost btn-sm" id="gmx-lv1" onclick="C.GM.levelUp(1)">⬆️ 레벨업 +1</button>' +
          '<button class="btn btn-ghost btn-sm" id="gmx-lv10" onclick="C.GM.levelUp(10)">⏫ 레벨업 +10</button>' +
          '<button class="btn btn-danger btn-sm" id="gmx-killall" onclick="C.GM.killAll()">☠️ 현재 맵 몹/보스 일괄 처치</button>' +
          '</div><p class="tiny dim" style="margin-top:6px">일괄 처치는 사냥터/보스 전투 중에만 동작합니다. 처치 보상은 정상 지급됩니다.</p>');
    } else if (tab === 'items') {
      html +=
        sec('전 재화', '💎', grid(num('gmx-gold', '🪙 골드', p.gold) + num('gmx-stones', '💎 강화석', p.stones) + num('gmx-shards', '🌌 시간의 파편', p.rebirth.shards) + num('gmx-gp', '🏰 길드 포인트', p.guildPoints || 0) + num('gmx-dia', '💠 다이아', p.diamonds || 0)) +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn btn-primary btn-sm" id="gmx-cur-apply" onclick="C.GM.applyCurrency()">적용</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="C.GM.addCurrency(\'gold\',1000000)">골드 +100만</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="C.GM.addCurrency(\'stones\',10000)">강화석 +1만</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="C.GM.addCurrency(\'shards\',500)">파편 +500</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="C.GM.addCurrency(\'guildPoints\',1000)">길드P +1000</button>' +
          '<button class="btn btn-ghost btn-sm" id="gmx-dia-add" onclick="C.GM.addCurrency(\'diamonds\',1000)">다이아 +1000</button></div>' +
          '<p class="tiny dim" style="margin-top:6px">재화: 골드·강화석·시간의 파편·길드 포인트·다이아(v2.2, 플레이로만 획득 · 현금 결제 없음)</p>') +
        sec('보호 주문서 · 소모품', '📜',
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end"><label class="field" style="margin:0;min-width:220px"><span class="tiny dim">아이템</span><select class="input" id="gmx-item" style="padding:8px">' + itemOpts + '</select></label>' +
          num('gmx-item-n', '수량', 10) + '<button class="btn btn-primary btn-sm" id="gmx-item-give" onclick="C.GM.giveItem()">지급</button></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
          '<button class="btn btn-ghost btn-sm" onclick="C.GM.giveItem(\'scroll_protect\',10)">🛡️ 보호 주문서 x10</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="C.GM.giveItem(\'scroll_restore\',5)">복원 주문서 x5</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="C.GM.giveItem(\'scroll_luck\',10)">축복 주문서 x10</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="C.GM.consumablePack()">소모품 전 종류 x50</button></div>') +
        sec('도감', '📖', '<button class="btn btn-primary btn-sm" id="gmx-codex" onclick="C.GM.codexAll()">📖 도감 전체 해금</button>' +
          '<p class="tiny dim" style="margin-top:6px">몬스터 조우 기록 · 보스 연대기 · 아이템 기록을 모두 채웁니다.</p>');
    } else if (tab === 'social') {
      var gg = C.Guild.guildOf(p);
      html +=
        sec('동료', '🧑‍🤝‍🧑', '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
          '<button class="btn btn-primary btn-sm" id="gmx-ally-unlock" onclick="C.GM.allyUnlock()">동료 해금·자동 편성</button>' +
          '<button class="btn btn-ghost btn-sm" id="gmx-ally-lv" onclick="C.GM.allyLevel(10)">동료 전원 레벨 +10</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="C.GM.allyLevel(50)">레벨 +50</button></div>' +
          '<p class="tiny dim" style="margin-top:6px">현재 편성 ' + ((p.party || []).length) + '명 · 최대 ' + GM.allyMax(p) + '명 (길드 Lv.5 이상 3명)</p>') +
        sec('길드', '🏰', gg ? (grid(num('gmx-glv', '길드 레벨 (1~10)', C.Guild.levelOf(gg)) + num('gmx-gfund', '길드 자금(포인트)', p.guildPoints || 0)) +
          '<button class="btn btn-primary btn-sm" style="margin-top:8px" id="gmx-guild-apply" onclick="C.GM.guildSet()">적용</button>') :
          '<p class="tiny dim">길드 미가입 상태입니다. 길드에 가입하거나 만든 뒤 사용할 수 있습니다.</p>') +
        sec('칭호', '🏷️', '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:flex-end">' +
          '<button class="btn btn-primary btn-sm" id="gmx-title-all" onclick="C.GM.titlesAll()">칭호 전체 해금</button>' +
          '<label class="field" style="margin:0;min-width:260px"><span class="tiny dim">특정 칭호</span><select class="input" id="gmx-title" style="padding:8px">' + titleOpts + '</select></label>' +
          '<label class="tiny" style="display:flex;gap:4px;align-items:center"><input type="checkbox" id="gmx-title-eq" checked> 바로 장착</label>' +
          '<button class="btn btn-ghost btn-sm" id="gmx-title-give" onclick="C.GM.titleGive()">지급</button></div>' +
          '<p class="tiny dim" style="margin-top:6px">보유 ' + C.Titles.ensure(p).owned.length + ' / ' + C.Titles.LIST.length + ' · 특별/GM 칭호는 지급으로만 획득됩니다.</p>');
    } else if (tab === 'world') {
      var jobButtons = Object.keys(D.JOBS).map(function (id) {
        var j = D.JOBS[id];
        return '<button class="btn btn-ghost btn-sm" onclick="C.GM.setJob(\'' + id + '\')">' + j.icon + ' ' + j.name + '</button>';
      }).join('');
      var hiddenButtons = D.HIDDEN_JOBS.filter(function (h) { return !h.secret; }).map(function (h) {
        return '<button class="btn btn-ghost btn-sm" onclick="C.GM.unlockHidden(\'' + h.id + '\')">' + h.icon + ' ' + h.name + '</button>';
      }).join('') + '<button class="btn btn-danger btn-sm" onclick="C.GM.unlockHidden(\'secret\')">❔ 극비 직업 해금</button>';
      html +=
        sec('직업 · 히든', '🎭', '<div style="display:flex;flex-wrap:wrap;gap:5px">' + jobButtons + '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px">' + hiddenButtons + '</div>' +
          '<p class="tiny dim" style="margin-top:6px">히든 직업은 해금 즉시 패시브와 고유 스킬이 적용됩니다.</p>') +
        sec('워프', '🧭', '<div style="display:flex;flex-wrap:wrap;gap:5px">' + D.ZONES.map(function (z) {
          return '<button class="btn btn-ghost btn-sm" onclick="C.GM.warpZone(\'' + z.id + '\')">' + z.emoji + ' ' + z.name + '</button>';
        }).join('') + '</div><div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px">' +
          D.BOSSES.map(function (b) { return '<button class="btn btn-ghost btn-sm" onclick="C.GM.warpBoss(\'' + b.id + '\')">' + b.emoji + ' ' + b.name + '</button>'; }).join('') + '</div>');
    } else if (tab === 'server') {
      var online = C.Net && C.Net.online;
      html +=
        '<p class="tiny" id="gmx-srv-note" style="margin-top:10px;color:#cbb2ff">' + (online ? '서버 연결됨' : '오프라인 모드 — 서버 연결 후 사용할 수 있습니다.') + '</p>' +
        sec('전체 서버 공지', '📢', '<div style="display:grid;grid-template-columns:1fr 130px 90px;gap:8px;align-items:end">' +
          txt('gmx-ann', '공지 내용', '', '모든 접속자에게 배너/토스트로 표시') +
          '<label class="field" style="margin:0"><span class="tiny dim">표시</span><select class="input" id="gmx-ann-mode" style="padding:8px"><option value="both">배너+토스트</option><option value="banner">배너</option><option value="toast">토스트</option></select></label>' +
          num('gmx-ann-dur', '표시(초)', 8) + '</div>' +
          '<button class="btn btn-primary btn-sm" style="margin-top:8px" id="gmx-ann-send" onclick="C.GM.broadcast()">📢 전체 공지 보내기</button>') +
        sec('유저에게 선물 지급', '🎁', grid(txt('gmx-gift-user', '받는 유저 아이디', GM._giftUser || '', 'username') + num('gmx-gift-gold', '🪙 골드', 0) + num('gmx-gift-stones', '💎 강화석', 0) + num('gmx-gift-shards', '🌌 파편', 0) + num('gmx-gift-gp', '🏰 길드P', 0) + num('gmx-gift-dia', '💠 다이아', 0), 110) +
          '<div style="display:grid;grid-template-columns:1fr 90px 1fr;gap:8px;margin-top:8px;align-items:end">' +
          '<label class="field" style="margin:0"><span class="tiny dim">아이템(선택)</span><select class="input" id="gmx-gift-item" style="padding:8px"><option value="">— 없음 —</option>' + itemOpts.replace(' selected', '') + '</select></label>' +
          num('gmx-gift-item-n', '수량', 0) +
          '<label class="field" style="margin:0"><span class="tiny dim">칭호(선택)</span><select class="input" id="gmx-gift-title" style="padding:8px"><option value="">— 없음 —</option>' + titleOpts + '</select></label></div>' +
          '<div style="display:flex;gap:8px;margin-top:8px;align-items:end">' + txt('gmx-gift-msg', '메시지(선택)', '', '운영자 선물입니다!') +
          '<button class="btn btn-primary btn-sm" id="gmx-gift-send" onclick="C.GM.sendGift()">🎁 지급</button></div>' +
          '<p class="tiny dim" style="margin-top:6px">접속 중이면 즉시 반영되고, 오프라인이면 다음 로그인(로비 진입) 시 자동 수령됩니다.</p>') +
        sec('서버 DB 동기화', '☁️', '<button class="btn btn-primary btn-sm" id="gmx-sync" onclick="C.GM.syncNow()">☁️ 구글 시트 즉시 동기화</button>' +
          '<p class="tiny dim" style="margin-top:6px">POST /api/admin/sync — 서버 DB를 원격(DB_SYNC_URL)에 즉시 저장합니다.</p>') +
        sec('온라인 유저 관리', '👥',
          '<p class="tiny dim" style="line-height:1.6;margin-bottom:8px">서버에 가입된 계정 목록입니다. <b>기본 리셋</b>은 비밀번호를 <code>&lt;아이디&gt;1234!!</code> 규칙으로 즉시 초기화하고, 필요하면 직접 입력한 비밀번호로도 바꿀 수 있습니다. 강퇴·삭제는 확인 후 실행됩니다.</p>' +
          '<div style="display:flex;gap:6px;align-items:center;margin-bottom:8px;flex-wrap:wrap">' +
          '<button class="btn btn-ghost btn-sm" onclick="C.GM.loadUsers()">🔄 유저 목록 불러오기</button>' +
          '<span class="tiny dim" id="gm-user-note">' + (online ? '' : '오프라인 모드 — 서버 연결 후 사용할 수 있습니다.') + '</span></div>' +
          '<div id="gm-user-list">' + UI.gmUsersHtml() + '</div>');
    }
    return {
      body: html,
      footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button><button class="btn btn-primary" onclick="C.UI.toast(\'GM 변경사항이 적용되었습니다.\',\'violet\')">확인</button>'
    };
  };
})();
