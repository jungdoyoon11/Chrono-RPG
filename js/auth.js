/* auth.js — 로컬 계정 · SHA-256 · 다중 세이브 · 백업 */
(function () {
  'use strict';
  var C = window.C, U = C.U;

  var ACCOUNTS_KEY = 'chrono.accounts.v1';
  var SESSION_KEY = 'chrono.session.v1';

  /* ── SHA-256 (WebCrypto 우선, file:// 폴백 포함) ── */
  function utf8(s) { return unescape(encodeURIComponent(s)); }

  function sha256Fallback(str) {
    var bytes = utf8(str);
    var l = bytes.length;
    var K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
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

  var Auth = (C.Auth = {
    accounts: {},
    session: null,
    ready: null,
    hashing: hasSubtle() ? 'SHA-256 (WebCrypto)' : 'SHA-256 (JS fallback)',

    init: function () {
      var self = this;
      this.accounts = loadAccounts();
      this.session = U.store.get(SESSION_KEY, null);
      this.ready = (async function () {
        if (!self.accounts.admin) {
          var s = salt();
          var h = await sha256Hex(s + ':admin1234!');
          self.accounts.admin = {
            username: 'admin', salt: s, hash: h, created: Date.now(),
            admin: true, chars: [null, null, null]
          };
          saveAccounts(self.accounts);
        }
        return true;
      })();
      return this.ready;
    },

    currentUser: function () { return this.session ? this.session.username : null; },
    current: function () {
      if (!this.session) return null;
      var acc = this.accounts[this.session.username];
      if (!acc) return null;
      return { acc: acc, slot: this.session.slot || 0 };
    },
    isAdmin: function () {
      var c = this.current();
      return !!(c && c.acc && (c.acc.admin || c.acc.username === 'admin'));
    },

    signup: async function (username, password) {
      username = (username || '').trim();
      if (!/^[a-zA-Z0-9_]{3,16}$/.test(username)) return { ok: false, msg: '아이디는 영문/숫자/_ 3~16자로 입력하세요.' };
      if (!password || password.length < 4) return { ok: false, msg: '비밀번호는 4자 이상이어야 합니다.' };
      if (this.accounts[username]) return { ok: false, msg: '이미 존재하는 아이디입니다.' };
      var s = salt();
      var h = await sha256Hex(s + ':' + password);
      this.accounts[username] = { username: username, salt: s, hash: h, created: Date.now(), chars: [null, null, null] };
      saveAccounts(this.accounts);
      return { ok: true };
    },

    login: async function (username, password) {
      username = (username || '').trim();
      var acc = this.accounts[username];
      if (!acc) return { ok: false, msg: '아이디 또는 비밀번호가 올바르지 않습니다.' };
      var h = await sha256Hex(acc.salt + ':' + password);
      if (h !== acc.hash) return { ok: false, msg: '아이디 또는 비밀번호가 올바르지 않습니다.' };
      this.session = { username: username, slot: 0, at: Date.now() };
      U.store.set(SESSION_KEY, this.session);
      if (acc.username === 'admin') this.ensureAdminChar();
      return { ok: true, admin: !!acc.admin };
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

    logout: function () {
      this.session = null;
      U.store.del(SESSION_KEY);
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
      return saveAccounts(this.accounts);
    },

    deleteSlot: function (index) {
      var c = this.current();
      if (!c) return false;
      c.acc.chars[index] = null;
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
      return { ok: true };
    },

    /* 세이브 정규화 */
    normalize: function (data) {
      var base = C.Prog.newPlayer((data && data.name) || '몽둥이꾼');
      U.deepMerge(base, data || {});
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
      return { ok: true, player: p };
    }
  });
})();
