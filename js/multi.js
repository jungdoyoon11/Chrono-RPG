/* multi.js — 실시간 멀티플레이 (방 · 위치/공격/스킬 · 보스 협동 · 채팅/이모지)
   ------------------------------------------------------------
   · 서버 WebSocket(/ws)과 통신하고, 원격 파티원을 같은 맵에 보간 렌더링합니다.
   · 보스 HP는 서버 권위(shared), 일반 몬스터는 타격 이벤트를 방에 공유합니다.
   · Offline 모드에서는 모든 함수가 조용히 비활성화됩니다.
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, FX = C.FX;
  var CFG = window.CHRONO_CONFIG || { WS_PATH: '/ws' };
  var EMPTY = {};

  var M = (C.Multi = {
    ws: null, id: null, state: 'offline',    // offline | connecting | idle | room
    room: null, players: {}, rooms: [],
    chat: [], log: [], latency: 0,
    lastBoss: null, _posT: 0, _pingT: 0, _hudT: 0,
    _patched: false, _leaving: false, _connecting: null, _rejoining: false,
    _uiTimer: null, view: 'list', codeInput: '',
    _form: { name: '', mode: 'hunt', zoneId: '', bossId: '', max: '8' },
    initForm: function () {
      var p = C.Game && C.Game.player;
      if (!this._form.name) this._form.name = (p ? p.name : '내') + '의 방';
      if (!this._form.zoneId) this._form.zoneId = D.ZONES[0].id;
      if (!this._form.bossId) {
        var b = D.BOSSES.filter(function (x) { return x.kind === 'dungeon'; })[0];
        this._form.bossId = b ? b.id : 'slimeking';
      }
      return this._form;
    },
    setForm: function (k, v) { this._form[k] = v; if (C.UI.modalOpen) C.UI.refresh(); },
    openCreate: function () { this.initForm(); this.view = 'create'; C.UI.refresh(); },

    /* ══════════ 연결 ══════════ */
    wsUrl: function () {
      var base = (C.Net && C.Net.base) || '';
      if (!base) return '';
      var u = base.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:').replace(/\/+$/, '');
      return u + (CFG.WS_PATH || '/ws');
    },

    ensureConnected: function () {
      var self = this;
      if (this.ws && this.ws.readyState === 1 && this.id) return Promise.resolve(true);
      if (this._connecting) return this._connecting;
      var url = this.wsUrl();
      if (!url) { this.state = 'offline'; return Promise.resolve(false); }
      this.state = 'connecting';
      this._connecting = new Promise(function (resolve) {
        var settled = false;
        var finish = function (v) { if (settled) return; settled = true; clearTimeout(timer); resolve(v); };
        var ws;
        try { ws = new WebSocket(url); } catch (e) { M.state = 'offline'; finish(false); return; }
        var timer = setTimeout(function () { finish(false); }, 9000);
        M.ws = ws;
        ws.onopen = function () {
          M.send(M.authPayload());
        };
        ws.onmessage = function (ev) {
          var msg;
          try { msg = JSON.parse(ev.data); } catch (e) { return; }
          if (msg.t === 'hello') { M.id = M.id || msg.id; return; }
          if (msg.t === 'authOk') {
            M.id = msg.id;
            if (!M.room) M.state = 'idle';
            finish(true);
            return;
          }
          M.onMessage(msg);
        };
        ws.onerror = function () { finish(false); };
        ws.onclose = function () {
          M.state = 'offline';
          finish(false);
          if (M.room && !M._leaving) {
            M.note('연결이 끊어졌습니다. 재접속을 시도합니다...');
            var code = M.room.code;
            setTimeout(function () {
              if (!M.room) return;
              M.ensureConnected().then(function (ok) {
                if (ok && M.room) M.send({ t: 'join', code: code });
                else if (!ok) { M.room = null; M.players = {}; M.state = 'idle'; if (C.UI) C.UI.toast('서버 연결이 끊어졌습니다. 오프라인으로 전환합니다.', 'red'); }
              });
            }, 1800);
          }
        };
      }).then(function (ok) {
        M._connecting = null;
        if (!ok) M.state = 'offline';
        return ok;
      });
      return this._connecting;
    },

    disconnect: function () {
      this._leaving = true;
      try { if (this.ws) this.ws.close(); } catch (e) { }
      this.ws = null; this.room = null; this.players = {}; this.state = 'offline'; this.id = null;
      this._leaving = false;
    },

    authPayload: function () {
      var p = C.Game && C.Game.player;
      var ws = p ? C.W.equippedState(p) : { lv: 0, tr: 0 };
      return {
        t: 'auth',
        token: (C.Net && C.Net.token) || '',
        name: p ? p.name : '플레이어',
        level: p ? p.level : 1,
        jobId: p ? p.jobId : 'apprentice',
        weapon: p ? p.weapon : 'wooden_club',
        weaponLv: ws.lv || 0,
        weaponTr: ws.tr || 0,
        app: (p && C.Look) ? C.Look.netApp(p) : null,
        title: (p && C.Titles) ? C.Titles.info(p) : null,
        titles: (p && C.Titles) ? C.Titles.infoList(p) : null
      };
    },

    sendProfile: function () {
      if (!this.id) return;
      var p = C.Game && C.Game.player;
      if (!p) return;
      var ws = C.W.equippedState(p);
      this.send({
        t: 'profile', name: p.name, level: p.level, jobId: p.jobId, weapon: p.weapon, weaponLv: ws.lv, weaponTr: ws.tr,
        app: C.Look ? C.Look.netApp(p) : null, title: C.Titles ? C.Titles.info(p) : null,
        titles: C.Titles ? C.Titles.infoList(p) : null
      });
    },

    send: function (obj) {
      if (!this.ws || this.ws.readyState !== 1) return false;
      try { this.ws.send(JSON.stringify(obj)); return true; } catch (e) { return false; }
    },

    note: function (text) { this.log.push({ at: Date.now(), text: text }); if (this.log.length > 200) this.log.shift(); },

    /* ══════════ 수신 ══════════ */
    onMessage: function (msg) {
      switch (msg.t) {
        case 'rooms': this.rooms = msg.rooms || []; if (this._uiOpen) this.refreshUi(); break;
        case 'joined': this.onJoined(msg); break;
        case 'roomInfo': if (this.room) { this.room.playersInfo = msg.room.players; } break;
        case 'player': this.upsertPlayer(msg.player); break;
        case 'left': delete this.players[msg.id]; this.note((msg.name || '플레이어') + ' 퇴장'); this.renderHud(); break;
        case 'snap': this.onSnap(msg); break;
        case 'atk': this.onAtk(msg); break;
        case 'sk': this.onSk(msg); break;
        case 'boss': this.onBoss(msg); break;
        case 'bossReset': this.onBossReset(msg); break;
        case 'mob': this.onMob(msg); break;
        case 'chat': this.onChat(msg); break;
        case 'em': this.onEmoji(msg); break;
        case 'say': this.onChat({ sys: true, text: msg.text }); break;
        case 'host': this.room && (this.room.host = msg.id); this.renderHud(); break;
        case 'leftRoom': this.afterLeave(); break;
        case 'err': if (C.UI) C.UI.toast(msg.msg || '서버 오류', 'red'); this.refreshUi(); break;
        case 'pong': this.latency = Math.max(0, Date.now() - (msg.ts || 0)); break;
        case 'announce': if (C.Social) C.Social.onAnnounce(msg); break;
        case 'gift': if (C.Social) C.Social.onGiftPush(msg); break;
        case 'kicked': if (C.Social) C.Social.onKicked(msg); break;
      }
      this.note(msg.t);
    },

    upsertPlayer: function (p) {
      if (!p || p.id === this.id) return;
      var cur = this.players[p.id];
      if (!cur) {
        this.players[p.id] = {
          id: p.id, name: p.name, jobId: p.jobId, level: p.level,
          weapon: p.weapon, weaponLv: p.weaponLv, weaponTr: p.weaponTr,
          x: p.x, y: p.y, tx: p.x, ty: p.y, px: p.x, py: p.y,
          dir: p.dir || 1, hp: p.hp, hpMax: p.hpMax, mp: p.mp, mpMax: p.mpMax,
          anim: p.anim || 'idle', dead: !!p.dead, walk: 0, t: Math.random() * 6,
          swing: 0, bubble: null, emo: null, hitFlash: 0,
          app: p.app || null, title: p.title || null, titles: p.titles || (p.title ? [p.title] : null),
          pvpWins: p.pvpWins || 0, pvpLosses: p.pvpLosses || 0
        };
        this.note((p.name || '플레이어') + ' 입장');
      } else {
        cur.name = p.name || cur.name;
        cur.jobId = p.jobId || cur.jobId;
        cur.level = p.level || cur.level;
        cur.hpMax = p.hpMax || cur.hpMax;
        cur.hp = p.hp != null ? p.hp : cur.hp;
        if (p.weapon) cur.weapon = p.weapon;
        if (p.weaponLv != null) cur.weaponLv = p.weaponLv;
        if (p.weaponTr != null) cur.weaponTr = p.weaponTr;
        if (p.app !== undefined) cur.app = p.app || null;
        if (p.title !== undefined) cur.title = p.title || null;
        if (p.titles !== undefined || p.title !== undefined) cur.titles = p.titles || (p.title ? [p.title] : null);
        if (p.pvpWins != null) cur.pvpWins = p.pvpWins;
        if (p.pvpLosses != null) cur.pvpLosses = p.pvpLosses;
      }
      this.renderHud();
    },

    onJoined: function (msg) {
      var self = this;
      this.room = {
        code: msg.code, name: msg.name, mode: msg.mode,
        zoneId: msg.zoneId, zoneName: msg.zoneName,
        bossId: msg.bossId, bossName: msg.bossName,
        max: msg.max, host: msg.host, hostName: msg.hostName,
        boss: msg.boss || null, mobs: msg.mobs || {}, playersInfo: msg.players || []
      };
      this.state = 'room';
      this.players = {};
      (msg.players || []).forEach(function (p) { if (p.id !== self.id) self.upsertPlayer(p); });
      this.lastBoss = this.room.boss;
      if (C.UI) { C.UI.close(); C.UI.toast('방 입장 — 코드 ' + this.room.code + ' · ' + (this.room.zoneName || this.room.bossName || ''), 'green'); }
      this.note('joined ' + this.room.code);
      C.Game.startMultiWorld(this.room);
      this.renderHud();
    },

    onSnap: function (msg) {
      var ps = msg.ps || [];
      var now = msg.ts || Date.now();
      for (var i = 0; i < ps.length; i++) {
        var a = ps[i];
        var id = a[0];
        if (id === this.id) continue;
        var p = this.players[id];
        if (!p) {
          /* 스냅샷만 먼저 도착한 경우 */
          this.players[id] = {
            id: id, name: '플레이어', jobId: 'apprentice', level: 1, weapon: 'wooden_club',
            weaponLv: 0, weaponTr: 0, x: a[1], y: a[2], tx: a[1], ty: a[2], px: a[1], py: a[2],
            dir: a[3] >= 0 ? 1 : -1, hp: a[4], hpMax: a[5] || 1, mp: 0, mpMax: 1,
            anim: a[6] || 'idle', dead: !!a[7], walk: 0, t: 0, swing: 0, bubble: null, emo: null, hitFlash: 0
          };
          continue;
        }
        var d = Math.hypot(a[1] - p.x, a[2] - p.y);
        p.px = p.x; p.py = p.y;
        p.tx = a[1]; p.ty = a[2];
        p.t += 1 / 20;
        p.walk = Math.min(1.4, d / 12);
        p.dir = a[3] >= 0 ? 1 : -1;
        p.hp = a[4]; p.hpMax = a[5] || p.hpMax;
        p.anim = a[6] || p.anim;
        p.dead = !!a[7];
        p.lastSnap = now;
      }
    },

    onAtk: function (msg) {
      var p = this.players[msg.id];
      if (!p) return;
      p.swing = 0.24; p.dir = msg.dir >= 0 ? 1 : -1;
      if (msg.x != null) { p.x = msg.x; p.y = msg.y; p.tx = msg.x; p.ty = msg.y; }
      var ang = msg.dir >= 0 ? 0 : Math.PI;
      var ws = { color: '#ffd166' };
      FX.slash(p.x, p.y - 10, ang, 96, 2.0, '#cfe6ff', { width: 9, shake: 0, parts: 5 });
      this.note('atk ' + p.name);
    },

    onSk: function (msg) {
      var p = this.players[msg.id];
      var x = p ? p.x : msg.x, y = p ? p.y : msg.y;
      var ang = Math.atan2(msg.dy || 0, msg.dx || 1);
      FX.burst(x, y - 10, '#8fe8ff', 14, { smin: 40, smax: 220, lmin: 0.2, lmax: 0.6 });
      FX.ring(x, y - 10, 6, 90, '#a77bff', { life: 0.3, width: 3 });
      FX.text(x, y - 62, (msg.icon || '✨') + ' ' + (msg.name || ''), '#c3aaff', { size: 13, life: 0.9 });
      this.note('sk ' + (msg.sid || ''));
    },

    onBoss: function (msg) {
      this.lastBoss = { id: msg.id, hp: msg.hp, maxHp: msg.maxHp, dead: !!msg.dead };
      var w = C.Game && C.Game.world;
      if (!w || !w.multiBoss || !w.boss) return;
      var b = w.boss;
      if (msg.maxHp && b.maxHp !== msg.maxHp) { b.maxHp = msg.maxHp; w.bossMaxHp = msg.maxHp; }
      if (msg.hp < b.hp) b.hp = msg.hp;
      if (msg.by && msg.by !== this.id) {
        var rp = this.players[msg.by];
        if (rp && msg.dmg) FX.text(rp.x + U.rand(-18, 18), rp.y - 74, U.fmt(msg.dmg), '#ffd166', { size: 14 });
        b.hitFlash = 0.06;
      }
      if (msg.dead && !b.dead) { b.hp = 0; this.note('boss dead'); C.Boss.kill(w, b); }
      else this.note('boss hp ' + Math.round(msg.hp));
    },

    onBossReset: function (msg) {
      var w = C.Game && C.Game.world;
      if (w && w.boss) { w.boss.hp = msg.hp; w.boss.maxHp = msg.maxHp; w.boss.dead = false; w.bossDead = false; }
      this.lastBoss = { id: this.room && this.room.bossId, hp: msg.hp, maxHp: msg.maxHp, dead: false };
    },

    onMob: function (msg) {
      var w = C.Game && C.Game.world;
      if (!w || !w.multi) return;
      var best = null, bestD = 1e9;
      for (var i = 0; i < w.monsters.length; i++) {
        var m = w.monsters[i];
        if (m.dead || m.id !== msg.type) continue;
        var d = Math.hypot(m.x - msg.x, m.y - msg.y);
        if (d < bestD) { bestD = d; best = m; }
      }
      if (!best || bestD > 460) return;
      if (msg.dmg) FX.text(best.x + U.rand(-12, 12), best.y - best.def.size * 1.5, U.fmt(msg.dmg), '#cfe6ff', { size: 12 });
      best.hitFlash = 0.06;
      if (msg.dead) {
        best.hp = 0;
        if (!best.dead) {
          best.dead = true;
          FX.burst(best.x, best.y - 10, best.def.color, 12, { smin: 40, smax: 200, lmin: 0.2, lmax: 0.6 });
        }
      } else if (msg.hp < best.hp) best.hp = msg.hp;
    },

    onChat: function (msg) {
      if (msg.sys) {
        this.chat.push({ sys: true, text: msg.text });
      } else {
        this.chat.push({ id: msg.id, name: msg.name || (this.players[msg.id] ? this.players[msg.id].name : '?'), text: msg.text });
        var p = this.players[msg.id];
        if (p) p.bubble = { text: msg.text, t: 4.5 };
      }
      if (this.chat.length > 60) this.chat.shift();
      this.renderChat();
      this.note('chat');
    },

    onEmoji: function (msg) {
      var p = this.players[msg.id];
      if (p) p.emo = { e: msg.emoji, t: 2.6 };
      this.chat.push({ id: msg.id, name: msg.name, text: msg.emoji, emoji: true });
      if (this.chat.length > 60) this.chat.shift();
      this.renderChat();
      this.note('em');
    },

    /* ══════════ 방 조작 ══════════ */
    createRoom: function (opts) {
      var self = this;
      opts = opts || {};
      return this.ensureConnected().then(function (ok) {
        if (!ok) { C.UI.toast('서버에 연결할 수 없습니다. 오프라인 모드입니다.', 'red'); return false; }
        var bdef = opts.mode === 'boss' ? D.BMAP[opts.bossId] : null;
        self.send({
          t: 'create', mode: opts.mode || 'hunt',
          name: (opts.name || '').slice(0, 24),
          zoneId: opts.zoneId, zoneName: (function () { var z = D.ZONES.find(function (x) { return x.id === opts.zoneId; }); return z ? z.name : ''; })(),
          bossId: opts.bossId, bossName: bdef ? bdef.name : '',
          bossMaxHp: bdef ? bdef.hp : 0,
          max: opts.max || 8
        });
        return true;
      });
    },

    joinRoom: function (code) {
      var self = this;
      return this.ensureConnected().then(function (ok) {
        if (!ok) { C.UI.toast('서버에 연결할 수 없습니다.', 'red'); return false; }
        self.send({ t: 'join', code: String(code || '').toUpperCase().trim() });
        return true;
      });
    },

    quickJoin: function () {
      var self = this;
      return this.ensureConnected().then(function (ok) {
        if (!ok) { C.UI.toast('서버에 연결할 수 없습니다.', 'red'); return false; }
        var z = D.ZONES[0];
        self.send({ t: 'quick', zoneId: z.id, zoneName: z.name });
        return true;
      });
    },

    leaveRoom: function (opts) {
      opts = opts || {};
      if (!this.room) return;
      var wasWorld = !!(C.Game && C.Game.world && C.Game.world.multi);
      this.send({ t: 'leave' });
      this._leaving = !!opts.fromWorld;
      this.afterLeave();
      this._leaving = false;
      if (wasWorld && !opts.fromWorld) C.Game.toLobby();
    },

    afterLeave: function () {
      this.room = null; this.players = {}; this.chat = [];
      if (this.state !== 'offline') this.state = 'idle';
      this.renderHud();
      var cl = document.getElementById('multi-chatlog');
      if (cl) cl.innerHTML = '';
    },

    /* ══════════ 게임 월드 연동 ══════════ */
    attach: function (world) {
      world.multi = true;
      this.patchCombat();
      this._posT = 0;
      if (this.lastBoss && world.boss) {
        world.boss.hp = this.lastBoss.hp;
        world.boss.maxHp = this.lastBoss.maxHp;
        if (this.lastBoss.dead) world.boss.dead = true;
      }
      /* 원격 파티원 초기 위치를 맵 중앙 근처로 */
      var self = this;
      Object.keys(this.players).forEach(function (k) {
        var p = self.players[k];
        if (!p.tx) { p.tx = world.w / 2; p.ty = world.h / 2; p.x = p.tx; p.y = p.ty; }
      });
      this.renderHud();
      this.note('attach ' + (this.room ? this.room.code : ''));
    },

    tickWorld: function (dt, world, pl) {
      if (!world || !world.multi) return;
      /* 위치 전송 15Hz */
      this._posT += dt;
      if (this._posT >= 0.066) {
        this._posT = 0;
        this.send({
          t: 'pos', x: Math.round(pl.x), y: Math.round(pl.y), dir: pl.facing >= 0 ? 1 : -1,
          hp: Math.round(pl.hp), hpMax: Math.round(pl.stats.hpMax),
          mp: Math.round(pl.mp), mpMax: Math.round(pl.stats.mpMax),
          anim: pl.dead ? 'dead' : (pl.swing > 0 ? 'atk' : (Math.hypot(pl.vx, pl.vy) > 12 ? 'run' : 'idle')),
          dead: !!pl.dead
        });
      }
      /* 핑 · 보스 상태 재확인 */
      this._pingT += dt;
      if (this._pingT > 2) {
        this._pingT = 0;
        this.send({ t: 'ping', ts: Date.now() });
      }
      /* 보간 + 말풍선 타이머 */
      var ps = this.players;
      for (var k in ps) {
        var p = ps[k];
        var lerp = Math.min(1, dt * 11);
        p.x += (p.tx - p.x) * lerp;
        p.y += (p.ty - p.y) * lerp;
        if (p.swing > 0) p.swing = Math.max(0, p.swing - dt);
        if (p.bubble) { p.bubble.t -= dt; if (p.bubble.t <= 0) p.bubble = null; }
        if (p.emo) { p.emo.t -= dt; if (p.emo.t <= 0) p.emo = null; }
        if (p.hitFlash > 0) p.hitFlash -= dt;
      }
      this._hudT += dt;
      if (this._hudT > 0.5) { this._hudT = 0; this.renderHud(); }
    },

    /* 원격 파티원 렌더 (월드 좌표계 안에서 호출) */
    drawWorld: function (ctx, world, t) {
      var ps = this.players;
      var list = [];
      for (var k in ps) list.push(ps[k]);
      if (!list.length) return;
      list.sort(function (a, b) { return a.y - b.y; });
      for (var i = 0; i < list.length; i++) {
        var p = list[i];
        /* 그림자 */
        ctx.save();
        ctx.globalAlpha = 0.32;
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        if (p.dead) {
          ctx.save(); ctx.globalAlpha = 0.45; ctx.translate(p.x, p.y); ctx.rotate(1.4);
          ctx.restore();
        }
        var wdef = D.WMAP[p.weapon] || D.WMAP.wooden_club;
        var ang = p.swing > 0 ? U.lerp(-1.9, 1.35, U.ease.outCubic(Math.min(1, 1 - p.swing / 0.24))) : (-0.2 + Math.sin((p.t || 0) * 2.4) * 0.05);
        if (p.hitFlash > 0) { ctx.save(); ctx.globalAlpha = 0.75; }
        C.Art.drawHero(ctx, p.x, p.y, p.dir, ang, wdef, p.weaponLv || 0, p.weaponTr || 0, {
          t: p.t || (t || 0), walk: p.dead ? 0 : (p.walk || 0), scale: 1.95,
          jobId: p.jobId, swing: p.swing > 0, app: p.app || null
        });
        if (p.hitFlash > 0) ctx.restore();

        /* 이름 + HP 바 (+ 장착 칭호 배지) */
        var label = p.name + ' Lv.' + p.level;
        var tl = p.titles || (p.title ? [p.title] : null);
        var badgeH = (tl && tl.length && C.Titles && C.Titles.drawBadges) ? C.Titles.drawBadges(ctx, p.x, p.y - 86, tl, t || 0) : 0;
        ctx.save();
        ctx.font = '700 11px "Pretendard",system-ui,sans-serif';
        ctx.textAlign = 'center';
        var wName = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(4,8,16,.66)';
        ctx.beginPath();
        var bx = p.x - wName / 2 - 6, by = p.y - 76;
        ctx.roundRect ? ctx.roundRect(bx, by, wName + 12, 16, 5) : ctx.rect(bx, by, wName + 12, 16);
        ctx.fill();
        ctx.fillStyle = '#cfe6ff';
        ctx.fillText(label, p.x, p.y - 64);
        var hpP = U.clamp((p.hp || 0) / (p.hpMax || 1), 0, 1);
        ctx.fillStyle = 'rgba(4,8,16,.75)';
        ctx.fillRect(p.x - 26, p.y - 58, 52, 4);
        ctx.fillStyle = hpP > 0.5 ? '#7dffb0' : hpP > 0.25 ? '#ffd166' : '#ff6b78';
        ctx.fillRect(p.x - 26, p.y - 58, 52 * hpP, 4);
        ctx.restore();

        /* 말풍선 */
        if (p.bubble) this.drawBubble(ctx, p.x, p.y - 92 - badgeH, p.bubble.text, '#eaf2ff', 'rgba(10,18,32,.92)', p.bubble.t);
        /* 이모지 */
        if (p.emo) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, p.emo.t * 1.6);
          ctx.font = '900 26px system-ui,sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(p.emo.e, p.x + 16, p.y - 108 - (2.6 - p.emo.t) * 10);
          ctx.restore();
        }
      }
    },

    drawBubble: function (ctx, x, y, text, color, bg, life) {
      if (!text) return;
      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.max(0, life) * 1.5);
      ctx.font = '700 12px "Pretendard",system-ui,sans-serif';
      var tw = Math.min(190, ctx.measureText(text).width);
      var w = tw + 20, h = 26;
      ctx.fillStyle = bg;
      ctx.strokeStyle = 'rgba(140,180,255,.45)';
      ctx.lineWidth = 1.2;
      var bx = x - w / 2, by = y - h;
      if (ctx.roundRect) {
        ctx.beginPath(); ctx.roundRect(bx, by, w, h, 9); ctx.fill(); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.rect(bx, by, w, h); ctx.fill(); ctx.stroke();
      }
      /* 꼬리 */
      ctx.beginPath();
      ctx.moveTo(x - 5, by + h); ctx.lineTo(x + 5, by + h); ctx.lineTo(x, by + h + 7); ctx.closePath();
      ctx.fillStyle = bg; ctx.fill();
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      var shown = text;
      while (shown.length > 3 && ctx.measureText(shown).width > 186) shown = shown.slice(0, -2) + '…';
      ctx.fillText(shown, x, by + 17);
      ctx.restore();
    },

    patchCombat: function () {
      if (this._patched) return;
      this._patched = true;
      /* 내 공격/스킬을 방에 브로드캐스트 */
      var pa = C.Player.attack;
      C.Player.attack = function (world, pl) {
        var r = pa.call(C.Player, world, pl);
        if (world && world.multi && pl.swing > 0 && !pl.dead) {
          var ax = C.Game.input.aimActive ? C.Game.input.aimX : (pl.facing >= 0 ? 1 : -1);
          var ay = C.Game.input.aimActive ? C.Game.input.aimY : 0;
          var l = Math.hypot(ax, ay) || 1;
          M.send({ t: 'atk', dir: ax / l >= 0 ? 1 : -1, combo: pl.combo, x: Math.round(pl.x), y: Math.round(pl.y), dx: ax / l, dy: ay / l });
        }
        return r;
      };
      var pc = C.Player.cast;
      C.Player.cast = function (world, pl, slot) {
        var skills = C.Jobs.skills(pl.data);
        var id = skills[slot];
        var key = slot + ':' + id;
        var before = id ? (pl.cds[key] || 0) : 0;
        var r = pc.call(C.Player, world, pl, slot);
        if (world && world.multi && id && (pl.cds[key] || 0) > before) {
          var sk = D.SKILLS[id] || {};
          var dx = C.Game.input.aimActive ? C.Game.input.aimX : (pl.facing >= 0 ? 1 : -1);
          var dy = C.Game.input.aimActive ? C.Game.input.aimY : 0;
          var l = Math.hypot(dx, dy) || 1;
          M.send({ t: 'sk', sid: id, icon: sk.icon || '✨', name: sk.name || '', x: Math.round(pl.x), y: Math.round(pl.y), dx: dx / l, dy: dy / l });
        }
        return r;
      };
      var hm = C.Combat.hitMonster;
      C.Combat.hitMonster = function (world, m, dmg, opts) {
        var dealt = hm.call(C.Combat, world, m, dmg, opts);
        if (world && world.multi && dealt > 0 && !m._netSent) {
          m._netSent = true;
          setTimeout(function () { m._netSent = false; }, 60);
          M.send({
            t: 'mobHit', key: (m.id + '#' + Math.round(m.x)), type: m.id,
            hp: Math.max(0, Math.round(m.hp)), maxHp: Math.round(m.maxHp),
            dmg: Math.round(dealt), x: Math.round(m.x), y: Math.round(m.y)
          });
        }
        return dealt;
      };
      var hb = C.Combat.hitBoss;
      C.Combat.hitBoss = function (world, b, dmg, opts) {
        var dealt = hb.call(C.Combat, world, b, dmg, opts);
        if (world && world.multi && world.multiBoss && dealt > 0) {
          M.send({ t: 'bossHit', dmg: Math.round(dealt * 10) / 10 });
        }
        return dealt;
      };
    },

    /* ══════════ HUD / 채팅 ══════════ */
    renderHud: function () {
      var host = document.getElementById('multi-hud');
      var inRoom = !!this.room;
      var bar = document.getElementById('multibar');
      if (bar) bar.classList.toggle('hidden', !inRoom);
      var clog = document.getElementById('multi-chatlog');
      if (clog) clog.classList.toggle('hidden', !inRoom);
      if (!inRoom) { var cb = document.getElementById('chatbar'); if (cb) cb.classList.add('hidden'); }
      if (!host) return;
      host.classList.toggle('hidden', !inRoom);
      if (!inRoom) return;
      var r = this.room;
      var list = [];
      var p = C.Game && C.Game.player;
      if (p) list.push({ name: p.name, level: p.level, hp: (C.Game.world && C.Game.world.player ? C.Game.world.player.hp : p.hp), hpMax: (C.Game.world && C.Game.world.player ? C.Game.world.player.stats.hpMax : p.hp), me: true, jobId: p.jobId });
      for (var k in this.players) list.push(this.players[k]);
      var html = '<div class="mp-head"><span class="mp-code" title="방 코드">' + U.esc(r.code) + '</span>' +
        '<span class="mp-mode">' + (r.mode === 'boss' ? '🐉 ' + U.esc(r.bossName || '보스') : '🗺️ ' + U.esc(r.zoneName || '사냥터')) + '</span>' +
        '<span class="mp-count">' + list.length + '/' + r.max + '</span></div>' +
        (r.mode === 'boss' && r.boss ? '<div class="mp-boss">보스 HP ' + U.fmt(Math.max(0, this.lastBoss ? this.lastBoss.hp : r.boss.hp)) + ' / ' + U.fmt(r.boss.maxHp) + '</div>' : '') +
        '<div class="mp-list">' + list.map(function (x) {
          var job = D.JOBS[x.jobId] || D.JOBS.apprentice;
          var hpP = U.clamp((x.hp || 0) / (x.hpMax || 1) * 100, 0, 100);
          return '<div class="mp-row' + (x.me ? ' me' : '') + '"><span class="mp-ico">' + job.icon + '</span>' +
            '<span class="mp-name">' + U.esc(x.name) + '</span>' +
            '<span class="mp-lv">Lv.' + x.level + '</span>' +
            '<span class="mp-hpbar"><i style="width:' + hpP + '%"></i></span></div>';
        }).join('') + '</div>';
      host.innerHTML = html;
    },

    renderChat: function () {
      var host = document.getElementById('multi-chatlog');
      if (!host) return;
      host.innerHTML = this.chat.slice(-7).map(function (m) {
        if (m.sys) return '<div class="cl-sys">' + U.esc(m.text) + '</div>';
        return '<div class="cl-row"><b>' + U.esc(m.name) + '</b> ' + U.esc(m.text) + '</div>';
      }).join('');
      host.scrollTop = host.scrollHeight;
    },

    openChat: function () {
      var bar = document.getElementById('chatbar');
      if (!bar) return;
      bar.classList.remove('hidden');
      var inp = document.getElementById('chat-input');
      if (inp) { inp.value = ''; inp.focus(); }
    },
    closeChat: function () {
      var bar = document.getElementById('chatbar');
      if (bar) bar.classList.add('hidden');
      var inp = document.getElementById('chat-input');
      if (inp) inp.blur();
    },
    sendChatInput: function () {
      var inp = document.getElementById('chat-input');
      if (!inp) return;
      var text = (inp.value || '').trim();
      if (text) this.send({ t: 'chat', text: text });
      inp.value = '';
      this.closeChat();
    },
    toggleEmoji: function () {
      var bar = document.getElementById('emojibar');
      if (!bar) return;
      bar.classList.toggle('hidden');
    },
    sendEmoji: function (e) {
      this.send({ t: 'emoji', emoji: e });
      var bar = document.getElementById('emojibar');
      if (bar) bar.classList.add('hidden');
    },

    /* ══════════ 방 UI (모달) ══════════ */
    openLobby: function () {
      var self = this;
      this.view = 'list';
      if (!this.room) this.ensureConnected();
      this._uiOpen = true;
      C.UI.open({
        title: '멀티 플레이', sub: '실시간 방 · 최대 8인', wide: true,
        build: function () { return self.lobbyBody(); }
      });
      if (C.UI.afterClose === null) C.UI.afterClose = function () { self._uiOpen = false; self.stopUiTimer(); };
      this.startUiTimer();
    },

    startUiTimer: function () {
      var self = this;
      this.stopUiTimer();
      this._uiTimer = setInterval(function () {
        if (!C.UI.modalOpen) { self.stopUiTimer(); self._uiOpen = false; return; }
        if (self.view === 'list') { self.send({ t: 'rooms' }); C.UI.refresh(); }
      }, 2000);
    },
    stopUiTimer: function () { if (this._uiTimer) { clearInterval(this._uiTimer); this._uiTimer = null; } },
    refreshUi: function () { if (C.UI.modalOpen && this._uiOpen) C.UI.refresh(); },

    statusLine: function () {
      var st = C.Net ? C.Net.status : 'offline';
      var dot = st === 'online' ? '#7dffb0' : st === 'connecting' ? '#ffd166' : '#ff6b78';
      var label = st === 'online' ? '온라인' : st === 'connecting' ? '서버 연결 중...' : '오프라인';
      return '<div class="mp-status"><span class="dot" style="background:' + dot + '"></span>' +
        '<b>' + label + '</b><span class="dim">' + U.esc(C.Net ? C.Net.describe() : '') + '</span>' +
        (this.latency ? '<span class="tag dim">' + this.latency + 'ms</span>' : '') +
        (st === 'offline' ? '<button class="btn btn-ghost btn-sm" onclick="C.Net.retry().then(function(ok){C.Multi.refreshUi();C.UI.toast(ok?\'서버 연결됨\':\'연결 실패 — 오프라인 모드\', ok?\'green\':\'red\')})">재시도</button>' : '') +
        '</div>';
    },

    lobbyBody: function () {
      var self = this;
      var p = C.Game.player;
      var online = C.Net && C.Net.online;
      var html = this.statusLine();

      if (this.room) {
        var r = this.room;
        var list = [{ name: p ? p.name : '나', level: p ? p.level : 1, me: true, jobId: p ? p.jobId : 'apprentice', hp: 1, hpMax: 1 }];
        for (var k in this.players) list.push(this.players[k]);
        html += '<div class="mp-roombox"><div class="mp-bigcode">' + U.esc(r.code) + '</div>' +
          '<div class="tiny dim">코드를 친구에게 알려주면 같은 방에 입장합니다.</div>' +
          '<div class="tag violet" style="margin-top:6px">' + (r.mode === 'boss' ? '보스 협동 · ' + U.esc(r.bossName || '') : '사냥터 · ' + U.esc(r.zoneName || '')) + '</div></div>' +
          '<div class="card-h" style="margin:14px 0 8px"><span class="ico">🧑‍🤝‍🧑</span> 파티원 <span class="line"></span><span class="tiny">' + list.length + '/' + r.max + '</span></div>' +
          '<div class="mp-list full">' + list.map(function (x) {
            var job = D.JOBS[x.jobId] || D.JOBS.apprentice;
            return '<div class="mp-row' + (x.me ? ' me' : '') + '"><span class="mp-ico">' + job.icon + '</span><span class="mp-name">' + U.esc(x.name) + (x.me ? ' (나)' : '') + '</span><span class="mp-lv">Lv.' + x.level + '</span></div>';
          }).join('') + '</div>' +
          '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">' +
          '<button class="btn btn-danger btn-sm" onclick="C.Multi.leaveRoom()">🚪 방 나가기</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="C.Multi.openChat()">💬 채팅</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="C.UI.close()">게임으로</button></div>';
        return { body: html, footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' };
      }

      if (this.view === 'create') {
        var f = this.initForm();
        var opt = function (v, label, cur) {
          return '<option value="' + v + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + label + '</option>';
        };
        var zones = D.ZONES.map(function (z) {
          return opt(z.id, z.emoji + ' ' + z.name + ' (Lv.' + z.reqLevel + '+)', f.zoneId);
        }).join('');
        var bosses = D.BOSSES.filter(function (b) { return b.kind === 'dungeon'; }).map(function (b) {
          return opt(b.id, b.emoji + ' ' + b.name + ' (Lv.' + b.reqLevel + '+)', f.bossId);
        }).join('');
        var maxOpt = ['2', '4', '8'].map(function (n) { return opt(n, n, f.max); }).join('');
        html += '<div class="card-h" style="margin:14px 0 8px"><span class="ico">✨</span> 방 만들기 <span class="line"></span></div>' +
          '<div class="field"><label>방 이름</label><input class="input" id="mp-name" maxlength="24" value="' + U.esc(f.name) + '" oninput="C.Multi._form.name=this.value"></div>' +
          '<div class="field"><label>종류</label><select class="input" id="mp-mode" onchange="C.Multi.setForm(\'mode\',this.value)">' +
          opt('hunt', '🗺️ 사냥터 (함께 사냥)', f.mode) + opt('boss', '🐉 보스 협동', f.mode) + '</select></div>' +
          '<div class="field"><label>사냥터</label><select class="input" id="mp-zone" onchange="C.Multi.setForm(\'zoneId\',this.value)">' + zones + '</select></div>' +
          '<div class="field"><label>보스 (보스 협동 시)</label><select class="input" id="mp-boss" onchange="C.Multi.setForm(\'bossId\',this.value)">' + bosses + '</select></div>' +
          '<div class="field"><label>최대 인원</label><select class="input" id="mp-max" onchange="C.Multi.setForm(\'max\',this.value)">' + maxOpt + '</select></div>' +
          '<p class="tiny dim" style="line-height:1.6">방을 만들면 바로 같은 맵으로 이동합니다. 사냥터는 방장의 레벨 조건만 확인하고, 친구는 코드로 자유롭게 입장할 수 있습니다.</p>';
        return {
          body: html,
          footer: '<button class="btn btn-ghost" onclick="C.Multi.view=\'list\';C.UI.refresh()">← 목록</button>' +
            '<button class="btn btn-primary" onclick="C.Multi.doCreate()">방 만들고 입장</button>'
        };
      }

      /* 목록 */
      html += '<div style="display:flex;gap:8px;margin:12px 0;flex-wrap:wrap">' +
        '<button class="btn btn-primary btn-sm" onclick="C.Multi.openCreate()">✨ 방 만들기</button>' +
        '<button class="btn btn-cyan btn-sm" onclick="C.Multi.quickJoin()">⚡ 빠른 입장</button>' +
        '<div style="display:flex;gap:6px;flex:1;min-width:180px"><input class="input" id="mp-code" maxlength="6" placeholder="방 코드 4자" style="flex:1;text-transform:uppercase">' +
        '<button class="btn btn-ghost btn-sm" id="mp-join-btn" onclick="C.Multi.doJoin()">입장</button></div></div>';
      var rooms = this.rooms || [];
      if (!online) {
        html += '<div class="mp-offline"><b>오프라인 모드</b><p>서버에 연결되지 않았습니다. 지금은 싱글 플레이로 모든 기능을 쓸 수 있습니다.<br>서버 주소는 <code>js/config.js</code>의 <code>SERVER_URL</code>에서 설정합니다.</p></div>';
      } else if (!rooms.length) {
        html += '<div class="mp-offline"><b>열린 방이 없습니다</b><p>방을 만들거나 빠른 입장으로 시작하세요.</p></div>';
      } else {
        html += '<div class="mp-rooms">' + rooms.map(function (r) {
          var full = r.players >= r.max;
          return '<div class="mp-roomcard"><div class="mp-rc-top"><b>' + U.esc(r.name) + '</b>' +
            '<span class="tag ' + (r.mode === 'boss' ? 'violet' : 'green') + '">' + (r.mode === 'boss' ? '보스' : '사냥터') + '</span></div>' +
            '<div class="mp-rc-mid">' + U.esc(r.zoneName || r.bossName || '') + ' · 코드 <b class="mp-rc-code">' + U.esc(r.code) + '</b></div>' +
            '<div class="mp-rc-bot"><span class="tiny dim">👥 ' + r.players + '/' + r.max + ' · 방장 ' + U.esc(r.host || '') + '</span>' +
            (r.mode === 'boss' && r.bossMaxHp ? '<span class="tiny dim">보스 ' + Math.round((r.bossHp / r.bossMaxHp) * 100) + '%</span>' : '') +
            '<button class="btn ' + (full ? 'btn-ghost' : 'btn-primary') + ' btn-sm" ' + (full ? 'disabled' : '') +
            ' onclick="C.Multi.joinRoom(\'' + r.code + '\')">' + (full ? '가득 참' : '입장') + '</button></div></div>';
        }).join('') + '</div>';
      }
      return { body: html, footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' };
    },

    doCreate: function () {
      var f = this._form || {};
      var nameEl = document.getElementById('mp-name');
      var name = (nameEl && nameEl.value) || f.name || '';
      var mode = f.mode === 'boss' ? 'boss' : 'hunt';
      var zoneId = f.zoneId || D.ZONES[0].id;
      var bossId = f.bossId || 'slimeking';
      var max = parseInt(f.max, 10) || 8;
      var p = C.Game.player;
      if (mode === 'hunt') {
        var z = D.ZONES.find(function (x) { return x.id === zoneId; });
        if (z && p && p.level < z.reqLevel) { C.UI.toast('Lv.' + z.reqLevel + ' 이상 필요합니다. (방장 기준)', 'red'); return; }
      }
      this.createRoom({ name: name, mode: mode, zoneId: zoneId, bossId: bossId, max: max });
    },

    doJoin: function () {
      var el = document.getElementById('mp-code');
      var code = el ? el.value : '';
      if (!code || code.trim().length < 3) { C.UI.toast('방 코드를 입력하세요.', 'red'); return; }
      this.joinRoom(code);
    },

    /* ══════════ 디버그 / 테스트 ══════════ */
    debug: function () {
      var w = C.Game && C.Game.world;
      var ps = [];
      for (var k in this.players) {
        var p = this.players[k];
        ps.push({ id: p.id, name: p.name, x: Math.round(p.x), y: Math.round(p.y), tx: p.tx, ty: p.ty, hp: Math.round(p.hp), anim: p.anim, bubble: p.bubble ? p.bubble.text : null, emo: p.emo ? p.emo.e : null });
      }
      return {
        state: this.state, id: this.id, latency: this.latency,
        room: this.room ? { code: this.room.code, mode: this.room.mode, zoneId: this.room.zoneId, bossId: this.room.bossId, max: this.room.max } : null,
        players: ps, chat: this.chat.slice(-10).map(function (c) { return { name: c.name || 'sys', text: c.text }; }),
        boss: w && w.boss ? { hp: Math.round(w.boss.hp), maxHp: Math.round(w.boss.maxHp), dead: !!w.boss.dead } : null,
        lastBoss: this.lastBoss, events: this.log.slice(-40),
        world: w ? { kind: w.kind, multi: !!w.multi, code: w.roomCode || null } : null
      };
    }
  });

  /* ══════════ 네트워크 상태 → UI ══════════ */
  C.bus.on('net:status', function () { if (C.UI && C.UI.netStatus) C.UI.netStatus(); });
})();
