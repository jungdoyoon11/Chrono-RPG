/* auth.js — 계정 · 세이브 (오프라인 localStorage + 온라인 서버 클라우드)
   ------------------------------------------------------------
   · C.Net.online 이면 서버 계정으로 로그인/회원가입하고 세이브를 클라우드에 동기화합니다.
   · 서버가 없으면 기존처럼 브라우저 localStorage 만으로 동작합니다(오프라인 폴백).
   · 기본 관리자 계정: admin / admin1234!!  (서버 최초 실행 시 자동 생성)
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U;

  var ACCOUNTS_KEY = 'chrono.accounts.v1';
  var SESSION_KEY = 'chrono.session.v1';
  var DEFAULT_ADMIN_PW = 'admin1234!!';

  /* ── SHA-256 (WebCrypto 우선, file:// 폴백 포함) ── */
  function utf8(s) { return unescape(encodeURIComponent(s)); }

  function sha256Fallback(str) {
    var bytes = utf8(str);
    var l = bytes.length;
    var K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var padLen = l + 1 + 8;
    while (padLen % 64 !== 0) padLen++;
    var buf = new Uint8Array(padLen);
    for (var i = 0; i < l; i++) buf[i] = bytes.charCodeAt(i) & 255;
    buf[l] = 0x80;
    var bitLen = l * 8;
    var hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
    buf[padLen - 8] = (hi >>> 24) & 255; buf[padLen - 7] = (hi >>> 16) & 255;
    buf[padLen - 6] = (hi >>> 8) & 255; buf[padLen - 5] = hi & 255;
    buf[padLen - 4] = (lo >>> 24) & 255; buf[padLen - 3] = (lo >>> 16) & 255;
    buf[padLen - 2] = (lo >>> 8) & 255; buf[padLen - 1] = lo & 255;

    var w = new Int32Array(64);
    for (var off = 0; off < padLen; off += 64) {
      for (i = 0; i < 16; i++) {
        w[i] = (buf[off + i * 4] << 24) | (buf[off + i * 4 + 1] << 16) | (buf[off + i * 4 + 2] << 8) | buf[off + i * 4 + 3];
      }
      for (i = 16; i < 64; i++) {
        var x = w[i - 15], y = w[i - 2];
        var s0 = (rotr(x, 7) ^ rotr(x, 18) ^ (x >>> 3));
        var s1 = (rotr(y, 17) ^ rotr(y, 19) ^ (y >>> 10));
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[i] + w[i]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = '';
    for (i = 0; i < 8; i++) out += ('00000000' + (H[i] >>> 0).toString(16)).slice(-8);
    return out;
  }
  function rotr(n, x) { return (n >>> x) | (n << (32 - x)); }

  function hasSubtle() {
    try { return !!(window.crypto && window.crypto.subtle && window.crypto.subtle.digest); } catch (e) { return false; }
  }

  function sha256Hex(str) {
    if (hasSubtle()) {
      return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('00' + b.toString(16)).slice(-2); }).join('');
      }).catch(function () { return sha256Fallback(str); });
    }
    return Promise.resolve(sha256Fallback(str));
  }
  C.sha256 = sha256Hex;

  function salt() {
    var s = '';
    var arr = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(arr);
    else for (var i = 0; i < 16; i++) arr[i] = Math.floor(Math.random() * 256);
    for (var j = 0; j < arr.length; j++) s += ('0' + arr[j].toString(16)).slice(-2);
    return s;
  }

  function loadAccounts() { return U.store.get(ACCOUNTS_KEY, {}) || {}; }
  function saveAccounts(a) { return U.store.set(ACCOUNTS_KEY, a); }

  /* 기본 임시 비밀번호 규칙: <아이디>1234!! */
  function defaultTempPassword(username) { return String(username || '') + '1234!!'; }

  /* 저장 데이터 병합 — base(기본값) 위에 저장값(src)을 '덮어쓴다'.
     U.deepMerge 는 target 에 기본값이 이미 있는 키(level·exp·gold·stones 등)를 채우지 못해
     세이브가 항상 초기값으로 리셋되므로, 세이브 복원 전용 병합을 따로 둔다.
     · src[k] 가 순수 객체(배열·null 제외)면 재귀 병합
     · 그 외(원시값·배열·null)이고 src[k] !== undefined 면 target[k] = clone(src[k]) */
  function mergeSaveData(target, src) {
    if (!target || typeof target !== 'object') return target;
    if (!src || typeof src !== 'object' || Array.isArray(src)) return target;
    Object.keys(src).forEach(function (k) {
      var v = src[k];
      if (v === undefined) return;
      if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
        if (!target[k] || typeof target[k] !== 'object' || Array.isArray(target[k])) target[k] = {};
        mergeSaveData(target[k], v);
      } else {
        target[k] = U.clone(v);
      }
    });
    return target;
  }

  var Auth = (C.Auth = {
    accounts: {},
    session: null,
    ready: null,
    hashing: hasSubtle() ? 'SHA-256 (WebCrypto)' : 'SHA-256 (JS fallback)',
    defaultTempPassword: defaultTempPassword,
    DEFAULT_ADMIN_PW: DEFAULT_ADMIN_PW,
    _cloudTimer: null,
    _cloudPending: null,
    _cloudRetryTimer: null,
    _cloudRetryCount: 0,
    _expiredShown: false,

    /* ── 초기화 ── */
    init: function () {
      var self = this;
      this.accounts = loadAccounts();
      this.session = U.store.get(SESSION_KEY, null);
      this.ready = (async function () {
        /* 오프라인 기본 관리자 */
        if (!self.accounts.admin) {
          var s = salt();
          var h = await sha256Hex(s + ':admin1234!!');
          self.accounts.admin = {
            username: 'admin', salt: s, hash: h, created: Date.now(),
            admin: true, nickname: 'GM', chars: [null, null, null]
          };
          saveAccounts(self.accounts);
        }
        return true;
      })();
      return this.ready;
    },

    /* 서버 세션 복원 후 슬롯 동기화 */
    syncFromServer: async function () {
      if (!C.Net || !C.Net.online || !C.Net.user) return false;
      var username = C.Net.user.username;
      var acc = await this._attachOnline(username, C.Net.user, null);
      this.session = { username: username, slot: (this.session && this.session.username === username ? this.session.slot || 0 : 0), at: Date.now(), online: true };
      U.store.set(SESSION_KEY, this.session);
      return acc;
    },

    /* ── 온라인 계정 연결/동기화 ── */
    _attachOnline: async function (username, user, passwordHash) {
      var acc = this.accounts[username] || { username: username, created: Date.now(), chars: [null, null, null] };
      if (!acc.chars) acc.chars = [null, null, null];
      while (acc.chars.length < 3) acc.chars.push(null);
      acc.online = true;
      acc.admin = (user && user.role === 'admin');
      acc.nickname = (user && user.nickname) || acc.nickname || username;
      /* 오프라인 폴백용 로컬 자격 증명 */
      if (passwordHash) {
        var s = salt();
        acc.salt = s;
        acc.hash = await sha256Hex(s + ':' + passwordHash);
        acc.offlineHash = acc.hash;
      }
      this.accounts[username] = acc;

      var migrated = [];
      var res = await C.Net.loadAll();
      if (res.ok && res.data && res.data.slots) {
        for (var i = 0; i < 3; i++) {
          var slotData = res.data.slots[i];
          if (slotData && slotData.data) {
            acc.chars[i] = this.normalize(slotData.data);
          } else if (acc.chars[i]) {
            /* 로컬 세이브만 있고 클라우드가 비어 있으면 올린다 */
            migrated.push(i);
          } else {
            acc.chars[i] = null;
          }
        }
      }
      saveAccounts(this.accounts);
      if (migrated.length) {
        for (var j = 0; j < migrated.length; j++) C.Net.save(migrated[j], acc.chars[migrated[j]]);
      }
      return acc;
    },

    currentUser: function () { return this.session ? this.session.username : null; },
    current: function () {
      if (!this.session) return null;
      var acc = this.accounts[this.session.username];
      if (!acc) return null;
      return { acc: acc, slot: this.session.slot || 0 };
    },
    isOnline: function () { return !!(this.session && this.session.online); },
    isAdmin: function () {
      if (this.isOnline()) return !!(C.Net && C.Net.user && C.Net.user.role === 'admin');
      var c = this.current();
      return !!(c && c.acc && (c.acc.admin || c.acc.username === 'admin'));
    },

    /* ── 회원가입 ── */
    signup: async function (username, password, nickname) {
      username = (username || '').trim();
      nickname = (nickname || '').trim();
      if (!/^[a-zA-Z0-9_]{3,16}$/.test(username)) return { ok: false, msg: '아이디는 영문/숫자/_ 3~16자로 입력하세요.' };
      if (!password || password.length < 4) return { ok: false, msg: '비밀번호는 4자 이상이어야 합니다.' };
      if (this.accounts[username] && !this.accounts[username].offlineOnly) {
        if (!C.Net || !C.Net.online) return { ok: false, msg: '이미 존재하는 아이디입니다.' };
      }

      if (C.Net && C.Net.online) {
        var ph = await sha256Hex(password);
        var r = await C.Net.register(username, ph, nickname || username);
        if (r.ok) {
          await this._attachOnline(username, r.data.user, ph);
          return { ok: true, online: true };
        }
        if (!r.netError) return { ok: false, msg: r.msg || '회원가입에 실패했습니다.' };
        C.Net.setStatus('offline', '서버 연결 실패 — 오프라인 모드로 가입합니다.');
      }

      if (this.accounts[username] && !this.accounts[username].offlineOnly) return { ok: false, msg: '이미 존재하는 아이디입니다.' };
      var s = salt();
      var h = await sha256Hex(s + ':' + password);
      this.accounts[username] = { username: username, salt: s, hash: h, nickname: nickname || username, created: Date.now(), offlineOnly: true, chars: [null, null, null] };
      saveAccounts(this.accounts);
      return { ok: true, offline: true };
    },

    /* ── 로그인 ── */
    login: async function (username, password) {
      username = (username || '').trim();
      if (!username || !password) return { ok: false, msg: '아이디와 비밀번호를 입력하세요.' };

      if (C.Net && C.Net.online) {
        var ph = await sha256Hex(password);
        var r = await C.Net.login(username, ph);
        if (r.ok && r.data && r.data.user) {
          var acc = await this._attachOnline(username, r.data.user, ph);
          this.session = { username: username, slot: 0, at: Date.now(), online: true };
          U.store.set(SESSION_KEY, this.session);
          if (acc.username === 'admin') this.ensureAdminChar();
          return { ok: true, admin: !!acc.admin, online: true };
        }
        if (!r.netError) return { ok: false, msg: r.msg || '아이디 또는 비밀번호가 올바르지 않습니다.' };
        /* 서버 다운/슬립 → 로컬 계정으로 폴백 */
        C.Net.setStatus('offline', '서버 연결 실패 — 오프라인 모드로 로그인합니다.');
      }

      var acc2 = this.accounts[username];
      if (!acc2) return { ok: false, msg: '아이디 또는 비밀번호가 올바르지 않습니다.' };
      var okPw = await this._verifyLocal(acc2, password);
      if (!okPw) return { ok: false, msg: '아이디 또는 비밀번호가 올바르지 않습니다.' };
      this.session = { username: username, slot: 0, at: Date.now(), online: false };
      U.store.set(SESSION_KEY, this.session);
      if (acc2.username === 'admin') this.ensureAdminChar();
      return { ok: true, admin: !!acc2.admin, offline: true };
    },

    /* 로컬 자격 검증 (v1: salt+raw, v2: salt+sha256(raw)) */
    _verifyLocal: async function (acc, password) {
      if (!acc || !acc.hash) return false;
      var a = await sha256Hex(acc.salt + ':' + password);
      if (a === acc.hash) return true;
      var ph = await sha256Hex(password);
      var b = await sha256Hex(acc.salt + ':' + ph);
      return b === acc.hash;
    },

    ensureAdminChar: function () {
      var acc = this.accounts.admin;
      if (!acc) return;
      if (!acc.chars || !acc.chars.length) acc.chars = [null, null, null];
      if (!acc.chars.some(function (c) { return !!c; })) {
        var p = C.Prog.newPlayer('GM');
        p.level = 1;
        p.tutorial = { active: false, done: true, step: 99, claimed: {}, replay: false };
        p.gold = 9999999; p.stones = 99999;
        acc.chars[0] = p;
        saveAccounts(this.accounts);
      }
    },

    /* ── 401: 세션 만료 처리 (Net.api 가 호출) ── */
    onUnauthorized: function (msg) {
      var self = this;
      var hadSession = !!(this.session && this.session.online);
      var username = (C.Net && C.Net.user && C.Net.user.username) || (this.session && this.session.username) || '';
      this._cloudPending = null;
      clearTimeout(this._cloudTimer);
      if (this._cloudRetryTimer) { clearTimeout(this._cloudRetryTimer); this._cloudRetryTimer = null; }
      this._cloudRetryCount = 0;
      this.session = null;
      U.store.del(SESSION_KEY);
      if (C.Net && C.Net.clearToken) C.Net.clearToken();
      /* 로그인 화면에서의 401(예: 만료된 저장 토큰 복원)은 조용히 토큰만 정리 */
      if (!hadSession || this._expiredShown) return;
      this._expiredShown = true;
      setTimeout(function () { self._expiredShown = false; }, 5000);
      if (C.Multi && C.Multi.room && C.Multi.leaveRoom) { try { C.Multi.leaveRoom(); } catch (e) { } }
      if (C.Game) C.Game.player = null;
      if (C.UI && C.UI.cloudBadge) C.UI.cloudBadge('error');
      if (C.UI && C.UI.sessionExpired) C.UI.sessionExpired(msg || '세션이 만료되었습니다. 다시 로그인해 주세요.', username);
    },

    /* 로그아웃: 로컬 세션은 즉시 정리하고, 클라우드 플러시·서버 토큰 정리는
       완료/실패/800ms 타임아웃 중 먼저 오는 쪽에서 처리한다. */
    logout: function () {
      var self = this;
      var p = null;
      try { p = this.flushCloud(); } catch (e) { p = null; }

      /* 로컬 세션 즉시 정리 (동기) */
      this._cloudPending = null;
      clearTimeout(this._cloudTimer);
      if (this._cloudRetryTimer) { clearTimeout(this._cloudRetryTimer); this._cloudRetryTimer = null; }
      this._cloudRetryCount = 0;
      this.session = null;
      U.store.del(SESSION_KEY);
      if (C.Multi && C.Multi.leaveRoom && C.Multi.room) {
        try { C.Multi.leaveRoom(); } catch (e2) { }
      }

      /* 서버 토큰 정리 (완료 · 실패 · 타임아웃 중 먼저 오는 쪽) */
      var netDone = false;
      var finishNet = function () {
        if (netDone) return;
        netDone = true;
        try {
          if (C.Net && typeof C.Net.logout === 'function') {
            var r = C.Net.logout();
            if (r && typeof r.then === 'function') {
              r.then(function () { }, function () { if (C.Net.clearToken) C.Net.clearToken(); });
            }
          } else if (C.Net && C.Net.clearToken) {
            C.Net.clearToken();
          }
        } catch (e3) {
          if (C.Net && C.Net.clearToken) { try { C.Net.clearToken(); } catch (e4) { } }
        }
      };
      var timer = setTimeout(finishNet, 800);
      if (p && typeof p.then === 'function') {
        p.then(
          function () { clearTimeout(timer); finishNet(); },
          function () { clearTimeout(timer); finishNet(); }
        );
      } else {
        clearTimeout(timer);
        finishNet();
      }
    },

    slots: function () {
      var c = this.current();
      if (!c) return [null, null, null];
      if (!c.acc.chars) c.acc.chars = [null, null, null];
      while (c.acc.chars.length < 3) c.acc.chars.push(null);
      return c.acc.chars;
    },

    saveSlot: function (index, player) {
      var c = this.current();
      if (!c) return false;
      if (!c.acc.chars) c.acc.chars = [null, null, null];
      c.acc.chars[index] = player;
      if (this.session) this.session.slot = index;
      U.store.set(SESSION_KEY, this.session);
      var ok = saveAccounts(this.accounts);
      if (player && this.session && this.session.online && C.Net && C.Net.online) this.queueCloud(index, player);
      return ok;
    },

    /* ── 클라우드 동기화 ── */
    queueCloud: function (index, player) {
      var self = this;
      if (!this._cloudPending) this._cloudPending = {};
      this._cloudPending[index] = player;
      if (C.UI && C.UI.cloudBadge) C.UI.cloudBadge('saving');
      clearTimeout(this._cloudTimer);
      this._cloudTimer = setTimeout(function () { self.flushCloud(); }, 900);
    },

    flushCloud: function () {
      var self = this;
      if (!this._cloudPending) return Promise.resolve();
      if (!this.session || !this.session.online || !C.Net || !C.Net.online) {
        this._cloudPending = null;
        if (C.UI && C.UI.cloudBadge) C.UI.cloudBadge('offline');
        return Promise.resolve();
      }
      var pend = this._cloudPending;
      this._cloudPending = null;
      var keys = Object.keys(pend);
      if (!keys.length) return Promise.resolve();
      var chain = Promise.resolve();
      var fail = 0, expired = false;
      keys.forEach(function (k) {
        chain = chain.then(function () {
          return C.Net.save(parseInt(k, 10), pend[k]).then(function (r) {
            if (r.ok) return;
            fail++;
            if (r.status === 401) expired = true;
          }, function () { fail++; });
        });
      });
      return chain.then(function () {
        if (expired) {
          /* 세션 만료 — Net.api 가 먼저 처리했을 수 있고, 직접 감지한 경우에도 여기서 안내 */
          self.onUnauthorized('세션이 만료되었습니다. 다시 로그인해 주세요.');
          return;
        }
        if (fail) {
          /* 일시 장애: 저장 대기분을 되살려 잠시 뒤 다시 시도 */
          if (!self._cloudPending) self._cloudPending = {};
          Object.keys(pend).forEach(function (k) {
            if (!self._cloudPending[k]) self._cloudPending[k] = pend[k];
          });
          if (C.UI && C.UI.cloudBadge) C.UI.cloudBadge('error');
          if (!self._cloudRetryTimer && self._cloudRetryCount < 5) {
            self._cloudRetryTimer = setTimeout(function () {
              self._cloudRetryTimer = null;
              self._cloudRetryCount++;
              self.flushCloud();
            }, 6000);
          }
          return;
        }
        self._cloudRetryCount = 0;
        if (C.UI && C.UI.cloudBadge) C.UI.cloudBadge('saved');
      });
    },

    deleteSlot: function (index) {
      var c = this.current();
      if (!c) return false;
      c.acc.chars[index] = null;
      if (this.session && this.session.online && C.Net && C.Net.online) C.Net.save(index, null);
      return saveAccounts(this.accounts);
    },

    selectSlot: function (index) {
      if (!this.session) return null;
      this.session.slot = index;
      U.store.set(SESSION_KEY, this.session);
      var c = this.current();
      return c && c.acc.chars ? c.acc.chars[index] : null;
    },

    rename: function (player, name) {
      name = (name || '').trim();
      if (name.length < 1 || name.length > 10) return { ok: false, msg: '닉네임은 1~10자로 입력하세요.' };
      player.name = name;
      var c = this.current();
      if (c && c.acc.chars) c.acc.chars[this.session.slot] = player;
      saveAccounts(this.accounts);
      this.queueCloud(this.session ? this.session.slot : 0, player);
      return { ok: true };
    },

    /* 세이브 정규화 */
    normalize: function (data) {
      var base = C.Prog.newPlayer((data && data.name) || '몽둥이꾼');
      mergeSaveData(base, data || {});
      if (!base.weapons || !base.weapons.wooden_club) base.weapons = { wooden_club: { lv: 0, tr: 0, broken: false, best: 0 } };
      Object.keys(C.DATA.WMAP).forEach(function (id) {
        if (base.weaponOwned && base.weaponOwned[id] && !base.weapons[id]) base.weapons[id] = { lv: 0, tr: 0, broken: false, best: 0 };
      });
      if (!C.DATA.WMAP[base.weapon]) base.weapon = 'wooden_club';
      if (!base.tutorial) base.tutorial = { active: false, done: false, step: 0, claimed: {}, replay: false };
      if (!base.hidden) base.hidden = [];
      if (!base.party) base.party = [];
      if (!base.guildStats) base.guildStats = { kills: 0, bosses: 0, enhances: 0, claimed: [] };
      if (base.guildPoints == null) base.guildPoints = 0;
      if (!base.rebirth) base.rebirth = { count: 0, shards: 0, perks: { exp: 0, gold: 0, luck: 0, start: 0, club: 0 } };
      if (!base.rebirth.perks) base.rebirth.perks = { exp: 0, gold: 0, luck: 0, start: 0, club: 0 };
      var st = C.Stats.compute(base);
      if (!base.hp || base.hp <= 0) base.hp = st.hpMax;
      if (!base.mp || base.mp < 0) base.mp = st.mpMax;
      return base;
    },

    exportData: function (player) {
      return {
        app: 'chrono-club-rpg', version: 1, exportedAt: new Date().toISOString(),
        character: player
      };
    },
    download: function (player) {
      var data = JSON.stringify(this.exportData(player), null, 2);
      var blob = new Blob([data], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'chrono-' + (player.name || 'save').replace(/[^\w가-힣-]/g, '') + '-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
      return true;
    },
    importJSON: function (text, slotIndex) {
      var obj;
      try { obj = JSON.parse(text); } catch (e) { return { ok: false, msg: 'JSON 형식이 아닙니다.' }; }
      var ch = obj && obj.character ? obj.character : (obj && obj.name && obj.level ? obj : null);
      if (!ch || !ch.name || !ch.level) return { ok: false, msg: '세이브 데이터가 아닙니다.' };
      var p = this.normalize(ch);
      var c = this.current();
      if (!c) return { ok: false, msg: '로그인이 필요합니다.' };
      if (!c.acc.chars) c.acc.chars = [null, null, null];
      c.acc.chars[slotIndex == null ? (this.session.slot || 0) : slotIndex] = p;
      saveAccounts(this.accounts);
      this.queueCloud(slotIndex == null ? (this.session.slot || 0) : slotIndex, p);
      return { ok: true, player: p };
    }
  });
})();
