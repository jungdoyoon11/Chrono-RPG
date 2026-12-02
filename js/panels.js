/* panels.js — 대장간 · 인벤토리 · 도감 · 상점 · 설정 · 전직 · 회귀 · GM */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, FX = C.FX; /* v2.4: FX 미선언으로 파괴 의식·초월 강화 확인 후 ReferenceError 가 나던 문제 수정 */

  var UI = C.UI;
  var forgeRunning = false;

  UI.changed = function () {
    if (this.modalOpen) this.refresh();
    if (this.screen === 'lobby') this.renderLobby();
  };

  /* ══════════════════ 대장간 ══════════════════ */
  UI.openForge = function (wid) {
    var p = C.Game.player;
    if (!p) return;
    if (wid && C.W.owned(p, wid)) p.weapon = wid;
    var self = this;
    this.open({
      title: '대장간', sub: '강화 · 초월 · 파괴', wide: true,
      build: function () { return self.forgeBody(p); }
    });
  };

  UI.forgeBody = function (p) {
    var wid = p.weapon, w = C.W.equipped(p), ws = C.W.state(p, wid);
    var r = C.Enhance.rates(p, wid);
    var cost = C.Enhance.cost(p, wid);
    var st = C.Stats.compute(p);
    var canGold = p.gold >= cost.gold, canStone = p.stones >= cost.stone;
    var prot = C.Prog.countItem(p, 'scroll_protect');
    var luck = C.Prog.countItem(p, 'scroll_luck');
    var rest = C.Prog.countItem(p, 'scroll_restore');
    var awk = C.Prog.countItem(p, 'scroll_awaken');
    var awkWhy = ws.broken ? '파괴된 무기에는 사용할 수 없습니다' : ws.lv >= 99 ? '이미 +99입니다' : awk <= 0 ? '각성의 주문서가 없습니다' : '';
    var isClub = wid === 'wooden_club';
    var status = ws.broken ? '파괴됨' : '+' + ws.lv + (ws.tr ? ' · 초월 ' + C.Enhance.roman(ws.tr) : '');

    var body =
      '<div class="forge-top"><div>' +
      '<div class="forge-stage"><canvas id="forgeCanvas"></canvas>' +
      '<div class="fclub-lv">' + w.name + ' <b>' + status + '</b></div>' +
      '<div class="fclub-name" style="color:' + D.RARITY[w.rarity].color + '">' + D.RARITY[w.rarity].name + ' · ' + (D.CATS[w.cat] ? D.CATS[w.cat].name : '') + '</div>' +
      '<div class="frate">' +
      '<span class="tag" style="background:rgba(0,0,0,.5)">공격력 +' + U.fmt(st.atk * 100 / 100) + '</span>' +
      (w.ranged ? '<span class="tag dim">원거리</span>' : '<span class="tag dim">근접</span>') +
      (w.passive && Object.keys(w.passive).length ? '<span class="tag violet">고유 효과</span>' : '') +
      '</div></div>' +
      '<div class="rate-grid" style="margin-top:8px">' +
      '<div class="rate-box"><span class="k">성공률</span><span class="v green">' + r.success.toFixed(1) + '%</span></div>' +
      '<div class="rate-box"><span class="k">대성공</span><span class="v gold">' + r.great.toFixed(1) + '%</span></div>' +
      '<div class="rate-box"><span class="k">실패</span><span class="v">' + r.fail.toFixed(1) + '%</span></div>' +
      '<div class="rate-box"><span class="k">파괴</span><span class="v red">' + (ws.lv >= 40 ? r.destroy.toFixed(1) + '%' : '안전') + '</span></div>' +
      '</div>' +
      (ws.lv >= 10 ? '<p class="tiny dim" style="margin-top:6px">안전 구간 +' + r.anchor + ' — 실패해도 이 아래로 떨어지지 않습니다.' + (p.luckBuff ? ' <span style="color:#c3aaff">축복 적용 중 +12%</span>' : '') + '</p>' : '<p class="tiny dim" style="margin-top:6px">+10까지는 실패하지 않습니다. 마음껏 두드리세요.</p>') +
      '</div>' +

      '<div class="forge-side">' +
      /* v2.4: 주문서 보유량 (보호 · 축복 · 복원 · 각성) + 각성의 주문서 즉시 사용 */
      '<div class="forge-scrolls" id="forge-scrolls">' +
      '<span class="fs-pill" title="보호의 주문서">📜 <b id="fs-protect">' + prot + '</b></span>' +
      '<span class="fs-pill" title="축복의 주문서">✨ <b id="fs-luck">' + luck + '</b></span>' +
      '<span class="fs-pill" title="복원의 주문서">🧾 <b id="fs-restore">' + rest + '</b></span>' +
      '<span class="fs-pill awaken" title="각성의 주문서">🌟 <b id="fs-awaken">' + awk + '</b></span>' +
      '<button class="btn btn-sm fs-awaken-btn" id="forge-awaken" ' + (awkWhy ? 'disabled title="' + awkWhy + '"' : '') + ' onclick="C.UI.forgeAwaken()">🌟 각성 사용 (+3)</button>' +
      '</div>' +
      '<div class="rate-box"><span class="k">강화 비용</span><span style="display:flex;gap:6px">' +
      '<span class="cost ' + (canGold ? 'ok' : 'no') + '">🪙 ' + U.fmt(cost.gold) + '</span>' +
      '<span class="cost ' + (canStone ? 'ok' : 'no') + '">💎 ' + cost.stone + '</span></span></div>' +
      '<div class="enh-btns">' +
      '<button class="btn btn-primary" ' + (ws.broken ? 'disabled' : '') + ' onclick="C.UI.forgeAttempt(1)">강화 ×1</button>' +
      '<button class="btn btn-cyan" ' + (ws.broken ? 'disabled' : '') + ' onclick="C.UI.forgeAttempt(10)">×10</button>' +
      '<button class="btn" ' + (ws.broken ? 'disabled' : '') + ' onclick="C.UI.forgeAttempt(0)">자동</button>' +
      '</div>' +
      (ws.lv >= 99 && !ws.broken ? '<button class="btn btn-block" style="margin-top:7px;background:linear-gradient(180deg,#d4b7ff,#7b4fd6);color:#1a0e2e" onclick="C.UI.forgeTranscend()">🌌 초월 강화 (성공 32%) · ' + U.fmt(C.Enhance.transcendCost(p, wid).gold) + 'G / ' + C.Enhance.transcendCost(p, wid).stone + '석</button>' : '') +
      (ws.broken ? '<button class="btn btn-danger btn-block" style="margin-top:7px" onclick="C.UI.forgeRestore()">🧾 복원의 주문서 사용 (' + rest + ')</button>' : '') +
      '<div class="toggle-row ' + (C.Settings.data.protectAuto ? 'on' : '') + '" onclick="C.UI.toggleSetting(\'protectAuto\')"><div class="tgl"></div><div class="tr-txt"><b>보호의 주문서 자동 사용</b><span>파괴 직전에 1장 소모</span></div><span class="tr-count">' + prot + '장</span></div>' +
      '<div class="toggle-row ' + (C.Settings.data.luckAuto ? 'on' : '') + '" onclick="C.UI.toggleSetting(\'luckAuto\')"><div class="tgl"></div><div class="tr-txt"><b>축복의 주문서 자동 사용</b><span>매 강화 성공률 +12%</span></div><span class="tr-count">' + luck + '장</span></div>' +
      '<div class="enh-log" id="forge-log">' + this.enhLogHTML(p) + '</div>' +
      '<div style="display:flex;gap:6px;margin-top:6px">' +
      '<button class="btn btn-ghost btn-sm" style="flex:1" onclick="C.UI.forgeShatter()">💀 파괴 의식</button>' +
      '<button class="btn btn-ghost btn-sm" style="flex:1" onclick="C.UI.openInventory()">무기 교체</button>' +
      '</div>' +
      '</div></div>' +
      '<div class="card-h" style="margin-top:16px"><span class="ico">🗡️</span> 보유 무기 <span class="line"></span><span class="tiny dim">장착 후 강화</span></div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px">' +
      Object.keys(p.weaponOwned || {}).filter(function (id) { return p.weaponOwned[id]; }).map(function (id) {
        var ww = D.WMAP[id]; if (!ww) return '';
        var ss = C.W.state(p, id);
        return '<button class="codex-card" style="padding:8px 10px;text-align:left;' + (id === wid ? 'border-color:#f5c451' : '') + '" onclick="C.UI.forgeSwitch(\'' + id + '\')">' +
          '<div style="display:flex;align-items:center;gap:7px"><span>' + ww.icon + '</span>' +
          '<span style="font-size:12px;font-weight:800;color:' + D.RARITY[ww.rarity].color + '">' + ww.name + '</span>' +
          '<span style="margin-left:auto;font-size:11px;color:#ffe9a3;font-weight:800">' + (ss.broken ? '파괴' : '+' + ss.lv) + '</span></div>' +
          '<div class="tiny dim" style="margin-top:2px">' + (D.CATS[ww.cat] ? D.CATS[ww.cat].name : '') + (ss.tr ? ' · 초월 ' + C.Enhance.roman(ss.tr) : '') + '</div>' +
          '</button>';
      }).join('') +
      '</div>';

    return {
      body: body,
      footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' +
        '<button class="btn btn-primary" onclick="C.UI.openShop()">상점에서 재료 사기</button>'
    };
  };

  UI.enhLogHTML = function (p) {
    if (!p.enhanceLog || !p.enhanceLog.length) return '<div class="i">아직 강화 기록이 없습니다.</div>';
    return p.enhanceLog.map(function (l) { return '<div>' + l.html + '</div>'; }).join('');
  };

  UI.forgeSwitch = function (id) {
    var p = C.Game.player;
    if (!C.W.owned(p, id)) return;
    p.weapon = id;
    this.changed();
    C.Game.autosave();
  };

  UI.toggleSetting = function (key) {
    C.Settings.set(key, !C.Settings.data[key]);
    this.refresh();
  };

  UI.forgeAttempt = function (n) {
    var p = C.Game.player;
    if (!p || forgeRunning) return;
    var wid = p.weapon;
    var ws = C.W.state(p, wid);
    if (ws.broken) { this.toast('무기가 파괴되었습니다. 먼저 복원하세요.', 'red'); return; }
    if (ws.lv >= 99) {
      if (n !== 0) this.toast('+99입니다. 초월 강화를 시도하세요.', 'gold');
      return;
    }
    var auto = n === 0;
    var total = auto ? 40 : n;
    var i = 0;
    var self = this;
    forgeRunning = true;
    function step() {
      var res = C.Enhance.attempt(p, wid, { protect: C.Settings.data.protectAuto });
      if (!res.ok) {
        self.toast(res.msg, 'red');
        self.forgeDone();
        return;
      }
      if (C.Settings.data.luckAuto && C.Prog.countItem(p, 'scroll_luck') > 0 && !p.luckBuff) {
        /* 다음 강화부터 적용되도록 소모 */
        C.Prog.takeItem(p, 'scroll_luck', 1);
        p.luckBuff = 1;
      }
      self.forgeFx = { outcome: res.outcome, t: 0, color: res.outcome === 'great' ? '#ffe9a3' : res.outcome === 'success' ? '#7dffb0' : res.outcome === 'destroy' ? '#ff4d6d' : '#ff9aa3' };
      C.Audio.play(res.outcome === 'great' ? 'great' : res.outcome === 'success' ? 'enhance' : res.outcome === 'destroy' ? 'destroy' : 'fail');
      i++;
      var stop = res.outcome === 'destroy' || res.outcome === 'protected';
      if (ws.lv >= 99) stop = true;
      self.refresh();
      self.updateForgeResult(res);
      if (stop || i >= total) { self.forgeDone(); return; }
      setTimeout(step, auto ? 90 : 150);
    }
    step();
  };

  UI.forgeDone = function () {
    forgeRunning = false;
    C.Game.autosave();
    C.Prog.checkQuests(C.Game.player);
    if (this.modalOpen) this.refresh();
    if (this.screen === 'lobby') this.renderLobby();
  };

  UI.updateForgeResult = function (res) {
    var log = document.getElementById('forge-log');
    if (log) { log.innerHTML = this.enhLogHTML(C.Game.player); }
    var desc = { success: '강화 성공!', great: '대성공!! +2', fail: '강화 실패...', destroy: '무기가 파괴되었습니다!', protected: '보호의 주문서가 파괴를 막았습니다!' };
    var col = { success: '#7dffb0', great: '#ffe9a3', fail: '#ff9aa3', destroy: '#ff4d6d', protected: '#9fd8ff' };
    C.UI.toast('<b style="color:' + col[res.outcome] + '">' + desc[res.outcome] + '</b> +' + res.to, res.outcome === 'destroy' ? 'red' : res.outcome === 'great' ? 'gold' : '');
  };

  UI.forgeTranscend = function () {
    var p = C.Game.player;
    var self = this;
    this.forgeConfirm('초월 강화', '성공하면 초월 단계가 오르고(공격력 ×1.75), 실패하면 +90으로 떨어집니다. 진행할까요?', function () {
      var res = C.Enhance.transcend(p);
      if (!res.ok) { self.toast(res.msg, 'red'); return; }
      if (res.outcome === 'transcend') {
        self.toast('🌌 초월 성공! ' + C.Enhance.roman(res.tr) + ' 단계', 'violet');
        C.Audio.play('great');
        FX.flash('#c3aaff', 0.5);
      } else {
        self.toast('초월 실패... +90으로 하락', 'red');
        C.Audio.play('fail');
      }
      self.forgeDone();
    }, true);
  };

  UI.forgeRestore = function () {
    var p = C.Game.player;
    var w = C.W.equippedState(p);
    if (!w.broken) { this.toast('파괴된 무기가 없습니다.', 'red'); return; }
    if (C.Prog.countItem(p, 'scroll_restore') <= 0) { this.toast('복원의 주문서가 없습니다. 상점에서 구매하세요.', 'red'); return; }
    var res = C.Prog.useItem(p, 'scroll_restore');
    this.toast(res.msg, res.ok ? 'green' : 'red');
    if (res.ok) C.Audio.play('great');
    this.forgeDone();
  };

  /* v2.4: 대장간 안에서 쓰는 확인창 — 확인/취소 모두 대장간 화면으로 돌아와 갱신된다 */
  UI.forgeConfirm = function (title, msg, cb, danger) {
    var p = C.Game.player, wid = p && p.weapon;
    var self = this;
    this.open({
      title: title, narrow: true,
      build: function () {
        return {
          body: '<p style="font-size:13.5px;line-height:1.7;color:#c8d6ef">' + msg + '</p>',
          footer: '<button class="btn btn-ghost" id="confirm-no">취소</button>' +
            '<button class="btn ' + (danger ? 'btn-danger' : 'btn-primary') + '" id="confirm-yes">확인</button>'
        };
      }
    });
    var back = function () { self.openForge(wid); };
    var yes = document.getElementById('confirm-yes'), no = document.getElementById('confirm-no');
    if (no) no.onclick = function () { back(); };
    if (yes) yes.onclick = function () { back(); cb(); };
    var x = document.querySelector('#modal-root .modal-x');
    if (x) x.onclick = function () { back(); };
  };

  UI.forgeShatter = function () {
    var p = C.Game.player;
    var ws = C.W.equippedState(p);
    if (ws.lv < 20) { this.toast('+20 이상이어야 파괴 의식을 할 수 있습니다.', 'red'); return; }
    var self = this;
    this.forgeConfirm('파괴 의식', '<b>+' + ws.lv + '</b> 강화 단계의 무기를 스스로 부숩니다. 파괴 횟수가 증가하며, 파괴된 무기로 보스를 처치하면 무언가가 깨어날지도 모릅니다.<br><br>정말 진행할까요?', function () {
      var r = C.Enhance.shatter(p);
      if (!r.ok) { self.toast(r.msg, 'red'); return; }
      C.Audio.play('destroy');
      FX.flash('#ff4d6d', 0.6);
      self.toast('무기가 파괴되었습니다... (파괴 ' + p.destroyCount + '회)', 'red');
      self.forgeDone();
    }, true);
  };

  /* v2.4: 각성의 주문서 — 기존 규칙(Prog.useItem: 장착 무기 +3 · 파괴 무기 불가 · +99 불가) 그대로 사용 */
  UI.forgeAwaken = function () {
    var p = C.Game.player;
    if (!p || forgeRunning) return;
    var before = C.W.equippedState(p).lv;
    var res = C.Prog.useItem(p, 'scroll_awaken');
    this.toast(res.msg, res.ok ? 'gold' : 'red');
    if (res.ok) {
      var ws = C.W.equippedState(p);
      if (C.Enhance.log) C.Enhance.log(p, '<span class="g">각성의 주문서</span> ' + D.WMAP[p.weapon].name + ' +' + before + ' → +' + ws.lv);
      FX.flash('#ffe9a3', 0.4);
      this.forgeFx = { outcome: 'great', t: 0, color: '#ffe9a3' };
      C.bus.emit('awaken', { wid: p.weapon, from: before, to: ws.lv });
    }
    this.forgeDone();
    return res;
  };

  /* ══════════════════ 인벤토리 ══════════════════ */
  UI.openInventory = function (tab) {
    var self = this;
    this.invTab = tab || 'consumable';
    this.open({
      title: '인벤토리 · 장비', sub: '소모품 · 재료 · 무기 · 장비', wide: true,
      build: function () { return self.invBody(); }
    });
  };

  UI.invBody = function () {
    var p = C.Game.player, self = this;
    var tabs = [['consumable', '소모품'], ['material', '재료'], ['weapon', '무기'], ['gear', '장비']];
    var html = '<div class="tabs">' + tabs.map(function (t) {
      return '<button class="' + (self.invTab === t[0] ? 'on' : '') + '" onclick="C.UI.invTab=\'' + t[0] + '\';C.UI.refresh()">' + t[1] + '</button>';
    }).join('') + '</div>';

    if (this.invTab === 'consumable' || this.invTab === 'material') {
      var type = this.invTab === 'consumable' ? 'consumable' : 'material';
      var ids = Object.keys(D.ITEMS).filter(function (id) { return D.ITEMS[id].type === type && C.Prog.countItem(p, id) > 0; });
      if (type === 'material') ids = ids.concat(Object.keys(D.ITEMS).filter(function (id) { return D.ITEMS[id].type === 'gearjunk' && C.Prog.countItem(p, id) > 0; }));
      if (!ids.length) {
        html += '<div class="inv-empty">아직 아이템이 없습니다. 사냥터에서 몬스터를 처치해 보세요.</div>';
      } else {
        html += '<div class="inv-grid">' + ids.map(function (id) {
          var it = D.ITEMS[id], q = C.Prog.countItem(p, id);
          var usable = type === 'consumable';
          return '<div class="inv-item"><div class="ii-top"><span class="ii-ico">' + it.icon + '</span><span class="ii-name">' + it.name + '</span></div>' +
            '<div class="ii-desc">' + it.desc + '</div>' +
            '<div class="ii-foot"><span class="ii-qty">x' + q + '</span>' +
            (usable ? '<button class="btn btn-cyan" onclick="C.UI.useItem(\'' + id + '\')">사용</button>' : '') +
            '<button class="btn btn-ghost" onclick="C.UI.sellItem(\'' + id + '\',1)">판매 ' + U.fmt(D.SELL[id] || 0) + 'G</button>' +
            '</div></div>';
        }).join('') + '</div>';
      }
      html += '<p class="tiny dim" style="margin-top:12px">강화석: <b style="color:#9fd8ff">' + U.fmt(p.stones) + '</b> · 골드: <b style="color:#ffe9a3">' + U.fmt(p.gold) + '</b></p>';
    } else if (this.invTab === 'weapon') {
      var owned = Object.keys(p.weaponOwned || {}).filter(function (id) { return p.weaponOwned[id]; });
      html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px">' + owned.map(function (id) {
        var w = D.WMAP[id]; if (!w) return '';
        var st = C.W.state(p, id);
        var eq = p.weapon === id;
        return '<div class="codex-card" style="border-color:' + (eq ? '#f5c451' : U.hexA(D.RARITY[w.rarity].color, 0.3)) + '">' +
          '<div class="cc-top"><span class="cc-ico">' + w.icon + '</span><div style="flex:1"><div class="cc-name" style="color:' + D.RARITY[w.rarity].color + '">' + w.name + ' <span style="font-size:11px;color:#ffe9a3">' + (st.broken ? '파괴' : '+' + st.lv) + '</span></div>' +
          '<div class="cc-tier">' + D.RARITY[w.rarity].name + ' · ' + (D.CATS[w.cat] ? D.CATS[w.cat].name : '') + (st.tr ? ' · 초월 ' + C.Enhance.roman(st.tr) : '') + '</div></div>' +
          (eq ? '<span class="tag gold">장착</span>' : '') + '</div>' +
          '<div class="cc-desc">' + w.desc + '</div>' +
          '<div class="cc-desc" style="color:#9fb0cf">공격 ×' + w.atk.toFixed(2) + ' · ' + (w.ranged ? (w.ranged === 'arrow' ? '화살' : '마법탄') : '근접') + ' · ' + passiveText(w) + '</div>' +
          '<div style="display:flex;gap:5px;margin-top:8px">' +
          (eq ? '' : '<button class="btn btn-primary btn" style="padding:5px 10px;font-size:11px" onclick="C.UI.equipWeapon(\'' + id + '\')">장착</button>') +
          '<button class="btn btn-cyan btn" style="padding:5px 10px;font-size:11px" onclick="C.UI.openForge(\'' + id + '\')">강화</button>' +
          (id !== 'wooden_club' ? '<button class="btn btn-ghost btn" style="padding:5px 10px;font-size:11px" onclick="C.UI.sellWeapon(\'' + id + '\')">판매 ' + U.fmt(C.W.sellPrice(p, id)) + 'G</button>' : '') +
          '</div></div>';
      }).join('') + '</div>';
    } else {
      html += '<div style="display:flex;flex-direction:column;gap:8px">' + ['armor', 'gloves', 'boots'].map(function (slot) {
        var g = C.Shop.gearEntry(p, slot);
        var lv = p.gear[slot] || 0;
        var gc = C.Enhance.gearCost(p, slot);
        var mat = ['mat_slime', 'mat_goblin', 'mat_forest', 'mat_lava', 'mat_rift'][Math.min(4, Math.floor(lv / 3))];
        return '<div class="gear-row"><span class="gico">' + g.def.icon + '</span>' +
          '<div class="gtxt"><div class="gn">' + g.def.name + ' <span style="color:#ffe9a3">+' + lv + '</span></div>' +
          '<div class="gd">' + D.GEAR[slot].desc + ' · 티어 ' + (g.tier + 1) + '/4 ' + (g.next ? '→ ' + g.next.name : '(최고)') + '</div>' +
          '<div class="gd">비용: ' + U.fmt(gc.gold) + ' G + ' + D.ITEMS[mat].icon + ' ' + gc.mat + '</div></div>' +
          '<button class="btn btn-cyan btn-sm" onclick="C.UI.enhanceGear(\'' + slot + '\')" ' + (lv >= D.GEAR[slot].max ? 'disabled' : '') + '>강화</button>' +
          (g.next ? '<button class="btn btn-ghost btn-sm" onclick="C.UI.openShop()">티어 구매</button>' : '') +
          '</div>';
      }).join('') + '</div>' +
        '<p class="tiny dim" style="margin-top:10px">장비 강화는 90% 성공하며, 실패해도 파괴되지 않습니다. 티어가 높을수록 강화 효율이 증가합니다.</p>';
    }
    return { body: html, footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' };
  };

  function passiveText(w) {
    var map = { atk: '공격', crit: '치명', critDmg: '치명피해', spd: '속도', lifesteal: '흡혈', gold: '골드', exp: '경험치', drop: '드롭', skill: '스킬', burn: '화상', poison: '독', chain: '연쇄', slow: '둔화', knock: '넉백', cdr: '쿨감', regen: '재생', pierce: '관통', mp: 'MP', enhance: '강화' };
    var parts = [];
    for (var k in (w.passive || {})) {
      if (!w.passive[k]) continue;
      var v = w.passive[k];
      parts.push((map[k] || k) + ' ' + (v < 1 ? Math.round(v * 100) + '%' : '+' + v));
    }
    return parts.length ? parts.join(' · ') : '효과 없음';
  }
  UI.passiveText = passiveText;

  UI.useItem = function (id) {
    var p = C.Game.player;
    var res = C.Prog.useItem(p, id);
    this.toast(res.msg, res.ok ? 'green' : 'red');
    this.changed();
    C.Game.autosave();
  };

  UI.equipWeapon = function (id) {
    var p = C.Game.player;
    if (!C.W.owned(p, id)) return;
    p.weapon = id;
    this.toast(D.WMAP[id].name + ' 장착!', 'gold');
    this.changed();
    C.Game.autosave();
  };

  UI.sellItem = function (id, qty) {
    var p = C.Game.player;
    var res = C.Shop.sellItem(p, id, qty);
    if (!res.ok) { this.toast(res.msg, 'red'); return; }
    this.toast('+' + U.fmt(res.gold) + ' G 에 판매했습니다.', 'gold');
    C.Audio.play('coin');
    this.changed();
    C.Game.autosave();
  };

  UI.sellWeapon = function (id) {
    var p = C.Game.player;
    var self = this;
    if (p.weapon === id) { this.toast('장착 중인 무기는 팔 수 없습니다.', 'red'); return; }
    this.confirm('무기 판매', D.WMAP[id].name + '을(를) ' + U.fmt(C.W.sellPrice(p, id)) + ' G에 판매할까요?<br><span class="tiny dim">강화 단계도 함께 사라집니다.</span>', function () {
      var res = C.Shop.sellWeapon(p, id);
      if (!res.ok) { self.toast(res.msg, 'red'); return; }
      self.toast('+' + U.fmt(res.gold) + ' G 에 판매했습니다.', 'gold');
      self.changed();
      C.Game.autosave();
    }, true);
  };

  UI.enhanceGear = function (slot) {
    var p = C.Game.player;
    var res = C.Enhance.gearAttempt(p, slot);
    if (!res.ok) { this.toast(res.msg, 'red'); return; }
    if (res.outcome === 'success') this.toast(D.GEAR[slot].name + ' 강화 성공! +' + res.lv, 'green');
    else this.toast('장비 강화 실패...', 'red');
    C.Audio.play(res.outcome === 'success' ? 'enhance' : 'fail');
    C.Stats.compute(p);
    this.changed();
    C.Game.autosave();
  };

  /* ══════════════════ 도감 ══════════════════ */
  UI.openCodex = function (tab) {
    this.codexTab = tab || 'jobs';
    var self = this;
    this.open({
      title: '도감', sub: '직업 · 히든 · 몬스터 · 아이템 · 연대기', wide: true,
      build: function () { return self.codexBody(); }
    });
    this.tutEvent('codex');
  };

  UI.codexBody = function () {
    var p = C.Game.player, self = this;
    var tabs = [['jobs', '직업'], ['hidden', '히든 직업'], ['monsters', '몬스터'], ['items', '아이템'], ['lore', '연대기']];
    var html = '<div class="tabs">' + tabs.map(function (t) {
      return '<button class="' + (self.codexTab === t[0] ? 'on' : '') + '" onclick="C.UI.codexTab=\'' + t[0] + '\';C.UI.refresh()">' + t[1] + '</button>';
    }).join('') + '</div>';

    if (this.codexTab === 'jobs') {
      var cur = D.JOBS[p.jobId] || D.JOBS.apprentice;
      html += '<div class="codex-grid">' + Object.keys(D.JOBS).map(function (id) {
        var j = D.JOBS[id];
        var unlocked = (j.tier === 1) || (j.tier === 2 && cur.tier >= 2) || (j.tier === 3 && cur.tier >= 3) || j.id === p.jobId;
        var skills = j.skills.map(function (s) { return D.SKILLS[s] ? D.SKILLS[s].name : s; });
        return '<div class="codex-card' + (unlocked ? '' : ' locked') + '">' +
          '<div class="cc-top"><span class="cc-ico">' + j.icon + '</span><div><div class="cc-name">' + j.name + '</div>' +
          '<div class="cc-tier">' + j.tier + '차 직업 · ' + (id === p.jobId ? '현재 직업' : unlocked ? '해금' : 'Lv.' + (j.reqLevel || 1) + ' 전직') + '</div></div></div>' +
          '<div class="cc-desc">' + j.desc + '</div>' +
          '<div class="skill-mini-list">' + skills.map(function (s) { return '<span class="skill-mini">' + s + '</span>'; }).join('') + '</div>' +
          '</div>';
      }).join('') + '</div>';
    } else if (this.codexTab === 'hidden') {
      html += '<p class="tiny dim" style="margin-bottom:10px;line-height:1.6">히든 직업은 특정 조건을 달성하면 자동으로 각성됩니다. 각성 시 고유 패시브와 5번째 스킬을 얻습니다.</p><div class="codex-grid">' +
        D.HIDDEN_JOBS.map(function (hj) {
          var unlocked = p.hidden.indexOf(hj.id) >= 0;
          var pr = C.Jobs.progress(p, hj);
          if (hj.secret) {
            if (!unlocked) {
              return '<div class="codex-card secret"><div class="cc-top"><span class="cc-ico">❔</span><div><div class="cc-name">???</div>' +
                '<div class="cc-tier">극비 · 히든 직업</div></div></div>' +
                '<div class="cc-desc">이 직업의 존재는 기록에서 지워졌다. 어떤 조건도 알려지지 않았다.</div>' +
                '<div class="cc-lock">🔒 ???</div></div>';
            }
            return '<div class="codex-card secret"><div class="cc-top"><span class="cc-ico">' + hj.icon + '</span><div><div class="cc-name">' + hj.name + '</div>' +
              '<div class="cc-tier">히든 직업 · 각성 완료</div></div></div>' +
              '<div class="cc-desc">' + hj.desc + '</div><div class="cc-unlocked">✓ 각성 완료</div></div>';
          }
          return '<div class="codex-card' + (unlocked ? '' : ' hiddenjob') + '">' +
            '<div class="cc-top"><span class="cc-ico">' + (unlocked ? hj.icon : '🔒') + '</span><div><div class="cc-name">' + hj.name + '</div>' +
            '<div class="cc-tier">히든 직업</div></div></div>' +
            '<div class="cc-desc">' + (unlocked ? hj.desc : hj.hint) + '</div>' +
            (unlocked ? '<div class="cc-unlocked">✓ 각성 완료 · ' + D.SKILLS[hj.skill].name + '</div>' :
              '<div class="cc-prog"><i style="width:' + (pr.cur / pr.max * 100) + '%"></i></div><div class="cc-pct">' + U.fmt(pr.cur) + ' / ' + U.fmt(pr.max) + '</div>') +
            '</div>';
        }).join('') + '</div>';
    } else if (this.codexTab === 'monsters') {
      html += '<div class="bestiary">' + Object.keys(D.MONSTERS).filter(function (id) { return id !== 'dummy' && id !== 'decoy'; }).map(function (id) {
        var m = D.MONSTERS[id];
        var kills = (p.kills && p.kills[id]) || 0;
        return '<div class="best-row"><span class="best-ico">' + monsterEmoji(m.shape) + '</span>' +
          '<div><div class="best-name">' + m.name + '</div><div class="best-sub">HP ' + U.fmt(m.hp) + ' · ATK ' + m.atk + '</div></div>' +
          '<span class="best-kill">' + (kills ? U.fmt(kills) + '마리' : '미조우') + '</span></div>';
      }).join('') + '</div>';
    } else if (this.codexTab === 'items') {
      html += '<div class="bestiary">' + Object.keys(D.ITEMS).map(function (id) {
        var it = D.ITEMS[id];
        var q = C.Prog.countItem(p, id);
        return '<div class="best-row"><span class="best-ico">' + it.icon + '</span>' +
          '<div><div class="best-name">' + it.name + '</div><div class="best-sub">' + it.desc + '</div></div>' +
          '<span class="best-kill">' + (q ? 'x' + q : '—') + '</span></div>';
      }).join('') + '</div>';
    } else {
      var loreIds = Object.keys(D.LORE);
      html += '<div class="bestiary" style="grid-template-columns:1fr">' + loreIds.map(function (id) {
        var b = D.BMAP[id];
        var rec = p.bosses && p.bosses[id];
        var unlocked = rec && rec.clears > 0;
        return '<div class="best-row" style="align-items:flex-start"><span class="best-ico">' + (b ? b.emoji : '📖') + '</span>' +
          '<div><div class="best-name">' + (unlocked ? (b ? b.name + ' · ' + b.title : id) : '???') + '</div>' +
          '<div class="best-sub" style="margin-top:3px;line-height:1.6">' + (unlocked ? D.LORE[id] : '아직 기록되지 않은 이야기. 해당 보스를 처치하면 해금됩니다.') + '</div></div></div>';
      }).join('') + '</div>';
    }
    return { body: html, footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' };
  };

  function monsterEmoji(shape) {
    return ({ slime: '🟢', goblin: '👺', archer: '🏹', brute: '👹', wolf: '🐺', wraith: '👻', treant: '🌳', imp: '😈', golem: '🗿', hound: '🐕‍🦺', rift: '🌀', knight: '🛡️', wisp: '✨', spider: '🕷️', dummy: '🎯' })[shape] || '👾';
  }

  /* ══════════════════ 상점 ══════════════════ */
  UI.openShop = function (tab, cat) {
    this.shopTab = tab || 'buy';
    this.shopCat = cat || 'all';
    var self = this;
    this.open({
      title: '상점', sub: '구매 · 판매 · 진행도에 따라 자동 해금', wide: true,
      build: function () { return self.shopBody(); }
    });
  };

  UI.shopBody = function () {
    var p = C.Game.player, self = this;
    var html = '<div style="display:flex;gap:8px;align-items:center;margin-bottom:12px;flex-wrap:wrap">' +
      '<span class="res-pill gold"><span class="ico">🪙</span>' + U.fmt(p.gold) + '</span>' +
      '<span class="res-pill stone"><span class="ico">💎</span>' + U.fmt(p.stones) + '</span>' +
      '<span class="res-pill shard"><span class="ico">🌌</span>' + U.fmt(p.rebirth.shards) + '</span>' +
      '<span style="margin-left:auto" class="tiny dim">Lv.' + p.level + ' · ' + (D.JOBS[p.jobId] || {}).name + '</span></div>' +
      '<div class="tabs"><button class="' + (this.shopTab === 'buy' ? 'on' : '') + '" onclick="C.UI.shopTab=\'buy\';C.UI.refresh()">구매</button>' +
      '<button class="' + (this.shopTab === 'sell' ? 'on' : '') + '" onclick="C.UI.shopTab=\'sell\';C.UI.refresh()">판매</button></div>';

    if (this.shopTab === 'buy') {
      var cats = [['all', '전체'], ['용병', '소모품'], ['강화', '강화'], ['장비', '장비'], ['무기', '무기'], ['특수', '특수']];
      html += '<div class="tabs">' + cats.map(function (c) {
        return '<button class="' + (self.shopCat === c[0] ? 'on' : '') + '" onclick="C.UI.shopCat=\'' + c[0] + '\';C.UI.refresh()">' + c[1] + '</button>';
      }).join('') + '</div>';

      var rows = [];
      /* 장비 티어 */
      if (this.shopCat === 'all' || this.shopCat === '장비') {
        ['armor', 'gloves', 'boots'].forEach(function (slot) {
          var g = C.Shop.gearEntry(p, slot);
          if (!g.next) return;
          var affordable = p.gold >= g.next.cost && p.level >= g.next.req;
          rows.push({ kind: 'gear', slot: slot, icon: g.next.icon, name: g.next.name + ' (티어 ' + (g.tier + 2) + ')', desc: D.GEAR[slot].desc + ' · 현재: ' + g.def.name, price: g.next.cost, req: { level: g.next.req }, locked: !affordable, lockedMsg: p.level < g.next.req ? 'Lv.' + g.next.req : '골드 부족' });
        });
      }
      D.SHOP.stock.filter(function (e) { return e.kind !== 'gear'; }).forEach(function (e) {
        var cat = e.kind === 'item' ? (e.tag && e.tag.indexOf('주문서') >= 0 ? '강화' : (e.id === 'seed_world' ? '특수' : '용병')) : e.kind === 'stone' ? '강화' : e.kind === 'weapon' ? '무기' : '장비';
        if (self.shopCat !== 'all' && self.shopCat !== cat) return;
        if (e.kind === 'item' && !D.ITEMS[e.id]) return;
        var it = e.kind === 'item' ? D.ITEMS[e.id] : null;
        var name = e.kind === 'stone' ? '강화석 ×' + e.amount : e.kind === 'weapon' ? D.WMAP[e.id].name : it.name + (e.qty > 1 ? ' ×' + e.qty : '');
        var desc = e.kind === 'stone' ? '강화에 사용되는 돌. ' + e.tag : e.kind === 'weapon' ? D.WMAP[e.id].desc : it.desc;
        var icon = e.kind === 'stone' ? '💎' : e.kind === 'weapon' ? D.WMAP[e.id].icon : it.icon;
        var can = C.Shop.canBuy(e, p);
        var ownedW = e.kind === 'weapon' && C.W.owned(p, e.id);
        rows.push({ kind: e.kind, entry: e, icon: icon, name: name, desc: desc, price: e.price, shards: e.shards, req: e.req, locked: !can, owned: ownedW });
      });
      html += '<div style="display:flex;flex-direction:column;gap:6px">' + rows.map(function (r, idx) {
        var reqTxt = C.Shop.reqText(r.req, p);
        var priceTxt = r.shards ? '🌌 ' + r.shards : '🪙 ' + U.fmt(r.price);
        var disabled = r.locked || r.owned;
        return '<div class="gear-row" style="' + (r.locked ? 'opacity:.55' : '') + '">' +
          '<span class="gico">' + r.icon + '</span>' +
          '<div class="gtxt"><div class="gn">' + r.name + (r.owned ? ' <span class="tag gold">보유</span>' : '') + '</div>' +
          '<div class="gd">' + r.desc + '</div>' +
          (reqTxt ? '<div class="gd" style="color:' + (r.locked ? '#ff9aa3' : '#8fa0c0') + '">' + (r.locked ? '🔒 ' : '✓ ') + reqTxt + '</div>' : '') +
          '</div>' +
          '<button class="btn ' + (r.shards ? 'btn-cyan' : 'btn-primary') + ' btn-sm" ' + (disabled ? 'disabled' : '') +
          ' onclick="C.UI.buyRow(' + idx + ')">' + (r.owned ? '보유중' : r.locked ? '잠김' : priceTxt) + '</button></div>';
      }).join('') + '</div>';
      UI._shopRows = rows;
    } else {
      /* 판매 */
      var sellIds = Object.keys(D.ITEMS).filter(function (id) { return D.SELL[id] && C.Prog.countItem(p, id) > 0; });
      html += '<div style="display:flex;gap:6px;margin-bottom:10px"><button class="btn btn-ghost btn-sm" onclick="C.UI.quickSell()">🧹 잡템 일괄 판매</button>' +
        '<span class="tiny dim" style="align-self:center">재료·잡템을 한 번에 판매합니다.</span></div>';
      if (!sellIds.length) html += '<div class="inv-empty">판매할 아이템이 없습니다.</div>';
      html += '<div style="display:flex;flex-direction:column;gap:6px">' + sellIds.map(function (id) {
        var it = D.ITEMS[id], q = C.Prog.countItem(p, id);
        return '<div class="gear-row"><span class="gico">' + it.icon + '</span>' +
          '<div class="gtxt"><div class="gn">' + it.name + ' <span class="dim">x' + q + '</span></div><div class="gd">' + U.fmt(D.SELL[id]) + ' G / 개</div></div>' +
          '<button class="btn btn-ghost btn-sm" onclick="C.UI.sellItem(\'' + id + '\',1)">1개</button>' +
          '<button class="btn btn-primary btn-sm" onclick="C.UI.sellItem(\'' + id + '\',' + q + ')">전부</button></div>';
      }).join('') + '</div>';
      var owned = Object.keys(p.weaponOwned || {}).filter(function (id) { return p.weaponOwned[id] && id !== 'wooden_club'; });
      html += '<div class="card-h" style="margin:16px 0 8px"><span class="ico">🗡️</span> 무기 판매 <span class="line"></span></div>';
      html += '<div style="display:flex;flex-direction:column;gap:6px">' + owned.map(function (id) {
        var w = D.WMAP[id], st = C.W.state(p, id);
        return '<div class="gear-row"><span class="gico">' + w.icon + '</span>' +
          '<div class="gtxt"><div class="gn" style="color:' + D.RARITY[w.rarity].color + '">' + w.name + ' +' + st.lv + '</div>' +
          '<div class="gd">' + C.W.sellPrice(p, id) + ' G · ' + (p.weapon === id ? '장착 중' : '판매 가능') + '</div></div>' +
          '<button class="btn btn-ghost btn-sm" ' + (p.weapon === id ? 'disabled' : '') + ' onclick="C.UI.sellWeapon(\'' + id + '\')">판매</button></div>';
      }).join('') + '</div>';
    }
    return { body: html, footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' };
  };

  UI.buyRow = function (idx) {
    var p = C.Game.player;
    var r = (UI._shopRows || [])[idx];
    if (!r) return;
    if (r.kind === 'gear') {
      var res = C.Shop.buyGear(p, r.slot);
      if (!res.ok) { this.toast(res.msg, 'red'); return; }
      this.toast(r.name + ' 구매 완료!', 'gold');
    } else {
      var res2 = C.Shop.buy(p, r.entry);
      if (!res2.ok) { this.toast(res2.msg, 'red'); return; }
      if (r.entry.kind === 'weapon') this.toast(D.WMAP[r.entry.id].name + ' 구매 완료! 인벤토리에서 장착하세요.', 'gold');
      else this.toast(r.name + ' 구매 완료!', 'gold');
    }
    this.changed();
    C.Game.autosave();
  };

  UI.quickSell = function () {
    var p = C.Game.player;
    var total = 0;
    ['mat_slime', 'mat_goblin', 'mat_forest', 'mat_lava', 'mat_rift', 'gear_junk_helm', 'gear_junk_blade', 'gear_junk_boots'].forEach(function (id) {
      var q = C.Prog.countItem(p, id);
      if (q > 0) { var res = C.Shop.sellItem(p, id, q); if (res.ok) total += res.gold; }
    });
    if (total > 0) { this.toast('잡템 판매: +' + U.fmt(total) + ' G', 'gold'); C.Audio.play('coin'); }
    else this.toast('판매할 잡템이 없습니다.', 'dim');
    this.changed();
    C.Game.autosave();
  };

  /* ══════════════════ 설정 ══════════════════ */
  UI.openSettings = function () {
    var self = this;
    this.open({
      title: '설정', sub: '계정 · 조작 · 그래픽', wide: true,
      build: function () { return self.settingsBody(); }
    });
  };

  UI.settingsBody = function () {
    var p = C.Game.player, s = C.Settings.data;
    var acc = C.Auth.current();
    var toggles = [
      ['sound', '효과음', '강화·타격·획득 효과음을 켭니다.'],
      ['particles', '파티클', '스킬·타격 이펙트의 입자 수를 켭니다.'],
      ['shake', '화면 흔들림', '강한 공격의 카메라 흔들림.'],
      ['damageNumbers', '데미지 숫자', '전투 중 피해량 표시.'],
      ['lowFx', '저사양 모드', '이펙트를 줄여 저사양 기기에서 부드럽게.'],
      ['skipStory', '스토리 건너뛰기', '컷신과 보스 대사를 자동으로 넘깁니다.']
    ];
    var html = '<div class="account-box"><div class="ab-ico">' + (C.Auth.isAdmin() ? '🛠️' : '👤') + '</div>' +
      '<div style="flex:1"><div class="ab-name">' + U.esc(acc ? acc.acc.username : '') + (C.Auth.isAdmin() ? ' <span class="tag violet">ADMIN</span>' : '') + '</div>' +
      '<div class="ab-sub">슬롯 ' + ((C.Auth.session.slot || 0) + 1) + ' · ' + U.esc(p.name) + ' · Lv.' + p.level + ' · 회귀 ' + p.rebirth.count + '회</div></div>' +
      '<button class="btn btn-ghost btn-sm" onclick="C.UI.saveNow()">저장</button></div>' +

      '<div class="card-h"><span class="ico">✏️</span> 캐릭터 닉네임 <span class="line"></span></div>' +
      '<div style="display:flex;gap:8px;margin-bottom:14px"><input class="input" id="set-nick" maxlength="10" value="' + U.esc(p.name) + '" style="flex:1">' +
      '<button class="btn btn-primary btn-sm" onclick="C.UI.saveNick()">변경</button></div>' +

      '<div class="card-h"><span class="ico">🎛️</span> 게임 설정 <span class="line"></span></div>' +
      toggles.map(function (t) {
        return '<div class="set-row"><div class="set-txt"><b>' + t[1] + '</b><span>' + t[2] + '</span></div>' +
          '<div class="switch ' + (s[t[0]] ? 'on' : '') + '" onclick="C.UI.toggleSetting(\'' + t[0] + '\');C.UI.refresh()"></div></div>';
      }).join('') +

      '<div class="card-h" style="margin-top:14px"><span class="ico">💾</span> 세이브 백업 <span class="line"></span></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button class="btn btn-cyan btn-sm" onclick="C.UI.exportSave()">📤 JSON 내보내기</button>' +
      '<button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'import-file\').click()">📥 JSON 불러오기</button>' +
      '<input type="file" id="import-file" accept="application/json,.json" style="display:none" onchange="C.UI.importSave(this)">' +
      '<button class="btn btn-ghost btn-sm" onclick="C.UI.replayTutorial()">🎓 튜토리얼 다시 보기</button>' +
      (C.Auth.isAdmin() ? '<button class="btn btn-sm" style="background:linear-gradient(180deg,#a77bff,#5c2ea8)" onclick="C.UI.openGM()">🛠️ GM 패널</button>' : '') +
      '</div>' +
      '<p class="tiny dim" style="margin-top:8px;line-height:1.6">내보낸 JSON은 다른 브라우저에서 불러올 수 있습니다. 계정 비밀번호는 포함되지 않습니다.</p>' +

      '<div class="card-h" style="margin-top:14px"><span class="ico">🎮</span> 조작 <span class="line"></span></div>' +
      '<div class="tiny dim" style="line-height:1.9">PC — 이동 WASD/방향키 · 공격 Space · 대시 Shift · 스킬 1~4(히든 5) · 일시정지 Esc<br>' +
      '모바일 — 왼쪽 조이스틱 이동 · 오른쪽 공격/대시 · 하단 스킬 버튼</div>' +
      '<div style="margin-top:16px;text-align:center" class="tiny dim">크로노 RPG v1.0<br>정적 웹 · 외부 요청 없음 · GitHub Pages 배포 가능</div>';
    return {
      body: html,
      footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' +
        '<button class="btn btn-danger btn-sm" onclick="C.UI.logout()">로그아웃</button>'
    };
  };

  UI.saveNick = function () {
    var p = C.Game.player;
    var v = document.getElementById('set-nick').value;
    var res = C.Auth.rename(p, v);
    if (!res.ok) { this.toast(res.msg, 'red'); return; }
    this.toast('닉네임이 ' + U.esc(p.name) + '(으)로 변경되었습니다.', 'gold');
    this.changed();
    C.Game.autosave();
  };

  UI.saveNow = function () {
    C.Game.autosave();
    this.toast('저장되었습니다.', 'green');
  };

  UI.exportSave = function () {
    C.Game.autosave();
    C.Auth.download(C.Game.player);
    this.toast('세이브 파일을 내보냈습니다.', 'green');
  };

  UI.importSave = function (input) {
    var self = this;
    var f = input.files && input.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      var res = C.Auth.importJSON(reader.result, C.Auth.session.slot || 0);
      if (!res.ok) { self.toast(res.msg, 'red'); return; }
      C.Game.setPlayer(res.player, C.Auth.session.slot || 0);
      self.toast('세이브를 불러왔습니다: ' + res.player.name, 'green');
      self.close();
      if (self.screen === 'lobby') self.renderLobby();
      C.Game.autosave();
      input.value = '';
    };
    reader.readAsText(f);
  };

  UI.replayTutorial = function () {
    var p = C.Game.player;
    p.tutorial = { active: true, done: false, step: 0, claimed: p.tutorial.claimed || {}, replay: true };
    this.close();
    C.UI.startTutorial(false, true);
    this.toast('튜토리얼을 다시 시작합니다.', 'gold');
  };

  UI.logout = function () {
    C.Game.autosave();
    C.Auth.logout();
    if (C.Game.player) C.Game.player = null;
    this.close();
    this.show('login');
    this.toast('로그아웃되었습니다.', 'dim');
  };

  /* ══════════════════ 전직 ══════════════════ */
  UI.openPromote = function () {
    var p = C.Game.player, self = this;
    var choices = C.Jobs.nextChoices(p);
    if (!choices.length) { this.toast('전직할 수 있는 직업이 없습니다.', 'red'); return; }
    this.open({
      title: '전직', sub: 'Lv.' + p.level + ' · ' + (D.JOBS[p.jobId] || {}).name, wide: true,
      build: function () {
        return {
          body: '<p class="tiny dim" style="margin-bottom:12px">전직하면 새로운 스킬 4종과 직업 보너스를 얻습니다. 선택은 되돌릴 수 없습니다.</p>' +
            '<div class="job-choices">' + choices.map(function (j) {
              return '<button class="job-choice" onclick="C.UI.doPromote(\'' + j.id + '\')">' +
                '<span class="jc-ico">' + j.icon + '</span>' +
                '<span class="jc-name">' + j.name + '</span>' +
                '<span class="jc-desc">' + j.desc + '</span>' +
                '<span class="jc-stats">' + j.skills.map(function (s) { return '<span class="tag dim">' + D.SKILLS[s].name + '</span>'; }).join('') + '</span>' +
                '<span class="jc-desc" style="color:#9df3c8">' + jobBonus(j) + '</span>' +
                '</button>';
            }).join('') + '</div>'
        };
      }
    });
  };

  function jobBonus(j) {
    var b = j.bonus, out = [];
    if (b.atk && b.atk !== 1) out.push('공격 ' + Math.round((b.atk - 1) * 100) + '%');
    if (b.hp && b.hp !== 1) out.push('체력 ' + Math.round((b.hp - 1) * 100) + '%');
    if (b.spd && b.spd !== 1) out.push('속도 ' + Math.round((b.spd - 1) * 100) + '%');
    if (b.def && b.def !== 1) out.push('방어 ' + Math.round((b.def - 1) * 100) + '%');
    if (b.crit) out.push('치명 +' + Math.round(b.crit * 100) + '%');
    if (b.cd) out.push('쿨감 ' + Math.round((1 - b.cd) * 100) + '%');
    return out.join(' · ');
  }

  UI.doPromote = function (id) {
    var p = C.Game.player, self = this;
    var job = D.JOBS[id];
    this.confirm('전직 확인', '<b>' + job.name + '</b>(으)로 전직할까요?', function () {
      if (!C.Jobs.promote(p, id)) { self.toast('전직 조건을 만족하지 못했습니다.', 'red'); return; }
      C.Audio.play('levelup');
      self.toast(job.name + ' 전직 완료!', 'gold');
      self.close();
      self.renderLobby();
      self.buildHUD();
      C.Game.autosave();
    });
  };

  /* ══════════════════ 회귀 ══════════════════ */
  UI.openRebirth = function () {
    var p = C.Game.player, self = this;
    var gain = C.Enhance.rebirthGain(p);
    this.open({
      title: '크로노 회귀', sub: '시간의 파편으로 영구 강화', wide: true,
      build: function () {
        var perks = C.Enhance.perks.map(function (pk) {
          var lv = p.rebirth.perks[pk.id] || 0;
          var cost = C.Enhance.perkCost(p, pk);
          var pips = '';
          for (var i = 0; i < pk.max; i++) pips += '<i class="' + (i < lv ? 'on' : '') + '"></i>';
          return '<div class="perk-row"><span class="pk-ico">' + pk.icon + '</span>' +
            '<div class="pk-txt"><b>' + pk.name + ' <span class="pk-lv">Lv.' + lv + '</span></b><span>' + pk.desc + '</span>' +
            '<div class="perk-pips" style="margin-top:4px">' + pips + '</div></div>' +
            '<button class="btn btn-cyan btn-sm" ' + (lv >= pk.max || p.rebirth.shards < cost ? 'disabled' : '') + ' onclick="C.UI.buyPerk(\'' + pk.id + '\')">🌌 ' + cost + '</button></div>';
        }).join('');
        return {
          body: '<div class="rebirth-hero"><div class="rh-lbl">CRONO REBIRTH</div>' +
            '<div class="rh-num">' + p.rebirth.count + '회차</div>' +
            '<p class="tiny dim" style="margin-top:6px">보유 시간의 파편: <b style="color:#cbb2ff">' + U.fmt(p.rebirth.shards) + '</b></p></div>' +
            '<div class="account-box" style="border-color:rgba(167,123,255,.4)"><div class="ab-ico">🌌</div>' +
            '<div><div class="ab-name">회귀 시 획득: +' + gain + ' 파편</div>' +
            '<div class="ab-sub">레벨 1로, 몽둥이 +0으로, 모든 강화가 초기화됩니다. 히든 직업·도감·무기 보유는 유지.</div></div></div>' +
            '<p class="tiny" style="color:#ffe9a3;line-height:1.6;margin-bottom:10px">회귀 1회당 모든 능력치 +5%, 그리고 파편으로 영구 업그레이드를 구매할 수 있습니다. (구매한 업그레이드는 회귀해도 유지)</p>' +
            '<div class="card-h"><span class="ico">🌌</span> 영구 강화 <span class="line"></span></div>' + perks,
          footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' +
            '<button class="btn" style="background:linear-gradient(180deg,#c3aaff,#7b4fd6);color:#1a0e2e" onclick="C.UI.doRebirth()">🌌 회귀 실행 (+' + gain + ' 파편)</button>'
        };
      }
    });
  };

  UI.buyPerk = function (id) {
    var p = C.Game.player;
    if (C.Enhance.buyPerk(p, id)) { this.toast('영구 강화 구매 완료!', 'violet'); C.Audio.play('enhance'); }
    else this.toast('파편이 부족합니다.', 'red');
    this.refresh();
    C.Game.autosave();
  };

  UI.doRebirth = function () {
    var p = C.Game.player, self = this;
    this.confirm('크로노 회귀', '정말 회귀하시겠습니까?<br>레벨과 모든 무기 강화가 초기화되며, 히든 직업·도감·무기 보유는 유지됩니다.', function () {
      var best = p.level;
      if (!C.Enhance.doRebirth(p)) { self.toast('아직 회귀할 수 없습니다. (몽둥이 +99 필요)', 'red'); PlayError(); return; }
      C.Audio.play('victory');
      self.close();
      self.renderLobby();
      self.buildHUD();
      C.Game.autosave();
      C.Story.play('rebirth', function () { self.toast('크로노 회귀 완료! 더 강해져서 돌아왔습니다.', 'violet'); });
    }, true);
  };

  function PlayError() { C.Audio.play('error'); }

  /* ══════════════════ GM 패널 ══════════════════ */
  UI.openGM = function () {
    var p = C.Game.player, self = this;
    if (!C.Auth.isAdmin()) { this.toast('관리자만 접근할 수 있습니다.', 'red'); return; }
    this.open({
      title: 'GM 패널', sub: 'ADMIN ONLY · 즉시 적용', wide: true,
      build: function () { return self.gmBody(); }
    });
  };

  UI.gmBody = function () {
    var p = C.Game.player;
    var g = C.GM;
    var sec = function (title, ico, inner) { return '<div class="card-h" style="margin:16px 0 8px"><span class="ico">' + ico + '</span> ' + title + ' <span class="line"></span></div>' + inner; };
    var num = function (id, label, val) {
      return '<label class="field" style="margin:0"><span class="tiny dim">' + label + '</span><input class="input" id="' + id + '" type="number" value="' + val + '" style="padding:8px 10px"></label>';
    };
    var jobButtons = Object.keys(D.JOBS).map(function (id) {
      var j = D.JOBS[id];
      return '<button class="btn btn-ghost btn-sm" onclick="C.GM.setJob(\'' + id + '\')">' + j.icon + ' ' + j.name + '</button>';
    }).join('');
    var hiddenButtons = D.HIDDEN_JOBS.filter(function (h) { return !h.secret; }).map(function (h) {
      return '<button class="btn btn-ghost btn-sm" onclick="C.GM.unlockHidden(\'' + h.id + '\')">' + h.icon + ' ' + h.name + '</button>';
    }).join('') + '<button class="btn btn-danger btn-sm" onclick="C.GM.unlockHidden(\'secret\')">❔ 극비 직업 해금</button>';

    var html =
      '<div class="account-box"><div class="ab-ico">🛠️</div><div><div class="ab-name">' + U.esc(p.name) + ' · Lv.' + p.level + '</div>' +
      '<div class="ab-sub">GM 모드 · ' + (D.JOBS[p.jobId] || {}).name + ' · 무기 ' + C.W.equipped(p).name + ' +' + C.W.equippedState(p).lv + '</div></div>' +
      '<span class="tag violet">ADMIN</span></div>' +

      sec('자원 · 레벨', '💰',
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px">' +
        num('gm-level', '레벨', p.level) + num('gm-gold', '골드', p.gold) + num('gm-stones', '강화석', p.stones) + num('gm-shards', '시간의 파편', p.rebirth.shards) +
        '</div><button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="C.GM.applyResources()">적용</button>') +

      sec('스탯 (보너스)', '💪',
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">' +
        num('gm-str', '힘', p.stats.str || 0) + num('gm-dex', '민첩', p.stats.dex || 0) + num('gm-int', '지능', p.stats.int || 0) + num('gm-vit', '체력', p.stats.vit || 0) +
        '</div><button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="C.GM.applyStats()">적용</button>') +

      sec('무기 강화', '🪵',
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end">' +
        '<label class="field" style="margin:0;min-width:180px"><span class="tiny dim">무기</span><select class="input" id="gm-weapon" style="padding:8px">' +
        Object.keys(D.WMAP).map(function (id) { return '<option value="' + id + '"' + (id === p.weapon ? ' selected' : '') + '>' + D.WMAP[id].name + '</option>'; }).join('') +
        '</select></label>' + num('gm-weapon-lv', '강화 (+0~99)', C.W.equippedState(p).lv) + num('gm-weapon-tr', '초월 (0~5)', C.W.equippedState(p).tr) +
        '<button class="btn btn-primary btn-sm" onclick="C.GM.setWeapon()">적용</button></div>' +
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px">' +
        num('gm-gear-armor', '갑옷 강화', p.gear.armor) + num('gm-gear-gloves', '장갑 강화', p.gear.gloves) + num('gm-gear-boots', '장화 강화', p.gear.boots) +
        '</div><button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="C.GM.applyGear()">장비 적용</button>') +

      sec('직업 · 히든', '🎭',
        '<div style="display:flex;flex-wrap:wrap;gap:5px">' + jobButtons + '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px">' + hiddenButtons + '</div>' +
        '<p class="tiny dim" style="margin-top:6px">히든 직업은 해금 즉시 패시브와 고유 스킬이 적용됩니다.</p>') +

      sec('워프', '🧭',
        '<div style="display:flex;flex-wrap:wrap;gap:5px">' + D.ZONES.map(function (z) {
          return '<button class="btn btn-ghost btn-sm" onclick="C.GM.warpZone(\'' + z.id + '\')">' + z.emoji + ' ' + z.name + '</button>';
        }).join('') + '</div><div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px">' +
        D.BOSSES.map(function (b) {
          return '<button class="btn btn-ghost btn-sm" onclick="C.GM.warpBoss(\'' + b.id + '\')">' + b.emoji + ' ' + b.name + '</button>';
        }).join('') + '</div>') +

      sec('치트', '⚡',
        '<div class="set-row"><div class="set-txt"><b>무적 (Godmode)</b><span>받는 피해 0</span></div><div class="switch ' + (g.god ? 'on' : '') + '" onclick="C.GM.toggle(\'god\')"></div></div>' +
        '<div class="set-row"><div class="set-txt"><b>원킬 (One-Hit Kill)</b><span>모든 공격이 즉사</span></div><div class="switch ' + (g.oneHit ? 'on' : '') + '" onclick="C.GM.toggle(\'oneHit\')"></div></div>' +
        '<div class="set-row"><div class="set-txt"><b>드롭 배율 ×' + g.dropMul + '</b><span>아이템·무기 드롭 확률</span></div>' +
        '<input type="range" min="1" max="100" value="' + g.dropMul + '" oninput="C.GM.setDrop(this.value)" style="width:150px"></div>' +
        '<div class="set-row"><div class="set-txt"><b>게임 속도</b><span>배속</span></div><div style="display:flex;gap:4px">' +
        [1, 2, 5].map(function (s) { return '<button class="btn ' + (g.speed === s ? 'btn-primary' : 'btn-ghost') + ' btn-sm" onclick="C.GM.setSpeed(' + s + ')">' + s + '×</button>'; }).join('') +
        '</div></div>') +

      sec('튜토리얼', '🎓',
        '<div style="display:flex;gap:6px"><button class="btn btn-ghost btn-sm" onclick="C.GM.skipTutorial()">튜토리얼 스킵</button>' +
        '<button class="btn btn-ghost btn-sm" onclick="C.GM.resetTutorial()">튜토리얼 초기화</button></div>') +

      sec('온라인 유저 관리', '👥',
        '<p class="tiny dim" style="line-height:1.6;margin-bottom:8px">서버에 가입된 계정 목록입니다. <b>기본 리셋</b>은 비밀번호를 <code>&lt;아이디&gt;1234!!</code> 규칙으로 즉시 초기화하고, 필요하면 직접 입력한 비밀번호로도 바꿀 수 있습니다.</p>' +
        '<div style="display:flex;gap:6px;align-items:center;margin-bottom:8px;flex-wrap:wrap">' +
        '<button class="btn btn-ghost btn-sm" onclick="C.GM.loadUsers()">🔄 유저 목록 불러오기</button>' +
        '<span class="tiny dim" id="gm-user-note">' + (C.Net && C.Net.online ? '' : '오프라인 모드 — 서버 연결 후 사용할 수 있습니다.') + '</span></div>' +
        '<div id="gm-user-list">' + (this.gmUsersHtml ? this.gmUsersHtml() : '') + '</div>');

    return {
      body: html,
      footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button><button class="btn btn-primary" onclick="C.UI.toast(\'GM 변경사항이 적용되었습니다.\',\'violet\')">확인</button>'
    };
  };

  /* ══════════════════ GM · 온라인 유저 목록 ══════════════════ */
  UI.gmUsersHtml = function () {
    var list = (C.GM && C.GM._users) || null;
    if (!list) return '<p class="tiny dim">목록을 불러오지 않았습니다.</p>';
    if (!list.length) return '<p class="tiny dim">표시할 계정이 없습니다.</p>';
    return '<div class="gm-users">' + list.map(function (u) {
      var slots = (u.slots || []).map(function (s, i) {
        return s ? ('S' + (i + 1) + ' ' + s.name + ' Lv.' + s.level) : null;
      }).filter(Boolean).join(' · ') || '캐릭터 없음';
      var last = u.lastLogin ? new Date(u.lastLogin).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
      return '<div class="gm-user">' +
        '<div class="gmu-top"><b>@' + U.esc(u.username) + '</b>' +
        '<span class="tag ' + (u.role === 'admin' ? 'violet' : 'dim') + '">' + (u.role === 'admin' ? 'ADMIN' : 'USER') + '</span>' +
        (u.online ? '<span class="tag green">접속 중' + (u.room ? ' · ' + U.esc(u.room) : '') + '</span>' : '') +
        '<span class="tiny dim">' + U.esc(u.nickname || '') + ' · 슬롯 ' + (u.slotCount || 0) + '/3 · 최근 ' + last + '</span></div>' +
        '<div class="gmu-slots">' + U.esc(slots) + '</div>' +
        '<div class="gmu-actions">' +
        '<button class="btn btn-ghost btn-sm" onclick="C.GM.resetUserPassword(\'' + U.esc(u.username) + '\', true)">🔑 기본 리셋 (' + U.esc(u.username) + '1234!!)</button>' +
        '<input class="input" id="gm-pw-' + U.esc(u.username) + '" placeholder="직접 입력할 임시 비밀번호" style="max-width:200px;padding:6px 8px">' +
        '<button class="btn btn-danger btn-sm" onclick="C.GM.resetUserPassword(\'' + U.esc(u.username) + '\', false)">초기화</button>' +
        '</div></div>';
    }).join('') + '</div>';
  };

  /* ══════════════════ 결과 ══════════════════ */
  UI.openBossResult = function (world, win) {
    var p = C.Game.player, self = this;
    var rw = world.rewards || {};
    var b = world.boss ? world.boss.def : null;
    if (!win) {
      this.open({
        title: '패배...', narrow: true,
        build: function () {
          return {
            body: '<div style="text-align:center;padding:16px 0"><div style="font-size:52px">💀</div>' +
              '<h3 style="margin-top:10px">' + (b ? b.name : '보스') + '에게 패배했습니다</h3>' +
              '<p class="tiny dim" style="margin-top:8px">강화와 장비를 점검하고 다시 도전하세요.<br>체력 50%로 마을에 돌아갑니다.</p></div>',
            footer: '<button class="btn btn-ghost" onclick="C.UI.close();C.Game.toLobby()">마을로</button>' +
              '<button class="btn btn-primary" onclick="C.UI.close();C.Game.retryBoss()">다시 도전</button>'
          };
        }
      });
      return;
    }
    var weapons = (rw.weapons || []).map(function (id) {
      var w = D.WMAP[id];
      return '<div><span style="color:' + D.RARITY[w.rarity].color + '">' + w.icon + ' ' + w.name + '</span><b>NEW</b></div>';
    }).join('');
    this.open({
      title: '승리!', sub: b ? b.name : '', narrow: true,
      build: function () {
        return {
          body: '<div style="text-align:center"><div style="font-size:52px">🏆</div>' +
            '<h3 style="margin-top:6px;color:#ffe9a3">' + (b ? b.name : '보스') + ' 처치!</h3>' +
            '<p class="tiny dim" style="margin-top:4px">' + (b ? b.title : '') + '</p></div>' +
            '<div class="result-grid">' +
            '<div class="result-cell"><div class="rc-k">클리어 시간</div><div class="rc-v">' + U.time(rw.time || 0) + '</div></div>' +
            '<div class="result-cell"><div class="rc-k">받은 피해</div><div class="rc-v" style="color:' + (world.damageTaken === 0 ? '#7dffb0' : '#ff9aa3') + '">' + U.fmt(world.damageTaken) + '</div></div>' +
            '<div class="result-cell"><div class="rc-k">경험치</div><div class="rc-v">+' + U.fmt(rw.exp || 0) + '</div></div>' +
            '</div>' +
            '<div class="reward-list">' +
            '<div><span>🪙 골드</span><b>+' + U.fmt(rw.gold || 0) + '</b></div>' +
            '<div><span>💎 강화석</span><b>+' + U.fmt(rw.stones || 0) + '</b></div>' +
            (weapons ? '<div style="display:block"><span>획득 무기</span>' + weapons + '</div>' : '') +
            '</div>' +
            (world.damageTaken === 0 ? '<p class="tiny" style="color:#7dffb0;margin-top:10px;text-align:center">✦ 노히트 클리어! 히든 직업 조건 달성</p>' : '') +
            (rw.time <= 30 ? '<p class="tiny" style="color:#c3aaff;margin-top:4px;text-align:center">✦ 30초 이내 클리어!</p>' : ''),
          footer: '<button class="btn btn-ghost" onclick="C.UI.close();C.Game.toLobby()">마을로</button>' +
            '<button class="btn btn-primary" onclick="C.UI.close();C.Game.retryBoss()">다시 도전</button>'
        };
      }
    });
  };

  UI.openDeath = function () {
    this.openBossResult(C.Game.world || { boss: { def: { name: '보스' } }, damageTaken: 0 }, false);
  };

  /* ══════════════════ 길드 ══════════════════ */
  UI.openGuild = function (tab) {
    this.guildTab = tab || 'info';
    var self = this;
    this.open({
      title: '길드', sub: '길드 버프 · 미션 · 상점 · 멤버', wide: true,
      build: function () { return self.guildBody(); }
    });
  };

  UI.guildBody = function () {
    var p = C.Game.player, self = this;
    var g = C.Guild.guildOf(p);
    if (!g) {
      var list = Object.keys(C.Guild.data.guilds).map(function (id) { return C.Guild.data.guilds[id]; });
      var cards = list.map(function (gg) {
        var lv = C.Guild.levelOf(gg);
        var members = C.Guild.members(gg);
        return '<div class="job-choice" style="min-height:130px" onclick="C.UI.joinGuild(\'' + gg.id + '\')">' +
          '<span class="jc-ico">' + gg.emblem + '</span>' +
          '<span class="jc-name">' + U.esc(gg.name) + ' <span class="tag violet" style="font-size:9px">Lv.' + lv + '</span></span>' +
          '<span class="jc-desc">' + U.esc(gg.desc || '') + '</span>' +
          '<span class="jc-stats"><span class="tag dim">멤버 ' + members.length + '명</span><span class="tag green">가입하기</span></span></div>';
      }).join('');
      return {
        body: '<div class="account-box" style="border-color:rgba(167,123,255,.35)"><div class="ab-ico">🏰</div>' +
          '<div><div class="ab-name">길드에 가입하세요</div><div class="ab-sub">길드 레벨이 오르면 모든 멤버에게 공격력·골드·경험치·드롭 버프가 적용됩니다.</div></div></div>' +
          '<div class="card-h"><span class="ico">📜</span> 길드 목록 <span class="line"></span><span class="tiny dim">클릭하면 즉시 가입</span></div>' +
          '<div class="job-choices">' + cards + '</div>' +
          '<div class="card-h" style="margin-top:18px"><span class="ico">✨</span> 내 길드 만들기 <span class="line"></span><span class="tiny dim">Lv.5 · 3,000 G</span></div>' +
          '<div style="display:flex;gap:8px"><input class="input" id="guild-name" maxlength="14" placeholder="길드 이름 (2~14자)" style="flex:1">' +
          '<button class="btn btn-primary" onclick="C.UI.createGuild()">창설</button></div>'
      };
    }
    var lv = C.Guild.levelOf(g), b = C.Guild.buffs(p), members = C.Guild.members(g);
    var tabs = [['info', '길드 정보'], ['missions', '미션'], ['shop', '길드 상점'], ['members', '멤버']];
    var html = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px">' +
      '<span class="tag violet">' + g.emblem + ' ' + U.esc(g.name) + '</span>' +
      '<span class="tag gold">Lv.' + lv + '</span>' +
      '<span class="res-pill shard"><span class="ico">🏅</span>' + U.fmt(p.guildPoints || 0) + '</span>' +
      '<span class="tiny dim" style="margin-left:auto">' + U.esc(g.desc || '') + '</span></div>' +
      '<div class="tabs">' + tabs.map(function (t) { return '<button class="' + (self.guildTab === t[0] ? 'on' : '') + '" onclick="C.UI.guildTab=\'' + t[0] + '\';C.UI.refresh()">' + t[1] + '</button>'; }).join('') + '</div>';

    if (this.guildTab === 'info') {
      html += '<div class="result-grid"><div class="result-cell"><div class="rc-k">공격력</div><div class="rc-v" style="color:#ff9aa3">+' + Math.round(b.atk * 100) + '%</div></div>' +
        '<div class="result-cell"><div class="rc-k">골드</div><div class="rc-v" style="color:#ffe9a3">+' + Math.round(b.gold * 100) + '%</div></div>' +
        '<div class="result-cell"><div class="rc-k">경험치</div><div class="rc-v" style="color:#8fe8ff">+' + Math.round(b.exp * 100) + '%</div></div></div>' +
        '<div class="bar-row"><span class="lbl">XP</span><div class="bar exp" style="flex:1"><i style="width:' + Math.min(100, (g.xp % 200) / 200 * 100) + '%"></i></div>' +
        '<span class="val">' + (lv >= 10 ? 'MAX' : U.fmt(g.xp % 200) + ' / 200') + '</span></div>' +
        '<p class="tiny dim" style="margin-top:12px;line-height:1.7">길드 XP는 몬스터 처치(1), 보스 처치(40), 강화 시도(2)로 쌓입니다. 레벨이 오를수록 버프가 강해집니다.<br>드롭 +' + Math.round(b.drop * 100) + '% · 최대 Lv.10</p>' +
        '<div style="display:flex;gap:8px;margin-top:14px"><button class="btn btn-ghost btn-sm" onclick="C.UI.leaveGuild()">길드 탈퇴</button>' +
        '<button class="btn btn-primary btn-sm" onclick="C.UI.openParty()">동료 모집</button></div>';
    } else if (this.guildTab === 'missions') {
      var ms = C.Guild.missions(p);
      html += ms.map(function (m) {
        return '<div class="perk-row"><span class="pk-ico">' + (m.claimed ? '✅' : m.done ? '🎁' : '📌') + '</span>' +
          '<div class="pk-txt"><b>' + m.name + '</b><span>' + m.desc + ' · ' + U.fmt(m.cur) + ' / ' + U.fmt(m.goal) + '</span>' +
          '<div class="pk-pips" style="margin-top:5px;width:100%"><div class="mini-progress" style="flex:1"><i style="width:' + Math.min(100, m.cur / m.goal * 100) + '%"></i></div></div></div>' +
          '<button class="btn ' + (m.done && !m.claimed ? 'btn-primary' : 'btn-ghost') + ' btn-sm" ' + (m.done && !m.claimed ? '' : 'disabled') +
          ' onclick="C.UI.claimMission(\'' + m.id + '\')">' + (m.claimed ? '완료' : '🏅 ' + m.reward.points) + '</button></div>';
      }).join('') +
        '<p class="tiny dim" style="margin-top:8px">미션은 매일 자정에 초기화됩니다. 보상: 길드 포인트 · 골드 · 아이템</p>';
    } else if (this.guildTab === 'shop') {
      html += C.Guild.shop.map(function (it) {
        var can = (p.guildPoints || 0) >= it.cost;
        return '<div class="gear-row"><span class="gico">' + it.icon + '</span>' +
          '<div class="gtxt"><div class="gn">' + it.name + '</div><div class="gd">' + it.desc + '</div></div>' +
          '<button class="btn ' + (can ? 'btn-primary' : 'btn-ghost') + ' btn-sm" ' + (can ? '' : 'disabled') + ' onclick="C.UI.buyGuildItem(\'' + it.id + '\')">🏅 ' + it.cost + '</button></div>';
      }).join('') + '<p class="tiny dim" style="margin-top:8px">길드 포인트는 일일 미션으로 획득합니다.</p>';
    } else {
      html += '<div style="display:flex;flex-direction:column;gap:6px">' + members.map(function (m) {
        var job = D.JOBS[m.job] || D.JOBS.apprentice;
        return '<div class="gear-row"><span class="gico">' + job.icon + '</span>' +
          '<div class="gtxt"><div class="gn">' + U.esc(m.name) + (m.local ? ' <span class="tag gold" style="font-size:9px">로컬</span>' : ' <span class="tag dim" style="font-size:9px">NPC</span>') + '</div>' +
          '<div class="gd">' + job.name + ' · Lv.' + m.level + (m.username ? ' · @' + m.username : '') + '</div></div></div>';
      }).join('') + '</div>' +
        '<p class="tiny dim" style="margin-top:8px">같은 브라우저의 다른 계정 캐릭터도 같은 길드에 가입하면 이 목록에 표시됩니다.</p>';
    }
    return { body: html, footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button><button class="btn btn-primary" onclick="C.UI.openParty()">동료 모집</button>' };
  };

  UI.joinGuild = function (id) {
    var p = C.Game.player;
    var res = C.Guild.join(p, id);
    if (!res.ok) { this.toast(res.msg, 'red'); return; }
    this.toast('길드에 가입했습니다!', 'violet');
    C.Audio.play('levelup');
    this.changed(); C.Game.autosave();
  };

  UI.createGuild = function () {
    var p = C.Game.player;
    var el = document.getElementById('guild-name');
    var res = C.Guild.create(p, el ? el.value : '');
    if (!res.ok) { this.toast(res.msg, 'red'); return; }
    this.toast('길드를 창설했습니다!', 'gold');
    C.Audio.play('levelup');
    this.changed(); C.Game.autosave();
  };

  UI.leaveGuild = function () {
    var p = C.Game.player, self = this;
    this.confirm('길드 탈퇴', '길드에서 탈퇴할까요? 파티도 함께 해산됩니다.', function () {
      C.Guild.leave(p);
      self.toast('길드에서 탈퇴했습니다.', 'dim');
      self.changed(); C.Game.autosave();
    }, true);
  };

  UI.claimMission = function (id) {
    var p = C.Game.player;
    var res = C.Guild.claim(p, id);
    if (!res.ok) { this.toast(res.msg, 'red'); return; }
    this.toast('미션 보상 수령! 🏅 길드 포인트 획득', 'gold');
    C.Audio.play('coin');
    this.changed(); C.Game.autosave();
  };

  UI.buyGuildItem = function (id) {
    var p = C.Game.player;
    var res = C.Guild.buy(p, id);
    if (!res.ok) { this.toast(res.msg, 'red'); return; }
    this.toast('길드 상점 구매 완료!', 'gold');
    this.changed(); C.Game.autosave();
  };

  /* ══════════════════ 동료 / 파티 ══════════════════ */
  UI.openParty = function () {
    var self = this;
    this.open({
      title: '동료 모집', sub: 'AI 파티 · 사냥터와 보스에서 함께 싸웁니다', wide: true,
      build: function () { return self.partyBody(); }
    });
  };

  UI.partyLimit = function (p) {
    var g = C.Guild.guildOf(p);
    return g && C.Guild.levelOf(g) >= 5 ? 3 : 2;
  };

  UI.partyBody = function () {
    var p = C.Game.player;
    var roster = C.Guild.roster(p);
    var party = p.party || [];
    var limit = this.partyLimit(p);
    var roleName = { dps: '근접 딜러', mage: '원거리 마법', healer: '치유 · 보호' };
    var html = '<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px">' +
      '<span class="tag green">파티 ' + party.length + ' / ' + limit + '</span>' +
      '<span class="tiny dim">동료는 자동으로 적을 공격하고, 힐러는 체력을 회복시켜 줍니다.</span></div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px">' +
      roster.map(function (m) {
        var inParty = party.indexOf(m.id) >= 0;
        var job = D.JOBS[m.job] || D.JOBS.apprentice;
        return '<div class="codex-card" style="' + (inParty ? 'border-color:#7dffb0' : '') + '">' +
          '<div class="cc-top"><span class="cc-ico">' + job.icon + '</span><div style="flex:1"><div class="cc-name">' + U.esc(m.name) + '</div>' +
          '<div class="cc-tier">' + job.name + ' · Lv.' + m.level + '</div></div>' +
          (inParty ? '<span class="tag green">파티</span>' : '') + '</div>' +
          '<div class="cc-desc">' + (m.note || '') + ' · <b style="color:#8fe8ff">' + (roleName[m.role] || '딜러') + '</b></div>' +
          '<button class="btn ' + (inParty ? 'btn-ghost' : 'btn-primary') + ' btn-sm btn-block" style="margin-top:8px" onclick="C.UI.toggleParty(\'' + m.id + '\')">' + (inParty ? '해제' : '영입') + '</button>' +
          '</div>';
      }).join('') + '</div>' +
      '<p class="tiny dim" style="margin-top:12px">길드 레벨 5 이상이면 파티 슬롯이 3칸으로 늘어납니다. 동료는 장비·강화의 영향을 받지 않고, 플레이어 능력치에 비례합니다.</p>';
    return { body: html, footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' };
  };

  UI.toggleParty = function (id) {
    var p = C.Game.player;
    var party = p.party || (p.party = []);
    var i = party.indexOf(id);
    if (i >= 0) party.splice(i, 1);
    else {
      if (party.length >= this.partyLimit(p)) { this.toast('파티 슬롯이 가득 찼습니다.', 'red'); return; }
      party.push(id);
      this.toast('동료를 영입했습니다!', 'green');
    }
    if (C.Game.world && C.Game.world.kind !== 'tutorial') {
      C.Ally.spawn(C.Game.world);
    }
    this.changed();
    C.Game.autosave();
  };

})();
