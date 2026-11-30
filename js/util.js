/* util.js — 공통 유틸 & 이벤트 버스 */
(function () {
  'use strict';
  var C = (window.C = window.C || {});
  var U = (C.U = {});

  U.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  U.lerp = function (a, b, t) { return a + (b - a) * t; };
  U.rand = function (a, b) { if (b === undefined) { b = a; a = 0; } return a + Math.random() * (b - a); };
  U.randInt = function (a, b) { return Math.floor(U.rand(a, b + 1)); };
  U.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  U.chance = function (p) { return Math.random() < p; };
  U.dist = function (a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.hypot(dx, dy); };
  U.dist2 = function (x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); };
  U.ang = function (a, b) { return Math.atan2(b.y - a.y, b.x - a.x); };
  U.wrap = function (a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
  U.angDiff = function (a, b) { return Math.abs(U.wrap(a - b)); };
  U.inArc = function (from, to, facing, arc) { return U.angDiff(U.ang(from, to), facing) <= arc / 2; };
  U.ease = {
    outCubic: function (t) { return 1 - Math.pow(1 - t, 3); },
    inQuad: function (t) { return t * t; },
    outBack: function (t) { var c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    outElastic: function (t) { return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1; }
  };
  U.rng = function (seed) {
    var s = seed >>> 0;
    return function () {
      s |= 0; s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  U.fmt = function (n) {
    n = Math.floor(n || 0);
    var neg = n < 0; n = Math.abs(n);
    var s;
    if (n < 10000) s = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    else if (n < 1e8) s = (n / 1e4).toFixed(n < 1e6 ? 1 : 0).replace(/\.0$/, '') + '만';
    else if (n < 1e12) s = (n / 1e8).toFixed(n < 1e10 ? 1 : 0).replace(/\.0$/, '') + '억';
    else s = (n / 1e12).toFixed(1).replace(/\.0$/, '') + '조';
    return (neg ? '-' : '') + s;
  };
  U.fmtFull = function (n) { return Math.floor(n || 0).toLocaleString('en-US'); };
  U.time = function (sec) {
    sec = Math.max(0, sec || 0);
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  };
  U.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  U.el = function (html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  U.uid = function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); };
  U.clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  U.store = {
    get: function (k, def) {
      try { var v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); }
      catch (e) { return def; }
    },
    set: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); return true; }
      catch (e) { return false; }
    },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { } }
  };
  U.deepMerge = function (target, src) {
    if (!src || typeof src !== 'object') return target;
    Object.keys(src).forEach(function (k) {
      if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && target[k] && typeof target[k] === 'object') {
        U.deepMerge(target[k], src[k]);
      } else if (target[k] === undefined) { target[k] = U.clone(src[k]); }
    });
    return target;
  };
  /* 덮어쓰기 병합: src 값이 target 을 우선 덮어쓴다 (중첩 객체 재귀, 배열·원시값 교체, undefined 는 무시)
     — U.deepMerge(빈 키만 채움)는 다른 사용처 호환을 위해 그대로 둔다 */
  U.deepAssign = function (target, src) {
    if (!src || typeof src !== 'object' || Array.isArray(src)) return target;
    Object.keys(src).forEach(function (k) {
      var v = src[k];
      if (v === undefined) return;
      if (v && typeof v === 'object' && !Array.isArray(v) && target[k] && typeof target[k] === 'object' && !Array.isArray(target[k])) {
        U.deepAssign(target[k], v);
      } else {
        target[k] = (v && typeof v === 'object') ? U.clone(v) : v;
      }
    });
    return target;
  };
  U.hexA = function (hex, a) {
    if (!hex || hex[0] !== '#') return hex;
    var h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  };
  U.hsl = function (h, s, l, a) { return 'hsla(' + h + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')'; };

  /* 이벤트 버스 */
  var handlers = {};
  C.bus = {
    on: function (evt, fn) { (handlers[evt] = handlers[evt] || []).push(fn); return fn; },
    off: function (evt, fn) { var a = handlers[evt]; if (!a) return; var i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); },
    emit: function (evt, data) {
      var a = handlers[evt]; if (!a) return;
      for (var i = 0; i < a.length; i++) { try { a[i](data); } catch (e) { console.error(e); } }
    }
  };

  /* 게임 설정 (전역) */
  C.Settings = {
    key: 'chrono.settings.v1',
    data: { sound: true, music: false, particles: true, shake: true, autoHunt: false, damageNumbers: true, lowFx: false },
    load: function () { var d = U.store.get(this.key, null); if (d) U.deepAssign(this.data, d); return this.data; }, /* 저장값 우선 덮어쓰기 병합 */
    save: function () { U.store.set(this.key, this.data); },
    set: function (k, v) { this.data[k] = v; this.save(); }
  };
})();
