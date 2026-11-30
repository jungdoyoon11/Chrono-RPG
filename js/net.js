/* net.js — 서버 HTTP API · 연결 상태 · 토큰 · 클라우드 세이브
   ------------------------------------------------------------
   · C.Net.status: 'offline' | 'connecting' | 'online' | 'error'
   · 비밀번호는 브라우저에서 SHA-256 해시로만 전송합니다.
   · 서버가 없거나 슬립에서 깨어나지 않으면 자동으로 오프라인 모드.
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U;
  var CFG = window.CHRONO_CONFIG || { SERVER_URL: '', WS_PATH: '/ws', API_TIMEOUT: 9000, CONNECT_TIMEOUT: 9000, HEALTH_RETRY: 2 };

  var TOKEN_KEY = 'chrono.net.token.v1';
  var USER_KEY = 'chrono.net.user.v1';

  /* 일시 장애(서버 슬립 깨어남 · 네트워크 오류) 재시도 설정 */
  var SAVE_MAX_ATTEMPTS = 3;                 // 최초 1회 + 재시도 2회
  var SAVE_BACKOFF = [700, 1800, 3500];      // 재시도 대기(ms)

  var Net = (C.Net = {
    base: '',
    status: 'offline',       // offline | connecting | online | error
    tryCount: 0,
    lastError: '',
    version: '',
    latency: 0,
    token: null,
    user: null,
    online: false,

    /* ── 초기화: 헬스체크 → 온라인 판정 ── */
    init: function () {
      var self = this;
      this.base = (typeof CFG.resolvedBase === 'function') ? CFG.resolvedBase() : (CFG.SERVER_URL || '');
      this.token = U.store.get(TOKEN_KEY, null);
      this.user = U.store.get(USER_KEY, null);
      if (!this.base) {
        this.setStatus('offline', '서버 주소가 설정되지 않았습니다.');
        return Promise.resolve(false);
      }
      this.setStatus('connecting', '서버 연결 중...');
      return this.probe().then(function (ok) {
        if (ok) {
          self.online = true;
          self.setStatus('online', '서버 연결됨');
          return self.restoreSession();
        }
        self.online = false;
        self.setStatus('offline', self.lastError || '서버에 연결할 수 없습니다.');
        return false;
      });
    },

    /* 세션 복원 (토큰이 유효하면 자동 로그인 유지) */
    restoreSession: function () {
      var self = this;
      if (!this.token) return Promise.resolve(false);
      return this.api('/api/me', null, 'GET').then(function (r) {
        if (r.ok && r.data && r.data.user) {
          self.user = r.data.user;
          U.store.set(USER_KEY, self.user);
          return true;
        }
        if (r.status === 401) self.clearToken();
        return false;
      });
    },

    setStatus: function (s, msg) {
      this.status = s;
      this.online = (s === 'online');
      if (msg) this.lastError = (s === 'online' ? '' : msg);
      if (C.bus) C.bus.emit('net:status', { status: s, msg: msg || '', base: this.base });
      if (C.UI && C.UI.netStatus) C.UI.netStatus();
    },

    /* ── 헬스체크 (Render 슬립 대비 재시도) ── */
    probe: function () {
      var self = this;
      var tries = Math.max(1, (CFG.HEALTH_RETRY || 0) + 1);
      var i = 0;
      function attempt() {
        i++;
        var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
        return self.raw('/health', null, 'GET', CFG.CONNECT_TIMEOUT).then(function (r) {
          var t1 = (window.performance && performance.now) ? performance.now() : Date.now();
          if (r.ok && r.data && r.data.ok) {
            self.version = r.data.version || '';
            self.latency = Math.round(t1 - t0);
            self.tryCount = i;
            return true;
          }
          self.lastError = r.error || ('서버 응답 ' + r.status);
          if (i < tries) return new Promise(function (res) { setTimeout(res, 900); }).then(attempt);
          return false;
        });
      }
      return attempt().catch(function (e) {
        self.lastError = (e && e.message) || '연결 실패';
        return false;
      });
    },

    /* ── 저수준 fetch ── */
    raw: function (path, body, method, timeout) {
      var url = this.base + path;
      var ctrl = null, timer = null;
      var opts = {
        method: method || (body ? 'POST' : 'GET'),
        headers: { 'Accept': 'application/json' }
      };
      if (body) {
        opts.headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify(body);
      }
      if (this.token) opts.headers['Authorization'] = 'Bearer ' + this.token;
      try {
        if (window.AbortController) { ctrl = new AbortController(); opts.signal = ctrl.signal; }
      } catch (e) { }
      var ms = timeout || CFG.API_TIMEOUT || 9000;
      var p = new Promise(function (resolve) {
        var done = false;
        var finish = function (v) { if (done) return; done = true; if (timer) clearTimeout(timer); resolve(v); };
        if (ctrl) timer = setTimeout(function () { try { ctrl.abort(); } catch (e) { } finish({ ok: false, status: 0, netError: true, error: 'timeout' }); }, ms);
        fetch(url, opts).then(function (res) {
          return res.text().then(function (txt) {
            var data = null;
            try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
            finish({ ok: res.ok && (!data || data.ok !== false), status: res.status, data: data, raw: txt });
          });
        }).catch(function (err) {
          finish({ ok: false, status: 0, netError: true, error: (err && err.message) || 'network' });
        });
      });
      return p;
    },

    api: function (path, body, method, timeout) {
      var self = this;
      if (!this.base) return Promise.resolve({ ok: false, status: 0, netError: true, error: 'no_server' });
      return this.raw(path, body, method, timeout).then(function (r) {
        if (r.ok && r.data) {
          if (r.data.token) self.setToken(r.data.token);
          if (r.data.user) { self.user = r.data.user; U.store.set(USER_KEY, self.user); }
        }
        if (!r.ok && r.data && r.data.msg) r.msg = r.data.msg;
        if (!r.ok && r.data && r.data.error) r.code = r.data.error;
        /* 토큰 만료/무효 401 → 세션 만료 안내 + 재로그인 유도 */
        if (r.status === 401 && self.token && path.indexOf('/api/login') !== 0 && path.indexOf('/api/register') !== 0) {
          if (C.Auth && C.Auth.onUnauthorized) C.Auth.onUnauthorized(r.msg || '세션이 만료되었습니다.');
        }
        return r;
      });
    },

    /* 재시도해도 되는 일시 장애인지 */
    isTransient: function (r) {
      if (!r) return true;
      if (r.netError) return true;
      if (r.status === 0 || r.status === 408 || r.status === 429) return true;
      if (r.status === 502 || r.status === 503 || r.status === 504) return true;
      return false;
    },

    setToken: function (t) {
      this.token = t || null;
      if (t) U.store.set(TOKEN_KEY, t); else U.store.del(TOKEN_KEY);
    },
    clearToken: function () { this.setToken(null); this.user = null; U.store.del(USER_KEY); },

    /* ── 계정 ── */
    hash: function (pw) {
      if (C.sha256) return C.sha256(pw);
      return Promise.resolve('');
    },
    register: function (username, passwordHash, nickname) {
      return this.api('/api/register', { username: username, passwordHash: passwordHash, nickname: nickname });
    },
    login: function (username, passwordHash) {
      return this.api('/api/login', { username: username, passwordHash: passwordHash });
    },
    logout: function () {
      var self = this;
      var p = this.token ? this.api('/api/logout', {}) : Promise.resolve({ ok: true });
      return p.then(function (r) { self.clearToken(); return r; });
    },

    /* ── 세이브 (일시 장애 시 자동 재시도) ── */
    save: function (slot, data) {
      var self = this;
      var attemptNo = 0;
      function attempt() {
        attemptNo++;
        return self.api('/api/save', { slot: slot, data: data }, 'POST', CFG.API_TIMEOUT).then(function (r) {
          r.attempts = attemptNo;
          r.retried = attemptNo > 1;
          if (r.ok) return r;
          if (r.status === 401) return r;                       // 세션 만료 — 재시도 무의미
          if (!self.isTransient(r)) return r;                   // 4xx 등은 즉시 종료
          if (attemptNo >= SAVE_MAX_ATTEMPTS) return r;
          if (C.UI && C.UI.cloudBadge) C.UI.cloudBadge('saving');
          var wait = SAVE_BACKOFF[Math.min(attemptNo - 1, SAVE_BACKOFF.length - 1)];
          return new Promise(function (res) { setTimeout(res, wait); }).then(attempt);
        });
      }
      return attempt();
    },
    loadAll: function () {
      return this.api('/api/load', null, 'GET');
    },
    load: function (slot) {
      return this.api('/api/load?slot=' + (slot | 0), null, 'GET');
    },

    /* ── 관리자 ── */
    adminUsers: function () {
      return this.api('/api/admin/users', null, 'GET');
    },
    resetPassword: function (username, newPasswordHash) {
      return this.api('/api/admin/reset-password', { username: username, newPasswordHash: newPasswordHash });
    },
    /* ── GM 확장 / 선물함 (v2.1) ── */
    adminBroadcast: function (text, mode, duration) {
      return this.api('/api/admin/broadcast', { text: text, mode: mode || 'both', duration: duration || 8000 });
    },
    adminGift: function (username, gift) {
      var body = { username: username };
      for (var k in (gift || {})) body[k] = gift[k];
      return this.api('/api/admin/gift', body);
    },
    adminKick: function (username) { return this.api('/api/admin/kick', { username: username }); },
    adminDeleteUser: function (username) { return this.api('/api/admin/delete-user', { username: username }); },
    adminSync: function () { return this.api('/api/admin/sync', {}, 'POST', 30000); },
    gifts: function () { return this.api('/api/gifts', null, 'GET'); },
    claimGifts: function (ids) { return this.api('/api/gifts/claim', ids ? { ids: ids } : {}); },

    isAdmin: function () {
      return !!(this.online && this.user && this.user.role === 'admin');
    },

    /* ── 표시용 ── */
    label: function () {
      if (this.status === 'online') return '온라인';
      if (this.status === 'connecting') return '연결 중';
      if (this.status === 'error') return '연결 오류';
      return '오프라인';
    },
    describe: function () {
      if (this.status === 'online') {
        return '서버 연결됨 · ' + (this.base || '') + (this.version ? ' · v' + this.version : '') + (this.latency ? ' · ' + this.latency + 'ms' : '');
      }
      if (this.status === 'connecting') return '서버 연결 중... (Render 무료 플랜은 첫 접속에 최대 30초 걸릴 수 있습니다)';
      return (this.lastError || '서버에 연결할 수 없습니다.') + ' — 오프라인 싱글 플레이로 계속합니다.';
    },
    retry: function () {
      var self = this;
      this.base = (typeof CFG.resolvedBase === 'function') ? CFG.resolvedBase() : (CFG.SERVER_URL || '');
      if (!this.base) { this.setStatus('offline', '서버 주소가 설정되지 않았습니다.'); return Promise.resolve(false); }
      this.setStatus('connecting', '서버 연결 중...');
      return this.probe().then(function (ok) {
        if (ok) { self.online = true; self.setStatus('online', '서버 연결됨'); return self.restoreSession().then(function () { return true; }); }
        self.online = false;
        self.setStatus('offline', self.lastError || '서버에 연결할 수 없습니다.');
        return false;
      });
    }
  });
})();
