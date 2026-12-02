/* gift.js — 《크로노 RPG》 v2.4.0 · 8) 유저 간 선물
   ------------------------------------------------------------
   · 로비 🎁 선물 → [보내기] 아이디/닉네임/캐릭터 이름 + 골드·강화석·시간의 파편·아이템 · [선물함] 수령 · [보낸 기록]
   · 서버 권위: 보내기 전에 세이브를 먼저 저장(flushCloud) → POST /api/gifts/send 가 서버 저장 세이브에서 차감
     → 성공 응답의 원장 seq 로 로컬에도 같은 양을 차감(p.v6giftSeq). 늦게 도착한 세이브는 서버가 보정(giftAdjust).
   · 온라인 수신: WS 'userGift' 실시간 토스트 + 선물함 배지 · 오프라인: 다음 접속 시 선물함에서 수령
   · 클라이언트도 음수/0/소수/보유량 초과/자기 자신/선물 불가 아이템을 먼저 거른다 (최종 판정은 서버)
   · 현금 결제 없음 — 게임 내 재화만 오간다
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, UI = C.UI, V6 = C.V6;
  var G = (C.Gift = { pending: 0, mail: [], sent: [], tab: 'send', busy: false, last: null, limits: null });
  function P() { return C.Game && C.Game.player; }
  function online() { return !!(C.Net && C.Net.online && C.Net.token && C.Auth.isOnline && C.Auth.isOnline()); }
  function slot() { return (C.Auth.session && C.Auth.session.slot) || 0; }
  G.ITEMS = ['potion_hp', 'potion_big', 'potion_hp2', 'potion_hp3', 'potion_mp', 'potion_mp2', 'potion_mp3', 'scroll_protect', 'scroll_restore', 'scroll_luck', 'scroll_awaken', 'mat_slime', 'mat_goblin', 'mat_forest', 'mat_lava', 'mat_rift', 'relic_shard', 'relic_core', 'core_frost', 'core_gear', 'core_abyss', 'core_time'];
  G.MIN_LEVEL = 5;

  V6.onEnsure(function (p) { if (p.v6giftSeq != null && (typeof p.v6giftSeq !== 'number' || !isFinite(p.v6giftSeq))) delete p.v6giftSeq; });

  /* ── 로컬 적용 (서버 원장 delta 와 동일 규칙) ── */
  G.applyDelta = function (p, d, sign) {
    if (!p || !d) return;
    if (d.gold) p.gold = Math.max(0, (p.gold || 0) + sign * d.gold);
    if (d.stones) p.stones = Math.max(0, (p.stones || 0) + sign * d.stones);
    if (d.shards) { if (!p.rebirth) p.rebirth = { count: 0, shards: 0, perks: {}, best: 0 }; p.rebirth.shards = Math.max(0, (p.rebirth.shards || 0) + sign * d.shards); }
    if (d.items) Object.keys(d.items).forEach(function (id) {
      var v = Math.max(0, ((p.items && p.items[id]) || 0) + sign * d.items[id]);
      if (!p.items) p.items = {};
      if (v > 0) p.items[id] = v; else delete p.items[id];
    });
  };
  G.syncSeq = function (p, delta) {
    if (!p || !delta || !delta.seq) return false;
    var cur = p.v6giftSeq || 0;
    if (delta.seq <= cur) return false;
    G.applyDelta(p, delta, delta.sign);
    p.v6giftSeq = delta.seq;
    return true;
  };
  /* 저장 응답의 giftAdjust: 로컬에 없는 원장 항목만 적용 (이중 적용 방지) */
  var origSave = C.Net.save;
  C.Net.save = function (s, data) {
    return origSave.apply(C.Net, arguments).then(function (r) {
      try {
        var p = P();
        if (r && r.ok && r.data && r.data.giftAdjust && p && data === p && s === slot()) {
          var changed = false;
          r.data.giftAdjust.slice().sort(function (a, b) { return a.seq - b.seq; }).forEach(function (d) { if (G.syncSeq(p, d)) changed = true; });
          if (changed) { if (UI.screen === 'lobby') UI.renderLobby(); else if (UI.modalOpen) UI.refresh(); }
        }
      } catch (e) { }
      return r;
    });
  };

  /* ── 검증 ── */
  G.parseAmount = function (v) {
    if (v === '' || v == null) return 0;
    var s = String(v).trim();
    if (!/^\d+$/.test(s)) return NaN;
    var n = Number(s);
    return Number.isSafeInteger(n) ? n : NaN;
  };
  G.validate = function (p, req) {
    if (!p) return '캐릭터가 없습니다.';
    var to = String(req.to || '').trim();
    if (!to) return '받는 사람 아이디 또는 닉네임을 입력하세요.';
    var me = C.Net.user || {};
    if (to.toLowerCase() === String(me.username || '').toLowerCase() || to === me.nickname || to === p.name) return '자기 자신에게는 선물할 수 없습니다.';
    if ((p.level || 1) < G.MIN_LEVEL) return 'Lv.' + G.MIN_LEVEL + ' 이상 캐릭터만 선물할 수 있습니다.';
    var any = false;
    var have = { gold: p.gold || 0, stones: p.stones || 0, shards: (p.rebirth && p.rebirth.shards) || 0 };
    var nm = { gold: '골드', stones: '강화석', shards: '시간의 파편' };
    for (var k in nm) {
      var v = req[k];
      if (v === undefined || v === 0) continue;
      if (typeof v !== 'number' || !isFinite(v) || v < 0 || Math.floor(v) !== v) return nm[k] + ' 수량이 올바르지 않습니다.';
      if (v > have[k]) return nm[k] + '이(가) 부족합니다. (보유 ' + U.fmt(have[k]) + ')';
      if (v > 0) any = true;
    }
    var items = req.items || {};
    for (var id in items) {
      if (G.ITEMS.indexOf(id) < 0) return '선물할 수 없는 아이템입니다.';
      var q = items[id];
      if (typeof q !== 'number' || !isFinite(q) || q <= 0 || Math.floor(q) !== q) return '아이템 수량이 올바르지 않습니다.';
      if (q > C.Prog.countItem(p, id)) return (D.ITEMS[id] ? D.ITEMS[id].name : id) + '이(가) 부족합니다.';
      any = true;
    }
    if (!any) return '보낼 재화나 아이템을 입력하세요.';
    return null;
  };

  /* ── 보내기 ── */
  G.send = async function (req) {
    var p = P();
    if (!online()) return { ok: false, msg: '서버에 연결된 계정만 선물할 수 있습니다.' };
    var err = G.validate(p, req);
    if (err) return { ok: false, msg: err, client: true };
    if (G.busy) return { ok: false, msg: '처리 중입니다.' };
    G.busy = true;
    try {
      /* 서버가 저장된 세이브 기준으로 차감하므로 먼저 현재 상태를 저장 */
      if (C.Game.autosave) C.Game.autosave();
      if (C.Auth.flushCloud) await C.Auth.flushCloud();
      var body = { slot: slot(), to: String(req.to).trim(), msg: String(req.msg || '').slice(0, 60) };
      ['gold', 'stones', 'shards'].forEach(function (k) { if (req[k]) body[k] = req[k]; });
      if (req.items && Object.keys(req.items).length) body.items = req.items;
      var r = await C.Net.api('/api/gifts/send', body, 'POST');
      if (!r.ok) return { ok: false, msg: r.msg || '선물을 보내지 못했습니다.', code: r.code, status: r.status };
      var cur = P();
      if (cur && r.data.delta) G.syncSeq(cur, r.data.delta);
      var w = C.Game.world; if (w && w.player && w.pdata === cur) C.Player.restat(w.player);
      V6.save(cur);
      G.sent.push(r.data.gift);
      C.bus.emit('gift:sent', { gift: r.data.gift, to: r.data.to });
      return { ok: true, data: r.data };
    } finally { G.busy = false; }
  };

  /* ── 선물함 ── */
  G.refresh = function () {
    if (!online()) return Promise.resolve(null);
    return C.Net.api('/api/gifts', null, 'GET').then(function (r) {
      if (r && r.ok && r.data) {
        G.mail = r.data.mail || []; G.sent = r.data.sent || G.sent; G.pending = G.mail.length; G.limits = r.data.limits || null; G.today = r.data.today || null;
        if (G.limits && G.limits.minLevel) G.MIN_LEVEL = G.limits.minLevel;
        G.badge();
        /* 보내기 탭은 입력 중인 값을 지우지 않도록 다시 그리지 않는다 */
        if (UI.modalOpen && G._open && G.tab !== 'send') UI.refresh();
      }
      return r;
    });
  };
  G.claim = async function (ids) {
    var p = P();
    if (!online() || !p) return { ok: false, msg: '서버에 연결되어 있지 않습니다.' };
    if (G.busy) return { ok: false, msg: '처리 중입니다.' };
    G.busy = true;
    try {
      if (C.Game.autosave) C.Game.autosave();
      if (C.Auth.flushCloud) await C.Auth.flushCloud();
      var body = { mail: true, slot: slot() };
      if (ids) body.mailIds = ids;
      var r = await C.Net.api('/api/gifts/claim', body, 'POST');
      if (!r.ok) { await G.refresh(); return { ok: false, msg: r.msg || '수령하지 못했습니다.', code: r.code }; }
      var cur = P();
      if (cur && r.data.delta) G.syncSeq(cur, r.data.delta);
      var w = C.Game.world; if (w && w.player && w.pdata === cur) C.Player.restat(w.player);
      V6.save(cur);
      var got = (r.data.mail || []).map(G.summary);
      var claimedIds = (r.data.mail || []).map(function (g) { return g.id; });
      G.mail = G.mail.filter(function (g) { return claimedIds.indexOf(g.id) < 0; });
      G.pending = r.data.left || 0; G.badge();
      return { ok: true, n: (r.data.mail || []).length, got: got };
    } finally { G.busy = false; }
  };
  G.summary = function (g) {
    var a = [];
    if (g.gold) a.push('🪙' + U.fmt(g.gold));
    if (g.stones) a.push('💎' + U.fmt(g.stones));
    if (g.shards) a.push('🌌' + U.fmt(g.shards));
    Object.keys(g.items || {}).forEach(function (id) { var it = D.ITEMS[id]; a.push((it ? it.icon + ' ' + it.name : id) + '×' + g.items[id]); });
    return a.join(' · ');
  };

  /* ── WS 실시간 수신 ── */
  if (C.Multi) {
    var origMsg = C.Multi.onMessage;
    C.Multi.onMessage = function (msg) {
      if (msg && msg.t === 'userGift') { G.onPush(msg); return; }
      return origMsg.apply(this, arguments);
    };
  }
  G.onPush = function (msg) {
    G.pending = msg.pending != null ? msg.pending : G.pending + 1;
    if (msg.gift) {
      G.mail = G.mail.filter(function (g) { return g.id !== msg.gift.id; }).concat([msg.gift]);
      G.lastPush = msg.gift;
      UI.toast('🎁 <b>' + U.esc(msg.gift.from || '누군가') + '</b>님이 선물을 보냈습니다! ' + G.summary(msg.gift) + ' — 선물함에서 받으세요', 'gold');
    } else if (msg.replay && G.pending) UI.toast('🎁 선물함에 받지 않은 선물 ' + G.pending + '건이 있습니다.', 'gold');
    G.badge();
    if (UI.modalOpen && G._open && G.tab !== 'send') UI.refresh();
  };
  G.badge = function () {
    var b = document.getElementById('btn-gift');
    if (!b) return;
    var dot = b.querySelector('.q6-dot');
    if (G.pending > 0) { if (!dot) { b.insertAdjacentHTML('beforeend', ' <span class="q6-dot" id="gift-dot">' + G.pending + '</span>'); } else dot.textContent = G.pending; b.classList.add('btn-glow'); }
    else { if (dot) dot.remove(); b.classList.remove('btn-glow'); }
  };

  /* ── UI ── */
  G.body = function () {
    var p = P();
    var tabs = [['send', '📤 보내기'], ['inbox', '📥 선물함' + (G.pending ? ' (' + G.pending + ')' : '')], ['sent', '🧾 보낸 기록']];
    var html = '<div class="tabs gift-tabs">' + tabs.map(function (t) { return '<button class="' + (G.tab === t[0] ? 'on' : '') + '" data-gtab="' + t[0] + '" onclick="C.Gift.tab=\'' + t[0] + '\';C.UI.refresh();' + (t[0] !== 'send' ? 'C.Gift.refresh()' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
    if (!online()) return { body: html + '<div class="gx-empty">오프라인 모드입니다. 서버 계정으로 로그인하면 다른 유저와 선물을 주고받을 수 있습니다.</div>', footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' };
    if (G.tab === 'send') {
      var opts = G.ITEMS.filter(function (id) { return D.ITEMS[id] && C.Prog.countItem(p, id) > 0; }).map(function (id) { return '<option value="' + id + '">' + D.ITEMS[id].icon + ' ' + D.ITEMS[id].name + ' (보유 ' + C.Prog.countItem(p, id) + ')</option>'; }).join('');
      var lim = G.limits;
      html += '<div class="gift-form" id="gift-form">' +
        '<label>받는 사람<input class="input" id="gift-to" maxlength="32" placeholder="아이디 · 닉네임 · 캐릭터 이름"></label>' +
        '<div class="gift-grid"><label>🪙 골드 <span class="tiny dim">보유 ' + U.fmt(p.gold) + '</span><input class="input" id="gift-gold" inputmode="numeric" placeholder="0"></label>' +
        '<label>💎 강화석 <span class="tiny dim">보유 ' + U.fmt(p.stones) + '</span><input class="input" id="gift-stones" inputmode="numeric" placeholder="0"></label>' +
        '<label>🌌 시간의 파편 <span class="tiny dim">보유 ' + U.fmt((p.rebirth && p.rebirth.shards) || 0) + '</span><input class="input" id="gift-shards" inputmode="numeric" placeholder="0"></label></div>' +
        '<div class="gift-grid"><label>아이템<select class="input" id="gift-item"><option value="">— 선택 안 함 —</option>' + opts + '</select></label>' +
        '<label>수량<input class="input" id="gift-qty" inputmode="numeric" placeholder="0"></label></div>' +
        '<label>메시지 (선택)<input class="input" id="gift-msg" maxlength="60" placeholder="함께 보낼 말"></label>' +
        '<button class="btn btn-primary" id="gift-send" onclick="C.Gift.submit()">🎁 선물 보내기</button>' +
        '<div class="tiny" id="gift-out" style="min-height:16px;margin-top:6px"></div>' +
        '<p class="tiny dim">Lv.' + G.MIN_LEVEL + ' 이상 · 하루 ' + (lim ? lim.dailyCount : 20) + '회 · 1분 6회 · 하루 골드 ' + U.fmt(lim ? lim.daily.gold : 50000000) + ' 한도. 보낸 재화는 서버가 즉시 차감하며 취소할 수 없습니다.' + (G.today ? ' 오늘 ' + G.today.count + '회 보냄.' : '') + '</p></div>';
    } else if (G.tab === 'inbox') {
      html += G.mail.length ? '<div class="gift-list" id="gift-inbox">' + G.mail.map(function (g) {
        return '<div class="gear-row gift-row" data-gift="' + U.esc(g.id) + '"><span class="gico">🎁</span><div class="gtxt"><div class="gn">' + U.esc(g.from || '?') + (g.fromChar ? ' <span class="tiny dim">(' + U.esc(g.fromChar) + ')</span>' : '') + '</div>' +
          '<div class="gd">' + G.summary(g) + '</div>' + (g.msg ? '<div class="gd" style="color:#ffe9a3">“' + U.esc(g.msg) + '”</div>' : '') + '</div>' +
          '<button class="btn btn-primary btn-sm gift-claim" onclick="C.Gift.claimUI([\'' + U.esc(g.id) + '\'])">받기</button></div>';
      }).join('') + '</div>' : '<div class="gx-empty" id="gift-inbox">받은 선물이 없습니다.</div>';
    } else {
      html += (G.sent || []).length ? '<div class="gift-list">' + G.sent.slice().reverse().map(function (g) {
        return '<div class="gear-row"><span class="gico">📤</span><div class="gtxt"><div class="gn">→ ' + U.esc(g.toNick || g.to || '') + '</div><div class="gd">' + G.summary(g) + ' · ' + new Date(g.at).toLocaleString() + '</div></div></div>';
      }).join('') + '</div>' : '<div class="gx-empty">보낸 선물이 없습니다.</div>';
    }
    return { body: html, footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' + (G.tab === 'inbox' && G.mail.length ? '<button class="btn btn-primary" id="gift-claim-all" onclick="C.Gift.claimUI()">모두 받기</button>' : '') };
  };
  G.open = function (tab) {
    if (tab) G.tab = tab;
    G._open = true;
    UI.open({ title: '선물', sub: '다른 모험가와 골드 · 강화석 · 파편 · 아이템을 주고받기', wide: true, build: G.body });
    G.refresh();
  };
  var origClose = UI.close;
  UI.close = function () { G._open = false; return origClose.apply(this, arguments); };
  function val(id) { var e = document.getElementById(id); return e ? e.value : ''; }
  G.submit = async function () {
    var out = document.getElementById('gift-out'), btn = document.getElementById('gift-send');
    var req = { to: val('gift-to'), msg: val('gift-msg'), items: {} };
    var bad = false;
    [['gold', 'gift-gold'], ['stones', 'gift-stones'], ['shards', 'gift-shards']].forEach(function (f) { var n = G.parseAmount(val(f[1])); if (isNaN(n)) bad = true; else if (n) req[f[0]] = n; });
    var item = val('gift-item'), qty = G.parseAmount(val('gift-qty'));
    if (item) { if (isNaN(qty) || !qty) bad = true; else req.items[item] = qty; }
    var r;
    if (bad) r = { ok: false, msg: '수량은 0 이상의 정수만 입력할 수 있습니다.' };
    else { if (btn) btn.disabled = true; if (out) { out.style.color = '#9fb0cf'; out.textContent = '보내는 중…'; } try { r = await G.send(req); } catch (e) { r = { ok: false, msg: '오류: ' + e.message }; } }
    G.last = r;
    out = document.getElementById('gift-out'); btn = document.getElementById('gift-send');
    if (btn) btn.disabled = false;
    if (r.ok) {
      UI.toast('🎁 ' + U.esc(r.data.to.nickname) + '님에게 선물을 보냈습니다! ' + (r.data.live ? '(실시간 전달)' : '(선물함 보관)'), 'gold');
      UI.refresh();
      out = document.getElementById('gift-out');
      if (out) { out.style.color = '#7dffb0'; out.textContent = '✓ 전송 완료 → ' + r.data.to.nickname + ' · ' + G.summary(r.data.gift); }
    } else if (out) { out.style.color = '#ff9aa3'; out.textContent = r.msg; }
    return r;
  };
  G.claimUI = async function (ids) {
    var r = await G.claim(ids);
    G.last = r;
    if (!r.ok) { UI.toast(r.msg, 'red'); if (UI.modalOpen && G._open) UI.refresh(); return r; }
    if (r.n) { C.Audio.play('coin'); UI.toast('🎁 선물 ' + r.n + '건 수령: ' + r.got.join(' / '), 'gold'); }
    if (UI.modalOpen && G._open) UI.refresh();
    if (UI.screen === 'lobby' && !UI.modalOpen) UI.renderLobby();
    return r;
  };

  /* 로비 진입 시 대기 선물 수 갱신 */
  var origShow = UI.show;
  UI.show = function (name) {
    var r = origShow.apply(this, arguments);
    if (name === 'lobby' && online()) { setTimeout(function () { G.refresh(); }, 300); }
    return r;
  };
  V6.addLobbyButton('btn-gift', function () { return '<button class="btn btn-ghost btn-sm' + (G.pending ? ' btn-glow' : '') + '" id="btn-gift" onclick="C.Gift.open()">🎁 선물' + (G.pending ? ' <span class="q6-dot" id="gift-dot">' + G.pending + '</span>' : '') + '</button>'; }, 20);
})();
