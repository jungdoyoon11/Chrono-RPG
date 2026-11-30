/* ui.js — 화면 · 로비 · HUD · 튜토리얼 · 스토리 */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA;

  var UI = (C.UI = {});
  var modalEl = null, modalOpts = null;
  var tutEl = null;
  var storyEl = null, storyState = null;
  var toastCount = 0;

  UI.screen = 'login';
  UI.modalOpen = false;
  UI.tut = { active: false, step: 0, count: 0, moved: 0 };

  /* ═════════ 셋업 ═════════ */
  UI.init = function () {
    this.buildLogin();
    this.buildTutorialHost();
    var self = this;
    var slotsLogout = document.getElementById('slots-logout');
    if (slotsLogout) slotsLogout.addEventListener('click', function () { self.logout(); });
    C.bus.on('levelup', function (d) { self.renderLobbyIf(); });
    C.bus.on('promote:ready', function () {
      if (C.Game.player) self.toast('전직이 가능합니다! 로비에서 확인하세요.', 'gold');
    });
    C.bus.on('tutorial:attack', function () { self.tutEvent('attack'); });
    C.bus.on('tutorial:skill', function () { self.tutEvent('skill'); });
    C.bus.on('enhanced', function (d) {
      self.tutEvent('forge');
      var p = C.Game.player;
      if (d && d.outcome === 'destroy' && p && !p.secretRumor) {
        p.secretRumor = true;
        setTimeout(function () { if (C.UI && C.UI.toast) C.UI.toast('부서진 무기를 버리지 말라는 소문이 있다. 보스 앞에서 쓸모가 있을지도...', 'violet'); }, 1600);
      }
    });
    window.addEventListener('resize', function () { });
  };

  UI.show = function (name) {
    ['login', 'slots', 'lobby', 'game'].forEach(function (n) {
      var el = document.getElementById('scr-' + n);
      if (el) el.classList.toggle('active', n === name);
    });
    this.screen = name;
    if (name === 'lobby') {
      this.renderLobby();
      if (this._pendingHidden) {
        var hj = this._pendingHidden; this._pendingHidden = null;
        var self = this;
        setTimeout(function () { if (self.screen === 'lobby' && !self.modalOpen) self.hiddenUnlock(hj); }, 700);
      }
    }
    if (name === 'game') this.buildHUD();
    if (name === 'slots') this.renderSlots();
    if (name === 'login') this.buildLogin();
    if (C.Game && C.Game.syncTouchUI) C.Game.syncTouchUI();
  };

  /* ═════════ 로그인 ═════════ */
  UI.buildLogin = function () {
    var host = document.getElementById('auth-panel');
    if (!host) return;
    host.innerHTML =
      '<div class="auth-tabs"><button id="tab-login" class="on" onclick="C.UI.authTab(\'login\')">로그인</button>' +
      '<button id="tab-signup" onclick="C.UI.authTab(\'signup\')">회원가입</button></div>' +
      '<div id="auth-login">' +
      '<div class="field"><label>아이디</label><input class="input" id="login-user" maxlength="16" placeholder="아이디" autocomplete="username"></div>' +
      '<div class="field"><label>비밀번호</label><input class="input" id="login-pass" type="password" placeholder="비밀번호" autocomplete="current-password"></div>' +
      '<div class="auth-msg" id="auth-msg"></div>' +
      '<button class="btn btn-primary btn-block btn-lg" onclick="C.UI.doLogin()">입장하기</button>' +
      '</div>' +
      '<div id="auth-signup" class="hidden">' +
      '<div class="field"><label>아이디</label><input class="input" id="signup-user" maxlength="16" placeholder="영문/숫자 3~16자"></div>' +
      '<div class="field"><label>비밀번호</label><input class="input" id="signup-pass" type="password" placeholder="4자 이상"></div>' +
      '<div class="field"><label>비밀번호 확인</label><input class="input" id="signup-pass2" type="password" placeholder="다시 입력"></div>' +
      '<div class="field"><label>닉네임 <span class="tiny dim">(표시 이름)</span></label><input class="input" id="signup-nick" maxlength="12" placeholder="예: 몽둥이왕"></div>' +
      '<div class="auth-msg" id="signup-msg"></div>' +
      '<button class="btn btn-primary btn-block btn-lg" onclick="C.UI.doSignup()">계정 만들기</button>' +
      '</div>' +
      '<div class="auth-hint" id="auth-hint"></div>' +
      '<div class="auth-secure">🔒 ' + (C.Auth.hashing || 'SHA-256') + ' · 비밀번호는 해시로만 전송</div>' +
      '<div class="net-status" id="net-status"></div>';
    var lp = document.getElementById('login-pass');
    if (lp) lp.addEventListener('keydown', function (e) { if (e.key === 'Enter') C.UI.doLogin(); });
    this.netStatus();
  };

  /* 서버 연결 상태 표시 (로그인 화면 · 설정) */
  UI.netStatus = function () {
    var el = document.getElementById('net-status');
    var hint = document.getElementById('auth-hint');
    var st = (C.Net && C.Net.status) || 'offline';
    var label = st === 'online' ? '온라인 모드' : st === 'connecting' ? '서버 연결 중...' : '오프라인 모드';
    var desc = C.Net ? C.Net.describe() : '';
    if (el) {
      el.className = 'net-status ' + st;
      el.innerHTML = '<span class="dot"></span><b>' + label + '</b><span class="ns-desc">' + U.esc(desc) + '</span>' +
        (st !== 'online' ? '<button class="btn btn-ghost btn-sm" onclick="C.Net.retry().then(function(ok){C.UI.netStatus();C.UI.toast(ok?\'서버 연결됨 — 계정과 세이브가 클라우드에 동기화됩니다.\':\'연결 실패 — 오프라인 싱글 플레이\', ok?\'green\':\'dim\')})">재시도</button>' : '');
    }
    if (hint) {
      hint.innerHTML = (st === 'online'
        ? '계정과 세이브는 서버(<b style="color:#8fe8ff">클라우드</b>)에 저장되어 어디서나 이어서 플레이할 수 있습니다.<br>비밀번호는 SHA-256 해시로만 전송·보관됩니다.'
        : '서버 미연결 — 계정과 세이브는 이 브라우저(localStorage)에만 저장됩니다.<br>서버가 연결되면 자동으로 클라우드에 동기화됩니다.');
    }
    var b = document.getElementById('net-banner');
    if (b) {
      b.className = 'net-banner ' + (st === 'connecting' ? 'on' : st === 'online' ? 'ok' : 'off');
      if (st === 'connecting') { b.innerHTML = '<span class="spinner"></span> 서버 연결 중... <span class="tiny dim">Render 무료 플랜은 첫 접속에 최대 30초 걸릴 수 있습니다</span>'; b.style.display = 'flex'; }
      else if (st === 'online') { b.style.display = 'flex'; b.innerHTML = '🟢 서버 연결됨 · 계정/세이브 클라우드 동기화'; setTimeout(function () { if (b && C.Net && C.Net.status === 'online') b.style.display = 'none'; }, 2600); }
      else { b.style.display = 'flex'; b.innerHTML = '⚪ 오프라인 모드로 실행 중 <span class="tiny dim">· 싱글 플레이 모든 기능 사용 가능</span>'; setTimeout(function () { if (b && C.Net && C.Net.status !== 'online') b.style.display = 'none'; }, 3200); }
    }
  };

  /* 클라우드 저장 배지 */
  UI.cloudBadge = function (state) {
    var el = document.getElementById('cloud-badge');
    if (!el) return;
    if (!C.Auth.isOnline()) { el.className = 'cloud-badge off'; el.textContent = '☁️ 오프라인'; el.title = '오프라인 — 이 브라우저에 저장'; return; }
    el.className = 'cloud-badge ' + (state || 'saved');
    el.textContent = state === 'saving' ? '☁️ 저장 중...' : state === 'error' ? '☁️ 저장 실패' : '☁️ 동기화됨';
    el.title = state === 'saving' ? '클라우드에 저장하는 중' : '클라우드에 저장되었습니다';
  };

  /* 세션 만료(401) 안내 — 재로그인 유도 */
  UI.sessionExpired = function (msg, username) {
    var user = username || (C.Net && C.Net.user && C.Net.user.username) || '';
    try { this.close(); } catch (e) { }
    if (C.Game) C.Game.player = null;
    this.show('login');
    this.toast('세션이 만료되었습니다. 다시 로그인해 주세요.', 'gold');
    setTimeout(function () {
      var u = document.getElementById('login-user');
      if (u && !u.value && user) u.value = user;
      var p = document.getElementById('login-pass');
      if (p) p.focus();
    }, 80);
    this.open({
      title: '세션 만료', icon: '🔐', narrow: true,
      build: function () {
        return {
          body: '<p style="font-size:13.5px;line-height:1.7;color:#c8d6ef">서버 로그인 세션이 만료되어 <b>클라우드 저장이 잠시 중단</b>되었습니다.<br>' +
            '다시 로그인하면 이어서 저장됩니다.<br>' +
            '<span class="tiny dim">캐릭터 데이터는 이 브라우저에도 저장되어 있어 사라지지 않습니다.</span></p>',
          footer: '<button class="btn btn-ghost" onclick="C.UI.close()">나중에</button>' +
            '<button class="btn btn-primary" onclick="C.UI.close();setTimeout(function(){var p=document.getElementById(\'login-pass\');if(p)p.focus();},60)">다시 로그인</button>'
        };
      }
    });
  };

  UI.authTab = function (tab) {
    var l = document.getElementById('auth-login'), s = document.getElementById('auth-signup');
    document.getElementById('tab-login').classList.toggle('on', tab === 'login');
    document.getElementById('tab-signup').classList.toggle('on', tab === 'signup');
    l.classList.toggle('hidden', tab !== 'login');
    s.classList.toggle('hidden', tab !== 'signup');
  };

  UI.authMsg = function (id, msg, ok) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg;
    el.className = 'auth-msg' + (ok ? ' ok' : '');
  };

  UI.doLogin = async function () {
    var u = document.getElementById('login-user').value;
    var p = document.getElementById('login-pass').value;
    if (!u || !p) { this.authMsg('auth-msg', '아이디와 비밀번호를 입력하세요.'); return; }
    this.authMsg('auth-msg', '확인 중...', true);
    var res = await C.Auth.login(u, p);
    if (!res.ok) { this.authMsg('auth-msg', res.msg); C.Audio.play('error'); return; }
    C.Audio.init();
    C.Audio.play('ui');
    this.authMsg('auth-msg', '');
    this.show('slots');
    if (res.online) this.toast('서버 로그인 · 클라우드 세이브 동기화', 'green');
    else this.toast('오프라인 로그인 (이 브라우저 저장)', 'dim');
  };

  UI.doSignup = async function () {
    var u = document.getElementById('signup-user').value;
    var p = document.getElementById('signup-pass').value;
    var p2 = document.getElementById('signup-pass2').value;
    var nickEl = document.getElementById('signup-nick');
    var nick = nickEl ? nickEl.value : '';
    if (p !== p2) { this.authMsg('signup-msg', '비밀번호가 일치하지 않습니다.'); return; }
    var res = await C.Auth.signup(u, p, nick);
    if (!res.ok) { this.authMsg('signup-msg', res.msg); C.Audio.play('error'); return; }
    var lg = await C.Auth.login(u, p);
    if (lg.ok) { this.toast('계정이 생성되었습니다. 캐릭터를 만들어 주세요.', 'green'); this.show('slots'); }
    else this.authMsg('signup-msg', lg.msg || '로그인 실패');
  };

  /* ═════════ 슬롯 ═════════ */
  UI.renderSlots = function () {
    var acc = C.Auth.current();
    var host = document.getElementById('slots-wrap');
    if (!host || !acc) return;
    document.getElementById('slots-title').textContent = '캐릭터 선택';
    document.getElementById('slots-user').innerHTML = '<span class="tag">' + U.esc(acc.acc.username) + '</span>';
    var slots = C.Auth.slots();
    var html = '<div class="slots-head"><h2>누구로 플레이할까요?</h2><p>슬롯마다 최대 3명의 캐릭터를 저장할 수 있습니다 · 자동 저장</p></div><div class="slot-grid">';
    for (var i = 0; i < 3; i++) {
      var p = slots[i];
      if (!p) {
        html += '<div class="slot-card empty" onclick="C.UI.createCharModal(' + i + ')"><div class="plus">+</div><div><b>새 캐릭터</b><br><span class="tiny">슬롯 ' + (i + 1) + ' 비어 있음</span></div></div>';
      } else {
        var job = D.JOBS[p.jobId] || D.JOBS.apprentice;
        var cs = C.W.clubState(p);
        html += '<div class="slot-card filled" onclick="C.UI.enterSlot(' + i + ')">' +
          '<div class="slot-no">SLOT ' + (i + 1) + '</div>' +
          '<div class="slot-lv"><b>' + p.level + '</b><span>LEVEL</span></div>' +
          '<div class="slot-name">' + U.esc(p.name) + '</div>' +
          '<div class="slot-job">' + job.icon + ' ' + job.name + '</div>' +
          (p.rebirth && p.rebirth.count ? '<div class="slot-rebirth"><span class="tag violet">회귀 ' + p.rebirth.count + '회</span></div>' : '') +
          '<div class="slot-club"><span>🪵</span><span>훈련용 몽둥이</span><b>+' + cs.lv + (cs.tr ? ' 초월' + C.Enhance.roman(cs.tr) : '') + '</b></div>' +
          '<button class="slot-del" onclick="event.stopPropagation();C.UI.deleteSlot(' + i + ')">삭제</button>' +
          '</div>';
      }
    }
    html += '</div>';
    host.innerHTML = html;
  };

  UI.createCharModal = function (slot) {
    var self = this;
    this.open({
      title: '캐릭터 생성', sub: '슬롯 ' + (slot + 1), narrow: true,
      build: function () {
        return {
          body: '<div class="field"><label>캐릭터 닉네임</label><input class="input" id="new-char-name" maxlength="10" placeholder="1~10자 (한글 가능)" value="몽둥이꾼"></div>' +
            '<p class="tiny dim" style="line-height:1.6">로그인 아이디와 별개로 표시되는 이름입니다. 설정에서 언제든 변경할 수 있습니다.<br>시작 직업은 <b>견습 몽둥이꾼</b>이며, Lv.10에 전직할 수 있습니다.</p>',
          footer: '<button class="btn btn-ghost" onclick="C.UI.close()">취소</button><button class="btn btn-primary" onclick="C.UI.createChar(' + slot + ')">시작하기</button>'
        };
      }
    });
    setTimeout(function () { var el = document.getElementById('new-char-name'); if (el) { el.focus(); el.select(); } }, 120);
  };

  UI.createChar = function (slot) {
    var name = (document.getElementById('new-char-name').value || '').trim();
    if (!name) { this.toast('닉네임을 입력하세요.', 'red'); return; }
    var p = C.Prog.newPlayer(name);
    p.tutorial = { active: true, done: false, step: 0, claimed: {}, replay: false };
    C.Auth.saveSlot(slot, p);
    C.Auth.selectSlot(slot);
    C.Game.setPlayer(p, slot);
    this.close();
    this.show('lobby');
    this.renderLobby();
    this.toast('환영합니다, ' + name + '!', 'gold');
    if (C.Story) C.Story.play('intro', function () { C.UI.startTutorial(false); });
    else C.UI.startTutorial(false);
  };

  UI.enterSlot = function (slot) {
    var p = C.Auth.selectSlot(slot);
    if (!p) return;
    p = C.Auth.normalize(p);
    C.Game.setPlayer(p, slot);
    this.show('lobby');
    this.renderLobby();
    if (p.tutorial && p.tutorial.active && !p.tutorial.done) {
      var st = p.tutorial;
      if (st.step <= 2) { setTimeout(function () { C.UI.startTutorial(true); }, 300); }
      else { this.tut.active = true; this.tut.step = st.step; this.tutRender(); }
    }
  };

  UI.deleteSlot = function (slot) {
    var self = this;
    this.confirm('캐릭터 삭제', '이 슬롯의 캐릭터를 정말 삭제할까요? 되돌릴 수 없습니다.', function () {
      C.Auth.deleteSlot(slot);
      self.renderSlots();
      self.toast('캐릭터를 삭제했습니다.', 'red');
    });
  };

  /* ═════════ 로비 ═════════ */
  UI.lobbyChar = null;

  UI.renderLobby = function () {
    var p = C.Game.player;
    if (!p) return;
    var job = D.JOBS[p.jobId] || D.JOBS.apprentice;
    var st = C.Stats.compute(p);
    var cs = C.W.clubState(p);
    var ws = C.W.equippedState(p), w = C.W.equipped(p);
    var expNeed = D.expNeed(p.level);
    var percent = p.level >= D.MAX_LEVEL ? 100 : U.clamp(p.exp / expNeed * 100, 0, 100);

    /* 상단 */
    var top = document.getElementById('lobby-top');
    top.innerHTML =
      '<div class="lt-brand"><span class="club">🪵</span> 크로노 <span class="plus">RPG</span></div>' +
      '<div class="lt-sep"></div>' +
      '<div class="lt-char"><div class="lt-avatar">' + job.icon + '</div><div style="min-width:0">' +
      '<div class="lt-name">' + U.esc(p.name) + '</div>' +
      '<div class="lt-sub"><span>Lv.' + p.level + '</span><span>·</span><span>' + job.name + '</span>' +
      (p.rebirth.count ? '<span class="tag violet" style="padding:1px 6px;font-size:9px">회귀 ' + p.rebirth.count + '</span>' : '') +
      '</div></div></div>' +
      '<div class="lt-res">' +
      '<div class="res-pill gold"><span class="ico">🪙</span>' + U.fmt(p.gold) + '</div>' +
      '<div class="res-pill stone"><span class="ico">💎</span>' + U.fmt(p.stones) + '</div>' +
      (p.rebirth.shards ? '<div class="res-pill shard"><span class="ico">🌌</span>' + U.fmt(p.rebirth.shards) + '</div>' : '') +
      '<span class="cloud-badge" id="cloud-badge" title="클라우드 세이브">☁️</span>' +
      '<button class="btn btn-ghost btn-sm" onclick="C.Multi.openLobby()">🌐 멀티</button>' +
      '<button class="btn btn-ghost btn-sm" onclick="C.UI.openShop()">상점</button>' +
      (C.Auth.isAdmin() ? '<button class="btn btn-sm" style="background:linear-gradient(180deg,#a77bff,#5c2ea8);border-color:#d4b7ff" onclick="C.UI.openGM()">GM</button>' : '') +
      '<button class="btn btn-icon" title="설정" onclick="C.UI.openSettings()">⚙️</button>' +
      '</div>';

    /* 좌측 캐릭터 */
    var clubTag = cs.tr ? '초월 ' + C.Enhance.roman(cs.tr) : '';
    var html =
      '<div class="lobby-col first">' +
      '<div class="panel char-card">' +
      '<div class="char-stage"><canvas id="lobbyChar"></canvas>' +
      '<div class="lvl-badge"><b>Lv.' + p.level + '</b><span>LEVEL</span></div>' +
      (p.rebirth.count ? '<div class="loop-badge"><span class="tag violet">🌌 회귀 ' + p.rebirth.count + '회</span></div>' : '') +
      '</div>' +
      '<div class="char-body">' +
      '<div class="char-name-row"><span class="char-name">' + U.esc(p.name) + '</span><span class="char-job">' + job.name + '</span></div>' +
      '<div class="bar-row"><span class="lbl">HP</span><div class="bar hp" style="flex:1"><i style="width:' + (p.hp / st.hpMax * 100) + '%"></i></div><span class="val">' + U.fmt(p.hp) + ' / ' + U.fmt(st.hpMax) + '</span></div>' +
      '<div class="bar-row"><span class="lbl">MP</span><div class="bar" style="flex:1"><i style="width:' + (p.mp / st.mpMax * 100) + '%;background:linear-gradient(90deg,#5c8dff,#8fe8ff)"></i></div><span class="val">' + U.fmt(p.mp) + ' / ' + U.fmt(st.mpMax) + '</span></div>' +
      '<div class="bar-row"><span class="lbl">EXP</span><div class="bar exp" style="flex:1"><i style="width:' + percent + '%"></i></div><span class="val">' + (p.level >= D.MAX_LEVEL ? 'MAX' : U.fmt(p.exp) + ' / ' + U.fmt(expNeed)) + '</span></div>' +
      '<div class="stat-grid">' +
      '<div><span>공격력</span><b>' + U.fmt(st.atk) + '</b></div>' +
      '<div><span>방어력</span><b>' + U.fmt(st.def) + '</b></div>' +
      '<div><span>치명타</span><b>' + (st.crit * 100).toFixed(1) + '%</b></div>' +
      '<div><span>이동속도</span><b>' + U.fmt(st.spd) + '</b></div>' +
      '</div>' +
      '<button class="btn btn-ghost btn-block btn-sm" style="margin-top:12px" onclick="C.UI.openInventory()">🎒 인벤토리 / 장비</button>' +
      '</div></div>' +

      '<div class="panel card club-card">' +
      '<div class="card-h"><span class="ico">🪵</span> 장착 무기 <span class="line"></span><span class="tiny" style="color:' + D.RARITY[w.rarity].color + '">' + D.RARITY[w.rarity].name + '</span></div>' +
      '<div class="club-title"><div><div class="club-name">' + w.name + '</div><div class="tiny dim">' + (D.CATS[w.cat] ? D.CATS[w.cat].name : '') + '</div></div>' +
      '<div class="club-lv">+' + (ws.broken ? '파괴' : ws.lv) + '</div></div>' +
      '<div class="club-meta">' +
      (cs.lv >= 30 ? '<span class="tag gold">몽둥이 +' + cs.lv + '</span>' : '') +
      (ws.tr ? '<span class="tag violet">초월 ' + C.Enhance.roman(ws.tr) + '</span>' : '') +
      (w.ranged ? '<span class="tag">원거리</span>' : '<span class="tag dim">근접</span>') +
      '</div>' +
      '<div class="mini-progress"><i style="width:' + Math.min(100, (ws.lv / 99) * 100) + '%"></i></div>' +
      '<div class="club-note">' + (ws.broken ? '⚠️ 무기가 파괴되었습니다. 복원의 주문서로 되살리세요.' : '최고 기록: +' + Math.max(cs.best || 0, cs.lv) + (p.bestClub ? ' · 역대 +' + p.bestClub : '')) + '</div>' +
      '<button class="btn btn-primary btn-block btn-sm" style="margin-top:11px" onclick="C.UI.openForge()">🔥 대장간에서 강화</button>' +
      '</div></div>' +

      /* 중앙 */
      '<div class="lobby-col second">' +
      '<div class="panel card">' +
      '<div class="card-h"><span class="ico">⚔️</span> 모험 <span class="line"></span><span class="tiny dim">' + (C.Game.autoHunt ? '자동 사냥 ON' : '') + '</span></div>' +
      '<div class="action-grid">' +
      '<button class="action-btn violet" onclick="C.Multi.openLobby()"><span class="ab-ico">🌐</span><span class="ab-title">멀티 플레이</span><span class="ab-sub">방 만들기 · 코드 입장 · 보스 협동</span><span class="ab-tag tag ' + (C.Net && C.Net.online ? 'green' : 'dim') + '">' + (C.Net && C.Net.online ? '온라인' : '오프라인') + '</span></button>' +
      '<button class="action-btn" onclick="C.UI.openBossList()"><span class="ab-ico">🐉</span><span class="ab-title">보스 던전</span><span class="ab-sub">텔레그래프를 피해 처치하라</span><span class="ab-tag tag red">' + Object.keys(p.bosses || {}).length + ' / 11</span></button>' +
      '<button class="action-btn gold" onclick="C.UI.openForge()"><span class="ab-ico">🔥</span><span class="ab-title">대장간</span><span class="ab-sub">+0 → +99, 그리고 초월</span><span class="ab-tag tag gold">강화</span></button>' +
      '<button class="action-btn violet" onclick="C.UI.openCodex()"><span class="ab-ico">📖</span><span class="ab-title">도감</span><span class="ab-sub">직업 · 히든 · 몬스터 · 연대기</span><span class="ab-tag tag violet">기록</span></button>' +
      '<button class="action-btn" onclick="C.UI.openShop()"><span class="ab-ico">🏪</span><span class="ab-title">상점</span><span class="ab-sub">구매 · 판매 · 자동 해금</span><span class="ab-tag tag dim">상점</span></button>' +
      '<button class="action-btn violet" onclick="C.UI.openGuild()"><span class="ab-ico">🏰</span><span class="ab-title">길드</span><span class="ab-sub">버프 · 미션 · 길드 상점</span><span class="ab-tag tag violet">' + (p.guild ? 'Lv.' + C.Guild.levelOf(C.Guild.guildOf(p)) : '가입') + '</span></button>' +
      '<button class="action-btn" onclick="C.UI.openParty()"><span class="ab-ico">🧑‍🤝‍🧑</span><span class="ab-title">동료</span><span class="ab-sub">AI 파티와 함께 전투</span><span class="ab-tag tag green">' + (p.party ? p.party.length : 0) + ' / ' + (p.guild && C.Guild.levelOf(C.Guild.guildOf(p)) >= 5 ? 3 : 2) + '</span></button>' +
      '</div>' +
      '<div class="card-h" style="margin-top:16px"><span class="ico">🗺️</span> 사냥터 <span class="line"></span><span class="tiny dim">레벨에 따라 개방</span></div>' +
      '<div class="hunt-grid">' + this.zoneCards(p) + '</div>' +
      '</div>' +

      '<div class="panel card">' +
      '<div class="card-h"><span class="ico">📜</span> 지역 퀘스트 <span class="line"></span></div>' +
      this.questList(p) +
      '</div>' +
      '</div>' +

      /* 우측 */
      '<div class="lobby-col third">' +
      this.guildCard(p) +
      '<div class="panel card">' +
      '<div class="card-h"><span class="ico">🌌</span> 히든 직업 <span class="line"></span><span class="tiny">' + p.hidden.length + ' / ' + D.HIDDEN_JOBS.length + '</span></div>' +
      this.hiddenList(p) +
      '<button class="btn btn-ghost btn-block btn-sm" style="margin-top:10px" onclick="C.UI.openCodex(\'hidden\')">전체 조건 보기</button>' +
      '</div>' +
      (C.Jobs.canPromote(p) ? '<div class="panel card" style="border-color:rgba(245,196,81,.5);box-shadow:0 0 30px rgba(245,196,81,.12)">' +
        '<div class="card-h"><span class="ico">✨</span> 전직 가능 <span class="line"></span></div>' +
        '<p class="tiny dim" style="line-height:1.6">Lv.' + p.level + ' 달성! 새로운 직업으로 전직할 수 있습니다.</p>' +
        '<button class="btn btn-primary btn-block btn-sm" style="margin-top:10px" onclick="C.UI.openPromote()">전직하기</button></div>' : '') +
      (C.Enhance.rebirthReady(p) ? '<div class="panel card" style="border-color:rgba(167,123,255,.5)">' +
        '<div class="card-h"><span class="ico">🕳️</span> 크로노 회귀 <span class="line"></span></div>' +
        '<p class="tiny dim" style="line-height:1.6">몽둥이가 +99에 도달했습니다. 모든 것을 되돌리고 더 강해질 수 있습니다.</p>' +
        '<button class="btn btn-block btn-sm" style="margin-top:10px;background:linear-gradient(180deg,#c3aaff,#7b4fd6);color:#1a0e2e" onclick="C.UI.openRebirth()">회귀하기</button></div>' : '') +
      '<div class="panel card">' +
      '<div class="card-h"><span class="ico">🎓</span> 도움말 <span class="line"></span></div>' +
      '<p class="tiny dim" style="line-height:1.7">WASD/방향키 이동 · Space 공격 · Shift 대시 · 1~5 스킬<br>모바일: 조이스틱 + 버튼<br>강화 실패는 +40부터 무기를 파괴할 수 있습니다. 보호의 주문서를 챙기세요.</p>' +
      '<button class="btn btn-ghost btn-block btn-sm" style="margin-top:10px" onclick="C.UI.startTutorial(false, true)">🎓 튜토리얼 다시 보기</button>' +
      '</div></div>';

    document.getElementById('lobby-main').innerHTML = html;
    this.tutRender();
    this.cloudBadge();
    if (C.Game.updateLobbyPreview) C.Game.updateLobbyPreview();
  };

  UI.renderLobbyIf = function () { if (this.screen === 'lobby') this.renderLobby(); };

  UI.guildCard = function (p) {
    var g = C.Guild.guildOf(p);
    if (!g) {
      return '<div class="panel card"><div class="card-h"><span class="ico">🏰</span> 길드 <span class="line"></span><span class="tiny dim">미가입</span></div>' +
        '<p class="tiny dim" style="line-height:1.6">길드에 가입하면 공격력·골드·경험치 버프와 길드 미션, 길드 상점을 이용할 수 있습니다.</p>' +
        '<button class="btn btn-ghost btn-block btn-sm" style="margin-top:10px" onclick="C.UI.openGuild()">길드 찾기 / 만들기</button></div>';
    }
    var lv = C.Guild.levelOf(g), b = C.Guild.buffs(p);
    return '<div class="panel card" style="border-color:rgba(167,123,255,.35)">' +
      '<div class="card-h"><span class="ico">' + (g.emblem || '🏰') + '</span> ' + U.esc(g.name) + ' <span class="line"></span><span class="tiny">Lv.' + lv + '</span></div>' +
      '<div class="tiny dim" style="line-height:1.6">공격 +' + Math.round(b.atk * 100) + '% · 골드 +' + Math.round(b.gold * 100) + '% · 경험치 +' + Math.round(b.exp * 100) + '% · 드롭 +' + Math.round(b.drop * 100) + '%</div>' +
      '<div class="mini-progress"><i style="width:' + Math.min(100, (g.xp % 200) / 200 * 100) + '%"></i></div>' +
      '<div class="tiny dim" style="margin-top:6px">길드 포인트 <b style="color:#cbb2ff">' + U.fmt(p.guildPoints || 0) + '</b> · 멤버 ' + C.Guild.members(g).length + '명</div>' +
      '<button class="btn btn-block btn-sm" style="margin-top:9px" onclick="C.UI.openGuild()">길드 열기</button></div>';
  };

  UI.zoneCards = function (p) {
    return D.ZONES.map(function (z) {
      var locked = p.level < z.reqLevel;
      var kills = (p.zoneKills && p.zoneKills[z.id]) || 0;
      var q = null;
      if (D.ZONES) q = null;
      return '<button class="hunt-card' + (locked ? ' locked' : '') + '" onclick="C.Game.startHunt(\'' + z.id + '\')">' +
        '<span class="z-emoji">' + z.emoji + '</span>' +
        '<span class="z-name">' + z.name + '</span>' +
        '<span class="z-req">' + (locked ? '🔒 Lv.' + z.reqLevel + ' 필요' : 'Lv.' + z.reqLevel + '+ · ' + U.fmt(kills) + ' 처치') + '</span>' +
        '<span class="z-bar"><i style="width:' + Math.min(100, kills / 30 * 100) + '%"></i></span>' +
        '</button>';
    }).join('');
  };

  UI.questList = function (p) {
    var out = '';
    D.ZONES.forEach(function (z) {
      var q = C.Prog.questState(p, z);
      if (q.done) {
        out += '<div class="quest-item done"><div class="q-top"><span>' + z.name + '</span><span>완료</span></div>' +
          '<div class="q-desc">모든 퀘스트 완료</div></div>';
      } else {
        out += '<div class="quest-item"><div class="q-top"><span>' + z.name + '</span><span>' + U.fmt(q.kills) + ' / ' + U.fmt(q.next) + '</span></div>' +
          '<div class="q-desc">' + z.quest.name + ' — ' + (q.claimed + 1) + '단계</div>' +
          '<div class="q-reward">보상: ' + U.fmt(z.quest.gold[q.claimed]) + ' G · 강화석 ' + z.quest.stone[q.claimed] + '</div></div>';
      }
    });
    return out;
  };

  UI.hiddenList = function (p) {
    return D.HIDDEN_JOBS.slice(0, 5).map(function (hj) {
      var unlocked = p.hidden.indexOf(hj.id) >= 0;
      if (hj.secret) {
        return '<div class="hidden-hint"><div class="hh-top"><span style="color:#ffb6ea;letter-spacing:.12em">???</span><span class="tiny">???</span></div>' +
          '<div class="hh-bar"><i style="width:0%"></i></div></div>';
      }
      var pr = C.Jobs.progress(p, hj);
      return '<div class="hidden-hint"><div class="hh-top"><span' + (unlocked ? ' style="color:#cbb2ff"' : '') + '>' + (unlocked ? hj.name : hj.name) + '</span>' +
        '<span class="tiny">' + (unlocked ? '해금' : U.fmt(pr.cur) + '/' + U.fmt(pr.max)) + '</span></div>' +
        '<div class="hh-bar"><i style="width:' + (pr.cur / pr.max * 100) + '%"></i></div></div>';
    }).join('');
  };

  /* ═════════ 토스트 / 배너 ═════════ */
  UI.toast = function (msg, type) {
    var host = document.getElementById('toasts');
    if (!host) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.innerHTML = msg;
    host.appendChild(el);
    setTimeout(function () { el.style.transition = 'opacity .3s'; el.style.opacity = '0'; setTimeout(function () { el.remove(); }, 320); }, 2600);
    while (host.children.length > 4) host.firstChild.remove();
  };

  UI.levelBanner = function (lv) {
    var el = document.createElement('div');
    el.className = 'levelup-banner';
    el.innerHTML = '<div class="lu-t">LEVEL UP</div><div class="lu-v">' + lv + '</div>';
    document.getElementById('app').appendChild(el);
    setTimeout(function () { el.remove(); }, 2500);
    this.renderLobbyIf();
  };

  UI.hiddenUnlock = function (hj) {
    var secret = hj.secret;
    this.toast((secret ? '???' : hj.name) + ' 각성! (도감에서 확인)', 'violet');
    if (this.screen === 'game') { this._pendingHidden = hj; return; }
    this.open({
      title: secret ? '??? 각성' : '히든 직업 해금!', narrow: true,
      build: function () {
        return {
          body: '<div style="text-align:center;padding:8px 0 4px">' +
            '<div style="font-size:44px;filter:drop-shadow(0 0 18px rgba(167,123,255,.7))">' + (secret ? '👊' : hj.icon) + '</div>' +
            '<div style="font-size:22px;font-weight:900;margin-top:8px;color:' + hj.color + '">' + (secret ? '???' : hj.name) + '</div>' +
            '<div class="tag violet" style="margin-top:6px">히든 직업 각성</div>' +
            '<p class="tiny dim" style="margin-top:12px;line-height:1.7">' + hj.desc + '</p>' +
            '<p class="tiny" style="margin-top:8px;color:#9df3c8">고유 스킬: ' + (D.SKILLS[hj.skill] ? (secret ? '???' : D.SKILLS[hj.skill].name) : '') + ' 획득</p>' +
            '</div>',
          footer: '<button class="btn btn-primary btn-block" onclick="C.UI.close();C.UI.openCodex(\'hidden\')">도감에서 보기</button>'
        };
      }
    });
    if (secret) this.toast('알 수 없는 힘이 각성했습니다...', 'violet');
  };

  /* ═════════ 모달 ═════════ */
  UI.open = function (opts) {
    modalOpts = opts;
    this.modalOpen = true;
    var root = document.getElementById('modal-root');
    root.classList.remove('hidden');
    root.innerHTML = '<div class="modal' + (opts.wide ? ' wide' : '') + (opts.narrow ? ' narrow' : '') + '" role="dialog">' +
      '<div class="modal-h"><h3>' + (opts.icon || '') + ' ' + opts.title + '</h3>' +
      (opts.sub ? '<span class="sub">' + opts.sub + '</span>' : '') +
      '<button class="modal-x" onclick="C.UI.close()">✕</button></div>' +
      '<div class="modal-b" id="modal-body"></div>' +
      '<div class="modal-f" id="modal-foot"></div></div>';
    this.refresh();
    C.Audio.play('ui');
  };

  UI.refresh = function () {
    if (!modalOpts) return;
    var out = modalOpts.build ? modalOpts.build() : { body: modalOpts.body || '', footer: modalOpts.footer || '' };
    if (typeof out === 'string') out = { body: out, footer: modalOpts.footer || '' };
    var body = document.getElementById('modal-body');
    var foot = document.getElementById('modal-foot');
    if (body) body.innerHTML = out.body || '';
    if (foot) {
      foot.innerHTML = out.footer || '';
      foot.style.display = (out.footer ? 'flex' : 'none');
    }
  };

  UI.close = function () {
    this.modalOpen = false;
    modalOpts = null;
    var root = document.getElementById('modal-root');
    if (root) { root.classList.add('hidden'); root.innerHTML = ''; }
    if (this.afterClose) { var f = this.afterClose; this.afterClose = null; f(); }
  };

  UI.confirm = function (title, msg, cb, danger) {
    this.open({
      title: title, narrow: true,
      build: function () {
        return {
          body: '<p style="font-size:13.5px;line-height:1.7;color:#c8d6ef">' + msg + '</p>',
          footer: '<button class="btn btn-ghost" onclick="C.UI.close()">취소</button>' +
            '<button class="btn ' + (danger ? 'btn-danger' : 'btn-primary') + '" id="confirm-yes">확인</button>'
        };
      }
    });
    var self = this;
    setTimeout(function () {
      var btn = document.getElementById('confirm-yes');
      if (btn) btn.onclick = function () { self.close(); cb(); };
    }, 30);
  };

  /* ═════════ 스토리 ═════════ */
  UI.playStory = function (id, cb) {
    var st = D.STORY[id];
    if (!st) { if (cb) cb(); return; }
    if (C.Settings.data.skipStory) { if (cb) cb(); return; }
    storyState = { id: id, lines: st.lines.slice(), i: 0, chars: 0, done: false, cb: cb, speed: 34, timer: null };
    var root = document.getElementById('story-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'story-root';
      document.getElementById('app').appendChild(root);
    }
    root.className = 'story-overlay';
    var kicker = id === 'intro' ? 'PROLOGUE' : id === 'rebirth' ? 'CHRONO REBIRTH' : 'BOSS ENCOUNTER';
    root.innerHTML = '<canvas id="story-bg"></canvas><div class="story-vignette"></div>' +
      '<div class="story-box"><div class="story-portrait-wrap"><canvas id="story-portrait" width="300" height="300"></canvas></div>' +
      '<div class="story-content"><div class="story-title">' + kicker + '</div>' +
      '<div class="story-name" id="story-name"></div>' +
      '<div class="story-text" id="story-text"></div>' +
      '<div class="story-foot"><span class="story-hint">클릭 / Space로 계속</span>' +
      '<button class="btn btn-ghost btn-sm" id="story-skip">건너뛰기 ⏭</button>' +
      '<button class="btn btn-primary btn-sm" id="story-next">다음 ▶</button></div></div></div>';
    var self = this;
    root.onclick = function (e) { if (e.target.id !== 'story-skip') self.storyNext(); };
    document.getElementById('story-skip').onclick = function (e) { e.stopPropagation(); self.storyEnd(); };
    document.getElementById('story-next').onclick = function (e) { e.stopPropagation(); self.storyNext(); };
    this.storyLine();
  };

  UI.storyLine = function () {
    if (!storyState) return;
    var line = storyState.lines[storyState.i];
    if (!line) { this.storyEnd(); return; }
    var nameEl = document.getElementById('story-name');
    var textEl = document.getElementById('story-text');
    var nm = line.who === 'hero' ? (C.Game.player ? C.Game.player.name : '나') : (line.name || (line.who === 'narrator' ? '' : '???'));
    nameEl.textContent = nm;
    nameEl.style.color = line.who === 'hero' ? '#8fe8ff' : line.who === 'boss' ? '#ff9aa3' : '#c3aaff';
    storyState.chars = 0;
    textEl.textContent = '';
    clearInterval(storyState.timer);
    storyState.full = line.text;
    var self = this;
    storyState.timer = setInterval(function () {
      storyState.chars += 2;
      textEl.textContent = storyState.full.slice(0, storyState.chars);
      if (storyState.chars >= storyState.full.length) {
        clearInterval(storyState.timer);
        storyState.done = true;
      }
    }, 18);
    this.drawStoryPortrait(line);
    this.drawStoryBg(line);
  };

  UI.drawStoryBg = function (line) {
    var cv = document.getElementById('story-bg');
    if (!cv) return;
    var w = window.innerWidth, h = window.innerHeight;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    var c = cv.getContext('2d');
    c.clearRect(0, 0, w, h);
    var col = line.who === 'boss' ? ((D.BMAP[storyState.id] || {}).color || '#a77bff') : line.who === 'hero' ? '#5ce1ff' : '#a77bff';
    var g = c.createRadialGradient(w * 0.72, h * 0.56, 20, w * 0.62, h * 0.5, Math.max(w, h) * 0.75);
    g.addColorStop(0, U.hexA(col, 0.16));
    g.addColorStop(0.45, U.hexA(col, 0.05));
    g.addColorStop(1, 'rgba(4,6,12,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.save();
    c.globalAlpha = 0.16;
    if (line.who === 'boss') {
      var bdef = D.BMAP[storyState.id] || D.BMAP.slimeking;
      var fake = { def: bdef, x: w * 0.74, y: h * 0.62, r: Math.min(w, h) * 0.19, t: 0.6, hitFlash: 0, enraged: false, shield: 0, stun: 0, say: null, sayT: 0, phase: 1 };
      C.Art.drawBoss(c, fake, 0.8);
    } else if (line.who === 'hero') {
      var p = C.Game.player;
      if (p) {
        var ws = C.W.equippedState(p);
        c.translate(w * 0.72, h * 0.66);
        var sc = Math.min(5.4, h / 140);
        C.Art.drawHero(c, 0, 0, 1, -0.25, C.W.equipped(p), ws.lv, ws.tr, { t: 1, walk: 0, scale: sc, jobId: p.jobId, app: p.appearance || null });
      }
    }
    c.restore();
  };

  UI.drawStoryPortrait = function (line) {
    var cv = document.getElementById('story-portrait');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 300, 300);
    ctx.save();
    var g = ctx.createRadialGradient(150, 150, 10, 150, 150, 160);
    g.addColorStop(0, 'rgba(92,225,255,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 300, 300);
    if (line.who === 'boss') {
      var bossId = storyState.id;
      var bdef = D.BMAP[bossId] || D.BMAP.slimeking;
      var fake = { def: bdef, x: 150, y: 190, r: bdef.r * 0.75, t: 0, hitFlash: 0, enraged: false, shield: 0, stun: 0, say: null, sayT: 0, phase: 1 };
      C.Art.drawBoss(ctx, fake, 1.2);
    } else if (line.who === 'hero') {
      var p = C.Game.player;
      var w = C.W.equipped(p), ws = C.W.getState ? C.W.equippedState(p) : C.W.state(p, p.weapon);
      ctx.translate(150, 210);
      ctx.scale(2.6, 2.6);
      C.Art.drawHero(ctx, 0, 0, 1, -0.25, w, ws.lv, C.W.equippedState(p).tr, { t: 1, walk: 0, scale: 1, jobId: p.jobId, app: p.appearance || null });
    } else {
      ctx.fillStyle = '#c3aaff'; ctx.font = '900 90px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(line.who === 'elder' ? '🧓' : '📖', 150, 180);
    }
    ctx.restore();
  };

  UI.storyNext = function () {
    if (!storyState) return;
    var textEl = document.getElementById('story-text');
    if (!storyState.done) {
      clearInterval(storyState.timer);
      textEl.textContent = storyState.full;
      storyState.done = true;
      return;
    }
    if (storyState.i >= storyState.lines.length - 1) { this.storyEnd(); return; }
    storyState.i++;
    this.storyLine();
  };

  UI.storyEnd = function () {
    if (!storyState) return;
    clearInterval(storyState.timer);
    var cb = storyState.cb;
    var root = document.getElementById('story-root');
    if (root) { root.className = ''; root.innerHTML = ''; }
    storyState = null;
    if (cb) cb();
  };

  UI.storyOpen = function () { return !!storyState; };

  /* ═════════ 튜토리얼 ═════════ */
  UI.buildTutorialHost = function () {
    var host = document.getElementById('tutorial-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'tutorial-host';
      document.getElementById('app').appendChild(host);
    }
    tutEl = host;
  };

  UI.startTutorial = function (fromSave, replay) {
    var p = C.Game.player;
    if (!p) return;
    if (replay) {
      p.tutorial = { active: true, done: false, step: 0, claimed: p.tutorial ? p.tutorial.claimed : {}, replay: true };
    }
    if (!p.tutorial || !p.tutorial.active) return;
    this.tut.active = true;
    this.tut.step = p.tutorial.step || 0;
    this.tut.count = 0;
    this.tut.moved = 0;
    C.Game.startTutorialWorld();
    this.tutRender();
  };

  UI.tutCfg = function () { return D.TUTORIAL[this.tut.step] || null; };

  UI.tutEvent = function (type) {
    if (!this.tut.active) return;
    var cfg = this.tutCfg();
    if (!cfg) return;
    if (type === 'attack') {
      if (cfg.id !== 'attack') {
        if (cfg.id === 'move' || cfg.id === 'skill') this.tut.count++;
        return;
      }
      this.tut.count++;
    } else if (type === 'skill') {
      if (cfg.id === 'skill') this.tut.count++;
      else return;
    } else if (type === 'forge') {
      if (cfg.id === 'forge') this.tutCompleteStep();
      return;
    } else if (type === 'hunt') {
      if (cfg.id === 'hunt') this.tutCompleteStep();
      return;
    } else if (type === 'codex') {
      if (cfg.id === 'codex') this.tutCompleteStep();
      return;
    }
    this.tutRender();
    var need = cfg.count || 1;
    if (this.tut.count >= need) {
      if (cfg.id === 'move') this.tutCompleteStep();
      else if (cfg.id === 'attack') this.tutCompleteStep();
      else if (cfg.id === 'skill') this.tutCompleteStep();
    }
  };

  UI.tutMove = function (dist) {
    if (!this.tut.active) return;
    var cfg = this.tutCfg();
    if (!cfg || cfg.id !== 'move') return;
    this.tut.moved += dist;
    this.tutRender();
    if (this.tut.moved > 260) this.tutCompleteStep();
  };

  UI.tutCompleteStep = function () {
    if (!this.tut.active) return;
    var p = C.Game.player;
    var cfg = this.tutCfg();
    if (!cfg) { this.tut.active = false; this.tutRender(); return; }
    var claimed = p.tutorial.claimed || (p.tutorial.claimed = {});
    if (!p.tutorial.replay && !claimed[cfg.id]) {
      claimed[cfg.id] = true;
      this.grantTutReward(cfg.reward);
    }
    this.tut.step++;
    this.tut.count = 0;
    this.tut.moved = 0;
    p.tutorial.step = this.tut.step;
    if (this.tut.step >= D.TUTORIAL.length) {
      this.tut.active = false;
      p.tutorial.active = false;
      p.tutorial.done = true;
      p.tutorial.replay = false;
      this.tutRender();
      this.toast('🎓 튜토리얼 완료! 이제 모험을 떠나세요.', 'gold');
      C.Audio.play('levelup');
      C.Game.autosave();
      return;
    }
    C.Game.autosave();
    this.tutRender();
    C.Audio.play('enhance');
    var next = D.TUTORIAL[this.tut.step];
    if (next.id === 'forge') { this.toast('대장간으로 이동해 몽둥이를 강화하세요.', 'gold'); }
    if (next.id === 'codex') { this.toast('도감에서 히든 직업 조건을 확인하세요.', 'violet'); }
  };

  UI.grantTutReward = function (rw) {
    if (!rw) return;
    var p = C.Game.player;
    var parts = [];
    if (rw.gold) { p.gold += rw.gold; parts.push(U.fmt(rw.gold) + ' G'); }
    if (rw.stone) { p.stones += rw.stone; parts.push('강화석 ' + rw.stone); }
    if (rw.item) { C.Prog.giveItem(p, rw.item, rw.n || 1); parts.push(D.ITEMS[rw.item].name + ' x' + (rw.n || 1)); }
    if (parts.length) this.toast('🎁 튜토리얼 보상: ' + parts.join(', '), 'gold');
  };

  UI.tutRender = function () {
    if (!tutEl) this.buildTutorialHost();
    if (!this.tut.active) { if (tutEl) tutEl.innerHTML = ''; return; }
    var cfg = this.tutCfg();
    if (!cfg) { tutEl.innerHTML = ''; return; }
    var total = D.TUTORIAL.length;
    var dots = '';
    for (var i = 0; i < total; i++) dots += '<i class="' + (i < this.tut.step ? 'done' : i === this.tut.step ? 'on' : '') + '"></i>';
    var need = cfg.count || 1;
    var val = cfg.id === 'move' ? Math.min(this.tut.moved, 260) : this.tut.count;
    var maxV = cfg.id === 'move' ? 260 : need;
    var prog = cfg.id === 'move' ? (val / 260 * 100) : Math.min(100, this.tut.count / need * 100);
    var countText = cfg.id === 'move' ? (this.tut.moved > 260 ? '완료' : Math.round(this.tut.moved) + ' / 260') : Math.min(this.tut.count, need) + ' / ' + need;
    var reward = '';
    if (cfg.reward && !(C.Game.player.tutorial.claimed || {})[cfg.id] && !C.Game.player.tutorial.replay) {
      var rw = cfg.reward;
      reward = '<span class="tut-reward">🎁 ' + (rw.gold ? U.fmt(rw.gold) + 'G ' : '') + (rw.stone ? '💎' + rw.stone + ' ' : '') + (rw.item ? D.ITEMS[rw.item].icon + 'x' + (rw.n || 1) : '') + '</span>';
    }
    var backBtn = cfg.id === 'back' ? '<button class="btn btn-primary btn-sm" onclick="C.Game.leaveTutorialWorld()">마을로</button>' :
      cfg.id === 'forge' ? '<button class="btn btn-primary btn-sm" onclick="C.UI.openForge()">대장간 열기</button>' : '';
    var btnText = cfg.id === 'back' ? '' : cfg.id === 'forge' ? '' : cfg.id === 'codex' ? '' : '';
    tutEl.innerHTML = '<div class="tut"><div class="tut-top"><span class="tut-step">STEP ' + (this.tut.step + 1) + ' / ' + total + '</span>' +
      '<span class="tut-dots">' + dots + '</span>' +
      '<button class="tut-skip" onclick="C.UI.tutSkip()">건너뛰기</button></div>' +
      '<div class="tut-title">' + cfg.title + '</div>' +
      '<div class="tut-desc">' + cfg.desc + '</div>' +
      '<div class="tut-foot"><div class="tut-prog"><i style="width:' + prog + '%"></i></div>' +
      '<span class="tut-count">' + countText + '</span>' + (backBtn || '') + '</div>' +
      (reward ? '<div style="margin-top:7px;display:flex;align-items:center;gap:6px">' + reward + '</div>' : '') +
      '</div>';
  };

  UI.tutSkip = function () {
    var p = C.Game.player;
    if (!p) return;
    p.tutorial.active = false;
    p.tutorial.done = true;
    p.tutorial.replay = false;
    this.tut.active = false;
    this.tutRender();
    this.toast('튜토리얼을 건너뛰었습니다.', 'dim');
    C.Game.autosave();
    if (C.Game.world && C.Game.world.kind === 'tutorial') C.Game.toLobby();
  };

  UI.tutSync = function () {
    var p = C.Game.player;
    if (!p) return;
    if (p.tutorial && p.tutorial.active && !p.tutorial.done) {
      this.tut.active = true;
      this.tut.step = p.tutorial.step || 0;
      this.tutRender();
    } else this.tut.active = false;
  };

  /* ═════════ HUD ═════════ */
  UI.buildHUD = function () {
    var hud = document.getElementById('hud');
    var touch = document.getElementById('touch');
    if (!hud) return;
    hud.innerHTML =
      '<div class="hud-tl">' +
      '<div class="hud-name-row"><div class="hud-lv" id="hud-lv">1</div><div class="hud-who"><div class="hud-nm" id="hud-name">-</div><div class="hud-jb" id="hud-job">-</div></div></div>' +
      '<div class="hud-bars"><div class="hud-bar hp" id="hud-hpbar"><i id="hud-hp" style="width:100%"></i><div class="txt" id="hud-hptxt"></div></div>' +
      '<div class="hud-bar" style="height:8px"><i id="hud-mp" style="width:100%;background:linear-gradient(180deg,#7fc8ff,#3d6bd6)"></i></div>' +
      '<div class="hud-bar exp"><i id="hud-exp" style="width:0%"></i></div></div></div>' +
      '<div class="hud-tr"><div class="hud-zone"><span id="hud-zone">-</span><span class="zk" id="hud-zkill"></span></div>' +
      '<button class="hud-btn" id="hud-auto" title="자동 사냥" onclick="C.Game.toggleAuto()">🤖</button>' +
      '<button class="hud-btn" title="설정" onclick="C.Game.pauseMenu()">⏸</button>' +
      '<button class="hud-btn" title="나가기" onclick="C.Game.confirmLeave()">🚪</button></div>' +
      '<div class="boss-bar hidden" id="bossbar"><div class="bn"><span id="boss-name">BOSS</span><span class="phase" id="boss-phase"></span></div>' +
      '<div class="bh"><i id="boss-hp" style="width:100%"></i><div class="txt" id="boss-hptxt"></div></div></div>' +
      '<div class="hud-loot" id="hud-loot"></div>' +
      '<div class="danger-vignette" id="danger-vig"></div>' +
      '<div class="hud-skillbar" id="skillbar"></div>' +
      '<div class="multi-hud hidden" id="multi-hud"></div>' +
      '<div class="multi-chatlog hidden" id="multi-chatlog"></div>' +
      '<div class="multibar hidden" id="multibar">' +
      '<button class="hud-btn" title="채팅" onclick="C.Multi.openChat()">💬</button>' +
      '<button class="hud-btn" title="이모지" onclick="C.Multi.toggleEmoji()">😀</button>' +
      '<button class="hud-btn" title="방 정보" onclick="C.Multi.openLobby()">🌐</button>' +
      '</div>' +
      '<div class="chatbar hidden" id="chatbar"><input id="chat-input" class="input" maxlength="120" placeholder="메시지를 입력하고 Enter" ' +
      'onkeydown="if(event.key===\'Enter\'){event.preventDefault();event.stopPropagation();C.Multi.sendChatInput()}else if(event.key===\'Escape\'){C.Multi.closeChat()}">' +
      '<button class="btn btn-primary btn-sm" onclick="C.Multi.sendChatInput()">전송</button>' +
      '<button class="btn btn-ghost btn-sm" onclick="C.Multi.closeChat()">✕</button></div>' +
      '<div class="emojibar hidden" id="emojibar">' +
      ['😀', '👍', '😆', '😭', '🔥', '❤️', '👏', '😱'].map(function (e) { return '<button class="emo-btn" onclick="C.Multi.sendEmoji(\'' + e + '\')">' + e + '</button>'; }).join('') +
      '</div>';
    touch.innerHTML =
      '<div class="joy-zone" id="joyzone" data-ctrl="joy"><div class="joy-knob" id="joyknob"></div></div>' +
      '<div class="touch-btns" id="touchbtns">' +
      '<button class="tbtn dash" id="btn-dash" data-ctrl="dash">⚡<span class="lbl">대시</span></button>' +
      '<button class="tbtn atk" id="btn-atk" data-ctrl="atk">💥<span class="lbl">공격</span></button></div>';
    this.renderSkillbar();
    if (C.Game && C.Game.bindSkillButtons) C.Game.bindSkillButtons();
    this.isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window.innerWidth < 820;
    if (C.Game && C.Game.syncTouchUI) C.Game.syncTouchUI();
    if (C.Multi && C.Multi.room) C.Multi.renderHud();
  };

  UI.renderSkillbar = function () {
    var host = document.getElementById('skillbar');
    if (!host || !C.Game.player) return;
    var p = C.Game.player;
    var skills = C.Jobs.skills(p);
    var html = '';
    for (var i = 0; i < 5; i++) {
      var id = skills[i];
      if (!id) {
        html += '<div class="slot-box locked"><span class="key">' + (i + 1) + '</span><span style="opacity:.4">🔒</span><span class="sname">히든</span></div>';
        continue;
      }
      var sk = D.SKILLS[id];
      html += '<div class="slot-box' + (i === 4 ? ' unique' : '') + '" id="skill-' + i + '" data-skill="' + i + '" title="' + sk.name + ': ' + sk.desc + '">' +
        '<span class="key">' + (i + 1) + '</span><span>' + sk.icon + '</span>' +
        '<div class="cdmask" id="cd-' + i + '" style="display:none"></div>' +
        '<div class="cd" id="cdt-' + i + '" style="display:none"></div>' +
        '<span class="sname">' + sk.name + '</span></div>';
    }
    host.innerHTML = html;
    if (C.Game && C.Game.bindSkillButtons) C.Game.bindSkillButtons();
  };

  UI.updateHUD = function (world) {
    var pl = world.player, p = world.pdata;
    if (!pl) return;
    var st = pl.stats;
    var lv = document.getElementById('hud-lv');
    if (!lv) return;
    lv.textContent = p.level;
    document.getElementById('hud-name').textContent = p.name;
    var job = D.JOBS[p.jobId];
    document.getElementById('hud-job').textContent = job ? job.name : '';
    var hpP = U.clamp(pl.hp / st.hpMax * 100, 0, 100);
    document.getElementById('hud-hp').style.width = hpP + '%';
    document.getElementById('hud-hpbar').classList.toggle('low', hpP < 30);
    document.getElementById('hud-hptxt').textContent = Math.ceil(pl.hp) + ' / ' + Math.ceil(st.hpMax);
    document.getElementById('hud-mp').style.width = U.clamp(pl.mp / st.mpMax * 100, 0, 100) + '%';
    var need = D.expNeed(p.level);
    document.getElementById('hud-exp').style.width = (p.level >= D.MAX_LEVEL ? 100 : U.clamp(p.exp / need * 100, 0, 100)) + '%';

    var zoneName = world.zone ? world.zone.name : (world.boss ? '보스: ' + world.boss.def.name : '');
    document.getElementById('hud-zone').textContent = zoneName;
    document.getElementById('hud-zkill').textContent = world.boss ? '' : '처치 ' + world.kills;
    var autoBtn = document.getElementById('hud-auto');
    if (autoBtn) autoBtn.classList.toggle('on', C.Game.autoHunt);

    /* 스킬 쿨 */
    var skills = C.Jobs.skills(p);
    for (var i = 0; i < 5; i++) {
      var box = document.getElementById('skill-' + i);
      if (!box) continue;
      var id = skills[i];
      if (!id) continue;
      var sk = D.SKILLS[id];
      var key = i + ':' + id;
      var left = pl.cds[key] || 0;
      var mask = document.getElementById('cd-' + i);
      var txt = document.getElementById('cdt-' + i);
      if (left > 0) {
        mask.style.display = 'block';
        mask.style.transform = 'scaleY(' + (left / (sk.cd * (1 - st.cdr))) + ')';
        txt.style.display = 'flex';
        txt.textContent = left > 1 ? Math.ceil(left) : left.toFixed(1);
      } else {
        mask.style.display = 'none';
        txt.style.display = 'none';
      }
      box.classList.toggle('ready', left <= 0);
    }

    /* 보스 바 */
    var bb = document.getElementById('bossbar');
    if (world.boss) {
      bb.classList.remove('hidden');
      var b = world.boss;
      document.getElementById('boss-name').textContent = b.def.name;
      var pct = U.clamp(b.hp / b.maxHp * 100, 0, 100);
      document.getElementById('boss-hp').style.width = pct + '%';
      document.getElementById('boss-hptxt').textContent = Math.ceil(Math.max(0, b.hp)) + ' / ' + Math.ceil(b.maxHp);
      document.getElementById('boss-phase').textContent = b.stun > 0 ? 'STUN' : b.shield > 0 ? 'SHIELD' : b.phase === 2 ? 'PHASE 2' : '';
      document.getElementById('danger-vig').style.opacity = (b.state === 'windup' ? 0.55 : 0);
    } else if (bb) {
      bb.classList.add('hidden');
    }
  };

  UI.lootFeed = function (html, color) {
    var host = document.getElementById('hud-loot');
    if (!host) return;
    var el = document.createElement('div');
    el.className = 'l';
    el.style.color = color || '#cfdcf5';
    el.innerHTML = html;
    host.appendChild(el);
    while (host.children.length > 5) host.firstChild.remove();
  };

  /* ═════════ 보스 목록 ═════════ */
  UI.openBossList = function () {
    var p = C.Game.player;
    var self = this;
    this.open({
      title: '보스 던전', sub: '던전 6 · 필드 보스 5', wide: true,
      build: function () {
        var dungeons = D.BOSSES.filter(function (b) { return b.kind === 'dungeon'; });
        var fields = D.BOSSES.filter(function (b) { return b.kind === 'field'; });
        var card = function (b) {
          var rec = (p.bosses && p.bosses[b.id]) || null;
          var locked = p.level < b.reqLevel;
          return '<button class="job-choice" style="min-height:132px;' + (locked ? 'opacity:.5' : '') + '" onclick="C.UI.startBoss(\'' + b.id + '\')">' +
            '<span class="jc-ico">' + b.emoji + '</span>' +
            '<span class="jc-name">' + b.name + '</span>' +
            '<span class="jc-desc">' + b.title + ' · Lv.' + b.reqLevel + (locked ? ' 🔒' : '') + '</span>' +
            '<span class="jc-stats">' +
            (rec ? '<span class="tag green">클리어 ' + rec.clears + '회</span>' : '<span class="tag dim">미클리어</span>') +
            (rec && rec.noHit ? '<span class="tag gold">노히트</span>' : '') +
            (rec && rec.best && rec.best <= 30 ? '<span class="tag violet">' + rec.best.toFixed(1) + '초</span>' : '') +
            '</span></button>';
        };
        return {
          body: '<div class="card-h" style="margin-bottom:8px"><span class="ico">🏰</span> 던전 보스 <span class="line"></span><span class="tiny dim">처치 시 전용 무기·재료</span></div>' +
            '<div class="job-choices" style="margin-bottom:18px">' + dungeons.map(card).join('') + '</div>' +
            '<div class="card-h" style="margin-bottom:8px"><span class="ico">🌿</span> 필드 보스 <span class="line"></span><span class="tiny dim">사냥터에서 즉시 도전</span></div>' +
            '<div class="job-choices">' + fields.map(card).join('') + '</div>'
        };
      }
    });
  };

  UI.startBoss = function (bossId) {
    var p = C.Game.player;
    var b = D.BMAP[bossId];
    if (!b) return;
    if (p.level < b.reqLevel) { this.toast('Lv.' + b.reqLevel + ' 이상 필요합니다.', 'red'); return; }
    this.close();
    C.Game.startBoss(bossId);
  };

  /* ═════════ pause menu ═════════ */
  UI.openPause = function () {
    var self = this;
    this.open({
      title: '일시정지', narrow: true,
      build: function () {
        return {
          body: '<div style="display:flex;flex-direction:column;gap:8px">' +
            '<button class="btn btn-primary btn-block" onclick="C.UI.close()">계속하기</button>' +
            '<button class="btn btn-block" onclick="C.UI.close();C.UI.openSettings()">설정</button>' +
            '<button class="btn btn-block" onclick="C.UI.close();C.UI.openCodex()">도감</button>' +
            '<button class="btn btn-danger btn-block" onclick="C.UI.close();C.Game.confirmLeave()">사냥터 나가기</button>' +
            '</div>'
        };
      }
    });
  };
})();
