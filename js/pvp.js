/* pvp.js — 실시간 PvP 결투 (v2.2)
   ------------------------------------------------------------
   · 결투장 방(mode:'pvp')에서 1:1 결투 신청/수락
   · HP·쿨다운·사거리·승패는 서버 권위 (pvpHit → pvpHp / pvpEnd)
   · 클라이언트는 피격 연출(데미지 숫자·넉백·HP바)과 승패 연출, 전적 저장만 담당
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, UI = C.UI, FX = C.FX, M = C.Multi;

  var PvP = (C.PvP = { duel: null, invite: null, sent: null, result: null, rank: [] });
  function P() { return C.Game && C.Game.player; }

  PvP.ARENA = {
    id: 'arena', name: '시간의 결투장', emoji: '⚔️', reqLevel: 1, spawn: -1, monsters: [],
    theme: { sky: ['#140a1e', '#2a1438', '#3a1c40'], ground: '#3b2a3a', ground2: '#2a1d2a', accent: '#ff6b78', deco: 'grass', fog: 'rgba(255,110,140,0.08)' }
  };

  /* 결투용 신고 스탯 (서버가 레벨 상한으로 다시 정화) */
  PvP.stats = function () {
    var p = P();
    if (!p) return null;
    var st = C.Stats.compute(p);
    return { atk: Math.round(st.atk), def: Math.round(st.def), hpMax: Math.round(st.hpMax), crit: Math.round(st.crit * 1000) / 1000 };
  };
  PvP.active = function () { return !!(PvP.duel && PvP.duel.state === 'active'); };
  PvP.started = function () { return PvP.active() && Date.now() >= PvP.duel.startLocal; };
  PvP.meSide = function () { var d = PvP.duel; return d ? (d.a.id === M.id ? 'a' : 'b') : null; };
  PvP.me = function () { var d = PvP.duel; return d ? d[PvP.meSide()] : null; };
  PvP.opp = function () { var d = PvP.duel; return d ? d[PvP.meSide() === 'a' ? 'b' : 'a'] : null; };
  PvP.missRatio = function () { var me = PvP.me(); return me ? Math.max(0, (me.hpMax - me.hp) / me.hpMax) : 0; };
  PvP.sendPotion = function (r) { if (PvP.active()) M.send({ t: 'pvpPotion', duelId: PvP.duel.id, pct: Math.min(0.6, r) }); };

  /* ── 송신 훅: auth/profile 에 pvp 스탯, atk/sk 에 결투 타격 ── */
  var origSend = M.send;
  M.send = function (obj) {
    if (obj && (obj.t === 'auth' || obj.t === 'profile')) { try { obj.pvp = PvP.stats(); } catch (e) { } }
    var ok = origSend.apply(M, arguments);
    if (ok && obj && (obj.t === 'atk' || obj.t === 'sk') && PvP.started()) PvP.onLocalAttack(obj);
    return ok;
  };
  PvP.onLocalAttack = function (obj) {
    var p = P(), d = PvP.duel;
    if (!p || !d) return;
    if (obj.t === 'atk') {
      var w = C.W.equipped(p);
      var ranged = C.W.attackStyle(w) !== 'melee';
      origSend.call(M, { t: 'pvpHit', duelId: d.id, kind: 'atk', pow: obj.combo === 3 ? 1.3 : 1, range: ranged ? 380 : Math.round(130 * (w.range || 1)) });
    } else {
      var sk = D.SKILLS[obj.sid];
      if (!sk || !sk.pow) return;                     /* 버프·회복 스킬은 타격 없음 */
      var range = sk.range || sk.radius || sk.dist || 300;
      if (sk.type === 'meteor' || sk.type === 'projectile') range = Math.max(range, 420);
      origSend.call(M, { t: 'pvpHit', duelId: d.id, kind: 'sk', sid: obj.sid, pow: sk.pow, cd: sk.cd, range: Math.round(range) });
    }
  };

  /* ── 수신 ── */
  var origOnMessage = M.onMessage;
  M.onMessage = function (msg) {
    switch (msg && msg.t) {
      case 'pvpInvite': PvP.onInvite(msg); break;
      case 'pvpInviteSent': PvP.sent = msg; UI.toast('⚔️ ' + U.esc(msg.toName) + ' 님에게 결투를 신청했습니다.', 'gold'); break;
      case 'pvpDeclined': PvP.sent = null; UI.toast(U.esc(msg.byName) + ' 님이 결투를 거절했습니다.', 'dim'); break;
      case 'pvpStart': PvP.onStart(msg); break;
      case 'pvpHp': PvP.onHp(msg); break;
      case 'pvpEnd': PvP.onEnd(msg); break;
      case 'pvpRecord': PvP.onRecord(msg); break;
      case 'pvpReject': PvP.lastReject = msg; break;
      case 'authOk':
        if (msg.user) { var p = P(); if (p && msg.user.pvpWins != null) { p.pvpWins = Math.max(p.pvpWins || 0, msg.user.pvpWins); p.pvpLosses = Math.max(p.pvpLosses || 0, msg.user.pvpLosses || 0); } }
        break;
    }
    return origOnMessage.apply(M, arguments);
  };

  PvP.onInvite = function (msg) {
    PvP.invite = msg;
    var host = document.getElementById('hud') || document.getElementById('app');
    var el = document.getElementById('pvp-invite');
    if (!el) { el = document.createElement('div'); el.id = 'pvp-invite'; el.className = 'pvp-invite'; host.appendChild(el); }
    el.innerHTML = '<div class="pi-t">⚔️ 결투 신청</div><div class="pi-b"><b>' + U.esc(msg.fromName) + '</b> <span class="tiny">Lv.' + (msg.level || 1) + '</span> 님이 결투를 신청했습니다.</div>' +
      '<div class="pi-btns"><button class="btn btn-primary btn-sm" id="pvp-accept" onclick="C.PvP.accept()">수락</button><button class="btn btn-ghost btn-sm" id="pvp-decline" onclick="C.PvP.decline()">거절</button></div>';
    el.classList.add('on');
    C.Audio.play('boss');
    clearTimeout(PvP._invT);
    PvP._invT = setTimeout(function () { if (PvP.invite === msg) PvP.hideInvite(); }, 15000);
  };
  PvP.hideInvite = function () { var el = document.getElementById('pvp-invite'); if (el) el.classList.remove('on'); PvP.invite = null; };
  PvP.accept = function () { if (!PvP.invite) return; M.send({ t: 'pvpAccept', inviteId: PvP.invite.inviteId }); PvP.hideInvite(); };
  PvP.decline = function () { if (!PvP.invite) return; M.send({ t: 'pvpDecline', inviteId: PvP.invite.inviteId }); PvP.hideInvite(); };
  PvP.challenge = function (id) {
    if (!M.room || M.room.mode !== 'pvp') { UI.toast('결투장 방에서만 결투를 신청할 수 있습니다.', 'red'); return; }
    if (PvP.active()) { UI.toast('이미 결투 중입니다.', 'dim'); return; }
    M.send({ t: 'pvpChallenge', target: id });
  };
  PvP.surrender = function () {
    if (!PvP.active()) return;
    UI.confirm('항복', '결투를 포기할까요? 패배로 기록됩니다.', function () { M.send({ t: 'pvpEnd', duelId: PvP.duel.id }); }, true);
  };

  PvP.onStart = function (msg) {
    var mine = msg.a.id === M.id || msg.b.id === M.id;
    var opp = msg.a.id === M.id ? msg.b : msg.a;
    if (!mine) {
      UI.toast('⚔️ ' + U.esc(msg.a.name) + ' vs ' + U.esc(msg.b.name) + ' 결투 시작!', 'dim');
      PvP.watch = PvP.watch || {};
      PvP.watch[msg.id] = { a: msg.a, b: msg.b };
      return;
    }
    PvP.sent = null; PvP.result = null;
    PvP.duel = {
      id: msg.id, state: 'active', a: msg.a, b: msg.b,
      startLocal: Date.now() + (msg.countdown || 3000), endLocal: Date.now() + (msg.countdown || 3000) + (msg.duration || 90000)
    };
    var w = C.Game.world;
    if (w && w.player) {
      /* 결투 시작: 서로 마주 보는 위치로 */
      var rp = M.players[opp.id];
      if (rp) { var side = msg.a.id === M.id ? -1 : 1; w.player.x = U.clamp(rp.x + side * 260, 60, w.w - 60); w.player.y = rp.y; w.player.facing = -side; }
      if (w.player.cds) w.player.cds = {};
    }
    C.Audio.play('boss');
    PvP.renderHud();
  };
  PvP.onHp = function (msg) {
    var d = PvP.duel;
    var w = C.Game.world;
    var isMe = msg.target === M.id;
    if (d && msg.duelId === d.id) {
      var side = d.a.id === msg.target ? 'a' : 'b';
      d[side].hp = msg.hp; d[side].hpMax = msg.hpMax || d[side].hpMax;
    }
    if (!w) return;
    if (isMe && w.player) {
      var pl = w.player;
      if (msg.heal) { FX.text(pl.x, pl.y - 86, '결투 HP +' + U.fmt(msg.heal), '#7dffb0', { size: 14 }); }
      else {
        FX.text(pl.x + U.rand(-10, 10), pl.y - 70, (msg.crit ? '💥 ' : '') + U.fmt(msg.dmg), msg.crit ? '#ff5d6c' : '#ffb3b3', { size: msg.crit ? 22 : 17, life: 0.9 });
        pl.hitFlash = 0.14;
        var k = msg.knock || 30;
        pl.x = U.clamp(pl.x + (msg.kx || 1) * k, 40, w.w - 40);
        FX.shake(msg.crit ? 9 : 5, 0.22);
        FX.burst(pl.x, pl.y - 20, '#ff6b78', 10, { smin: 40, smax: 180 });
        C.Audio.play('hit');
      }
    } else {
      var rp = M.players[msg.target];
      if (rp) {
        if (msg.heal) FX.text(rp.x, rp.y - 96, '+' + U.fmt(msg.heal), '#7dffb0', { size: 13 });
        else {
          FX.text(rp.x + U.rand(-10, 10), rp.y - 80, (msg.crit ? '💥 ' : '') + U.fmt(msg.dmg), msg.crit ? '#ffd166' : '#ffffff', { size: msg.crit ? 22 : 16, life: 0.9 });
          rp.hitFlash = 0.14;
          rp.tx = U.clamp(rp.tx + (msg.kx || 1) * (msg.knock || 30), 40, w.w - 40);
          FX.burst(rp.x, rp.y - 20, '#ffd166', 8, { smin: 40, smax: 160 });
        }
      }
    }
    PvP.renderHud();
  };
  PvP.onEnd = function (msg) {
    var d = PvP.duel;
    if (!d || d.id !== msg.duelId) {
      if (PvP.watch && PvP.watch[msg.duelId]) { delete PvP.watch[msg.duelId]; UI.toast('🏆 ' + U.esc(msg.winnerName) + ' 승리!', 'dim'); }
      return;
    }
    d.state = 'ended';
    var win = msg.winner === M.id;
    var p = P();
    var reasonTxt = { ko: 'K.O.', timeout: '시간 종료 판정', surrender: '항복', forfeit: '상대 이탈', cancel: '취소' }[msg.reason] || '';
    PvP.result = { win: win, reason: msg.reason, reasonTxt: reasonTxt, winnerName: msg.winnerName, loserName: msg.loserName, at: Date.now() };
    if (p && win && C.V4) C.V4.addDia(p, 5, 'PvP 승리');
    C.Audio.play(win ? 'victory' : 'defeat');
    if (win) FX.flash('#ffd166', 0.25); else FX.flash('#ff5d6c', 0.2);
    PvP.showResult();
    PvP.renderHud();
    setTimeout(function () { if (PvP.duel === d) PvP.duel = null; PvP.renderHud(); }, 3800);
  };
  PvP.onRecord = function (msg) {
    var p = P();
    if (!p) return;
    p.pvpWins = msg.wins || 0; p.pvpLosses = msg.losses || 0;
    if (C.Titles) C.Titles.check(p);
    if (C.V4) C.V4.save(p);
  };
  PvP.showResult = function () {
    var r = PvP.result;
    if (!r) return;
    var host = document.getElementById('hud') || document.getElementById('app');
    var el = document.getElementById('pvp-result');
    if (!el) { el = document.createElement('div'); el.id = 'pvp-result'; host.appendChild(el); }
    var p = P();
    el.className = 'pvp-result on ' + (r.win ? 'win' : 'lose');
    el.innerHTML = '<div class="pr-big">' + (r.win ? '🏆 승리!' : '💫 패배') + '</div><div class="pr-sub">' + U.esc(r.reasonTxt) + ' · ' + U.esc(r.winnerName) + ' 승</div>' +
      '<div class="pr-rec">전적 ' + ((p && p.pvpWins) || 0) + '승 ' + ((p && p.pvpLosses) || 0) + '패</div>';
    clearTimeout(PvP._resT);
    PvP._resT = setTimeout(function () { el.classList.remove('on'); }, 3600);
  };

  /* ── HUD: 결투 HP 바 · 카운트다운 · 상대 목록(결투 신청) ── */
  PvP.renderHud = function () {
    var hud = document.getElementById('hud');
    if (!hud) return;
    var inArena = !!(M.room && M.room.mode === 'pvp' && C.Game.world && C.Game.world.pvp);
    var bar = document.getElementById('pvp-hud');
    if (!bar) { bar = document.createElement('div'); bar.id = 'pvp-hud'; bar.className = 'pvp-hud'; hud.appendChild(bar); }
    var d = PvP.duel;
    if (!inArena) { bar.classList.add('hidden'); bar.innerHTML = ''; bar._last = ''; return; }
    bar.classList.remove('hidden');
    var html = '';
    if (d) {
      var me = PvP.me(), op = PvP.opp();
      var now = Date.now();
      var cd = Math.ceil((d.startLocal - now) / 1000);
      var left = Math.max(0, Math.ceil((d.endLocal - now) / 1000));
      var hb = function (x, cls) {
        var pc = U.clamp(x.hp / x.hpMax * 100, 0, 100);
        return '<div class="pv-side ' + cls + '"><div class="pv-name">' + U.esc(x.name) + '</div><div class="pv-bar"><i style="width:' + pc + '%"></i></div><div class="pv-hp" id="pvp-hp-' + cls + '">' + U.fmt(Math.max(0, x.hp)) + ' / ' + U.fmt(x.hpMax) + '</div></div>';
      };
      html += '<div class="pv-duel">' + hb(me, 'me') + '<div class="pv-mid"><b>VS</b><span id="pvp-timer">' + (d.state === 'active' ? (cd > 0 ? '준비' : left + 's') : '종료') + '</span></div>' + hb(op, 'op') + '</div>';
      if (d.state === 'active' && cd > 0) html += '<div class="pv-count" id="pvp-count">' + cd + '</div>';
      if (d.state === 'active') html += '<button class="btn btn-ghost btn-sm pv-sur" id="pvp-surrender" onclick="C.PvP.surrender()">🏳️ 항복</button>';
    } else {
      var list = Object.keys(M.players).map(function (k) { return M.players[k]; });
      html += '<div class="pv-lobby"><div class="pv-title">⚔️ 시간의 결투장 <span class="tiny dim">상대를 골라 결투 신청</span></div>' +
        (list.length ? list.map(function (x) {
          var busy = !!x.duel;
          return '<div class="pv-row"><span>' + U.esc(x.name) + ' <span class="tiny dim">Lv.' + x.level + ' · ' + (x.pvpWins || 0) + '승</span></span>' +
            '<button class="btn btn-primary btn-sm pv-ch" data-pvp-target="' + U.esc(x.id) + '" ' + (busy ? 'disabled' : '') + ' onclick="C.PvP.challenge(\'' + U.esc(x.id) + '\')">' + (busy ? '결투 중' : '결투 신청') + '</button></div>';
        }).join('') : '<div class="tiny dim">상대를 기다리는 중… 방 코드 <b>' + U.esc(M.room.code) + '</b></div>') + '</div>';
    }
    if (bar._last !== html) { bar._last = html; bar.innerHTML = html; }
  };
  setInterval(function () { if (UI.screen === 'game' && M.room && M.room.mode === 'pvp') PvP.renderHud(); }, 250);

  /* roomInfo 수신 시 결투 중 표시 갱신 */
  var origOnMsg2 = M.onMessage;
  M.onMessage = function (msg) {
    var r = origOnMsg2.apply(M, arguments);
    if (msg && msg.t === 'roomInfo' && msg.room && msg.room.players) {
      msg.room.players.forEach(function (pi) { var rp = M.players[pi.id]; if (rp) { rp.duel = pi.duel || null; rp.pvpWins = pi.pvpWins || 0; } });
      PvP.renderHud();
    }
    return r;
  };

  /* 결투 상대 머리 위 결투 HP 바 */
  var origDraw = M.drawWorld;
  M.drawWorld = function (ctx, world, t) {
    var r = origDraw.apply(M, arguments);
    var d = PvP.duel;
    if (d && world && world.pvp) {
      var op = PvP.opp(), rp = op && M.players[op.id];
      if (rp) {
        var pc = U.clamp(op.hp / op.hpMax, 0, 1);
        ctx.save();
        ctx.fillStyle = 'rgba(10,4,14,.85)'; ctx.fillRect(rp.x - 40, rp.y - 108, 80, 8);
        ctx.fillStyle = pc > 0.5 ? '#ff6b78' : pc > 0.25 ? '#ffb347' : '#ff3d52'; ctx.fillRect(rp.x - 40, rp.y - 108, 80 * pc, 8);
        ctx.strokeStyle = '#ffd1d6'; ctx.lineWidth = 1; ctx.strokeRect(rp.x - 40, rp.y - 108, 80, 8);
        ctx.font = '900 11px "Pretendard",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd1d6';
        ctx.fillText('VS', rp.x, rp.y - 113);
        ctx.restore();
      }
    }
    return r;
  };

  /* 결투장 방 → 몬스터 없는 아레나 월드 */
  var origStartMulti = C.Game.startMultiWorld;
  C.Game.startMultiWorld = function (room) {
    if (!room || room.mode !== 'pvp') return origStartMulti.apply(C.Game, arguments);
    var p = this.player;
    if (!p) return;
    var world = this.makeWorld('hunt', PvP.ARENA, null);
    this.enterWorld(world);
    world.monsters = []; world.allies = [];
    world.pvp = true; world.multi = true; world.roomCode = room.code;
    UI.toast('⚔️ 시간의 결투장 — 코드 ' + room.code + ' · 상대를 골라 결투를 신청하세요', 'gold');
    if (C.Multi) C.Multi.attach(world);
    this.syncTouchUI();
    PvP.renderHud();
  };
  /* 결투장에서 나가면 결투 정리 */
  var origAfterLeave = M.afterLeave;
  M.afterLeave = function () {
    PvP.duel = null; PvP.invite = null; PvP.sent = null;
    var r = origAfterLeave.apply(M, arguments);
    PvP.renderHud();
    return r;
  };

  /* 멀티 방 만들기 폼에 결투장 추가 */
  var origLobbyBody = M.lobbyBody;
  M.lobbyBody = function () {
    var out = origLobbyBody.apply(M, arguments);
    if (out && out.body && out.body.indexOf('id="mp-mode"') >= 0) {
      var f = M._form || {};
      out.body = out.body.replace(/(<select class="input" id="mp-mode"[^>]*>[\s\S]*?)(<\/select>)/, function (m0, a, b) {
        return a + '<option value="pvp"' + (f.mode === 'pvp' ? ' selected' : '') + '>⚔️ 결투장 (PvP)</option>' + b;
      });
    }
    if (out && out.body && !M.room) {
      out.body = out.body.replace('<button class="btn btn-cyan btn-sm" onclick="C.Multi.quickJoin()">⚡ 빠른 입장</button>',
        '<button class="btn btn-cyan btn-sm" onclick="C.Multi.quickJoin()">⚡ 빠른 입장</button><button class="btn btn-danger btn-sm" id="mp-pvp-quick" onclick="C.PvP.quickArena()">⚔️ 결투장</button>');
    }
    return out;
  };
  var origDoCreate = M.doCreate;
  M.doCreate = function () {
    var f = this._form || {};
    if (f.mode === 'pvp') {
      var nameEl = document.getElementById('mp-name');
      return this.createRoom({ name: (nameEl && nameEl.value) || f.name || '결투장', mode: 'pvp', max: parseInt(f.max, 10) || 8 });
    }
    return origDoCreate.apply(this, arguments);
  };
  PvP.quickArena = function () {
    return M.ensureConnected().then(function (ok) {
      if (!ok) { UI.toast('서버에 연결할 수 없습니다. PvP는 온라인에서만 가능합니다.', 'red'); return false; }
      M.send({ t: 'quick', mode: 'pvp' });
      return true;
    });
  };
  PvP.createArena = function (name) {
    return M.createRoom({ mode: 'pvp', name: name || ((P() ? P().name : '') + '의 결투장'), max: 8 });
  };

  /* 로비 결투장 모달 (전적 · 랭킹 · 입장) */
  PvP.openArena = function () {
    var p = P(); if (!p) return;
    UI.open({ title: '시간의 결투장', icon: '⚔️', sub: '실시간 1:1 PvP · 서버 판정', wide: true, build: function () { return PvP.arenaBody(); } });
    if (C.Net && C.Net.online) C.Net.api('/api/pvp/rank', null, 'GET').then(function (r) { if (r && r.ok && r.data) { PvP.rank = r.data.rank || []; if (UI.modalOpen) UI.refresh(); } });
  };
  PvP.arenaBody = function () {
    var p = P(), online = C.Net && C.Net.online;
    var total = (p.pvpWins || 0) + (p.pvpLosses || 0);
    var html = '<div class="result-grid"><div class="result-cell"><div class="rc-k">승</div><div class="rc-v" style="color:#7dffb0">' + (p.pvpWins || 0) + '</div></div>' +
      '<div class="result-cell"><div class="rc-k">패</div><div class="rc-v" style="color:#ff9aa3">' + (p.pvpLosses || 0) + '</div></div>' +
      '<div class="result-cell"><div class="rc-k">승률</div><div class="rc-v">' + (total ? Math.round((p.pvpWins || 0) / total * 100) : 0) + '%</div></div></div>' +
      '<p class="tiny dim" style="line-height:1.7;margin:10px 0">결투장 방에 입장한 뒤 상대를 골라 <b>결투 신청</b> → 상대가 수락하면 3초 후 시작. 결투 HP·쿨다운·사거리·승패는 서버가 판정합니다. 제한 시간 90초(초과 시 남은 HP 비율 판정) · 승리 시 💠 다이아 +5 · 결투 중 HP 포션(Q)은 서버 쿨다운 8초.</p>';
    if (PvP.rank.length) {
      html += '<div class="card-h"><span class="ico">🏆</span> 랭킹 <span class="line"></span></div><div class="pvp-rank">' + PvP.rank.map(function (x, i) {
        return '<div class="pr-row"><b>' + (i + 1) + '</b><span>' + U.esc(x.nickname) + '</span><span class="tiny dim">' + x.wins + '승 ' + x.losses + '패</span></div>';
      }).join('') + '</div>';
    }
    if (!online) html += '<div class="mp-offline"><b>오프라인</b><p>PvP는 서버 연결 시에만 이용할 수 있습니다.</p></div>';
    return {
      body: html,
      footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' +
        '<button class="btn btn-ghost" ' + (online ? '' : 'disabled') + ' onclick="C.PvP.createArena()">결투장 방 만들기</button>' +
        '<button class="btn btn-danger" id="pvp-enter" ' + (online ? '' : 'disabled') + ' onclick="C.PvP.quickArena()">⚔️ 결투장 입장</button>'
    };
  };
})();
