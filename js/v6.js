/* v6.js — 《크로노 RPG》 v6 (v2.4.0) 코어
   ------------------------------------------------------------
   · 세이브 하위 호환 훅(V6.ensure) — 신규 필드만 기본값으로 보정, 기존 값은 절대 덮어쓰지 않음
   · 7) 난이도 · 레벨업 속도 상향: 경험치 곡선(D.expNeed 감싸기) · 사냥터/보스/던전 체력·공격·보상 재조정
   · 로비 v6 버튼 줄(#v6-btns) · 보스 카운트 표시 동적화
   - 원본 함수는 감싸기(wrap)만 한다. game.js · entities.js · v4.js 등은 수정하지 않는다.
   - 다이아는 획득 전용 · 현금 결제 없음
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, UI = C.UI;
  var V6 = (C.V6 = { VERSION: '2.4.0', hooks: [] });
  if (C.V5) C.V5.VERSION = V6.VERSION; /* 설정 화면 버전 표기 */

  function P() { return C.Game && C.Game.player; }
  V6.P = P;
  V6.save = function (p) { p = p || P(); if (!p) return; if (C.V4 && C.V4.save) C.V4.save(p); else if (C.Game.autosave) C.Game.autosave(); };
  V6.today = function () { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  V6.week = function () { return C.V5 && C.V5.week ? C.V5.week() : V6.today(); };
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  V6.isObj = isObj;

  /* ══════════════ 세이브 하위 호환 ══════════════ */
  V6.onEnsure = function (fn) { V6.hooks.push(fn); };
  V6.ensure = function (p) {
    if (!p || typeof p !== 'object') return p;
    for (var i = 0; i < V6.hooks.length; i++) { try { V6.hooks[i](p); } catch (e) { if (window.console) console.warn('[v6 ensure]', e); } }
    return p;
  };
  var origNormalize = C.Auth.normalize;
  C.Auth.normalize = function () { return V6.ensure(origNormalize.apply(C.Auth, arguments)); };
  var origNewPlayer = C.Prog.newPlayer;
  C.Prog.newPlayer = function () { return V6.ensure(origNewPlayer.apply(C.Prog, arguments)); };
  var origSetPlayer = C.Game.setPlayer;
  C.Game.setPlayer = function (p) { var r = origSetPlayer.apply(C.Game, arguments); try { V6.ensure(p); } catch (e) { } return r; };

  /* ══════════════════════════════════════════════
     7. 난이도 · 레벨업 속도 상향 (밸런스)
     ══════════════════════════════════════════════ */
  var BAL = (V6.Balance = {});
  /* 경험치 곡선: 원본 × 배율.  배율 = 1.3 + 0.028×Lv (Lv.100 ≈ ×4.1)
     한계 돌파 구간(Lv.100 초과)은 추가로 ×(1 + 0.03×(Lv−100)) — Lv.120 ≈ ×1.6, Lv.150 ≈ ×2.5, Lv.200 ≈ ×4 */
  BAL.EXP = { base: 1.3, perLv: 0.028, lbStart: 100, lbPer: 0.03 };
  BAL.expMul = function (lv) {
    var m = BAL.EXP.base + BAL.EXP.perLv * lv;
    if (lv > BAL.EXP.lbStart) m *= 1 + BAL.EXP.lbPer * (lv - BAL.EXP.lbStart);
    return m;
  };
  var origExpNeed = D.expNeed;
  BAL.expNeedV23 = origExpNeed;
  D.expNeed = function (lv) {
    var b = origExpNeed.apply(D, arguments);
    if (!isFinite(b)) return b;
    return Math.floor(b * BAL.expMul(lv));
  };
  /* 사냥터 몬스터: 구역이 깊을수록 체력·공격 상향, 골드 소폭 상향(강화 비용 대비) — 경험치 보상은 유지 */
  BAL.ZONE = [
    { hp: 1.15, atk: 1.10, gold: 1.05 },  /* 슬라임 초원 */
    { hp: 1.30, atk: 1.15, gold: 1.10 },  /* 고블린 폐광 */
    { hp: 1.45, atk: 1.22, gold: 1.15 },  /* 망각의 숲 */
    { hp: 1.60, atk: 1.30, gold: 1.20 },  /* 화산 심층 */
    { hp: 1.75, atk: 1.38, gold: 1.25 }   /* 크로노 균열 */
  ];
  /* 보스(던전/필드): 체력 ×1.35 · 공격 ×1.15 · 경험치 ×1.6 · 골드/강화석 ×1.2 */
  BAL.BOSS = { hp: 1.35, atk: 1.15, exp: 1.6, gold: 1.2, stones: 1.2 };
  /* 지역 퀘스트(킬 마일스톤) 경험치 보상 ×1.5 (곡선 상향 보정) */
  BAL.QUEST_EXP = 1.5;
  BAL.applied = false;
  BAL.orig = { monsters: {}, bosses: {} };
  BAL.apply = function () {
    if (BAL.applied) return;
    BAL.applied = true;
    D.ZONES.forEach(function (z, zi) {
      var m = BAL.ZONE[Math.min(BAL.ZONE.length - 1, zi)];
      var seen = {};
      (z.monsters || []).forEach(function (id) {
        if (seen[id]) return; seen[id] = true;
        var def = D.MONSTERS[id];
        if (!def || BAL.orig.monsters[id]) return;
        BAL.orig.monsters[id] = { hp: def.hp, atk: def.atk, gold: def.gold };
        def.hp = Math.round(def.hp * m.hp);
        def.atk = Math.round(def.atk * m.atk * 10) / 10;
        def.gold = Math.round(def.gold * m.gold);
      });
      if (z.quest && z.quest.exp) z.quest.exp = z.quest.exp.map(function (v) { return Math.round(v * BAL.QUEST_EXP); });
    });
    D.BOSSES.forEach(function (b) { BAL.boss(b); });
  };
  BAL.boss = function (b) {
    if (!b || BAL.orig.bosses[b.id]) return;
    BAL.orig.bosses[b.id] = { hp: b.hp, atk: b.atk, exp: b.exp, gold: b.gold, stones: b.stones };
    if (b.v6tuned) return; /* 신규 보스는 v2.4 수치로 설계됨 */
    b.hp = Math.round(b.hp * BAL.BOSS.hp);
    b.atk = Math.round(b.atk * BAL.BOSS.atk);
    b.exp = Math.round(b.exp * BAL.BOSS.exp);
    b.gold = Math.round(b.gold * BAL.BOSS.gold);
    b.stones = Math.round(b.stones * BAL.BOSS.stones);
    (b.patterns || []).forEach(function (pt) { if (pt.dmg) pt.dmg = Math.round(pt.dmg * BAL.BOSS.atk); });
  };
  BAL.apply();

  /* ══════════════ 로비: v6 버튼 줄 · 보스 수 ══════════════ */
  V6.lobbyButtons = [];   /* { id, html: function(p) } — 각 모듈이 등록 */
  V6.addLobbyButton = function (id, html, order) { V6.lobbyButtons.push({ id: id, html: html, order: order || 0 }); V6.lobbyButtons.sort(function (a, b) { return a.order - b.order; }); };
  var origRenderLobby = UI.renderLobby;
  UI.renderLobby = function () {
    var p = P();
    if (p) V6.ensure(p);
    var r = origRenderLobby.apply(this, arguments);
    if (!p) return r;
    try {
      var body = document.querySelector('#lobby-main .char-card .char-body');
      if (body && !document.getElementById('v6-btns')) {
        body.insertAdjacentHTML('beforeend', '<div class="v4-btns v6-btns" id="v6-btns">' + V6.lobbyButtons.map(function (b) { try { return b.html(p); } catch (e) { return ''; } }).join('') + '</div>');
      }
      /* 보스 던전 카드: 처치 종류 / 전체 보스 수 (신규 보스 포함) */
      var cards = document.querySelectorAll('#lobby-main .action-btn');
      for (var i = 0; i < cards.length; i++) {
        var oc = cards[i].getAttribute('onclick') || '';
        if (oc.indexOf('openBossList') >= 0) {
          var tag = cards[i].querySelector('.ab-tag');
          var kinds = Object.keys(p.bosses || {}).filter(function (k) { return p.bosses[k] && p.bosses[k].clears > 0; }).length;
          if (tag) tag.textContent = kinds + ' / ' + D.BOSSES.length;
          cards[i].id = 'btn-bosslist';
        }
      }
      var top = document.querySelector('#lobby-top .lt-res');
      if (top && !document.getElementById('btn-patch-top') && C.PatchNotes) {
        top.insertAdjacentHTML('afterbegin', '<button class="btn btn-ghost btn-sm" id="btn-patch-top" onclick="C.PatchNotes.open()">📰 v' + V6.VERSION + '</button>');
      }
    } catch (e) { }
    return r;
  };
  /* 보스 목록 부제(던전 N · 필드 M) */
  var origBossList = UI.openBossList;
  UI.openBossList = function () {
    var r = origBossList.apply(this, arguments);
    try {
      var sub = document.querySelector('#modal-root .modal-h .sub');
      var nd = D.BOSSES.filter(function (b) { return b.kind === 'dungeon'; }).length, nf = D.BOSSES.filter(function (b) { return b.kind === 'field'; }).length;
      if (sub) sub.textContent = '던전 ' + nd + ' · 필드 보스 ' + nf;
    } catch (e) { }
    return r;
  };
})();
