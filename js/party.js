/* party.js — 《크로노 RPG》 v2.3.0 유저 간 파티 (실시간 멀티 WS · 서버 권위)
   ------------------------------------------------------------
   · 초대 / 수락 / 거절 / 탈퇴 / 강퇴 — 서버(handleParty)가 상태를 관리하고 1초마다 파티 상태를 보낸다
   · 파티원 HUD: 닉네임 · HP · 현재 맵 (전투 화면 좌측) + 로비 파티 카드
   · 혜택(서버 계산값 적용): 같은 맵 파티원 1명당 경험치·골드 +10%(최대 +30%)
                             같은 보스 방: 보스 피해 +10%/명(서버) · 처치 시 협력 보상(골드·강화석 +15%/명)
   · 오프라인/게스트 모드에서는 조용히 비활성
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, UI = C.UI;
  var M = C.Multi;

  var P = (C.Party = {
    id: null, leader: null, members: [], bonus: null, invites: [], online: [], you: null,
    PRESENCE_MS: 2000, _presT: null, _lastPres: '', _uiOpen: false,
    inParty: function () { return !!(this.id && this.members.length > 1); },
    isLeader: function () { return !!(this.id && this.leader && this.leader === M.id); },
    others: function () { var me = M.id; return this.members.filter(function (m) { return m.id !== me; }); }
  });

  /* ── 현재 맵 (presence) ── */
  P.mapInfo = function () {
    var w = C.Game && C.Game.world;
    if (!w || UI.screen !== 'game') return { id: 'lobby', kind: 'lobby', name: '마을' };
    if (w.tower) return { id: 'tower:' + w.tower.floor, kind: 'tower', name: '무한의 탑 ' + w.tower.floor + '층' };
    if (w.raid) return { id: 'raid:' + w.raid.id, kind: 'raid', name: w.raid.name };
    if (w.pvp) return { id: 'pvp', kind: 'pvp', name: '시간의 결투장' };
    if (w.kind === 'tutorial') return { id: 'tutorial', kind: 'tutorial', name: '수련의 마당' };
    if (w.kind === 'boss' && w.boss) return { id: 'boss:' + w.boss.def.id, kind: 'boss', name: w.boss.def.name };
    if (w.zone) return { id: 'hunt:' + w.zone.id, kind: 'hunt', name: w.zone.name };
    return { id: 'lobby', kind: 'lobby', name: '마을' };
  };
  P.sendPresence = function (force) {
    if (!M.ws || M.ws.readyState !== 1 || !M.id) return false;
    var p = C.Game && C.Game.player;
    var w = C.Game && C.Game.world;
    var pl = w && w.player;
    var st = p ? C.Stats.compute(p) : null;
    var msg = {
      t: 'presence', map: P.mapInfo(),
      hp: Math.round(pl ? pl.hp : (p && p.hp != null ? p.hp : (st ? st.hpMax : 100))),
      hpMax: Math.round(pl ? pl.stats.hpMax : (st ? st.hpMax : 100)),
      dead: !!(pl && pl.dead), level: p ? p.level : 1, jobId: p ? p.jobId : 'apprentice'
    };
    var key = JSON.stringify(msg);
    if (!force && key === P._lastPres && Date.now() - (P._lastPresAt || 0) < 6000) return false;
    P._lastPres = key; P._lastPresAt = Date.now();
    M.send(msg);
    return true;
  };
  P.startPresence = function () {
    if (P._presT) return;
    P._presT = setInterval(function () { try { P.sendPresence(false); } catch (e) { } }, P.PRESENCE_MS);
  };

  /* ── 연결: 로그인 + 온라인일 때 로비에서 자동 연결 (초대 수신용) ── */
  P.connect = function () {
    if (!C.Net || !C.Net.online || !C.Game || !C.Game.player) return Promise.resolve(false);
    return M.ensureConnected().then(function (ok) {
      if (ok) { P.startPresence(); P.sendPresence(true); M.send({ t: 'partyState' }); }
      return ok;
    });
  };
  P.send = function (obj) {
    return P.connect().then(function (ok) {
      if (!ok) { UI.toast('서버에 연결할 수 없습니다. (파티는 온라인 전용)', 'red'); return false; }
      return M.send(obj);
    });
  };
  P.invite = function (target) { return P.send({ t: 'partyInvite', target: target }); };
  P.accept = function (partyId) { P.invites = P.invites.filter(function (i) { return i.partyId !== partyId; }); P.renderInvite(); return P.send({ t: 'partyAccept', partyId: partyId }); };
  P.decline = function (partyId) { P.invites = P.invites.filter(function (i) { return i.partyId !== partyId; }); P.renderInvite(); return P.send({ t: 'partyDecline', partyId: partyId }); };
  P.leave = function () { return P.send({ t: 'partyLeave' }); };
  P.kick = function (id) { return P.send({ t: 'partyKick', target: id }); };
  P.refreshOnline = function () { return P.send({ t: 'onlineList' }); };

  /* ── 수신 ── */
  var origOnMessage = M.onMessage;
  M.onMessage = function (msg) {
    var t = msg && msg.t;
    if (t === 'party') { P.onState(msg); return; }
    if (t === 'online') { P.online = msg.players || []; P.refreshUi(); return; }
    if (t === 'partyInvite') { P.onInvite(msg); return; }
    if (t === 'partyInviteSent') { UI.toast('👥 ' + U.esc(msg.toName) + ' 님에게 파티 초대를 보냈습니다.', 'cyan'); return; }
    if (t === 'partyDeclined') { UI.toast('👥 ' + U.esc(msg.byName) + ' 님이 파티 초대를 거절했습니다.', 'dim'); return; }
    if (t === 'partyKicked') { UI.toast('👥 파티에서 강퇴되었습니다.', 'red'); P.clear(); return; }
    if (t === 'partyDisband') { UI.toast('👥 파티가 해산되었습니다.', 'dim'); P.clear(); return; }
    if (t === 'partyNote') { P.onNote(msg); return; }
    if (t === 'partyReward') { P.onReward(msg); return; }
    return origOnMessage.apply(M, arguments);
  };
  P.clear = function () {
    P._sig = null;
    P.id = null; P.leader = null; P.members = []; P.bonus = null;
    P.applyBonus(); P.renderHud(); P.refreshUi();
  };
  P.onState = function (msg) {
    var wasIn = P.inParty();
    P.id = msg.id || null; P.leader = msg.leader || null; P.members = msg.members || []; P.bonus = msg.bonus || null; P.you = msg.you || M.id;
    if (!P.id || !P.members.length) { P.clear(); return; }
    if (!wasIn && P.inParty()) UI.toast('👥 파티 결성! (' + P.members.length + '/' + (msg.max || 4) + ')', 'green');
    var sig = JSON.stringify([P.id, P.leader, P.members, P.bonus]);
    var changed = sig !== P._sig;
    P._sig = sig;
    if (changed) P.applyBonus();
    P.renderHud();
    if (changed) P.refreshUi();
    C.bus.emit('party:update', { size: P.members.length });
  };
  P.onInvite = function (msg) {
    P.invites = P.invites.filter(function (i) { return i.partyId !== msg.partyId; });
    P.invites.push({ partyId: msg.partyId, from: msg.from, fromName: msg.fromName, level: msg.level, at: Date.now(), ttl: msg.ttl || 60000 });
    P.renderInvite();
    C.Audio.play('ui');
    P.refreshUi();
  };
  P.onNote = function (msg) {
    var nm = U.esc(msg.name || '파티원');
    if (msg.reason === 'join') UI.toast('👥 ' + nm + ' 님이 파티에 합류했습니다.', 'green');
    else if (msg.reason === 'leave') UI.toast('👥 ' + nm + ' 님이 파티를 떠났습니다.', 'dim');
    else if (msg.reason === 'kick') UI.toast('👥 ' + nm + ' 님이 강퇴되었습니다.', 'dim');
    else if (msg.reason === 'disconnect') UI.toast('👥 ' + nm + ' 님의 접속이 끊어졌습니다.', 'dim');
  };
  /* 보스 협력 보상: 처치 보상(골드·강화석)에 파티 배율 추가 지급 */
  P.onReward = function (msg) {
    var p = C.Game && C.Game.player;
    if (!p || msg.kind !== 'boss') return;
    var b = D.BMAP && D.BMAP[msg.bossId];
    var mult = Math.max(0, Math.min(0.6, Number(msg.mult) || 0));
    var g = Math.round(((b && b.gold) || 1000) * mult), s = Math.round(((b && b.stones) || 20) * mult);
    p.gold += g; p.stones += s;
    p.partyStats = p.partyStats || { bossCoop: 0, bonusGold: 0 };
    p.partyStats.bossCoop++; p.partyStats.bonusGold += g;
    P.lastReward = { gold: g, stones: s, mult: mult };
    UI.toast('👥 파티 협력 보상 +' + U.fmt(g) + ' G · 💎 +' + s + ' (+' + Math.round(mult * 100) + '%)', 'gold');
    if (C.Game.autosave) C.Game.autosave();
  };

  /* ── 사냥 혜택: 서버가 계산한 exp/gold 보너스를 전투 스탯 배율에 반영 ── */
  P.mul = function () { var b = P.inParty() && P.bonus; return { exp: b ? (b.exp || 0) : 0, gold: b ? (b.gold || 0) : 0 }; };
  var origCompute = C.Stats.compute;
  C.Stats.compute = function (p) {
    var st = origCompute.apply(C.Stats, arguments);
    if (p && C.Game && p === C.Game.player && P.inParty() && P.bonus) {
      st.expMul += P.bonus.exp || 0;
      st.goldMul += P.bonus.gold || 0;
    }
    return st;
  };
  P.applyBonus = function () {
    var w = C.Game && C.Game.world;
    if (w && w.player && C.Player && C.Player.restat) { try { C.Player.restat(w.player); } catch (e) { } }
  };

  /* ── 파티 HUD (전투 화면) ── */
  P.hudHtml = function () {
    if (!P.inParty()) return '';
    var me = M.id;
    return '<div class="ph-h">👥 파티 ' + P.members.length + '<span class="ph-b">' + (P.bonus && P.bonus.exp ? 'EXP·G +' + Math.round(P.bonus.exp * 100) + '%' : '') + '</span></div>' +
      P.members.map(function (m) {
        var pct = U.clamp((m.hp || 0) / Math.max(1, m.hpMax || 1) * 100, 0, 100);
        return '<div class="ph-m' + (m.id === me ? ' me' : '') + (m.dead ? ' dead' : '') + '" data-pid="' + U.esc(m.id) + '">' +
          '<div class="ph-n">' + (m.leader ? '👑 ' : '') + '<b>' + U.esc(m.name) + '</b> <span class="tiny dim">Lv.' + m.level + '</span></div>' +
          '<div class="ph-hp"><i style="width:' + pct + '%"></i><span>' + U.fmt(m.hp) + ' / ' + U.fmt(m.hpMax) + '</span></div>' +
          '<div class="ph-map">📍 ' + U.esc(m.mapName || '마을') + '</div></div>';
      }).join('');
  };
  P.renderHud = function () {
    var hud = document.getElementById('hud');
    if (!hud) return;
    var el = document.getElementById('party-hud');
    if (!P.inParty()) { if (el) el.remove(); return; }
    if (!el) { hud.insertAdjacentHTML('beforeend', '<div class="party-hud" id="party-hud"></div>'); el = document.getElementById('party-hud'); }
    var html = P.hudHtml();
    if (el._h !== html) { el.innerHTML = html; el._h = html; }
  };
  var origBuildHUD = UI.buildHUD;
  UI.buildHUD = function () { var r = origBuildHUD.apply(this, arguments); try { P.renderHud(); P.sendPresence(true); } catch (e) { } return r; };
  var origShow = UI.show;
  UI.show = function (name) {
    var r = origShow.apply(this, arguments);
    try {
      if (name === 'lobby' && C.Net && C.Net.online && C.Net.token) P.connect();
      if (name === 'lobby' || name === 'game') setTimeout(function () { P.sendPresence(true); }, 50);
    } catch (e) { }
    return r;
  };

  /* ── 초대 알림 배너 ── */
  P.renderInvite = function () {
    var root = document.getElementById('party-invite');
    if (!root) { document.body.insertAdjacentHTML('beforeend', '<div class="party-invite" id="party-invite"></div>'); root = document.getElementById('party-invite'); }
    var now = Date.now();
    P.invites = P.invites.filter(function (i) { return now - i.at < i.ttl; });
    var inv = P.invites[P.invites.length - 1];
    if (!inv) { root.classList.remove('on'); root.innerHTML = ''; return; }
    root.innerHTML = '<div class="pi-t">👥 파티 초대</div><div class="pi-m"><b>' + U.esc(inv.fromName) + '</b> <span class="tiny dim">Lv.' + inv.level + '</span> 님이 파티에 초대했습니다.</div>' +
      '<div class="pi-b"><button class="btn btn-primary btn-sm" id="party-accept" onclick="C.Party.accept(\'' + inv.partyId + '\')">수락</button>' +
      '<button class="btn btn-ghost btn-sm" id="party-decline" onclick="C.Party.decline(\'' + inv.partyId + '\')">거절</button></div>';
    root.classList.add('on');
  };

  /* ── 파티 모달 ── */
  P.body = function () {
    var me = M.id;
    var st = M.ws && M.ws.readyState === 1 ? '온라인' : '연결 중…';
    var html = '<div class="account-box" style="border-color:rgba(125,255,176,.35)"><div class="ab-ico">👥</div><div style="flex:1"><div class="ab-name">파티 ' + (P.inParty() ? P.members.length + ' / 4' : '없음') + ' <span class="tag dim">' + st + '</span></div>' +
      '<div class="ab-sub">같은 맵 파티원 1명당 경험치·골드 +10%(최대 30%) · 같은 보스 방에서 보스 피해 +10% · 처치 보상 +15%/명</div></div>' +
      (P.inParty() ? '<button class="btn btn-ghost btn-sm" id="party-leave" onclick="C.Party.leave()">파티 탈퇴</button>' : '') + '</div>';
    if (P.inParty()) {
      html += '<div class="card-h"><span class="ico">🛡️</span> 파티원 <span class="line"></span>' + (P.bonus ? '<span class="tiny" style="color:#7dffb0">현재 혜택 EXP +' + Math.round((P.bonus.exp || 0) * 100) + '% · G +' + Math.round((P.bonus.gold || 0) * 100) + '%' + (P.bonus.bossDmg ? ' · 보스 피해 +' + Math.round(P.bonus.bossDmg * 100) + '%' : '') + '</span>' : '') + '</div>' +
        '<div class="party-list">' + P.members.map(function (m) {
          var job = D.JOBS[m.jobId] || D.JOBS.apprentice;
          var pct = U.clamp((m.hp || 0) / Math.max(1, m.hpMax || 1) * 100, 0, 100);
          var canJoin = m.id !== me && m.room && (!C.Multi.room || C.Multi.room.code !== m.room);
          return '<div class="gear-row party-row" data-pid="' + U.esc(m.id) + '"><span class="gico">' + job.icon + '</span>' +
            '<div class="gtxt"><div class="gn">' + (m.leader ? '👑 ' : '') + U.esc(m.name) + (m.id === me ? ' <span class="tag gold" style="font-size:9px">나</span>' : '') + '</div>' +
            '<div class="gd">' + U.esc(job.name || '') + ' · Lv.' + m.level + ' · 📍 ' + U.esc(m.mapName || '마을') + (m.room ? ' · 방 ' + m.room : '') + '</div>' +
            '<div class="ph-hp" style="margin-top:4px"><i style="width:' + pct + '%"></i><span>' + U.fmt(m.hp) + ' / ' + U.fmt(m.hpMax) + '</span></div></div>' +
            (canJoin ? '<button class="btn btn-cyan btn-sm" onclick="C.UI.close();C.Multi.joinRoom(\'' + m.room + '\')">합류</button>' : '') +
            (P.isLeader() && m.id !== me ? '<button class="btn btn-danger btn-sm party-kick" data-kick="' + U.esc(m.id) + '" onclick="C.Party.kick(\'' + m.id + '\')">강퇴</button>' : '') +
            '</div>';
        }).join('') + '</div>';
    }
    if (P.invites.length) {
      html += '<div class="card-h" style="margin-top:12px"><span class="ico">📨</span> 받은 초대 <span class="line"></span></div>' + P.invites.map(function (i) {
        return '<div class="gear-row"><span class="gico">📨</span><div class="gtxt"><div class="gn">' + U.esc(i.fromName) + ' <span class="tiny dim">Lv.' + i.level + '</span></div></div>' +
          '<button class="btn btn-primary btn-sm" onclick="C.Party.accept(\'' + i.partyId + '\')">수락</button><button class="btn btn-ghost btn-sm" onclick="C.Party.decline(\'' + i.partyId + '\')">거절</button></div>';
      }).join('');
    }
    var canInvite = !P.inParty() || P.isLeader();
    html += '<div class="card-h" style="margin-top:12px"><span class="ico">🌐</span> 접속 중인 플레이어 <span class="line"></span><button class="btn btn-ghost btn-sm" onclick="C.Party.refreshOnline()">새로고침</button></div>' +
      '<div style="display:flex;gap:6px;margin-bottom:8px"><input class="input" id="party-name" maxlength="16" placeholder="닉네임으로 초대" style="flex:1"><button class="btn btn-primary btn-sm" id="party-invite-name" onclick="C.Party.invite(document.getElementById(\'party-name\').value)"' + (canInvite ? '' : ' disabled') + '>초대</button></div>' +
      (P.online.length ? '<div class="party-list">' + P.online.map(function (o) {
        var job = D.JOBS[o.jobId] || D.JOBS.apprentice;
        return '<div class="gear-row online-row" data-oid="' + U.esc(o.id) + '"><span class="gico">' + job.icon + '</span><div class="gtxt"><div class="gn">' + U.esc(o.name) + (o.guest ? ' <span class="tag dim" style="font-size:9px">게스트</span>' : '') + '</div>' +
          '<div class="gd">Lv.' + o.level + ' · 📍 ' + U.esc(o.mapName || '마을') + '</div></div>' +
          (o.sameParty ? '<span class="tag green">파티원</span>' : o.inParty ? '<span class="tag dim">다른 파티</span>' : '<button class="btn btn-primary btn-sm party-inv" data-inv="' + U.esc(o.id) + '" onclick="C.Party.invite(\'' + o.id + '\')"' + (canInvite ? '' : ' disabled') + '>초대</button>') + '</div>';
      }).join('') + '</div>' : '<p class="tiny dim">접속 중인 다른 플레이어가 없습니다.</p>');
    return { body: html, footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' };
  };
  P.open = function () {
    P._uiOpen = true;
    UI.open({ title: '파티', sub: '실시간 멀티 · 초대/수락/거절/탈퇴/강퇴', wide: true, build: function () { return P.body(); } });
    UI.afterClose = function () { P._uiOpen = false; };
    P.connect().then(function (ok) { if (ok) M.send({ t: 'onlineList' }); else UI.refresh(); });
  };
  P.refreshUi = function () {
    if (P._uiOpen && UI.modalOpen) {
      var keep = document.getElementById('party-name');
      var v = keep ? keep.value : '';
      UI.refresh();
      var k2 = document.getElementById('party-name');
      if (k2 && v) k2.value = v;
    }
    if (UI.screen === 'lobby') P.renderLobbyCard();
  };
  P.renderLobbyCard = function () {
    var host = document.getElementById('party-lobby');
    if (!host) return;
    host.innerHTML = P.inParty() ? P.members.map(function (m) { return '<span class="tag ' + (m.leader ? 'gold' : 'dim') + '">' + (m.leader ? '👑' : '') + U.esc(m.name) + ' · ' + U.esc(m.mapName || '마을') + '</span>'; }).join(' ') : '';
  };
})();
