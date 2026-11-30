/* game.js — 게임 루프 · 입력 · 월드 · 카메라 · 자동사냥 · GM · 저장 */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, FX = C.FX, UI = C.UI;

  var canvas, ctx, vw = 0, vh = 0, dpr = 1;
  var lastT = 0, acc = 0, hudAcc = 0, saveAcc = 0;
  var bgCanvas, bgCtx, lobbyCanvas, lobbyCtx, previewT = 0;

  C.Story = { play: function (id, cb) { UI.playStory(id, cb); } };

  var Game = (C.Game = {
    player: null, slot: 0, world: null, screen: 'login',
    input: { moveX: 0, moveY: 0, joyX: 0, joyY: 0, keyX: 0, keyY: 0, manual: false, attack: false, attackHold: false, dash: false, skills: [false, false, false, false, false], aimX: 0, aimY: 0, aimActive: false },
    keys: {}, autoHunt: false, lastBossId: null, paused: false, fps: 0,
    init: function () {
      canvas = document.getElementById('game');
      ctx = canvas.getContext('2d');
      bgCanvas = document.getElementById('bg-login');
      bgCtx = bgCanvas ? bgCanvas.getContext('2d') : null;
      C.Settings.load();
      if (C.Guild) C.Guild.init();
      this.resize();
      var self = this;
      window.addEventListener('resize', function () { self.resize(); self.syncTouchUI(); });
      window.addEventListener('keydown', function (e) { self.onKey(e, true); });
      window.addEventListener('keyup', function (e) { self.onKey(e, false); });
      this.bindInputMode();
      this.bindTouch();
      UI.init();
      var afterAuth = function () {
        var c = C.Auth.current();
        if (c && c.acc) {
          self.player = c.acc.chars && c.acc.chars[c.slot || 0];
          if (self.player) self.player = C.Auth.normalize(self.player);
          UI.show('slots');
        } else UI.show('login');
      };
      var bootAuth = function () {
        C.Auth.init().then(function () {
          if (C.Net && C.Net.online && C.Net.token) {
            C.Auth.syncFromServer().then(afterAuth).catch(afterAuth);
          } else afterAuth();
        });
      };
      if (C.Net && C.Net.init) {
        C.Net.init().then(bootAuth).catch(bootAuth);
      } else bootAuth();
      C.Auth.ready = C.Auth.ready || Promise.resolve();
      this.patchCombat();
      requestAnimationFrame(function (t) { lastT = t; requestAnimationFrame(self.frame); });
    },

    resize: function () {
      vw = window.innerWidth;
      vh = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas) {
        canvas.width = Math.floor(vw * dpr);
        canvas.height = Math.floor(vh * dpr);
        canvas.style.width = vw + 'px';
        canvas.style.height = vh + 'px';
      }
      if (bgCanvas) {
        bgCanvas.width = Math.floor(vw * dpr);
        bgCanvas.height = Math.floor(vh * dpr);
        bgCanvas.style.width = vw + 'px';
        bgCanvas.style.height = vh + 'px';
      }
    },

    setPlayer: function (p, slot) {
      this.player = p;
      this.slot = slot || 0;
      UI.renderSkillbar();
    },

    autosave: function () {
      if (!this.player) return;
      if (this.world && this.world.player) {
        this.player.hp = this.world.player.hp;
        this.player.mp = this.world.player.mp;
      }
      this.player.playtime = (this.player.playtime || 0) + 1;
      C.Auth.saveSlot(this.slot, this.player);
    },

    /* ═══════ 입력 ═══════ */
    onKey: function (e, down) {
      var k = e.key;
      var tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) {
        if (k === 'Escape') { if (UI.modalOpen) UI.close(); else if (C.Multi && C.Multi.closeChat) C.Multi.closeChat(); }
        return;
      }
      if (down && (k === 'Enter' || k === 't' || k === 'T') && C.Multi && C.Multi.room && UI.screen === 'game' && !UI.modalOpen) {
        e.preventDefault(); C.Multi.openChat(); return;
      }
      var lower = k.length === 1 ? k.toLowerCase() : k;
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(k) >= 0) e.preventDefault();
      this.keys[lower] = down;
      if (!down) return;
      if (lower === 'escape') { if (UI.modalOpen) UI.close(); else if (UI.screen === 'game') this.pauseMenu(); return; }
      if (UI.screen !== 'game' || !this.world || UI.modalOpen || UI.storyOpen()) return;
      if (k === ' ') this.input.attack = true;
      if (k === 'Shift') this.input.dash = true;
      if (k === '1') this.input.skills[0] = true;
      if (k === '2') this.input.skills[1] = true;
      if (k === '3') this.input.skills[2] = true;
      if (k === '4') this.input.skills[3] = true;
      if (k === '5') this.input.skills[4] = true;
    },

    /* 키보드와 조이스틱을 분리해서 합산한다 (조이스틱이 키보드에 덮어씌워지지 않음) */
    readMove: function () {
      var kx = 0, ky = 0;
      if (this.keys['a'] || this.keys['arrowleft']) kx -= 1;
      if (this.keys['d'] || this.keys['arrowright']) kx += 1;
      if (this.keys['w'] || this.keys['arrowup']) ky -= 1;
      if (this.keys['s'] || this.keys['arrowdown']) ky += 1;
      var jx = this.input.joyX || 0, jy = this.input.joyY || 0;
      this.input.keyX = kx; this.input.keyY = ky;
      var x = kx + jx, y = ky + jy;
      var l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      var manual = (kx !== 0 || ky !== 0 || Math.hypot(jx, jy) > 0.14);
      this.input.manual = manual;
      return { x: x, y: y, kx: kx, ky: ky, jx: jx, jy: jy, manual: manual };
    },

    /* ═══════ v2.2.1 입력 장치 감지 ═══════
       초기값: 순수 모바일/태블릿(pointer: coarse + hover: none)만 true.
       일반 PC · 터치스크린 노트북(pointer: fine / hover: hover)은 false.
       이후 실제 입력(터치 ↔ 마우스/키보드)에 따라 동적으로 전환한다. */
    touchActive: false,
    _lastTouchAt: 0,
    TOUCH_MOUSE_GHOST_MS: 800,
    detectTouchDefault: function () {
      try {
        return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches && window.matchMedia('(hover: none)').matches);
      } catch (e) { return false; }
    },
    setTouchActive: function (on) {
      on = !!on;
      if (!on) {
        /* 잔여 조이스틱 입력 초기화 */
        this.input.joyX = 0; this.input.joyY = 0;
        var k = document.getElementById('joyknob'); if (k) k.style.transform = '';
      }
      if (this.touchActive === on) return;
      this.touchActive = on;
      this.syncTouchUI();
    },
    bindInputMode: function () {
      if (this._inputModeBound) return;
      this._inputModeBound = true;
      var self = this;
      this.touchActive = this.detectTouchDefault();
      var markTouch = function () { self._lastTouchAt = performance.now(); self.setTouchActive(true); };
      var toDesktop = function () { self.setTouchActive(false); };
      window.addEventListener('touchstart', markTouch, { passive: true, capture: true });
      window.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'touch') markTouch();
        else if (e.pointerType === 'mouse') toDesktop();
      }, { passive: true, capture: true });
      window.addEventListener('keydown', toDesktop, { capture: true });
      window.addEventListener('mousemove', function () {
        /* 터치 직후 브라우저가 합성하는 mousemove 는 무시 */
        if (performance.now() - self._lastTouchAt < self.TOUCH_MOUSE_GHOST_MS) return;
        toDesktop();
      }, { passive: true, capture: true });
    },

    /* 터치 UI 표시를 한 곳에서 관리 */
    syncTouchUI: function () {
      var touch = document.getElementById('touch');
      if (!touch) return;
      /* v2.2.1: C.UI.isTouch(반응형 UI용)가 아니라 실제 입력 장치 기준 touchActive 로 판단 */
      var show = !!this.touchActive && C.UI && C.UI.screen === 'game';
      touch.classList.toggle('on', show);
      var joy = document.getElementById('joyzone');
      var btns = document.getElementById('touchbtns');
      if (joy) joy.classList.toggle('on', show);
      if (btns) btns.classList.toggle('on', show);
      var bar = document.getElementById('multibar');
      if (bar) bar.classList.toggle('hidden', !(C.Multi && C.Multi.room));
    },

    /* #touch 컨테이너에 한 번만 위임 등록 — HUD 재생성으로 조이스틱이 죽지 않는다 */
    bindTouch: function () {
      if (this._touchBound) return;
      var self = this;
      var host = document.getElementById('touch');
      if (!host) return;
      this._touchBound = true;
      var joyId = null, cx = 0, cy = 0, R = 56;
      var knob = function () { return document.getElementById('joyknob'); };
      var zoneEl = function () { return document.getElementById('joyzone'); };

      var startJoy = function (target, e) {
        var r = target.getBoundingClientRect();
        cx = r.left + r.width / 2; cy = r.top + r.height / 2;
        joyId = e.pointerId;
        try { host.setPointerCapture(e.pointerId); } catch (err) { }
        self.joyMove(e.clientX, e.clientY, cx, cy, R, knob());
      };
      var endJoy = function () {
        joyId = null;
        self.input.joyX = 0; self.input.joyY = 0;
        var k = knob(); if (k) k.style.transform = '';
      };

      host.addEventListener('pointerdown', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-ctrl]') : null;
        if (!t) return;
        e.preventDefault();
        var ctrl = t.getAttribute('data-ctrl');
        if (ctrl === 'joy') { startJoy(t, e); return; }
        if (ctrl === 'atk') { self.input.attackHold = true; self.input.attack = true; return; }
        if (ctrl === 'dash') { self.input.dash = true; return; }
        if (ctrl === 'skill') { self.castSlot(parseInt(t.getAttribute('data-slot'), 10) || 0); return; }
      }, { passive: false });

      host.addEventListener('pointermove', function (e) {
        if (joyId === null || e.pointerId !== joyId) return;
        e.preventDefault();
        self.joyMove(e.clientX, e.clientY, cx, cy, R, knob());
      }, { passive: false });

      var stop = function (e) {
        if (joyId !== null && e.pointerId === joyId) endJoy();
        if (e.target && e.target.closest) {
          var t = e.target.closest('[data-ctrl="atk"]');
          if (t) self.input.attackHold = false;
        }
      };
      host.addEventListener('pointerup', stop);
      host.addEventListener('pointercancel', stop);
      host.addEventListener('pointerleave', function (e) {
        if (e.pointerType === 'mouse') self.input.attackHold = false;
      });

      /* 스킬바(별도 레이어) 터치 위임 */
      var hud = document.getElementById('hud');
      if (hud && !hud.dataset.skillBound) {
        hud.dataset.skillBound = '1';
        hud.addEventListener('pointerdown', function (e) {
          var t = e.target && e.target.closest ? e.target.closest('[data-skill]') : null;
          if (!t) return;
          e.preventDefault();
          self.castSlot(parseInt(t.getAttribute('data-skill'), 10) || 0);
        });
      }

      /* 마우스 조준 / 클릭 공격 */
      canvas.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var pl = self.world && self.world.player;
        if (!pl) return;
        self.input.mouseX = e.clientX;
        self.input.mouseY = e.clientY;
        self.input.mouseT = performance.now();
      });
      canvas.addEventListener('pointerdown', function (e) {
        if (UI.screen !== 'game' || UI.modalOpen) return;
        if (e.pointerType === 'touch') return;
        if (e.button === 0) self.input.attack = true;
        if (e.button === 2) self.input.attack = false;
      });
      canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    },

    joyMove: function (px, py, cx, cy, R, knob) {
      var dx = px - cx, dy = py - cy;
      var d = Math.hypot(dx, dy) || 1;
      var cl = Math.min(d, R);
      var nx = dx / d * cl / R, ny = dy / d * cl / R;
      this.input.joyX = nx; this.input.joyY = ny;
      if (knob) knob.style.transform = 'translate(' + (nx * R) + 'px,' + (ny * R) + 'px)';
    },

    /* ═══════ 월드 시작/종료 ═══════ */
    startHunt: function (zoneId) {
      var p = this.player;
      if (!p) return;
      var z = D.ZONES.find(function (x) { return x.id === zoneId; });
      if (!z) return;
      if (p.level < z.reqLevel) { UI.toast('Lv.' + z.reqLevel + ' 이상 필요합니다.', 'red'); return; }
      if (UI.storyOpen()) return;
      var world = this.makeWorld('hunt', z, null);
      this.enterWorld(world);
      this.autoHunt = !!C.Settings.data.autoHunt;
      UI.tutEvent('hunt');
      if (!p.seenZone) p.seenZone = {};
      if (!p.seenZone[z.id]) {
        p.seenZone[z.id] = true;
        UI.toast(z.name + ' — ' + z.desc, 'dim');
      }
    },

    startBoss: function (bossId) {
      var p = this.player;
      if (!p) return;
      var b = D.BMAP[bossId];
      if (!b) return;
      this.lastBossId = bossId;
      if (b.kind === 'field') {
        /* 필드 보스는 사냥터에서 등장 */
        this.startFieldBoss(bossId);
        return;
      }
      var self = this;
      var go = function () { self.startBossWorld(bossId); };
      if (!p.storySeen) p.storySeen = {};
      if (!p.storySeen[bossId] && D.STORY[bossId]) {
        p.storySeen[bossId] = true;
        C.Story.play(bossId, go);
      } else go();
    },

    startFieldBoss: function (bossId) {
      var b = D.BMAP[bossId];
      var z = D.ZONES.find(function (x) { return x.id === b.zone; });
      if (this.player.level < b.reqLevel) { UI.toast('Lv.' + b.reqLevel + ' 이상 필요합니다.', 'red'); return; }
      var self = this;
      var go = function () {
        var world = self.makeWorld('hunt', z, b);
        self.enterWorld(world);
        C.Boss.spawn(world, b, world.w / 2, 220);
        FX.text(world.w / 2, 300, b.name + ' 등장!', b.color, { size: 26, life: 2 });
        C.Audio.play('boss');
      };
      if (!this.player.storySeen) this.player.storySeen = {};
      if (!this.player.storySeen[bossId] && D.STORY[bossId]) {
        this.player.storySeen[bossId] = true;
        C.Story.play(bossId, go);
      } else go();
    },

    startBossWorld: function (bossId) {
      var b = D.BMAP[bossId];
      if (!b) return;
      var world = this.makeWorld('boss', null, b);
      this.enterWorld(world);
      C.Boss.spawn(world, b, world.w / 2, world.h * 0.3);
      FX.text(world.w / 2, world.h * 0.3 - 140, b.name, b.color, { size: 30, life: 2.2 });
      C.Audio.play('boss');
    },

    makeWorld: function (kind, zone, boss) {
      var wd = C.World.build(kind, zone, boss);
      wd.pdata = this.player;
      wd.monsters = []; wd.projs = []; wd.loot = []; wd.fields = []; wd.orbs = []; wd.timers = [];
      wd.kills = 0; wd.damageTaken = 0; wd.time = 0; wd.spawnT = 0; wd.t = 0; wd.allies = [];
      wd.dead = false; wd.bossDead = false; wd.storySeen = false;
      wd.camera = { x: wd.w / 2, y: wd.h / 2 };
      wd.zoom = 1;
      wd.rewards = null;
      wd.pdata = this.player;
      return wd;
    },

    enterWorld: function (world) {
      this.world = world;
      C.Player.create(world);
      if (world.kind !== 'tutorial') C.Ally.spawn(world);
      FX.reset();
      UI.close();
      UI.show('game');
      UI.buildHUD();
      UI.renderSkillbar();
      this.bindSkillButtons();
      this.bindTouch();
      this.syncTouchUI();
      this.autoHunt = false;
      if (world.kind === 'hunt' && world.zone) {
        var z = world.zone;
        for (var i = 0; i < (z.spawn || 8); i++) this.spawnMonster(world, true);
        world.spawnT = 1.2;
      }
      world.t = 0;
      C.Audio.init();
    },

    bindSkillButtons: function () {
      for (var i = 0; i < 5; i++) {
        (function (i) {
          var el = document.getElementById('skill-' + i);
          if (!el) return;
          el.onclick = function () { C.Game.castSlot(i); };
        })(i);
      }
    },

    castSlot: function (i) {
      if (UI.modalOpen || !this.world) return;
      this.input.skills[i] = true;
    },

    /* ═══════ 멀티플레이 월드 ═══════ */
    startMultiWorld: function (room) {
      var p = this.player;
      if (!p || !room) return;
      var world;
      if (room.mode === 'boss') {
        var b = D.BMAP[room.bossId];
        if (!b) { UI.toast('알 수 없는 보스입니다.', 'red'); return; }
        this.lastBossId = room.bossId;
        world = this.makeWorld('boss', null, b);
        this.enterWorld(world);
        C.Boss.spawn(world, b, world.w / 2, world.h * 0.3);
        world.multiBoss = true;
        if (room.boss) {
          world.boss.hp = room.boss.hp;
          world.boss.maxHp = room.boss.maxHp;
          world.bossMaxHp = room.boss.maxHp;
          if (room.boss.dead) world.boss.dead = true;
        }
        FX.text(world.w / 2, world.h * 0.3 - 150, b.name + ' 협동전!', b.color, { size: 28, life: 2.2 });
      } else {
        var z = D.ZONES.find(function (x) { return x.id === room.zoneId; }) || D.ZONES[0];
        world = this.makeWorld('hunt', z, null);
        this.enterWorld(world);
        UI.toast(z.name + ' — 함께 사냥 중 (코드 ' + room.code + ')', 'green');
      }
      world.multi = true;
      world.roomCode = room.code;
      if (C.Multi) C.Multi.attach(world);
      this.syncTouchUI();
    },

    startTutorialWorld: function () {
      var p = this.player;
      if (!p) return;
      var zone = {
        id: 'tutorial', name: '수련의 마당', emoji: '🎯', reqLevel: 1,
        theme: { sky: ['#0a1622', '#14304a', '#1e4a5c'], ground: '#2a3f38', ground2: '#1b2c28', accent: '#7fe3ff', deco: 'grass', fog: 'rgba(120,220,255,0.10)' },
        spawn: 0, monsters: ['dummy']
      };
      var world = this.makeWorld('tutorial', zone, null);
      this.enterWorld(world);
      this.player.hp = C.Stats.compute(p).hpMax;
      world.player.hp = this.player.hp;
      for (var i = 0; i < 3; i++) {
        C.Mon.spawn(world, 'dummy', world.w / 2 + (i - 1) * 160, world.h / 2 - 130, { summon: true });
      }
      UI.tutSync();
      UI.tutRender();
    },

    leaveTutorialWorld: function () {
      var stepCfg = UI.tutCfg && UI.tutCfg();
      if (stepCfg && stepCfg.id === 'back') UI.tutCompleteStep();
      this.toLobby();
    },

    toLobby: function () {
      if (this.world && this.world.player && this.player) {
        this.player.hp = this.world.player.hp;
        this.player.mp = this.world.player.mp;
      }
      if (this.world && this.world.multi && C.Multi && C.Multi.room) {
        C.Multi.leaveRoom({ fromWorld: true });
      }
      this.world = null;
      if (!this.player) { UI.show('login'); return; }
      this.syncTouchUI();
      FX.reset();
      document.getElementById('bossbar') && document.getElementById('bossbar').classList.add('hidden');
      UI.show('lobby');
      UI.renderLobby();
      UI.tutRender();
      this.autosave();
    },

    confirmLeave: function () {
      var self = this;
      if (this.world && this.world.kind === 'tutorial') {
        var cfg = UI.tutCfg && UI.tutCfg();
        if (cfg && cfg.id !== 'back') {
          UI.confirm('수련장 나가기', '수련장을 나가면 튜토리얼을 건너뛰게 됩니다. 계속할까요?', function () {
            UI.tutSkip();
            self.toLobby();
          });
          return;
        }
        this.leaveTutorialWorld();
        return;
      }
      UI.confirm('사냥터 나가기', '마을로 돌아갈까요? 획득한 보상은 자동 저장됩니다.', function () {
        self.toLobby();
      });
    },

    retryBoss: function () {
      if (this.lastBossId) this.startBoss(this.lastBossId);
      else this.toLobby();
    },

    onPlayerDeath: function () {
      var self = this;
      var w = this.world;
      if (!w) return;
      setTimeout(function () {
        if (UI.modalOpen || UI.storyOpen()) return;
        if (w && w.boss) {
          UI.openBossResult(w, false);
        } else {
          UI.open({
            title: '쓰러졌습니다', narrow: true,
            build: function () {
              return {
                body: '<div style="text-align:center;padding:14px 0"><div style="font-size:48px">💫</div>' +
                  '<p style="margin-top:10px">정신을 차려 보니 마을입니다.</p>' +
                  '<p class="tiny dim" style="margin-top:6px">체력 50%로 회복됩니다.</p></div>',
                footer: '<button class="btn btn-primary" onclick="C.UI.close();C.Game.toLobby()">마을로</button>'
              };
            }
          });
        }
      }, 900);
    },

    onBossKill: function (b) {
      var self = this;
      var w = this.world;
      if (!w) return;
      w.bossDead = true;
      w.rewards = w.rewards || {};
      /* 부활 방지 */
      b.dead = true;
      setTimeout(function () {
        if (UI.storyOpen()) { self.pendingResult = true; return; }
        UI.openBossResult(w, true);
      }, 1500);
    },

    pauseMenu: function () { if (this.world) UI.openPause(); },

    toggleAuto: function () {
      this.autoHunt = !this.autoHunt;
      C.Settings.set('autoHunt', this.autoHunt);
      UI.toast(this.autoHunt ? '자동 사냥 ON' : '자동 사냥 OFF', this.autoHunt ? 'gold' : 'dim');
    },

    /* ═══════ 스폰 ═══════ */
    spawnMonster: function (world, initial) {
      if (!world.zone || !world.zone.monsters) return;
      var pl = world.player;
      var list = world.zone.monsters;
      var id = U.pick(list);
      var x, y, tries = 0;
      do {
        x = U.rand(80, world.w - 80);
        y = U.rand(80, world.h - 80);
        tries++;
      } while (pl && Math.hypot(x - pl.x, y - pl.y) < 260 && tries < 20);
      var elite = !initial && Math.random() < 0.06;
      var m = C.Mon.spawn(world, id, x, y, { elite: elite });
      if (!initial && m) {
        FX.warp(x, y, m.def.color);
      }
      return m;
    },

    /* ═══════ 프레임 ═══════ */
    frame: function (ts) {
      requestAnimationFrame(Game.frame);
      var dt = Math.min(0.05, (ts - lastT) / 1000) || 0;
      lastT = ts;
      try { Game.update(dt); } catch (e) { console.error(e); }
      try { Game.render(dt); } catch (e) { console.error(e); }
    },

    update: function (dt) {
      previewT += dt;
      if (UI.storyOpen()) return;
      if (UI.screen !== 'game' || !this.world) return;
      if (UI.modalOpen) return;

      var world = this.world;
      var pl = world.player;
      if (!pl) return;
      var speed = C.GM.speed || 1;
      var gdt = dt * speed;
      world.t += gdt;
      world.time += gdt;

      /* 입력 — 키보드 + 조이스틱 합산, 자동사냥 중 수동 입력이 있으면 수동 우선 */
      var mv = this.readMove();
      var manual = mv.manual;
      if (this.autoHunt && !pl.dead && !manual) {
        var ai = this.autoAI(world, pl);
        mv = ai.move;
        this.input.moveX = ai.move.x; this.input.moveY = ai.move.y;
        if (ai.attack) this.input.attack = true;
        if (ai.skill >= 0) this.input.skills[ai.skill] = true;
      } else {
        this.input.moveX = mv.x; this.input.moveY = mv.y;
        /* 수동 입력 우선: autoHunt 중이어도 AI 이동/공격/스킬을 쓰지 않는다 */
      }
      if (this.input.attackHold && pl.atkCd <= 0) this.input.attack = true;
      var nowMs = performance.now();
      if (this.input.mouseT && nowMs - this.input.mouseT < 4000 && this.input.mouseX != null) {
        var cam0 = world.camera, z0 = world.zoom || 1;
        var wmx = cam0.x + (this.input.mouseX - vw / 2) / z0;
        var wmy = cam0.y + (this.input.mouseY - vh / 2) / z0;
        var adx = wmx - pl.x, ady = wmy - (pl.y - 10);
        if (Math.hypot(adx, ady) > 8) { this.input.aimX = adx; this.input.aimY = ady; this.input.aimActive = true; }
      } else if (Math.abs(this.input.moveX) > 0.1 || Math.abs(this.input.moveY) > 0.1) {
        this.input.aimX = this.input.moveX; this.input.aimY = this.input.moveY; this.input.aimActive = true;
      } else this.input.aimActive = false;

      var px = pl.x, py = pl.y;
      C.Player.update(world, pl, gdt);
      if (world.kind === 'tutorial' && !pl.dead) {
        var moved = Math.hypot(pl.x - px, pl.y - py);
        if (moved > 0.1) UI.tutMove(moved);
      }

      /* 입력 소모 */
      this.input.attack = false;
      this.input.dash = false;
      for (var s = 0; s < 5; s++) this.input.skills[s] = false;

      /* 타이머 */
      for (var t = world.timers.length - 1; t >= 0; t--) {
        var tm = world.timers[t];
        tm.t -= gdt;
        if (tm.t <= 0) { world.timers.splice(t, 1); try { tm.fn(); } catch (e) { console.error(e); } }
      }

      /* 몬스터 */
      var spawnTarget = world.zone ? (world.zone.spawn || 8) : 0;
      if (world.kind !== 'boss') {
        world.spawnT -= gdt;
        var alive = world.monsters.filter(function (m) { return !m.dead; }).length;
        if (world.spawnT <= 0 && alive < spawnTarget + (world.boss ? 2 : 0)) {
          world.spawnT = U.rand(1.0, 2.2);
          this.spawnMonster(world, false);
        }
      }
      for (var i = 0; i < world.monsters.length; i++) {
        var m = world.monsters[i];
        if (!m.dead) C.Mon.update(world, m, gdt);
      }
      world.monsters = world.monsters.filter(function (m) { return !m.dead; });

      /* 동료 */
      if (world.allies) {
        for (var ai = 0; ai < world.allies.length; ai++) C.Ally.update(world, world.allies[ai], gdt);
      }

      /* 보스 */
      if (world.boss && !world.boss.dead) C.Boss.update(world, world.boss, gdt);

      /* 투사체 */
      for (var pi = 0; pi < world.projs.length; pi++) {
        var pj = world.projs[pi];
        if (!pj.dead) C.Proj.update(world, pj, gdt);
      }
      world.projs = world.projs.filter(function (p) { return !p.dead; });

      /* 필드 */
      for (var fi = world.fields.length - 1; fi >= 0; fi--) {
        var f = world.fields[fi];
        f.life -= gdt; f.tick -= gdt;
        if (f.life <= 0) { world.fields.splice(fi, 1); continue; }
        if (f.tick <= 0) {
          f.tick = 0.5;
          if (f.owner === 'player') {
            C.Combat.hitCircle(world, f.x, f.y, f.r, f.pow * 0.16, { color: f.color });
          } else {
            if (!pl.dead && Math.hypot(pl.x - f.x, pl.y - f.y) < f.r) C.Combat.damagePlayer(world, (f.pow || 0.4) * 26, {});
            if (f.slow) { }
          }
        }
        if (f.owner !== 'player' && f.slow && !pl.dead) {
          if (Math.hypot(pl.x - f.x, pl.y - f.y) < f.r) pl.slowMul = f.slow;
        }
      }

      /* 전리품 */
      for (var li = 0; li < world.loot.length; li++) {
        var l = world.loot[li];
        if (!l.dead) C.Loot.update(world, l, gdt);
      }
      world.loot = world.loot.filter(function (l) { return !l.dead; });

      /* 오브 */
      for (var oi = 0; oi < world.orbs.length; oi++) {
        var o = world.orbs[oi];
        o.t += gdt;
      }

      /* 멀티플레이: 위치 전송 · 원격 보간 · 핑 */
      if (C.Multi && world.multi) C.Multi.tickWorld(gdt, world, pl);

      FX.update(gdt);

      /* 자동저장 */
      saveAcc += dt;
      if (saveAcc > 15) { saveAcc = 0; this.autosave(); }

      /* HUD */
      hudAcc += dt;
      if (hudAcc > 0.08) { hudAcc = 0; UI.updateHUD(world); }
    },

    autoAI: function (world, pl) {
      var mv = { x: 0, y: 0 };
      var out = { move: mv, attack: false, skill: -1 };
      var target = C.nearestMonster(world, pl.x, pl.y, 900);
      if (!target) {
        /* 배회 */
        if (!this._roam || Math.hypot(this._roam.x - pl.x, this._roam.y - pl.y) < 60 || Math.random() < 0.01) {
          this._roam = { x: U.rand(120, world.w - 120), y: U.rand(120, world.h - 120) };
        }
        var dx = this._roam.x - pl.x, dy = this._roam.y - pl.y, dd = Math.hypot(dx, dy) || 1;
        mv.x = dx / dd; mv.y = dy / dd;
        return out;
      }
      var dx2 = target.x - pl.x, dy2 = target.y - pl.y, dist = Math.hypot(dx2, dy2) || 1;
      var range = 90;
      if (dist > range * 0.85) { mv.x = dx2 / dist; mv.y = dy2 / dist; }
      else if (dist < range * 0.5) { mv.x = -dx2 / dist * 0.4; mv.y = -dy2 / dist * 0.4; }
      if (dist < range * 1.3) out.attack = true;
      /* 스킬 */
      var skills = C.Jobs.skills(pl.data);
      var near = world.monsters.filter(function (m) { return !m.dead && U.dist(m, pl) < 220; }).length;
      for (var i = 0; i < skills.length; i++) {
        var sk = D.SKILLS[skills[i]];
        if (!sk) continue;
        var key = i + ':' + skills[i];
        if ((pl.cds[key] || 0) > 0) continue;
        if (sk.type === 'buff' || sk.type === 'heal' || sk.type === 'field') {
          if (near >= 1) { out.skill = i; break; }
        } else if (sk.type === 'nova' || sk.type === 'meteor') {
          if (near >= 2) { out.skill = i; break; }
        } else if (dist < 360) { out.skill = i; break; }
      }
      /* 포션 */
      if (pl.hp < pl.stats.hpMax * 0.35) {
        ['potion_hp3', 'potion_hp2', 'potion_hp'].some(function (id) {
          if (C.Prog.countItem(pl.data, id) > 0) {
            C.Prog.useItem(pl.data, id); pl.hp = Math.min(pl.stats.hpMax, pl.data.hp);
            return true;
          }
          return false;
        });
      }
      return out;
    },

    /* ═══════ 렌더 ═══════ */
    render: function (dt) {
      if (UI.screen === 'login') { this.drawLoginBg(); return; }
      if (UI.screen === 'lobby') { this.drawLobbyPreview(); this.drawForgePreview(); return; }
      if (UI.screen !== 'game') return;
      var world = this.world;
      if (!world || !world.player) return;
      this.drawGame(dt);
      this.drawForgePreview();
    },

    drawLoginBg: function () {
      if (!bgCtx) return;
      var w = vw, h = vh;
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bgCtx.clearRect(0, 0, w, h);
      var g = bgCtx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#0a1120'); g.addColorStop(0.5, '#070a12'); g.addColorStop(1, '#0d0a18');
      bgCtx.fillStyle = g; bgCtx.fillRect(0, 0, w, h);
      /* 별 */
      for (var i = 0; i < 70; i++) {
        var x = ((i * 173) % w), y = ((i * 97) % h);
        bgCtx.globalAlpha = 0.08 + 0.18 * Math.abs(Math.sin(previewT * 0.6 + i));
        bgCtx.fillStyle = i % 5 === 0 ? '#f5c451' : '#9fd8ff';
        bgCtx.beginPath(); bgCtx.arc(x, y, 0.8 + (i % 3) * 0.5, 0, Math.PI * 2); bgCtx.fill();
      }
      bgCtx.globalAlpha = 1;
      /* 후광 */
      var cx = w * 0.7, cy = h * 0.52;
      var rg = bgCtx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(w, h) * 0.6);
      rg.addColorStop(0, 'rgba(245,196,81,.18)'); rg.addColorStop(0.5, 'rgba(245,196,81,.04)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      bgCtx.fillStyle = rg; bgCtx.fillRect(0, 0, w, h);
      /* 영웅 + 몽둥이 */
      var hx = w * 0.26, hy = h * 0.82;
      bgCtx.save();
      var ground = bgCtx.createRadialGradient(hx, hy, 0, hx, hy, 230);
      ground.addColorStop(0, 'rgba(245,196,81,.18)'); ground.addColorStop(1, 'rgba(245,196,81,0)');
      bgCtx.fillStyle = ground; bgCtx.beginPath(); bgCtx.ellipse(hx, hy, 230, 80, 0, 0, Math.PI * 2); bgCtx.fill();
      bgCtx.restore();
      bgCtx.save();
      var hs = Math.min(3.4, h / 240);
      C.Art.drawHero(bgCtx, hx, hy, 1, -0.22 + Math.sin(previewT * 0.6) * 0.04, D.WMAP.wooden_club, 55, 0, { t: previewT, walk: 0.1, scale: hs });
      bgCtx.restore();
      bgCtx.globalAlpha = 1;
      bgCtx.globalCompositeOperation = 'source-over';
      /* 파티클 */
      for (var p = 0; p < 24; p++) {
        var t2 = previewT * 0.25 + p;
        var px = cx + Math.cos(t2) * (120 + (p % 5) * 30);
        var py = cy + Math.sin(t2 * 1.3) * 150 - ((previewT * 18 + p * 40) % (h * 0.8));
        py = ((py % h) + h) % h;
        bgCtx.globalAlpha = 0.2 + 0.25 * Math.abs(Math.sin(t2 * 2));
        bgCtx.fillStyle = p % 3 ? '#f5c451' : '#5ce1ff';
        bgCtx.beginPath(); bgCtx.arc(px, py, 1.5 + p % 2, 0, Math.PI * 2); bgCtx.fill();
      }
      bgCtx.globalAlpha = 1;
      var vg = bgCtx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.6)');
      bgCtx.fillStyle = vg; bgCtx.fillRect(0, 0, w, h);
    },

    drawLobbyPreview: function () {
      var cv = document.getElementById('lobbyChar');
      if (!cv || !this.player) return;
      var rect = cv.getBoundingClientRect();
      if (!rect.width) return;
      if (cv.width !== Math.floor(rect.width * dpr) || cv.height !== Math.floor(rect.height * dpr)) {
        cv.width = Math.floor(rect.width * dpr); cv.height = Math.floor(rect.height * dpr);
      }
      var c = cv.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, rect.width, rect.height);
      var p = this.player;
      var w = C.W.equipped(p), ws = C.W.equippedState(p);
      var cx = rect.width / 2, cy = rect.height * 0.78;
      /* 바닥 광 */
      c.save();
      var g = c.createRadialGradient(cx, cy, 0, cx, cy, rect.width * 0.5);
      g.addColorStop(0, 'rgba(245,196,81,.16)'); g.addColorStop(1, 'rgba(245,196,81,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, rect.width * 0.45, rect.height * 0.18, 0, 0, Math.PI * 2); c.fill();
      c.restore();
      /* 파티클 */
      for (var i = 0; i < 14; i++) {
        var a = previewT * 0.4 + i * 2.3;
        var px = cx + Math.cos(a) * (40 + (i % 4) * 18);
        var py = cy - 40 - ((previewT * 12 + i * 22) % 120);
        c.globalAlpha = 0.15 + 0.25 * Math.abs(Math.sin(a * 2));
        c.fillStyle = i % 3 === 0 ? '#f5c451' : '#5ce1ff';
        c.beginPath(); c.arc(px, py, 1 + i % 2, 0, Math.PI * 2); c.fill();
      }
      c.globalAlpha = 1;
      C.Art.drawHero(c, cx, cy, 1, -0.2 + Math.sin(previewT * 1.2) * 0.05, w, ws.lv, ws.tr, {
        t: previewT, walk: Math.sin(previewT * 2) * 0.12, scale: Math.min(2.5, rect.width / 88), jobId: p.jobId,
        app: p.appearance || null
      });

    },

    drawForgePreview: function () {
      if (!UI.modalOpen) return;
      var cv = document.getElementById('forgeCanvas');
      if (!cv || !this.player) return;
      var rect = cv.getBoundingClientRect();
      if (!rect.width) return;
      if (cv.width !== Math.floor(rect.width * dpr) || cv.height !== Math.floor(rect.height * dpr)) {
        cv.width = Math.floor(rect.width * dpr); cv.height = Math.floor(rect.height * dpr);
      }
      var c = cv.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, rect.width, rect.height);
      var w = C.W.equipped(this.player), ws = C.W.equippedState(this.player);
      var cx = rect.width / 2, cy = rect.height / 2;
      var shake = UI.forgeFx && UI.forgeFx.t > 0 ? Math.sin(UI.forgeFx.t * 60) * 4 : 0;
      /* 광원 */
      c.save();
      var col = ws.broken ? '#8a6a5a' : C.Art.tierColor(ws.lv, ws.tr, w.color);
      var g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rect.width, rect.height) * 0.55);
      g.addColorStop(0, U.hexA(col, 0.18)); g.addColorStop(1, U.hexA(col, 0));
      c.fillStyle = g; c.fillRect(0, 0, rect.width, rect.height);
      c.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 10; i++) {
        var a = previewT * 0.7 + i * 1.7;
        c.globalAlpha = 0.15 + 0.15 * Math.abs(Math.sin(a * 2));
        c.fillStyle = col;
        c.beginPath(); c.arc(cx + Math.cos(a) * (50 + i * 6), cy + Math.sin(a * 1.4) * 70, 1.8 + (i % 2), 0, Math.PI * 2); c.fill();
      }
      c.restore();
      /* 무기 */
      c.save();
      c.translate(cx + shake, cy);
      c.rotate(-0.35 + Math.sin(previewT * 0.8) * 0.03);
      if (ws.broken) c.globalAlpha = 0.55;
      C.Art.drawWeapon(c, w, ws.lv, ws.tr, { t: previewT, scale: Math.min(2.1, rect.width / 230) });
      c.restore();
      /* 강화 결과 플래시 */
      if (UI.forgeFx) {
        UI.forgeFx.t += 1 / 60;
        if (UI.forgeFx.t > 0.6) UI.forgeFx = null;
        else {
          c.save();
          c.globalCompositeOperation = 'lighter';
          c.globalAlpha = Math.max(0, 0.5 - UI.forgeFx.t);
          c.fillStyle = UI.forgeFx.color || '#fff';
          c.beginPath(); c.arc(cx, cy, rect.width * 0.4 * (0.5 + UI.forgeFx.t), 0, Math.PI * 2); c.fill();
          c.restore();
        }
      }
      /* 파괴 표시 */
      if (ws.broken) {
        c.font = '900 16px "Pretendard",sans-serif';
        c.textAlign = 'center'; c.fillStyle = '#ff6b78';
        c.fillText('파괴됨', cx, rect.height - 26);
      }
    },

    drawGame: function (dt) {
      var world = this.world, pl = world.player;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      var z = world.zoom = this.calcZoom(world);
      var cam = this.calcCam(world, pl, z);
      var sh = FX.shakeOffset();

      /* 배경 */
      C.World.sky(ctx, world, cam, vw, vh, world.t);

      ctx.save();
      ctx.translate(vw / 2 + sh.x, vh / 2 + sh.y);
      ctx.scale(z, z);
      ctx.translate(-cam.x, -cam.y);

      C.World.ground(ctx, world, cam, vw / z, vh / z, world.t);

      /* 플레이어 주변 광원 */
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var plLight = ctx.createRadialGradient(pl.x, pl.y - 10, 10, pl.x, pl.y - 10, 260);
      plLight.addColorStop(0, 'rgba(255,215,150,.10)');
      plLight.addColorStop(0.55, 'rgba(255,200,120,.03)');
      plLight.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = plLight;
      ctx.beginPath(); ctx.arc(pl.x, pl.y - 10, 260, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      /* 필드 장판 */
      for (var fi = 0; fi < world.fields.length; fi++) {
        var f = world.fields[fi];
        ctx.save();
        var a = Math.min(0.28, f.life * 0.2);
        ctx.globalAlpha = a;
        var fg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        fg.addColorStop(0, U.hexA(f.color, 0.5)); fg.addColorStop(0.8, U.hexA(f.color, 0.25)); fg.addColorStop(1, U.hexA(f.color, 0));
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = f.color; ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]); ctx.lineDashOffset = -world.t * 20;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      /* 보스 위험 표시 */
      if (world.boss && !world.boss.dead) C.Boss.drawTelegraph(ctx, world.boss, world, world.t);

      /* 오브 */
      for (var oi = 0; oi < world.orbs.length; oi++) {
        var o = world.orbs[oi];
        if (o.dead) continue;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var og = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * 2);
        og.addColorStop(0, '#ffffff'); og.addColorStop(0.35, o.color); og.addColorStop(1, U.hexA(o.color, 0));
        ctx.fillStyle = og; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.fillStyle = '#0a0618'; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 0.55, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = o.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '700 10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('구슬', o.x, o.y - o.r - 6);
        ctx.restore();
      }

      /* 전리품 */
      for (var li = 0; li < world.loot.length; li++) C.Loot.draw(ctx, world.loot[li], world.t);

      /* 몬스터 (y 정렬) */
      var drawList = world.monsters.slice().sort(function (a, b) { return a.y - b.y; });
      for (var mi = 0; mi < drawList.length; mi++) C.Mon.draw(ctx, drawList[mi], world.t);

      /* 동료 */
      if (world.allies) {
        var allyList = world.allies.slice().sort(function (a, b) { return a.y - b.y; });
        for (var aii = 0; aii < allyList.length; aii++) C.Ally.draw(ctx, allyList[aii], world.t);
      }

      /* 보스 */
      if (world.boss) C.Boss.draw(ctx, world.boss, world.t);

      /* 플레이어 */
      if (!pl.dead) C.Player.draw(ctx, pl);

      /* 멀티 파티원 */
      if (world.multi && C.Multi) C.Multi.drawWorld(ctx, world, world.t);

      /* 투사체 */
      for (var pi = 0; pi < world.projs.length; pi++) C.Proj.draw(ctx, world.projs[pi]);

      /* 이펙트 */
      FX.draw(ctx);
      FX.drawTexts(ctx);

      ctx.restore();

      /* 전경 */
      C.World.fore(ctx, world, cam, vw, vh, world.t);
      FX.drawFlash(ctx, vw, vh);

      /* 저체력 비네트 */
      if (pl.hp / pl.stats.hpMax < 0.25 && !pl.dead) {
        var a2 = 0.25 + 0.15 * Math.sin(world.t * 5);
        var vg = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.3, vw / 2, vh / 2, Math.max(vw, vh) * 0.75);
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(255,30,50,' + a2 + ')');
        ctx.fillStyle = vg; ctx.fillRect(0, 0, vw, vh);
      }
    },

    calcZoom: function (world) {
      if (world.kind === 'boss') {
        var fit = Math.min(vw / 1180, vh / 820);
        return U.clamp(fit, 0.62, 1.05);
      }
      if (vw < 520) return 0.9;
      if (vw < 800) return 0.98;
      return 1.06;
    },

    calcCam: function (world, pl, z) {
      var tx = pl.x, ty = pl.y;
      if (world.boss && !world.boss.dead) {
        tx = U.lerp(pl.x, world.boss.x, 0.22);
        ty = U.lerp(pl.y, world.boss.y, 0.22);
      }
      var halfW = vw / 2 / z, halfH = vh / 2 / z;
      var cx, cy;
      if (world.w < halfW * 2) cx = world.w / 2;
      else cx = U.clamp(tx, halfW, world.w - halfW);
      if (world.h < halfH * 2) cy = world.h / 2;
      else cy = U.clamp(ty, halfH, world.h - halfH);
      var cam = world.camera;
      cam.x = U.lerp(cam.x, cx, 0.12);
      cam.y = U.lerp(cam.y, cy, 0.12);
      return cam;
    },

    /* ═══════ GM ═══════ */
    patchCombat: function () {
      var self = this;
      var hm = C.Combat.hitMonster;
      C.Combat.hitMonster = function (world, m, dmg, opts) {
        if (C.GM.oneHit) dmg = 1e15;
        return hm(world, m, dmg, opts);
      };
      var hb = C.Combat.hitBoss;
      C.Combat.hitBoss = function (world, b, dmg, opts) {
        if (C.GM.oneHit) dmg = 1e15;
        return hb(world, b, dmg, opts);
      };
    }
  });

  /* GM */
  C.GM = {
    god: false, oneHit: false, dropMul: 1, speed: 1,
    _p: function () { return C.Game.player; },
    _refresh: function () { var p = this._p(); if (!p) return; C.Stats.compute(p); UI.changed(); C.Game.autosave(); },
    toggle: function (k) { this[k] = !this[k]; UI.refresh(); UI.toast('GM: ' + k + ' ' + (this[k] ? 'ON' : 'OFF'), 'violet'); },
    setDrop: function (v) { this.dropMul = Math.max(1, parseInt(v, 10) || 1); UI.refresh(); },
    setSpeed: function (s) { this.speed = s; UI.refresh(); UI.toast('게임 속도 ' + s + '×', 'violet'); },
    applyResources: function () {
      var p = this._p();
      var lv = parseInt(document.getElementById('gm-level').value, 10);
      var gold = parseInt(document.getElementById('gm-gold').value, 10);
      var stones = parseInt(document.getElementById('gm-stones').value, 10);
      var shards = parseInt(document.getElementById('gm-shards').value, 10);
      if (!isNaN(lv)) p.level = U.clamp(lv, 1, 100);
      if (!isNaN(gold)) p.gold = Math.max(0, gold);
      if (!isNaN(stones)) p.stones = Math.max(0, stones);
      if (!isNaN(shards)) p.rebirth.shards = Math.max(0, shards);
      var st = C.Stats.compute(p); p.hp = st.hpMax; p.mp = st.mpMax;
      if (C.Game.world && C.Game.world.player) { C.Game.world.player.hp = p.hp; C.Game.world.player.mp = p.mp; }
      UI.toast('GM: 자원/레벨 적용', 'violet');
      this._refresh(); UI.refresh();
    },
    applyStats: function () {
      var p = this._p();
      ['str', 'dex', 'int', 'vit'].forEach(function (k) {
        var v = parseInt(document.getElementById('gm-' + k).value, 10);
        if (!isNaN(v)) p.stats[k] = U.clamp(v, 0, 100000);
      });
      C.Stats.compute(p);
      if (C.Game.world && C.Game.world.player) C.Player.restat(C.Game.world.player);
      UI.toast('GM: 스탯 적용', 'violet');
      this._refresh(); UI.refresh();
    },
    setWeapon: function () {
      var p = this._p();
      var id = document.getElementById('gm-weapon').value;
      var lv = U.clamp(parseInt(document.getElementById('gm-weapon-lv').value, 10) || 0, 0, 99);
      var tr = U.clamp(parseInt(document.getElementById('gm-weapon-tr').value, 10) || 0, 0, 5);
      C.W.grant(p, id);
      var ws = C.W.state(p, id);
      ws.lv = lv; ws.tr = tr; ws.broken = false; ws.best = Math.max(ws.best || 0, lv);
      p.weapon = id;
      if (C.Game.world) { C.Player.restat(C.Game.world.player); }
      UI.toast('GM: ' + D.WMAP[id].name + ' +' + lv + ' 설정', 'violet');
      this._refresh(); UI.refresh();
    },
    applyGear: function () {
      var p = this._p();
      ['armor', 'gloves', 'boots'].forEach(function (slot) {
        var v = parseInt(document.getElementById('gm-gear-' + slot).value, 10);
        if (!isNaN(v)) p.gear[slot] = U.clamp(v, 0, D.GEAR[slot].max);
      });
      if (C.Game.world) C.Player.restat(C.Game.world.player);
      UI.toast('GM: 장비 강화 적용', 'violet');
      this._refresh(); UI.refresh();
    },
    setJob: function (id) {
      var p = this._p();
      p.jobId = id;
      var st = C.Stats.compute(p); p.hp = st.hpMax; p.mp = st.mpMax;
      UI.toast('GM: ' + D.JOBS[id].name + ' 전직', 'violet');
      UI.renderSkillbar(); C.Game.bindSkillButtons();
      this._refresh(); UI.refresh(); UI.renderLobby();
    },
    unlockHidden: function (id) {
      var p = this._p();
      if (!p.hidden) p.hidden = [];
      if (p.hidden.indexOf(id) < 0) p.hidden.push(id);
      var hj = D.HIDDEN_JOBS.find(function (h) { return h.id === id; });
      UI.toast('GM: ' + (hj.secret ? '극비 히든' : hj.name) + ' 해금', 'violet');
      UI.renderSkillbar(); C.Game.bindSkillButtons();
      this._refresh(); UI.refresh(); UI.renderLobby();
    },
    warpZone: function (id) {
      UI.close();
      C.Game.startHunt(id);
    },
    warpBoss: function (id) {
      UI.close();
      C.Game.startBoss(id);
    },
    skipTutorial: function () {
      var p = this._p();
      p.tutorial.active = false; p.tutorial.done = true;
      UI.tut.active = false; UI.tutRender();
      UI.toast('GM: 튜토리얼 스킵', 'violet');
      this._refresh();
    },
    resetTutorial: function () {
      var p = this._p();
      p.tutorial = { active: true, done: false, step: 0, claimed: {}, replay: false };
      UI.tut.active = true; UI.tut.step = 0; UI.tut.count = 0; UI.tut.moved = 0;
      UI.tutRender();
      UI.toast('GM: 튜토리얼 초기화', 'violet');
      this._refresh();
    },

    /* ── 온라인 유저 관리 (서버 관리자 API) ── */
    _users: null,
    loadUsers: function () {
      var self = this;
      if (!C.Net || !C.Net.online) { UI.toast('서버에 연결되어 있지 않습니다.', 'red'); return; }
      if (!C.Auth.isAdmin()) { UI.toast('관리자만 접근할 수 있습니다.', 'red'); return; }
      var note = document.getElementById('gm-user-note');
      if (note) note.textContent = '불러오는 중...';
      C.Net.adminUsers().then(function (r) {
        if (!r.ok) {
          if (note) note.textContent = r.msg || '불러오기 실패';
          UI.toast(r.msg || '유저 목록을 불러오지 못했습니다.', 'red');
          return;
        }
        self._users = (r.data && r.data.users) || [];
        var host = document.getElementById('gm-user-list');
        if (host) host.innerHTML = UI.gmUsersHtml();
        if (note) note.textContent = '총 ' + self._users.length + '명 · 서버 계정';
        UI.toast('서버 유저 ' + self._users.length + '명을 불러왔습니다.', 'violet');
      });
    },
    resetUserPassword: function (username, useDefault) {
      var self = this;
      if (!C.Net || !C.Net.online) { UI.toast('서버에 연결되어 있지 않습니다.', 'red'); return; }
      if (!C.Auth.isAdmin()) { UI.toast('관리자만 접근할 수 있습니다.', 'red'); return; }
      var el = document.getElementById('gem-pw-' + username) || document.getElementById('gm-pw-' + username);
      var pw = useDefault ? C.Auth.defaultTempPassword(username) : (el ? (el.value || '').trim() : '');
      if (!pw) { UI.toast('새 비밀번호를 입력하세요.', 'red'); return; }
      if (pw.length < 4) { UI.toast('비밀번호는 4자 이상이어야 합니다.', 'red'); return; }
      UI.toast('@' + username + ' 비밀번호 초기화 중...', 'dim');
      C.sha256(pw).then(function (h) {
        return C.Net.resetPassword(username, h);
      }).then(function (r) {
        if (!r.ok) { UI.toast(r.msg || '비밀번호 초기화 실패', 'red'); return; }
        var revoked = (r.data && r.data.revokedSessions) || 0;
        UI.toast('@' + username + ' → ' + U.esc(pw) + ' 로 초기화' + (revoked ? ' (기존 세션 ' + revoked + '개 해제)' : ''), 'violet');
        self.loadUsers();
      });
    }
  };

  /* 시작 */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (C.Game.autosave) C.Game.autosave(); }
  });
  window.addEventListener('beforeunload', function () { if (C.Game.autosave) C.Game.autosave(); });

  C.Game.init();
})();
