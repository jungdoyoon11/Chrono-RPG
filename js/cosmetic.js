/* cosmetic.js — 캐릭터 커스터마이즈 · 칭호(Title) · 공지/선물/강퇴 수신 (v2.1)
   ------------------------------------------------------------
   · 기존 세이브 호환: appearance 가 없는 캐릭터는 기존 기본 외형 그대로 그려집니다.
   · 칭호 보너스는 장착한 칭호 1개에만 적용되는 소소한 % 패시브입니다(미장착 시 기존 스탯 그대로).
   · 세이브 필드: p.appearance, p.titles { owned:[], equipped, stats{} }, p.titleInfo(서버 슬롯 카드용 스냅샷)
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, UI = C.UI, Art = C.Art;
  var TAU = Math.PI * 2;

  /* ══════════════════════════════════════════════
     1. 외형 데이터
     ══════════════════════════════════════════════ */
  var Look = (C.Look = {
    DEFAULT: {
      skin: '#f0c9a0', hair: 'spiky', hairColor: '#2b2233', eyes: 'round', eyeColor: '#1a2030',
      outfit: 'tunic', outfitColor: '#3d4f78', cape: 'classic', capeColor: 'job', aura: 'none'
    },
    SKINS: ['#f0c9a0', '#ffe3c8', '#f6d2b0', '#e2ad80', '#c68a5e', '#9a6440', '#6b4229', '#bfe3ff', '#c9f0c0', '#d8c8ff'],
    HAIRS: [
      { id: 'spiky', name: '삐죽머리' }, { id: 'short', name: '단정한 숏컷' }, { id: 'long', name: '긴 생머리' },
      { id: 'ponytail', name: '포니테일' }, { id: 'mohawk', name: '모히칸' }, { id: 'bob', name: '단발 보브' },
      { id: 'twin', name: '트윈테일' }, { id: 'messy', name: '부스스' }, { id: 'bald', name: '민머리' }
    ],
    HAIR_COLORS: ['#2b2233', '#0f0f14', '#5a3a22', '#a0662c', '#e8c46a', '#f4f0e6', '#c0384a', '#ff7aa8', '#4f7dff', '#3fd0b0', '#9b6bff', '#9aa4b8'],
    EYES: [
      { id: 'round', name: '동글' }, { id: 'sharp', name: '날카로움' }, { id: 'sleepy', name: '졸린 눈' },
      { id: 'big', name: '큰 눈' }, { id: 'cat', name: '고양이' }, { id: 'happy', name: '웃는 눈' }, { id: 'glow', name: '빛나는 눈' }
    ],
    EYE_COLORS: ['#1a2030', '#3b2414', '#2c6cff', '#1fa67a', '#c0384a', '#9b6bff', '#f5c451', '#5ce1ff'],
    OUTFITS: [
      { id: 'tunic', name: '모험가 튜닉' }, { id: 'robe', name: '마법사 로브' }, { id: 'armor', name: '판금 갑옷' },
      { id: 'leather', name: '가죽 경갑' }, { id: 'royal', name: '왕실 예복' }, { id: 'ninja', name: '닌자복' }
    ],
    OUTFIT_COLORS: ['#3d4f78', '#2a2f3d', '#6b2a3a', '#2f6b4a', '#6a4a2a', '#5a3a8a', '#a0a8b8', '#d8b25a', '#1f5f8f', '#e8e8f0'],
    CAPES: [
      { id: 'classic', name: '기본 망토' }, { id: 'long', name: '긴 망토' }, { id: 'tattered', name: '해진 망토' },
      { id: 'scarf', name: '머플러' }, { id: 'royal', name: '모피 망토' }, { id: 'none', name: '없음' }
    ],
    CAPE_COLORS: ['job', '#b8323f', '#2b5fb8', '#2f8f5a', '#1c1c24', '#e8e8f0', '#d8a23a', '#7a3fd0', '#ff7aa8'],
    AURAS: [
      { id: 'none', name: '없음', icon: '⭕' }, { id: 'flame', name: '불꽃', icon: '🔥' }, { id: 'lightning', name: '번개', icon: '⚡' },
      { id: 'chrono', name: '시간의 빛', icon: '⏳' }, { id: 'frost', name: '서리', icon: '❄️' }, { id: 'shadow', name: '그림자', icon: '🌑' },
      { id: 'sakura', name: '벚꽃', icon: '🌸' },
      /* v2.2 가챠 전용 코스메틱 */
      { id: 'rainbow', name: '무지개', icon: '🌈', gacha: true }, { id: 'galaxy', name: '은하수', icon: '🌌', gacha: true },
      { id: 'goldlight', name: '황금 광휘', icon: '✨', gacha: true }
    ],
    /* 가챠로 얻는 코스메틱 부품 (외형 키 · 값) */
    GACHA_PARTS: [
      { id: 'aura_rainbow', key: 'aura', value: 'rainbow', name: '무지개 오라', icon: '🌈', rarity: 'epic' },
      { id: 'aura_galaxy', key: 'aura', value: 'galaxy', name: '은하수 오라', icon: '🌌', rarity: 'legend' },
      { id: 'aura_goldlight', key: 'aura', value: 'goldlight', name: '황금 광휘 오라', icon: '✨', rarity: 'rare' }
    ],
    isLocked: function (key, v, p) {
      var part = this.GACHA_PARTS.find(function (g) { return g.key === key && g.value === v; });
      if (!part) return false;
      p = p || (C.Game && C.Game.player);
      return !(p && Array.isArray(p.cosmetics) && p.cosmetics.indexOf(part.id) >= 0);
    },
    _cache: (typeof WeakMap !== 'undefined') ? new WeakMap() : null,

    ids: function (list) { return list.map(function (x) { return x.id; }); },
    valid: function (key, v) {
      var D0 = this.DEFAULT;
      if (!(key in D0) || typeof v !== 'string') return false;
      if (key === 'hair') return this.ids(this.HAIRS).indexOf(v) >= 0;
      if (key === 'eyes') return this.ids(this.EYES).indexOf(v) >= 0;
      if (key === 'outfit') return this.ids(this.OUTFITS).indexOf(v) >= 0;
      if (key === 'cape') return this.ids(this.CAPES).indexOf(v) >= 0;
      if (key === 'aura') return this.ids(this.AURAS).indexOf(v) >= 0;
      if (key === 'capeColor' && v === 'job') return true;
      return /^#[0-9a-fA-F]{6}$/.test(v) || /^#[0-9a-fA-F]{3}$/.test(v);
    },
    /* 저장/전송용 정리 */
    clean: function (a) {
      if (!a || typeof a !== 'object') return null;
      var out = {}, n = 0, self = this;
      Object.keys(this.DEFAULT).forEach(function (k) { if (self.valid(k, a[k])) { out[k] = a[k]; n++; } });
      return n ? out : null;
    },
    netApp: function (p) { return p ? this.clean(p.appearance) : null; },
    /* 렌더용: 기본값 채우기 + 파생 색 */
    resolve: function (a) {
      if (this._cache && a && typeof a === 'object') {
        var hit = this._cache.get(a);
        if (hit) return hit;
      }
      var r = {}, D0 = this.DEFAULT, self = this;
      Object.keys(D0).forEach(function (k) { r[k] = (a && self.valid(k, a[k])) ? a[k] : D0[k]; });
      r.outfitDark = Art.color2(r.outfitColor, -32);
      r.outfitLight = Art.color2(r.outfitColor, 38);
      r.hairDark = Art.color2(r.hairColor, -26);
      r.hairLight = Art.color2(r.hairColor, 40);
      if (this._cache && a && typeof a === 'object') this._cache.set(a, r);
      return r;
    },
    copy: function (a) { var o = {}; var r = this.resolve(a); Object.keys(this.DEFAULT).forEach(function (k) { o[k] = r[k]; }); return o; },
    random: function () {
      var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
      return {
        skin: pick(this.SKINS.slice(0, 7)), hair: pick(this.HAIRS).id, hairColor: pick(this.HAIR_COLORS),
        eyes: pick(this.EYES).id, eyeColor: pick(this.EYE_COLORS), outfit: pick(this.OUTFITS).id,
        outfitColor: pick(this.OUTFIT_COLORS), cape: pick(this.CAPES).id, capeColor: pick(this.CAPE_COLORS),
        aura: pick(this.AURAS.filter(function (a) { return !a.gacha; })).id
      };
    }
  });

  function hsl2hex(h) {
    var s = 0.9, l = 0.68, k = function (n) { return (n + h / 30) % 12; }, a = s * Math.min(l, 1 - l);
    var f = function (n) { var c = l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return ('0' + Math.round(c * 255).toString(16)).slice(-2); };
    return '#' + f(0) + f(8) + f(4);
  }
  /* 결정적 의사난수 (프레임마다 같은 시드면 같은 값) */
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  /* ══════════════════════════════════════════════
     2. 외형 렌더 (Art.drawHero 가 opts.app 이 있을 때 호출 — 히어로 로컬 좌표계)
        머리 중심 (1,-20) r9 · 몸통 y -12~8 · 다리 y 6~18 · +x 가 앞쪽
     ══════════════════════════════════════════════ */
  Art.drawCape = function (ctx, A, t, dash, job) {
    if (A.cape === 'none') return;
    var col = A.capeColor === 'job' ? (job.color || '#5b4a8a') : A.capeColor;
    var cape = Math.sin(t * 4) * 2 + (dash ? 6 : 0);
    ctx.save();
    if (A.cape === 'classic') {
      ctx.fillStyle = U.hexA(col, 0.55);
      ctx.beginPath(); ctx.moveTo(-7, -12);
      ctx.quadraticCurveTo(-18 - cape, 0, -10 - cape * 0.5, 16);
      ctx.lineTo(-2, 10); ctx.closePath(); ctx.fill();
    } else if (A.cape === 'long') {
      ctx.fillStyle = U.hexA(col, 0.78);
      ctx.beginPath(); ctx.moveTo(-6, -13);
      ctx.quadraticCurveTo(-22 - cape * 1.3, 2, -16 - cape, 22);
      ctx.quadraticCurveTo(-8, 24 + Math.sin(t * 5) * 1.5, 0, 19);
      ctx.lineTo(-1, 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = U.hexA('#ffffff', 0.18); ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-7, -10); ctx.quadraticCurveTo(-16 - cape, 4, -12 - cape, 18); ctx.stroke();
    } else if (A.cape === 'tattered') {
      ctx.fillStyle = U.hexA(col, 0.72);
      ctx.beginPath(); ctx.moveTo(-6, -12);
      ctx.quadraticCurveTo(-19 - cape, 0, -15 - cape, 14);
      var n = 5;
      for (var i = 0; i <= n; i++) {
        var x = -15 - cape + (i / n) * 14;
        var y = 14 + (i % 2 ? 5 : 0) + Math.sin(t * 6 + i) * 1.2;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(-1, 9); ctx.closePath(); ctx.fill();
    } else if (A.cape === 'scarf') {
      ctx.strokeStyle = col; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-2, -11);
      for (var s = 1; s <= 6; s++) {
        ctx.lineTo(-2 - s * 3.4 - cape * 0.6, -11 + s * 0.8 + Math.sin(t * 7 - s * 0.9) * (1.2 + s * 0.35));
      }
      ctx.stroke();
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-3, -10);
      for (var s2 = 1; s2 <= 4; s2++) ctx.lineTo(-3 - s2 * 3 - cape * 0.5, -8 + s2 * 1.4 + Math.sin(t * 6 - s2) * 1.4);
      ctx.stroke();
    } else if (A.cape === 'royal') {
      ctx.fillStyle = U.hexA(col, 0.85);
      ctx.beginPath(); ctx.moveTo(-6, -12);
      ctx.quadraticCurveTo(-24 - cape, 4, -17 - cape, 20);
      ctx.lineTo(1, 17); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d8a23a';
      ctx.fillRect(-17 - cape, 18.5, 17 + cape, 1.6);
    }
    ctx.restore();
  };

  Art.drawOutfit = function (ctx, A, t, job) {
    ctx.save();
    var o = A.outfit;
    if (o === 'robe') {
      var g = ctx.createLinearGradient(0, 4, 0, 17);
      g.addColorStop(0, A.outfitColor); g.addColorStop(1, A.outfitDark);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-7, 5); ctx.lineTo(7, 5);
      ctx.lineTo(10, 15 + Math.sin(t * 5) * 0.6); ctx.quadraticCurveTo(0, 17, -10, 15 + Math.sin(t * 5 + 1) * 0.6);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e8c46a'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(-10, 14.6); ctx.quadraticCurveTo(0, 16.6, 10, 14.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, 3); ctx.stroke();
    } else if (o === 'armor') {
      ctx.fillStyle = A.outfitLight;
      ctx.beginPath(); ctx.moveTo(-6, -9); ctx.quadraticCurveTo(0, -12, 6, -9); ctx.lineTo(5, 1); ctx.quadraticCurveTo(0, 3, -5, 1); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(4, -5); ctx.moveTo(-4, -2); ctx.lineTo(4, -2); ctx.stroke();
      ctx.fillStyle = '#c8d0e0';
      ctx.beginPath(); ctx.ellipse(-8, -9, 5.6, 4.4, 0.3, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(8, -9, 5.6, 4.4, -0.3, 0, TAU); ctx.fill();
    } else if (o === 'leather') {
      ctx.strokeStyle = '#6a4024'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(6, 3); ctx.stroke();
      ctx.fillStyle = '#8a5a2e'; ctx.fillRect(3, 4, 4, 4);
      ctx.fillStyle = '#c9a24a'; ctx.fillRect(-1, -4, 2, 2);
    } else if (o === 'royal') {
      ctx.fillStyle = '#e8c46a';
      ctx.beginPath(); ctx.moveTo(-6, -11); ctx.lineTo(0, -6); ctx.lineTo(6, -11); ctx.lineTo(4, -12); ctx.lineTo(0, -8.5); ctx.lineTo(-4, -12); ctx.closePath(); ctx.fill();
      for (var b = 0; b < 3; b++) { ctx.beginPath(); ctx.arc(0, -4 + b * 3, 0.9, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#c0384a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-7, -8); ctx.lineTo(6, 4); ctx.stroke();
    } else if (o === 'ninja') {
      ctx.fillStyle = '#1a1a22';
      ctx.fillRect(-7, -12, 14, 3.4);
      ctx.strokeStyle = A.outfitLight; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(7, -2); ctx.moveTo(-7, -2); ctx.lineTo(7, -6); ctx.stroke();
      ctx.fillStyle = '#b8323f'; ctx.fillRect(-7, 2.6, 14, 3.4);
    }
    ctx.restore();
  };

  function hairCap(ctx) {
    ctx.beginPath();
    ctx.arc(1, -22, 9, Math.PI, Math.PI * 2);
    ctx.lineTo(10, -20); ctx.quadraticCurveTo(4, -26, -8, -19); ctx.closePath(); ctx.fill();
  }

  Art.drawHair = function (ctx, A, t) {
    var h = A.hair;
    if (h === 'bald') {
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.28)';
      ctx.beginPath(); ctx.ellipse(-1, -26, 3.4, 1.6, -0.3, 0, TAU); ctx.fill(); ctx.restore();
      return;
    }
    ctx.save();
    ctx.fillStyle = A.hairColor;
    if (h === 'spiky') {
      /* 기본(기존) 헤어 */
      hairCap(ctx);
      ctx.beginPath(); ctx.moveTo(-8, -22); ctx.lineTo(-13, -28); ctx.lineTo(-6, -27); ctx.closePath(); ctx.fill();
    } else if (h === 'short') {
      ctx.beginPath(); ctx.arc(1, -21.5, 9.3, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-8, -21); ctx.quadraticCurveTo(2, -27, 10.4, -21); ctx.lineTo(8, -23.5); ctx.quadraticCurveTo(2, -27.5, -7, -23); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-8.6, -22); ctx.lineTo(-8.2, -15); ctx.lineTo(-6, -20); ctx.closePath(); ctx.fill();
    } else if (h === 'long') {
      var sw = Math.sin(t * 3) * 1.2;
      ctx.beginPath(); ctx.moveTo(-6, -27);
      ctx.quadraticCurveTo(-13, -22, -12 + sw, -6); ctx.lineTo(-4 + sw * 0.5, -7);
      ctx.quadraticCurveTo(-6, -15, -3, -21); ctx.closePath(); ctx.fill();
      hairCap(ctx);
      ctx.beginPath(); ctx.moveTo(9.6, -22); ctx.quadraticCurveTo(11.4, -17, 10, -13); ctx.lineTo(9, -18); ctx.closePath(); ctx.fill();
    } else if (h === 'ponytail') {
      hairCap(ctx);
      var sw2 = Math.sin(t * 6) * 2;
      ctx.beginPath(); ctx.moveTo(-7, -25);
      ctx.quadraticCurveTo(-18, -26 + sw2 * 0.3, -17 + sw2, -12);
      ctx.quadraticCurveTo(-13, -18, -6, -21); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c0384a'; ctx.beginPath(); ctx.arc(-7.5, -24, 1.6, 0, TAU); ctx.fill();
    } else if (h === 'mohawk') {
      ctx.beginPath(); ctx.arc(1, -21.5, 9.1, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath();
      ctx.globalAlpha = 0.45; ctx.fill(); ctx.globalAlpha = 1;
      for (var i = 0; i < 5; i++) {
        var a = Math.PI * (1.15 + i * 0.17);
        var bx = 1 + Math.cos(a) * 8.6, by = -21 + Math.sin(a) * 8.6;
        var tx = 1 + Math.cos(a) * 15, ty = -21 + Math.sin(a) * 15;
        ctx.beginPath(); ctx.moveTo(bx - 2.4, by + 1); ctx.lineTo(tx, ty); ctx.lineTo(bx + 2.4, by + 1); ctx.closePath(); ctx.fill();
      }
    } else if (h === 'bob') {
      hairCap(ctx);
      ctx.beginPath(); ctx.moveTo(-8.6, -24); ctx.quadraticCurveTo(-11.5, -16, -8, -11.5); ctx.lineTo(-2.5, -12.5);
      ctx.quadraticCurveTo(-4, -17, -2, -21); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(9.5, -23); ctx.quadraticCurveTo(11.6, -18, 10.2, -13.5); ctx.lineTo(8.6, -14); ctx.lineTo(9, -20); ctx.closePath(); ctx.fill();
    } else if (h === 'twin') {
      hairCap(ctx);
      var sw3 = Math.sin(t * 5) * 1.6;
      [[-8, -26, -1], [-4, -29, 1]].forEach(function (q, k) {
        ctx.beginPath(); ctx.moveTo(q[0], q[1]);
        ctx.quadraticCurveTo(q[0] - 9, q[1] + 2, q[0] - 8 + sw3 * q[2], q[1] + 16 - k * 2);
        ctx.quadraticCurveTo(q[0] - 4, q[1] + 6, q[0] + 2, q[1] + 3); ctx.closePath(); ctx.fill();
      });
      ctx.fillStyle = '#ff7aa8';
      ctx.beginPath(); ctx.arc(-8, -25.5, 1.5, 0, TAU); ctx.arc(-4, -28.6, 1.5, 0, TAU); ctx.fill();
    } else if (h === 'messy') {
      hairCap(ctx);
      for (var j = 0; j < 6; j++) {
        var a2 = Math.PI * (1.0 + j * 0.18);
        var r1 = 8.4, r2 = 12.5 + (j % 2) * 2.2;
        var cx2 = 1 + Math.cos(a2) * r1, cy2 = -22 + Math.sin(a2) * r1;
        ctx.beginPath(); ctx.moveTo(cx2 - 2, cy2 + 1);
        ctx.lineTo(1 + Math.cos(a2 - 0.12) * r2, -22 + Math.sin(a2 - 0.12) * r2);
        ctx.lineTo(cx2 + 2, cy2 + 1); ctx.closePath(); ctx.fill();
      }
    }
    /* 하이라이트 */
    ctx.globalAlpha = 0.25; ctx.strokeStyle = A.hairLight; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(1, -22, 6.4, Math.PI * 1.2, Math.PI * 1.55); ctx.stroke();
    ctx.restore();
  };

  Art.drawEyes = function (ctx, A, t) {
    var c = A.eyeColor;
    var blink = (t % 4.2) > 4.05;
    ctx.save();
    if (blink && A.eyes !== 'happy') {
      ctx.strokeStyle = '#1a2030'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(2.8, -19); ctx.lineTo(5.2, -19); ctx.moveTo(6.9, -19); ctx.lineTo(9.1, -19); ctx.stroke();
      ctx.restore(); return;
    }
    switch (A.eyes) {
      case 'round':
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.ellipse(4, -19, 1.5, 2.2, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(8, -19, 1.3, 2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(3.6, -20, 1, 1); ctx.fillRect(7.7, -20, .9, 1);
        break;
      case 'sharp':
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.moveTo(2.4, -19.6); ctx.lineTo(5.6, -20.8); ctx.lineTo(5.2, -18.2); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(6.6, -20.2); ctx.lineTo(9.4, -21); ctx.lineTo(9, -18.4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#1a2030'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(2.2, -21.6); ctx.lineTo(5.6, -22.4); ctx.moveTo(6.6, -22.2); ctx.lineTo(9.4, -22.8); ctx.stroke();
        break;
      case 'sleepy':
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.ellipse(4, -18.6, 1.5, 1.1, 0, 0, Math.PI); ctx.fill();
        ctx.beginPath(); ctx.ellipse(8, -18.6, 1.3, 1, 0, 0, Math.PI); ctx.fill();
        ctx.strokeStyle = '#1a2030'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(2.4, -18.7); ctx.lineTo(5.6, -18.7); ctx.moveTo(6.6, -18.7); ctx.lineTo(9.4, -18.7); ctx.stroke();
        break;
      case 'big':
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(4, -19, 2.2, 2.8, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(8.2, -19, 1.9, 2.6, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.ellipse(4.5, -18.8, 1.5, 2, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(8.6, -18.8, 1.3, 1.9, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(4, -20.2, 1.1, 1.1); ctx.fillRect(8.1, -20.1, 1, 1);
        break;
      case 'cat':
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.ellipse(4, -19, 1.7, 2.1, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(8, -19, 1.5, 2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#0b0b10';
        ctx.fillRect(3.7, -20.8, 0.7, 3.6); ctx.fillRect(7.7, -20.6, 0.6, 3.3);
        break;
      case 'happy':
        ctx.strokeStyle = c; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(4, -18.4, 1.6, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        ctx.beginPath(); ctx.arc(8, -18.4, 1.4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        break;
      case 'glow':
        ctx.globalCompositeOperation = 'lighter';
        var gl = 0.55 + 0.25 * Math.sin(t * 5);
        ctx.fillStyle = U.hexA(c.length === 7 ? c : '#5ce1ff', gl * 0.5);
        ctx.beginPath(); ctx.arc(4, -19, 3.2, 0, TAU); ctx.arc(8, -19, 3, 0, TAU); ctx.fill();
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.ellipse(4, -19, 1.3, 1.9, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(8, -19, 1.2, 1.8, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(3.7, -19.6, 0.8, 0.8); ctx.fillRect(7.7, -19.6, 0.8, 0.8);
        break;
    }
    ctx.restore();
  };

  var AURA_COL = { flame: '#ff8a3d', lightning: '#8fd8ff', chrono: '#f5c451', frost: '#bfe9ff', shadow: '#8a5cff', sakura: '#ffb3d1', rainbow: '#ff7ad9', galaxy: '#6a5cff', goldlight: '#ffd36b' };

  Art.drawAuraBack = function (ctx, A, t) {
    if (!A.aura || A.aura === 'none') return;
    var col = AURA_COL[A.aura] || '#ffffff';
    if (A.aura === 'rainbow') col = hsl2hex((t * 80) % 360);
    ctx.save();
    ctx.globalCompositeOperation = A.aura === 'shadow' ? 'source-over' : 'lighter';
    var pulse = 0.75 + 0.25 * Math.sin(t * 3);
    var rg = ctx.createRadialGradient(0, -6, 2, 0, -6, 30);
    rg.addColorStop(0, U.hexA(col, (A.aura === 'shadow' ? 0.4 : 0.32) * pulse));
    rg.addColorStop(1, U.hexA(col, 0));
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.ellipse(0, -6, 24, 30, 0, 0, TAU); ctx.fill();
    if (A.aura === 'chrono') {
      ctx.save(); ctx.translate(0, -6); ctx.rotate(t * 0.6);
      ctx.strokeStyle = U.hexA('#f5c451', 0.55); ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.stroke();
      ctx.strokeStyle = U.hexA('#5ce1ff', 0.4);
      ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.stroke();
      for (var i = 0; i < 12; i++) {
        var a = i / 12 * TAU;
        ctx.strokeStyle = U.hexA('#ffe9a3', i % 3 === 0 ? 0.8 : 0.4);
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 21, Math.sin(a) * 21); ctx.lineTo(Math.cos(a) * (i % 3 === 0 ? 26 : 24), Math.sin(a) * (i % 3 === 0 ? 26 : 24)); ctx.stroke();
      }
      ctx.restore();
      ctx.save(); ctx.translate(0, -6);
      ctx.strokeStyle = U.hexA('#ffe9a3', 0.7); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(-t * 2) * 15, Math.sin(-t * 2) * 15); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(-t * 0.3) * 10, Math.sin(-t * 0.3) * 10); ctx.stroke();
      ctx.restore();
    } else if (A.aura === 'shadow') {
      for (var s = 0; s < 6; s++) {
        var ph = (t * 0.6 + s / 6) % 1;
        ctx.fillStyle = 'rgba(20,10,40,' + (0.35 * (1 - ph)) + ')';
        ctx.beginPath(); ctx.arc(Math.sin(s * 2.1 + t) * 12, 16 - ph * 34, 5 + ph * 6, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  };

  Art.drawAuraFront = function (ctx, A, t) {
    if (!A.aura || A.aura === 'none') return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var i, ph, x, y;
    if (A.aura === 'flame') {
      for (i = 0; i < 9; i++) {
        ph = (t * 1.3 + hash(i) ) % 1;
        x = (hash(i + 7) - 0.5) * 26 + Math.sin(t * 6 + i) * 2;
        y = 16 - ph * 40;
        ctx.globalAlpha = (1 - ph) * 0.85;
        ctx.fillStyle = ph < 0.4 ? '#ffd166' : '#ff6a2a';
        ctx.beginPath(); ctx.moveTo(x, y - 4 * (1 - ph) - 2); ctx.quadraticCurveTo(x + 2.4, y, x, y + 2); ctx.quadraticCurveTo(x - 2.4, y, x, y - 4 * (1 - ph) - 2); ctx.fill();
      }
    } else if (A.aura === 'lightning') {
      var seed = Math.floor(t * 9);
      for (i = 0; i < 2; i++) {
        if (hash(seed * 3 + i) < 0.45) continue;
        ctx.strokeStyle = i ? '#ffffff' : '#8fd8ff'; ctx.lineWidth = i ? 0.7 : 1.4; ctx.globalAlpha = 0.9;
        var sx = (hash(seed + i * 11) - 0.5) * 30, sy = -30 + hash(seed + i) * 10;
        ctx.beginPath(); ctx.moveTo(sx, sy);
        for (var k = 1; k <= 5; k++) ctx.lineTo(sx + (hash(seed * 7 + k + i) - 0.5) * 10, sy + k * 9);
        ctx.stroke();
      }
      for (i = 0; i < 5; i++) {
        ph = (t * 2 + hash(i + 3)) % 1;
        ctx.globalAlpha = 1 - ph; ctx.fillStyle = '#bfefff';
        ctx.beginPath(); ctx.arc(Math.cos(i * 1.3 + t * 3) * 16, -8 + Math.sin(i * 2 + t * 4) * 16, 0.9, 0, TAU); ctx.fill();
      }
    } else if (A.aura === 'chrono') {
      for (i = 0; i < 8; i++) {
        var a = t * 0.9 + i / 8 * TAU;
        ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 3 + i);
        ctx.fillStyle = i % 2 ? '#5ce1ff' : '#ffe9a3';
        ctx.beginPath(); ctx.arc(Math.cos(a) * 18, -6 + Math.sin(a) * 9, 1.1, 0, TAU); ctx.fill();
      }
    } else if (A.aura === 'frost') {
      for (i = 0; i < 7; i++) {
        ph = (t * 0.5 + hash(i)) % 1;
        x = (hash(i + 2) - 0.5) * 30; y = -30 + ph * 46;
        ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.9;
        ctx.strokeStyle = '#dff6ff'; ctx.lineWidth = 0.7;
        ctx.save(); ctx.translate(x, y); ctx.rotate(t + i);
        for (var r = 0; r < 3; r++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(2, 0); ctx.stroke(); }
        ctx.restore();
      }
    } else if (A.aura === 'shadow') {
      ctx.globalCompositeOperation = 'source-over';
      for (i = 0; i < 4; i++) {
        ph = (t * 0.8 + hash(i + 5)) % 1;
        ctx.globalAlpha = (1 - ph) * 0.6; ctx.fillStyle = '#b48cff';
        ctx.beginPath(); ctx.arc((hash(i) - 0.5) * 22, 12 - ph * 30, 1.1, 0, TAU); ctx.fill();
      }
    } else if (A.aura === 'rainbow' || A.aura === 'galaxy' || A.aura === 'goldlight') {
      for (i = 0; i < 10; i++) {
        var aa = t * (A.aura === 'galaxy' ? 0.5 : 1.2) + i / 10 * TAU;
        var rr = 14 + 6 * Math.sin(t * 2 + i);
        ctx.globalAlpha = 0.45 + 0.45 * Math.sin(t * 4 + i * 1.7);
        ctx.fillStyle = A.aura === 'rainbow' ? hsl2hex((t * 120 + i * 36) % 360) : A.aura === 'galaxy' ? (i % 3 ? '#cbb8ff' : '#ffffff') : (i % 2 ? '#ffe9a3' : '#ffd36b');
        ctx.beginPath(); ctx.arc(Math.cos(aa) * rr, -6 + Math.sin(aa) * rr * 0.8, i % 3 === 0 ? 1.6 : 0.9, 0, TAU); ctx.fill();
      }
    } else if (A.aura === 'sakura') {
      ctx.globalCompositeOperation = 'source-over';
      for (i = 0; i < 7; i++) {
        ph = (t * 0.35 + hash(i + 9)) % 1;
        x = (hash(i) - 0.5) * 34 + Math.sin(t * 2 + i) * 4; y = -32 + ph * 50;
        ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.9; ctx.fillStyle = i % 2 ? '#ffb3d1' : '#ffd6e6';
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i);
        ctx.beginPath(); ctx.ellipse(0, 0, 2, 1.1, 0, 0, TAU); ctx.fill(); ctx.restore();
      }
    }
    ctx.restore();
  };

  /* ══════════════════════════════════════════════
     3. 칭호 (Title)
     ══════════════════════════════════════════════ */
  function bossClears(p) { var n = 0; for (var k in (p.bosses || {})) n += (p.bosses[k] && p.bosses[k].clears) || 0; return n; }
  function bossKinds(p) { var n = 0; for (var k in (p.bosses || {})) if (p.bosses[k] && p.bosses[k].clears > 0) n++; return n; }
  function bestLv(p) {
    var b = p.bestClub || 0;
    for (var k in (p.weapons || {})) { var w = p.weapons[k]; if (w) b = Math.max(b, w.best || 0, w.lv || 0); }
    return b;
  }
  function guildLv(p) { var g = C.Guild && C.Guild.guildOf(p); return g ? C.Guild.levelOf(g) : 0; }
  function ts(p) { return (p.titles && p.titles.stats) || {}; }
  function secretUnlocked(p) {
    return (p.hidden || []).some(function (id) { var h = D.HIDDEN_JOBS.find(function (x) { return x.id === id; }); return h && h.secret; }) || (p.hidden || []).indexOf('secret') >= 0;
  }
  function prog(cur, max) { return { cur: Math.min(cur, max), max: max }; }

  var TITLE_LIST = [
    /* 레벨 */
    { id: 'lv10', cat: 'level', name: '풋내기 모험가', icon: '🌱', color: '#9df3c8', tier: 'normal', cond: 'Lv.10 달성', bonus: { exp: 0.01 }, p: function (p) { return prog(p.level, 10); } },
    { id: 'lv30', cat: 'level', name: '숙련된 몽둥이꾼', icon: '🪵', color: '#c98a4b', tier: 'normal', cond: 'Lv.30 달성', bonus: { atk: 0.02 }, p: function (p) { return prog(p.level, 30); } },
    { id: 'lv50', cat: 'level', name: '베테랑', icon: '🎖️', color: '#8fd8ff', tier: 'rare', cond: 'Lv.50 달성', bonus: { atk: 0.02, hp: 0.02 }, p: function (p) { return prog(p.level, 50); } },
    { id: 'lv80', cat: 'level', name: '전설의 영웅', icon: '🏅', color: '#f5c451', tier: 'epic', cond: 'Lv.80 달성', bonus: { atk: 0.03, exp: 0.03 }, p: function (p) { return prog(p.level, 80); } },
    { id: 'lv100', cat: 'level', name: '시간의 정점', icon: '👑', color: '#ffe9a3', tier: 'legend', cond: 'Lv.100 달성', bonus: { atk: 0.04, gold: 0.04, exp: 0.04 }, p: function (p) { return prog(p.level, 100); } },
    /* 강화 성공 */
    { id: 'enh10', cat: 'enhance', name: '대장간 단골', icon: '🔨', color: '#ffb86b', tier: 'normal', cond: '강화 성공 10회', bonus: { gold: 0.02 }, p: function (p) { return prog(ts(p).enhOk || 0, 10); } },
    { id: 'enh100', cat: 'enhance', name: '강화의 장인', icon: '⚒️', color: '#ff9a3d', tier: 'rare', cond: '강화 성공 100회', bonus: { atk: 0.02 }, p: function (p) { return prog(ts(p).enhOk || 0, 100); } },
    { id: 'enh500', cat: 'enhance', name: '망치의 신', icon: '🔥', color: '#ff6a2a', tier: 'epic', cond: '강화 성공 500회', bonus: { atk: 0.03, gold: 0.02 }, p: function (p) { return prog(ts(p).enhOk || 0, 500); } },
    { id: 'plus99', cat: 'enhance', name: '+99의 증인', icon: '💠', color: '#5ce1ff', tier: 'legend', cond: '무기 +99 달성', bonus: { atk: 0.04 }, p: function (p) { return prog(bestLv(p), 99); } },
    /* 파괴 */
    { id: 'destroy1', cat: 'destroy', name: '첫 파괴의 눈물', icon: '💔', color: '#ff9aa3', tier: 'normal', cond: '무기 파괴 1회', bonus: { gold: 0.01 }, p: function (p) { return prog(p.destroyCount || 0, 1); } },
    { id: 'destroy10', cat: 'destroy', name: '파괴의 아이콘', icon: '💥', color: '#ff5d6c', tier: 'rare', cond: '무기 파괴 10회', bonus: { drop: 0.03 }, p: function (p) { return prog(p.destroyCount || 0, 10); } },
    { id: 'destroy30', cat: 'destroy', name: '불굴의 장인', icon: '🛠️', color: '#ff3d52', tier: 'epic', cond: '무기 파괴 30회', bonus: { atk: 0.03 }, p: function (p) { return prog(p.destroyCount || 0, 30); } },
    /* 보스 */
    { id: 'boss1', cat: 'boss', name: '보스 사냥꾼', icon: '🗡️', color: '#ffd166', tier: 'normal', cond: '보스 처치 1회', bonus: { exp: 0.02 }, p: function (p) { return prog(bossClears(p), 1); } },
    { id: 'boss50', cat: 'boss', name: '보스 학살자', icon: '☠️', color: '#ff9a3d', tier: 'rare', cond: '보스 처치 누적 50회', bonus: { atk: 0.02, gold: 0.02 }, p: function (p) { return prog(bossClears(p), 50); } },
    { id: 'bossall', cat: 'boss', name: '보스 정복자', icon: '🐉', color: '#c3aaff', tier: 'epic', cond: '보스 11종 모두 처치', bonus: { atk: 0.04 }, p: function (p) { return prog(bossKinds(p), (D.BOSSES || []).length || 11); } },
    { id: 'nohit', cat: 'boss', name: '무결점', icon: '✨', color: '#7dffb0', tier: 'rare', cond: '보스 노히트 클리어 1회', bonus: { def: 0.03 }, p: function (p) { return prog(p.noHitClears || 0, 1); } },
    /* 히든 직업 */
    { id: 'hidden1', cat: 'hidden', name: '각성자', icon: '🌌', color: '#cbb2ff', tier: 'rare', cond: '히든 직업 1종 각성', bonus: { exp: 0.02 }, p: function (p) { return prog((p.hidden || []).length, 1); } },
    { id: 'hidden4', cat: 'hidden', name: '숨겨진 자', icon: '🕳️', color: '#a77bff', tier: 'epic', cond: '히든 직업 4종 각성', bonus: { atk: 0.03 }, p: function (p) { return prog((p.hidden || []).length, 4); } },
    { id: 'secret', cat: 'hidden', name: '???의 계승자', icon: '❔', color: '#ff7aa8', tier: 'legend', cond: '극비 히든 직업 각성', bonus: { atk: 0.04, crit: 0.02 }, p: function (p) { return prog(secretUnlocked(p) ? 1 : 0, 1); } },
    /* 멀티 */
    { id: 'multi1', cat: 'multi', name: '함께하는 모험가', icon: '🤝', color: '#8fe8ff', tier: 'normal', cond: '멀티 방 입장 1회', bonus: { exp: 0.02 }, p: function (p) { return prog(ts(p).multiJoins || 0, 1); } },
    { id: 'multiboss', cat: 'multi', name: '협동의 달인', icon: '🛡️', color: '#5ce1ff', tier: 'rare', cond: '멀티 보스 협동 처치 5회', bonus: { atk: 0.02, gold: 0.02 }, p: function (p) { return prog(ts(p).multiBoss || 0, 5); } },
    /* 길드 · 회귀 */
    { id: 'guild', cat: 'guild', name: '길드원', icon: '🏰', color: '#9df3c8', tier: 'normal', cond: '길드 가입', bonus: { gold: 0.02 }, p: function (p) { return prog(p.guild ? 1 : 0, 1); } },
    { id: 'guild5', cat: 'guild', name: '길드의 기둥', icon: '🏯', color: '#f5c451', tier: 'rare', cond: '소속 길드 Lv.5', bonus: { gold: 0.03, exp: 0.03 }, p: function (p) { return prog(guildLv(p), 5); } },
    { id: 'guild10', cat: 'guild', name: '전설의 길드', icon: '🏆', color: '#ffe9a3', tier: 'epic', cond: '소속 길드 Lv.10', bonus: { atk: 0.03, gold: 0.03 }, p: function (p) { return prog(guildLv(p), 10); } },
    { id: 'rebirth1', cat: 'special', name: '회귀자', icon: '🔁', color: '#cbb2ff', tier: 'epic', cond: '크로노 회귀 1회', bonus: { exp: 0.03 }, p: function (p) { return prog((p.rebirth && p.rebirth.count) || 0, 1); } },
    /* 특별 · GM (지급 전용) */
    { id: 'pioneer', cat: 'special', name: '크로노 개척자', icon: '🧭', color: '#5ce1ff', tier: 'legend', cond: '특별 지급 (이벤트)', bonus: { gold: 0.03, exp: 0.03 }, grantOnly: true },
    { id: 'blessed', cat: 'special', name: '시간의 축복', icon: '⏳', color: '#ffe9a3', tier: 'legend', cond: '특별 지급 (이벤트)', bonus: { drop: 0.04, exp: 0.02 }, grantOnly: true },
    { id: 'gm', cat: 'gm', name: '운영자', icon: '🛠️', color: '#d4b7ff', tier: 'gm', cond: 'GM 전용', bonus: {}, grantOnly: true, gmOnly: true }
  ];
  var TMAP = {};
  TITLE_LIST.forEach(function (t) { TMAP[t.id] = t; });
  var CATS = [['level', '레벨'], ['enhance', '강화'], ['destroy', '파괴'], ['boss', '보스'], ['hidden', '히든'], ['multi', '멀티'], ['guild', '길드'], ['special', '특별'], ['gm', 'GM']];
  var BONUS_NAME = { atk: '공격력', gold: '골드', exp: '경험치', drop: '드롭', def: '방어력', hp: '체력', crit: '치명타' };

  var Titles = (C.Titles = {
    LIST: TITLE_LIST, MAP: TMAP, CATS: CATS,
    ensure: function (p) {
      if (!p) return null;
      if (!p.titles || typeof p.titles !== 'object') p.titles = { owned: [], equipped: null, stats: {} };
      if (!Array.isArray(p.titles.owned)) p.titles.owned = [];
      if (!p.titles.stats || typeof p.titles.stats !== 'object') p.titles.stats = {};
      if (p.titles.equipped && !TMAP[p.titles.equipped]) p.titles.equipped = null;
      /* v2.2: 최대 3개 장착 — equippedList 신설, equipped(문자열)는 첫 번째 칭호로 하위 호환 유지 */
      if (!Array.isArray(p.titles.equippedList)) p.titles.equippedList = p.titles.equipped ? [p.titles.equipped] : [];
      var seen = {};
      p.titles.equippedList = p.titles.equippedList.filter(function (id) {
        if (!id || !TMAP[id] || seen[id]) return false; seen[id] = 1; return true;
      }).slice(0, Titles.MAX_EQUIP);
      if (p.titles.equipped && TMAP[p.titles.equipped] && p.titles.equippedList.indexOf(p.titles.equipped) < 0) {
        if (p.titles.equippedList.length < Titles.MAX_EQUIP) p.titles.equippedList.unshift(p.titles.equipped);
        else p.titles.equippedList[0] = p.titles.equipped;
      }
      p.titles.equipped = p.titles.equippedList[0] || null;
      return p.titles;
    },
    MAX_EQUIP: 3,
    has: function (p, id) { return !!(p && p.titles && p.titles.owned && p.titles.owned.indexOf(id) >= 0); },
    equipped: function (p) { return (p && p.titles && p.titles.equipped && TMAP[p.titles.equipped]) || null; },
    equippedAll: function (p) {
      if (!p || !p.titles) return [];
      var list = Array.isArray(p.titles.equippedList) ? p.titles.equippedList : (p.titles.equipped ? [p.titles.equipped] : []);
      return list.map(function (id) { return TMAP[id]; }).filter(Boolean).slice(0, Titles.MAX_EQUIP);
    },
    isEquipped: function (p, id) { return this.equippedAll(p).some(function (t) { return t.id === id; }); },
    toInfo: function (t) { return t ? { id: t.id, name: t.name, icon: t.icon, color: t.color, tier: t.tier } : null; },
    info: function (p) {
      var t = this.equipped(p);
      return t ? { id: t.id, name: t.name, icon: t.icon, color: t.color, tier: t.tier } : null;
    },
    infoList: function (p) { var self = this; return this.equippedAll(p).map(function (t) { return self.toInfo(t); }); },
    bonusText: function (b) {
      var out = [];
      for (var k in (b || {})) out.push(BONUS_NAME[k] + ' +' + Math.round(b[k] * 100) + '%');
      return out.join(' · ') || '보너스 없음 (장식)';
    },
    /* 장착 칭호(최대 3개) 보너스 합산 */
    bonus: function (p) {
      var out = {};
      this.equippedAll(p).forEach(function (t) { for (var k in (t.bonus || {})) out[k] = (out[k] || 0) + t.bonus[k]; });
      return out;
    },
    grant: function (p, id, silent) {
      if (!p || !TMAP[id]) return false;
      this.ensure(p);
      if (p.titles.owned.indexOf(id) >= 0) return false;
      p.titles.owned.push(id);
      if (!silent && UI && UI.toast) {
        var t = TMAP[id];
        UI.toast('🏷️ 칭호 획득: <b style="color:' + t.color + '">' + t.icon + ' ' + U.esc(t.name) + '</b>', 'gold');
        if (C.Audio) C.Audio.play('great');
      }
      return true;
    },
    grantAll: function (p) {
      var self = this, n = 0;
      TITLE_LIST.forEach(function (t) { if (self.grant(p, t.id, true)) n++; });
      return n;
    },
    /* 조건 확인 → 새로 해금된 칭호 id 목록 */
    check: function (p, silent) {
      if (!p) return [];
      this.ensure(p);
      var got = [], self = this;
      TITLE_LIST.forEach(function (t) {
        if (t.grantOnly || !t.p || self.has(p, t.id)) return;
        var pr = t.p(p);
        if (pr.cur >= pr.max) { if (self.grant(p, t.id, silent)) got.push(t.id); }
      });
      if (C.Auth && C.Auth.isAdmin && C.Auth.isAdmin() && !this.has(p, 'gm')) { if (this.grant(p, 'gm', true)) got.push('gm'); }
      return got;
    },
    /* equip(p, id): 장착 목록에 추가 (가득 차면 마지막 슬롯 교체) · equip(p, null): 전부 해제 */
    equip: function (p, id) {
      this.ensure(p);
      if (id && !this.has(p, id)) return false;
      var list = p.titles.equippedList;
      if (!id) list.length = 0;
      else if (list.indexOf(id) < 0) {
        if (list.length >= Titles.MAX_EQUIP) list[Titles.MAX_EQUIP - 1] = id;
        else list.push(id);
      }
      p.titles.equipped = list[0] || null;
      Titles.onChanged(p);
      return true;
    },
    unequip: function (p, id) {
      this.ensure(p);
      var list = p.titles.equippedList, i = list.indexOf(id);
      if (i < 0) return false;
      list.splice(i, 1);
      p.titles.equipped = list[0] || null;
      Titles.onChanged(p);
      return true;
    },
    onChanged: function (p) {
      if (!p) return;
      p.titleInfo = this.info(p);
      p.titleList = this.infoList(p);
      if (C.Game && C.Game.world && C.Game.world.player && C.Game.world.pdata === p) C.Player.restat(C.Game.world.player);
      saveNow(p);
      if (C.Multi && C.Multi.sendProfile) C.Multi.sendProfile();
    },
    stat: function (p, key, n) { this.ensure(p); p.titles.stats[key] = (p.titles.stats[key] || 0) + (n || 1); },

    badgeHtml: function (info, small) {
      if (!info) return '';
      return '<span class="title-badge tier-' + U.esc(info.tier || 'normal') + (small ? ' sm' : '') + '" style="--tc:' + U.esc(info.color || '#f5c451') + '">' +
        '<span class="tb-ico">' + U.esc(info.icon || '🏷️') + '</span>' + U.esc(info.name || '') + '</span>';
    },
    /* 캔버스 배지 (월드 좌표) */
    drawBadge: function (ctx, x, y, info, t) {
      if (!info || !info.name) return;
      ctx.save();
      ctx.font = '800 10px "Pretendard",system-ui,sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var txt = (info.icon ? info.icon + ' ' : '') + info.name;
      var w = ctx.measureText(txt).width + 14, h = 15;
      var col = info.color || '#f5c451';
      if (info.tier === 'gm') col = 'hsl(' + Math.floor(((t || 0) * 90) % 360) + ',90%,72%)';
      ctx.fillStyle = 'rgba(8,10,20,.82)';
      ctx.strokeStyle = col; ctx.lineWidth = 1.3;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x - w / 2, y - h / 2, w, h, 7); else ctx.rect(x - w / 2, y - h / 2, w, h);
      ctx.fill(); ctx.stroke();
      if (info.tier === 'legend' || info.tier === 'gm' || info.tier === 'epic') {
        ctx.shadowColor = col; ctx.shadowBlur = 8;
      }
      ctx.fillStyle = col;
      ctx.fillText(txt, x, y + 0.5);
      ctx.restore();
    },
    /* 여러 칭호 배지 (아래→위로 쌓기). 반환: 차지한 높이 */
    drawBadges: function (ctx, x, y, list, t) {
      if (!list || !list.length) return 0;
      var n = Math.min(Titles.MAX_EQUIP, list.length);
      for (var i = 0; i < n; i++) this.drawBadge(ctx, x, y - i * 17, list[i], t);
      return n * 17;
    },
    badgesHtml: function (list, small) {
      var self = this;
      return (list || []).slice(0, Titles.MAX_EQUIP).map(function (i) { return self.badgeHtml(i, small); }).join(small ? ' ' : '');
    }
  });

  /* 로컬 + 클라우드 저장 */
  function saveNow(p) {
    if (!p || !C.Auth || !C.Game) return;
    if (C.Game.player !== p) return;
    try { C.Auth.saveSlot(C.Game.slot || 0, p); } catch (e) { }
  }

  /* ── 스탯 보너스 주입 (칭호 미장착 시 원본과 완전히 동일) ── */
  var origCompute = C.Stats.compute;
  C.Stats.compute = function (p) {
    var st = origCompute.call(C.Stats, p);
    var b = (p && p.titles && (p.titles.equipped || (p.titles.equippedList && p.titles.equippedList.length))) ? Titles.bonus(p) : null;
    if (b) {
      if (b.atk) st.atk *= 1 + b.atk;
      if (b.hp) st.hpMax *= 1 + b.hp;
      if (b.def) st.def *= 1 + b.def;
      if (b.gold) st.goldMul += b.gold;
      if (b.exp) st.expMul += b.exp;
      if (b.drop) st.dropMul += b.drop;
      if (b.crit) st.crit = U.clamp(st.crit + b.crit, 0, 0.85);
    }
    if (C.GM && C.GM.statHook) C.GM.statHook(st, p);
    return st;
  };

  /* ── 진행 추적 ── */
  C.bus.on('enhanced', function (d) {
    var p = C.Game && C.Game.player;
    if (!p || !d) return;
    if (d.outcome === 'success' || d.outcome === 'great' || d.outcome === 'transcend') Titles.stat(p, 'enhOk', 1);
    Titles.check(p);
  });
  ['levelup', 'hidden:unlock', 'rebirth', 'guild:levelup'].forEach(function (ev) {
    C.bus.on(ev, function () { var p = C.Game && C.Game.player; if (p) setTimeout(function () { Titles.check(p); }, 0); });
  });
  /* 주기 확인 (보스 처치·길드 가입 등 이벤트가 없는 조건) */
  setInterval(function () {
    var p = C.Game && C.Game.player;
    if (!p) return;
    var got = Titles.check(p);
    if (got.length) { saveNow(p); if (UI.screen === 'lobby') UI.renderLobby(); }
  }, 2500);

  /* ══════════════════════════════════════════════
     4. 화면 연동 (로비 · 슬롯 · HUD · 전투)
     ══════════════════════════════════════════════ */
  /* 저장 시 칭호 스냅샷 동기화 */
  var origSaveSlot = C.Auth.saveSlot;
  C.Auth.saveSlot = function (index, player) {
    if (player && typeof player === 'object') {
      if (player.titles) { Titles.ensure(player); player.titleInfo = Titles.info(player); player.titleList = Titles.infoList(player); }
    }
    return origSaveSlot.call(C.Auth, index, player);
  };

  /* 로컬 플레이어 칭호 배지 (전투) */
  var origPDraw = C.Player.draw;
  C.Player.draw = function (ctx, pl) {
    origPDraw.call(C.Player, ctx, pl);
    var list = pl && pl.data ? Titles.infoList(pl.data) : null;
    if (list && list.length) Titles.drawBadges(ctx, pl.x, pl.y - 30 * (pl.scale || 1.95) - 12, list, pl.t || 0);
  };

  /* 로비: 배지 + 커스터마이즈/칭호 버튼 */
  var origRenderLobby = UI.renderLobby;
  UI.renderLobby = function () {
    var r = origRenderLobby.apply(this, arguments);
    var p = C.Game.player;
    if (!p) return r;
    Titles.ensure(p);
    var info = Titles.info(p), infos = Titles.infoList(p);
    try {
      var nm = document.querySelector('#lobby-main .char-name-row');
      if (nm && info) nm.insertAdjacentHTML('afterbegin', '<span class="title-badges">' + Titles.badgesHtml(infos) + '</span>');
      var lt = document.querySelector('#lobby-top .lt-name');
      if (lt && info) lt.insertAdjacentHTML('afterbegin', Titles.badgesHtml(infos, true) + ' ');
      var body = document.querySelector('#lobby-main .char-card .char-body');
      if (body && !document.getElementById('btn-customize')) {
        body.insertAdjacentHTML('beforeend',
          '<div class="cz-btns"><button class="btn btn-ghost btn-sm" id="btn-customize" onclick="C.Look.open()">🎨 커스터마이즈</button>' +
          '<button class="btn btn-ghost btn-sm" id="btn-titles" onclick="C.Titles.open()">🏷️ 칭호 <span class="tiny dim">' + p.titles.owned.length + '/' + TITLE_LIST.length + '</span></button></div>');
      }
    } catch (e) { }
    return r;
  };

  /* HUD 이름 앞 배지 */
  var origHUD = UI.updateHUD;
  UI.updateHUD = function (world) {
    var r = origHUD.apply(this, arguments);
    try {
      var p = world && world.pdata;
      var nameEl = document.getElementById('hud-name');
      if (p && nameEl) {
        var tEl = document.getElementById('hud-title');
        if (!tEl) { tEl = document.createElement('div'); tEl.id = 'hud-title'; tEl.className = 'hud-title'; nameEl.parentNode.insertBefore(tEl, nameEl); }
        var infos = Titles.infoList(p);
        var key = infos.map(function (i) { return i.id; }).join(',');
        if (tEl.getAttribute('data-k') !== key) { tEl.setAttribute('data-k', key); tEl.innerHTML = Titles.badgesHtml(infos, true); }
      }
    } catch (e) { }
    return r;
  };

  /* 슬롯 카드: 외형 미리보기 + 칭호 */
  var origRenderSlots = UI.renderSlots;
  UI.renderSlots = function () {
    var r = origRenderSlots.apply(this, arguments);
    try {
      var slots = C.Auth.slots();
      var cards = document.querySelectorAll('#slots-wrap .slot-card');
      for (var i = 0; i < cards.length && i < 3; i++) {
        var p = slots[i];
        if (!p || !cards[i].classList.contains('filled')) continue;
        var infos = p.titles ? (Titles.ensure(p), Titles.infoList(p)) : (p.titleList || (p.titleInfo ? [p.titleInfo] : []));
        var nm = cards[i].querySelector('.slot-name');
        if (nm && infos.length) nm.insertAdjacentHTML('beforebegin', '<div class="slot-title">' + Titles.badgesHtml(infos, true) + '</div>');
        var cv = document.createElement('canvas');
        cv.className = 'slot-avatar'; cv.width = 120; cv.height = 120;
        cv.setAttribute('data-slot', i);
        cards[i].appendChild(cv);
      }
      drawSlotAvatars();
    } catch (e) { }
    return r;
  };
  function drawSlotAvatars() {
    var slots = C.Auth.slots();
    var cvs = document.querySelectorAll('#slots-wrap canvas.slot-avatar');
    for (var i = 0; i < cvs.length; i++) {
      var cv = cvs[i], p = slots[parseInt(cv.getAttribute('data-slot'), 10)];
      if (!p) continue;
      var ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, 120, 120);
      var w = C.W.equipped(p), ws = C.W.equippedState(p);
      try { Art.drawHero(ctx, 60, 86, 1, -0.25, w, ws.lv, ws.tr, { t: (Date.now() / 1000), walk: 0, scale: 1.9, jobId: p.jobId, app: p.appearance || null }); } catch (e) { }
    }
  }
  setInterval(function () { if (UI.screen === 'slots') drawSlotAvatars(); }, 120);

  /* 로비 진입 시: 실시간 수신용 WS 연결 + 프로필 동기화 + 선물함 확인 */
  var origShow = UI.show;
  UI.show = function (name) {
    var r = origShow.apply(this, arguments);
    if (name === 'lobby') {
      var p = C.Game.player;
      if (p) { Titles.ensure(p); var got = Titles.check(p, true); if (got.length) saveNow(p); p.titleInfo = Titles.info(p); p.titleList = Titles.infoList(p); }
      Social.connectQuiet();
      setTimeout(function () { Social.claimGifts(); }, 400);
    }
    return r;
  };

  /* 로그아웃 시 이전 계정 WS 정리 */
  var origLogout = C.Auth.logout;
  C.Auth.logout = function () {
    try { if (C.Multi && C.Multi.ws && !C.Multi.room) C.Multi.disconnect(); } catch (e) { }
    return origLogout.apply(C.Auth, arguments);
  };

  /* 멀티 진행 추적 */
  var origJoined = C.Multi.onJoined;
  C.Multi.onJoined = function (msg) {
    var p = C.Game && C.Game.player;
    if (p) { Titles.stat(p, 'multiJoins', 1); Titles.check(p); }
    return origJoined.apply(C.Multi, arguments);
  };
  var origOnBoss = C.Multi.onBoss;
  C.Multi.onBoss = function (msg) {
    var w = C.Game && C.Game.world;
    var wasAlive = !!(w && w.multiBoss && w.boss && !w.boss.dead);
    var r = origOnBoss.apply(C.Multi, arguments);
    if (msg && msg.dead && wasAlive) {
      var p = C.Game.player;
      if (p) { Titles.stat(p, 'multiBoss', 1); Titles.check(p); }
    }
    return r;
  };

  /* ══════════════════════════════════════════════
     5. 커스터마이즈 UI (생성 화면 + 로비 모달) — 실시간 캔버스 미리보기
     ══════════════════════════════════════════════ */
  Look.draft = null;
  Look._mode = 'lobby';
  Look._raf = 0;

  function chip(key, id, label, on) {
    return '<button class="cz-chip' + (on ? ' on' : '') + '" onclick="C.Look.set(\'' + key + '\',\'' + id + '\')">' + label + '</button>';
  }
  function swatches(key, list, cur) {
    return list.map(function (c) {
      if (c === 'job') return '<button class="cz-sw job' + (cur === 'job' ? ' on' : '') + '" title="직업 색" onclick="C.Look.set(\'' + key + '\',\'job\')">직업</button>';
      return '<button class="cz-sw' + (String(cur).toLowerCase() === c.toLowerCase() ? ' on' : '') + '" style="background:' + c + '" title="' + c + '" onclick="C.Look.set(\'' + key + '\',\'' + c + '\')"></button>';
    }).join('') +
      '<label class="cz-sw picker" title="직접 선택"><input type="color" value="' + (cur && cur[0] === '#' ? cur : '#888888') + '" oninput="C.Look.set(\'' + key + '\',this.value)">🎨</label>';
  }
  Look.optionsHtml = function () {
    var a = this.draft || this.copy(null);
    var row = function (title, inner) { return '<div class="cz-row"><div class="cz-lbl">' + title + '</div><div class="cz-opts">' + inner + '</div></div>'; };
    return row('피부색', swatches('skin', this.SKINS, a.skin)) +
      row('헤어스타일', this.HAIRS.map(function (h) { return chip('hair', h.id, h.name, a.hair === h.id); }).join('')) +
      row('머리색', swatches('hairColor', this.HAIR_COLORS, a.hairColor)) +
      row('눈 모양', this.EYES.map(function (h) { return chip('eyes', h.id, h.name, a.eyes === h.id); }).join('')) +
      row('눈 색', swatches('eyeColor', this.EYE_COLORS, a.eyeColor)) +
      row('의상', this.OUTFITS.map(function (h) { return chip('outfit', h.id, h.name, a.outfit === h.id); }).join('')) +
      row('의상 색', swatches('outfitColor', this.OUTFIT_COLORS, a.outfitColor)) +
      row('망토', this.CAPES.map(function (h) { return chip('cape', h.id, h.name, a.cape === h.id); }).join('')) +
      row('망토 색', swatches('capeColor', this.CAPE_COLORS, a.capeColor)) +
      row('오라 / 이펙트', this.AURAS.map(function (h) {
        if (h.gacha && Look.isLocked('aura', h.id)) return '<button class="cz-chip locked" title="가챠에서 획득" onclick="C.UI.toast(\'가챠에서 획득할 수 있는 코스메틱입니다.\',\'dim\')">🔒 ' + h.name + '</button>';
        return chip('aura', h.id, h.icon + ' ' + h.name + (h.gacha ? ' ★' : ''), a.aura === h.id);
      }).join(''));
  };
  Look.editorHtml = function () {
    return '<div class="cz-wrap">' +
      '<div class="cz-stage"><canvas id="cz-canvas"></canvas>' +
      '<div class="cz-stage-btns"><button class="btn btn-ghost btn-sm" onclick="C.Look.randomize()">🎲 랜덤</button>' +
      '<button class="btn btn-ghost btn-sm" onclick="C.Look.reset()">↺ 기본</button></div></div>' +
      '<div class="cz-panel" id="cz-opts">' + this.optionsHtml() + '</div></div>';
  };
  Look.set = function (key, val) {
    if (!this.draft) this.draft = this.copy(null);
    if (!this.valid(key, val)) return;
    if (this.isLocked(key, val)) { UI.toast('가챠에서 획득할 수 있는 코스메틱입니다.', 'dim'); return; }
    var n = {}; for (var k in this.draft) n[k] = this.draft[k];
    n[key] = val;
    this.draft = n;
    var host = document.getElementById('cz-opts');
    if (host) { var sc = host.scrollTop; host.innerHTML = this.optionsHtml(); host.scrollTop = sc; }
  };
  Look.randomize = function () { this.draft = this.random(); this.set('aura', this.draft.aura); };
  Look.reset = function () { this.draft = this.copy(null); this.set('aura', 'none'); };

  /* 미리보기 루프 */
  Look.startPreview = function () {
    var self = this;
    cancelAnimationFrame(this._raf);
    var loop = function () {
      var cv = document.getElementById('cz-canvas');
      if (!cv) { self._raf = 0; return; }
      var rect = cv.getBoundingClientRect();
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      if (rect.width && (cv.width !== Math.floor(rect.width * dpr) || cv.height !== Math.floor(rect.height * dpr))) {
        cv.width = Math.floor(rect.width * dpr); cv.height = Math.floor(rect.height * dpr);
      }
      var c = cv.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, rect.width, rect.height);
      var t = performance.now() / 1000;
      var cx = rect.width / 2, cy = rect.height * 0.74;
      var g = c.createRadialGradient(cx, cy, 0, cx, cy, rect.width * 0.5);
      g.addColorStop(0, 'rgba(92,225,255,.14)'); g.addColorStop(1, 'rgba(92,225,255,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, rect.width * 0.42, rect.height * 0.14, 0, 0, TAU); c.fill();
      var p = (self._mode === 'lobby' && C.Game.player) ? C.Game.player : null;
      var w = p ? C.W.equipped(p) : D.WMAP.wooden_club;
      var ws = p ? C.W.equippedState(p) : { lv: 0, tr: 0 };
      var facing = Math.sin(t * 0.5) > -0.6 ? 1 : -1;
      try {
        Art.drawHero(c, cx, cy, facing, -0.2 + Math.sin(t * 1.2) * 0.05, w, ws.lv, ws.tr, {
          t: t, walk: Math.max(0, Math.sin(t * 0.9)) * 0.6, scale: Math.min(3.4, rect.height / 62), jobId: p ? p.jobId : 'apprentice', app: self.draft
        });
        if (p) { var infos = Titles.infoList(p); if (infos.length) Titles.drawBadges(c, cx, cy - Math.min(3.4, rect.height / 62) * 30 - 18, infos, t); }
      } catch (e) { }
      self._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  };

  Look.open = function () {
    var p = C.Game.player;
    if (!p) return;
    this._mode = 'lobby';
    this.draft = this.copy(p.appearance || null);
    var self = this;
    UI.open({
      title: '캐릭터 커스터마이즈', icon: '🎨', sub: '실시간 미리보기 · 멀티 상대 화면에도 반영', wide: true,
      build: function () {
        return {
          body: self.editorHtml(),
          footer: '<button class="btn btn-ghost" onclick="C.UI.close()">취소</button><button class="btn btn-primary" id="cz-apply" onclick="C.Look.apply()">적용하기</button>'
        };
      }
    });
    this.startPreview();
  };
  Look.apply = function () {
    var p = C.Game.player;
    if (!p) return;
    p.appearance = this.clean(this.draft) || this.copy(null);
    saveNow(p);
    if (C.Multi && C.Multi.sendProfile) C.Multi.sendProfile();
    UI.close();
    UI.toast('외형이 저장되었습니다.', 'green');
    if (UI.screen === 'lobby') UI.renderLobby();
  };

  /* 캐릭터 생성 화면 (기존 createCharModal 대체 — 이름 입력 + 커스터마이즈) */
  UI.createCharModal = function (slot) {
    Look._mode = 'create';
    Look.draft = Look.copy(null);
    this.open({
      title: '캐릭터 생성', sub: '슬롯 ' + (slot + 1) + ' · 외형은 로비에서 언제든 바꿀 수 있습니다', wide: true,
      build: function () {
        return {
          body: '<div class="field"><label>캐릭터 닉네임</label><input class="input" id="new-char-name" maxlength="10" placeholder="1~10자 (한글 가능)" value="몽둥이꾼"></div>' +
            Look.editorHtml() +
            '<p class="tiny dim" style="line-height:1.6;margin-top:10px">로그인 아이디와 별개로 표시되는 이름입니다. 설정에서 언제든 변경할 수 있습니다.<br>시작 직업은 <b>견습 몽둥이꾼</b>이며, Lv.10에 전직할 수 있습니다.</p>',
          footer: '<button class="btn btn-ghost" onclick="C.UI.close()">취소</button><button class="btn btn-primary" onclick="C.UI.createChar(' + slot + ')">시작하기</button>'
        };
      }
    });
    Look.startPreview();
    setTimeout(function () { var el = document.getElementById('new-char-name'); if (el) { el.focus(); el.select(); } }, 120);
  };
  var origCreateChar = UI.createChar;
  var origNewPlayer = C.Prog.newPlayer;
  var pendingApp = null;
  C.Prog.newPlayer = function (name) {
    var p = origNewPlayer.apply(C.Prog, arguments);
    if (pendingApp) { p.appearance = pendingApp; pendingApp = null; }
    return p;
  };
  UI.createChar = function (slot) {
    pendingApp = Look.clean(Look.draft) || null;
    try { return origCreateChar.apply(this, arguments); }
    finally { pendingApp = null; }
  };

  /* ══════════════════════════════════════════════
     6. 칭호 UI
     ══════════════════════════════════════════════ */
  Titles.tab = 'all';
  Titles.open = function () {
    var p = C.Game.player;
    if (!p) return;
    this.ensure(p); this.check(p, true);
    UI.open({ title: '칭호', icon: '🏷️', sub: '획득 조건 · 장착 시 소소한 패시브 보너스', wide: true, build: function () { return Titles.body(); } });
  };
  Titles.body = function () {
    var p = C.Game.player, self = this;
    this.ensure(p);
    var eqs = this.equippedAll(p);
    var eq = eqs[0] || null;
    var tabs = [['all', '전체'], ['owned', '보유']].concat(CATS);
    var slotsHtml = '';
    for (var si = 0; si < Titles.MAX_EQUIP; si++) {
      var et = eqs[si];
      slotsHtml += '<div class="title-slot' + (et ? ' on' : '') + '">' + '<span class="ts-n">' + (si + 1) + '</span>' +
        (et ? this.badgeHtml(this.toInfo(et), true) + '<button class="ts-x" title="해제" onclick="C.Titles.unequipUI(\'' + et.id + '\')">✕</button>' : '<span class="tiny dim">빈 슬롯</span>') + '</div>';
    }
    var html = '<div class="title-cur"><div class="title-slots">' + slotsHtml + '</div>' +
      '<div class="tiny" style="color:#9df3c8">' + (eqs.length ? '합산 보너스: ' + this.bonusText(this.bonus(p)) : '<span class="dim">칭호를 최대 3개까지 장착할 수 있습니다.</span>') + '</div>' +
      (eqs.length ? ' <button class="btn btn-ghost btn-sm" onclick="C.Titles.equipUI(null)">전부 해제</button>' : '') +
      '<span class="tiny dim" style="margin-left:auto">보유 ' + p.titles.owned.length + ' / ' + TITLE_LIST.length + ' · 장착 ' + eqs.length + '/' + Titles.MAX_EQUIP + '</span></div>';
    html += '<div class="tabs">' + tabs.map(function (t) {
      return '<button class="' + (self.tab === t[0] ? 'on' : '') + '" onclick="C.Titles.tab=\'' + t[0] + '\';C.UI.refresh()">' + t[1] + '</button>';
    }).join('') + '</div>';
    var list = TITLE_LIST.filter(function (t) {
      var owned = self.has(p, t.id);
      if (t.gmOnly && !owned) return false;
      if (self.tab === 'owned') return owned;
      if (self.tab === 'all') return true;
      return t.cat === self.tab;
    });
    html += '<div class="title-grid">' + (list.length ? list.map(function (t) {
      var owned = self.has(p, t.id);
      var on = self.isEquipped(p, t.id);
      var pr = t.p ? t.p(p) : null;
      return '<div class="title-card' + (owned ? ' owned' : ' locked') + (on ? ' on' : '') + '" style="--tc:' + t.color + '">' +
        '<div class="tc-top">' + self.badgeHtml({ id: t.id, name: owned ? t.name : t.name, icon: owned ? t.icon : '🔒', color: owned ? t.color : '#6a7896', tier: owned ? t.tier : 'normal' }) +
        '<span class="tc-tier">' + ({ normal: '일반', rare: '희귀', epic: '영웅', legend: '전설', gm: 'GM' })[t.tier] + '</span></div>' +
        '<div class="tc-cond">조건: ' + t.cond + '</div>' +
        '<div class="tc-bonus">' + self.bonusText(t.bonus) + '</div>' +
        (!owned && pr ? '<div class="cc-prog"><i style="width:' + (pr.cur / pr.max * 100) + '%"></i></div><div class="cc-pct">' + U.fmt(pr.cur) + ' / ' + U.fmt(pr.max) + '</div>' : '') +
        (owned ? '<button class="btn ' + (on ? 'btn-ghost' : 'btn-primary') + ' btn-sm tc-btn" onclick="' + (on ? 'C.Titles.unequipUI' : 'C.Titles.equipUI') + '(\'' + t.id + '\')">' + (on ? '해제' : (eqs.length >= Titles.MAX_EQUIP ? '교체 장착' : '장착')) + '</button>' : '') +
        '</div>';
    }).join('') : '<p class="tiny dim">해당하는 칭호가 없습니다.</p>') + '</div>';
    return { body: html, footer: '<button class="btn btn-ghost" onclick="C.UI.close()">닫기</button>' };
  };
  Titles.unequipUI = function (id) {
    var p = C.Game.player;
    if (!p) return;
    if (this.unequip(p, id)) UI.toast('칭호 해제: ' + TMAP[id].icon + ' ' + TMAP[id].name, 'dim');
    UI.refresh();
    if (UI.screen === 'lobby') UI.renderLobby();
  };
  Titles.equipUI = function (id) {
    var p = C.Game.player;
    if (!p) return;
    if (!this.equip(p, id)) { UI.toast('보유하지 않은 칭호입니다.', 'red'); return; }
    UI.toast(id ? '칭호 장착: ' + TMAP[id].icon + ' ' + TMAP[id].name : '칭호를 해제했습니다.', id ? 'gold' : 'dim');
    UI.refresh();
    if (UI.screen === 'lobby') UI.renderLobby();
  };

  /* ══════════════════════════════════════════════
     7. 공지 · 선물 · 강퇴 수신 (서버 → WS)
     ══════════════════════════════════════════════ */
  var Social = (C.Social = {
    _claiming: false,
    connectQuiet: function () {
      if (!C.Net || !C.Net.online || !C.Net.token || !C.Multi) return;
      var M = C.Multi;
      if (M.ws && M.ws.readyState === 1 && M.id) { M.sendProfile(); return; }
      if (M._connecting) return;
      M.ensureConnected().then(function (ok) { if (ok) M.sendProfile(); });
    },
    onAnnounce: function (msg) {
      if (!msg || !msg.text) return;
      var mode = msg.mode || 'both';
      if (mode === 'toast' || mode === 'both') UI.toast('📢 <b>공지</b> ' + U.esc(msg.text), 'gold');
      if (mode === 'banner' || mode === 'both') this.banner(msg.text, msg.from, msg.duration || 8000);
    },
    banner: function (text, from, dur) {
      var el = document.getElementById('gm-announce');
      if (!el) { el = document.createElement('div'); el.id = 'gm-announce'; el.className = 'gm-announce'; document.getElementById('app').appendChild(el); }
      el.innerHTML = '<span class="ga-ico">📢</span><div class="ga-txt"><b>서버 공지</b>' + (from ? ' <span class="tiny">· ' + U.esc(from) + '</span>' : '') + '<div>' + U.esc(text) + '</div></div>' +
        '<button class="ga-x" onclick="this.parentNode.classList.remove(\'on\')">✕</button>';
      el.classList.add('on');
      clearTimeout(this._bt);
      this._bt = setTimeout(function () { el.classList.remove('on'); }, dur || 8000);
    },
    onGiftPush: function (msg) {
      if (msg && msg.gift) UI.toast('🎁 운영자 선물이 도착했습니다!', 'gold');
      this.claimGifts();
    },
    claimGifts: function () {
      var self = this;
      var p = C.Game && C.Game.player;
      if (!p || this._claiming || !C.Net || !C.Net.online || !C.Net.token || !C.Auth.isOnline()) return Promise.resolve(0);
      this._claiming = true;
      return C.Net.claimGifts().then(function (r) {
        self._claiming = false;
        if (!r.ok || !r.data || !r.data.gifts || !r.data.gifts.length) return 0;
        var cur = C.Game.player;
        if (!cur) return 0;
        var lines = [];
        r.data.gifts.forEach(function (g) { lines = lines.concat(self.applyGift(cur, g)); });
        if (C.Game.world && C.Game.world.player && C.Game.world.pdata === cur) C.Player.restat(C.Game.world.player);
        saveNow(cur);
        if (UI.screen === 'lobby') UI.renderLobby();
        UI.toast('🎁 선물 ' + r.data.gifts.length + '건 수령: ' + lines.join(', '), 'gold');
        return r.data.gifts.length;
      }, function () { self._claiming = false; return 0; });
    },
    applyGift: function (p, g) {
      var out = [];
      if (g.gold) { p.gold += g.gold; out.push('🪙 ' + U.fmt(g.gold)); }
      if (g.stones) { p.stones += g.stones; out.push('💎 ' + U.fmt(g.stones)); }
      if (g.shards) { if (!p.rebirth) p.rebirth = { count: 0, shards: 0, perks: {} }; p.rebirth.shards += g.shards; out.push('🌌 ' + U.fmt(g.shards)); }
      if (g.diamonds) { p.diamonds = (p.diamonds || 0) + g.diamonds; out.push('다이아 ' + U.fmt(g.diamonds)); }
      if (g.guildPoints) { p.guildPoints = (p.guildPoints || 0) + g.guildPoints; if (p.guild) p.guild.points = (p.guild.points || 0) + g.guildPoints; out.push('길드포인트 ' + U.fmt(g.guildPoints)); }
      if (g.items) Object.keys(g.items).forEach(function (id) { if (D.ITEMS[id]) { C.Prog.giveItem(p, id, g.items[id]); out.push(D.ITEMS[id].icon + ' ' + D.ITEMS[id].name + ' x' + g.items[id]); } });
      if (g.titles) g.titles.forEach(function (id) { if (Titles.grant(p, id, true)) out.push('🏷️ ' + TMAP[id].name); });
      return out;
    },
    onKicked: function (msg) {
      var text = (msg && msg.msg) || '관리자에 의해 접속이 종료되었습니다.';
      try { if (C.Multi) { C.Multi.room = null; C.Multi.players = {}; C.Multi.disconnect(); } } catch (e) { }
      try { if (C.Auth.flushCloud) C.Auth._cloudPending = null; } catch (e) { }
      if (C.Auth.onUnauthorized) C.Auth.onUnauthorized(text);
      setTimeout(function () {
        UI.open({
          title: msg && msg.reason === 'deleted' ? '계정 삭제됨' : '접속 종료', icon: '⛔', narrow: true,
          build: function () { return { body: '<p style="font-size:13.5px;line-height:1.7;color:#c8d6ef">' + U.esc(text) + '</p>', footer: '<button class="btn btn-primary" onclick="C.UI.close()">확인</button>' }; }
        });
      }, 60);
    }
  });
})();
