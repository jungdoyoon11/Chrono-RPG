/* bosses6.js — 《크로노 RPG》 v2.4.0 · 5) 신규 던전 보스 4종
   ------------------------------------------------------------
   기존 11종(bosses.js, 바이트 동일 유지) 뒤에 데이터 등록 방식으로 추가한다.
   · 빙결의 여제 (Lv.30) · 태엽 거신 (Lv.58) · 심연의 군주 (Lv.95) · 시간의 직조자 (Lv.110, 한계 돌파 이후)
   · 고유 패턴 5종 + 전용 텔레그래프: v6rings(동심원 충격파) · v6grid(격자 폭격 2파) · v6vortex(중력 소용돌이)
     · v6spiral(나선 탄막) · v6blink(순간이동 강타)
   · 고유 기믹: 얼음 갑옷(보호막+수정 소환) · 과부하(가속 후 과열 기절) · 심연 확장(상시 흡인) · 시간 역행(1회 회복)
   · 전용 보상: 보스 핵(상위 장비 티어 재료) · 각성의 주문서 확률 · 전용 칭호 5종 · 도감(연대기) · 스토리
   Boss.choosePattern / Boss.fire / Boss.drawTelegraph / Boss.update / Art.drawBoss 는 감싸기만 한다.
   ------------------------------------------------------------ */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA, FX = C.FX, V6 = C.V6;
  var B6 = (V6.Bosses = {});

  /* 보스 소환수 */
  D.MONSTERS.v6_icicle = { name: '얼음 수정', shape: 'wisp', color: '#9fe6ff', hp: 6000, atk: 40, spd: 0, size: 22, exp: 120, gold: 60, drops: [] };
  D.MONSTERS.v6_cog = { name: '톱니 병정', shape: 'golem', color: '#ffcf7a', hp: 14000, atk: 95, spd: 70, size: 24, exp: 300, gold: 140, drops: [] };
  D.MONSTERS.v6_shade = { name: '심연의 그림자', shape: 'wraith', color: '#b48cff', hp: 52000, atk: 210, spd: 95, size: 24, exp: 900, gold: 420, drops: [] };
  D.MONSTERS.v6_echo = { name: '시간의 잔상', shape: 'wisp', color: '#ffe9a3', hp: 90000, atk: 260, spd: 110, size: 22, exp: 1200, gold: 500, drops: [] };

  B6.LIST = [
    {
      id: 'frostqueen', name: '빙결의 여제', title: '눈보라 왕좌의 주인', emoji: '❄️', kind: 'dungeon', shape: 'v6_frostqueen',
      color: '#9fe6ff', reqLevel: 30, hp: 72000, atk: 62, r: 64, exp: 26000, gold: 16000, stones: 380, scale: 1, arena: 'forest',
      desc: '숲의 안개를 얼려 왕좌를 만든 여제. 화가 나면 주변 온도가 영하 40도까지 떨어진다.',
      intro: 'frostqueen', win: 'frostqueen', v6: true, v6tuned: true,
      gimmick: { v6IceArmor: [0.6, 0.3], v6Add: 'v6_icicle' },
      patterns: [
        { name: '서리 고리', type: 'v6rings', bands: [[0, 120], [230, 320], [430, 520]], windup: 1.25, dmg: 70, cd: 6, color: '#9fe6ff' },
        { name: '빙창 낙하', type: 'meteor', count: 6, radius: 95, windup: 1.0, dmg: 60, cd: 5.5, color: '#bff3ff' },
        { name: '눈보라 나선', type: 'v6spiral', arms: 4, waves: 6, speed: 240, prad: 11, windup: 0.8, dmg: 38, cd: 7, color: '#d8f7ff' },
        { name: '얼음 숨결', type: 'cone', length: 560, arc: 0.85, windup: 1.0, active: 0.4, dmg: 78, cd: 6.5, color: '#9fe6ff' },
        { name: '절대 영도', type: 'field', radius: 260, dur: 4, windup: 0.8, dmg: 30, slow: 0.25, cd: 10, color: '#7fd0ff', phase: 2 }
      ],
      drops: [{ id: 'core_frost', c: 1, n: 2 }, { id: 'scroll_protect', c: 1, n: 2 }, { id: 'scroll_luck', c: 1, n: 2 }, { id: 'scroll_awaken', c: 0.05 }, { id: 'mat_forest', c: 1, n: 12 }],
      weapons: ['world_bow', 'judgement_sword']
    },
    {
      id: 'clockwork', name: '태엽 거신', title: '멈추지 않는 톱니', emoji: '⚙️', kind: 'dungeon', shape: 'v6_clockwork',
      color: '#ffcf7a', reqLevel: 58, hp: 330000, atk: 128, r: 76, exp: 110000, gold: 70000, stones: 1700, scale: 1, arena: 'mine',
      desc: '폐광 깊은 곳에서 누군가 감아 둔 거대한 태엽 병기. 아무도 멈추는 법을 모른다.',
      intro: 'clockwork', win: 'clockwork', v6: true, v6tuned: true,
      gimmick: { v6Overclock: { every: 16, dur: 5, stun: 2.6 }, v6Add: 'v6_cog' },
      patterns: [
        { name: '격자 폭격', type: 'v6grid', cell: 150, n: 5, windup: 1.2, dmg: 130, cd: 6.5, color: '#ffcf7a' },
        { name: '톱니 돌진', type: 'charge', length: 600, width: 120, windup: 0.8, active: 0.4, dmg: 120, cd: 5.0, color: '#ffb35c' },
        { name: '증기 분출', type: 'nova', radius: 270, windup: 1.0, active: 0.3, dmg: 110, cd: 6.0, color: '#e8e1d0' },
        { name: '나사 탄막', type: 'v6spiral', arms: 6, waves: 5, speed: 280, prad: 12, windup: 0.8, dmg: 72, cd: 7, color: '#ffcf7a' },
        { name: '병정 조립', type: 'summon', mon: 'v6_cog', count: 2, windup: 0.8, cd: 14 },
        { name: '대폭주', type: 'v6rings', bands: [[0, 150], [260, 360], [470, 560]], windup: 1.1, dmg: 150, cd: 9, color: '#ff8a3d', phase: 2 }
      ],
      drops: [{ id: 'core_gear', c: 1, n: 2 }, { id: 'scroll_restore', c: 1 }, { id: 'scroll_protect', c: 1, n: 3 }, { id: 'scroll_awaken', c: 0.08 }, { id: 'mat_lava', c: 1, n: 14 }],
      weapons: ['war_hammer', 'battle_axe']
    },
    {
      id: 'abyssking', name: '심연의 군주', title: '빛을 삼키는 왕관', emoji: '🌑', kind: 'dungeon', shape: 'v6_abyssking',
      color: '#b48cff', reqLevel: 95, hp: 1500000, atk: 260, r: 90, exp: 900000, gold: 520000, stones: 11000, scale: 1, arena: 'rift',
      desc: '균열 너머 심연에서 기어 나온 군주. 그가 있는 곳은 빛이 휘어 들어간다.',
      intro: 'abyssking', win: 'abyssking', v6: true, v6tuned: true,
      gimmick: { v6AbyssPull: 55, v6Add: 'v6_shade' },
      patterns: [
        { name: '심연 소용돌이', type: 'v6vortex', radius: 200, dur: 3.2, pull: 170, windup: 1.0, dmg: 200, cd: 8, color: '#b48cff' },
        { name: '어둠의 나선', type: 'v6spiral', arms: 5, waves: 7, speed: 300, prad: 13, windup: 0.8, dmg: 150, cd: 6.5, color: '#8f6bff' },
        { name: '왕관 광선', type: 'beam', length: 900, width: 140, windup: 1.2, active: 0.4, dmg: 280, cd: 7, color: '#d4b7ff', cross: true },
        { name: '심연의 손', type: 'v6grid', cell: 160, n: 5, windup: 1.1, dmg: 240, cd: 7.5, color: '#8f6bff' },
        { name: '그림자 소환', type: 'summon', mon: 'v6_shade', count: 2, windup: 0.8, cd: 15 },
        { name: '사건의 지평선', type: 'v6rings', bands: [[0, 170], [290, 390], [500, 600]], windup: 1.3, dmg: 320, cd: 10, color: '#ff6bd6', phase: 2 }
      ],
      drops: [{ id: 'core_abyss', c: 1, n: 3 }, { id: 'core_gear', c: 0.6, n: 1 }, { id: 'scroll_restore', c: 1, n: 2 }, { id: 'scroll_awaken', c: 0.15 }, { id: 'mat_rift', c: 1, n: 26 }],
      weapons: ['death_scythe', 'void_spear']
    },
    {
      id: 'timeweaver', name: '시간의 직조자', title: '모든 순간을 엮는 자', emoji: '🧵', kind: 'dungeon', shape: 'v6_timeweaver',
      color: '#ffe9a3', reqLevel: 110, hp: 3200000, atk: 340, r: 70, exp: 2600000, gold: 1400000, stones: 24000, scale: 1, arena: 'rift',
      desc: '크로노 드래곤이 삼킨 시간의 실을 하나하나 다시 엮는 존재. 한계를 넘은 자만 만날 수 있다.',
      intro: 'timeweaver', win: 'timeweaver', v6: true, v6tuned: true,
      gimmick: { v6Rewind: 0.4, v6Add: 'v6_echo' },
      patterns: [
        { name: '시간 도약', type: 'v6blink', radius: 230, windup: 0.9, dmg: 300, cd: 5.5, color: '#ffe9a3' },
        { name: '초침 나선', type: 'v6spiral', arms: 8, waves: 6, speed: 320, prad: 12, windup: 0.8, dmg: 180, cd: 6.5, color: '#ffe9a3' },
        { name: '시간의 격자', type: 'v6grid', cell: 150, n: 6, windup: 1.0, dmg: 300, cd: 7, color: '#c3aaff' },
        { name: '되감기 고리', type: 'v6rings', bands: [[0, 140], [250, 340], [450, 540]], windup: 1.15, dmg: 330, cd: 8, color: '#ffe9a3' },
        { name: '잔상 소환', type: 'summon', mon: 'v6_echo', count: 2, windup: 0.8, cd: 16 },
        { name: '종언의 소용돌이', type: 'v6vortex', radius: 230, dur: 3.6, pull: 210, windup: 1.1, dmg: 360, cd: 10, color: '#ff6bd6', phase: 2 }
      ],
      drops: [{ id: 'core_time', c: 1, n: 3 }, { id: 'core_abyss', c: 0.6, n: 1 }, { id: 'scroll_restore', c: 1, n: 3 }, { id: 'scroll_awaken', c: 0.25 }, { id: 'mat_rift', c: 1, n: 40 }],
      weapons: ['chrono_clock', 'chrono_club']
    }
  ];
  B6.IDS = B6.LIST.map(function (b) { return b.id; });
  B6.ORIGINAL = D.BOSSES.map(function (b) { return b.id; }); /* 기존 11종 */
  B6.LIST.forEach(function (b) {
    b.weapons = (b.weapons || []).filter(function (w) { return D.WMAP && D.WMAP[w]; });
    if (!D.BMAP[b.id]) { D.BOSSES.push(b); D.BMAP[b.id] = b; }
    if (V6.Balance) V6.Balance.boss(b);
  });

  /* 스토리 · 연대기 */
  D.STORY.frostqueen = { title: '빙결의 여제', lines: [
    { who: 'boss', name: '빙결의 여제', text: '감히 내 왕좌의 온도를 올리려는 자가 누구냐.' },
    { who: 'hero', name: '나', text: '그냥 지나가던 몽둥이꾼인데요. 좀 춥네요.' },
    { who: 'boss', name: '빙결의 여제', text: '추위는 예의다. 얼어붙어라!' }] };
  D.STORY.clockwork = { title: '태엽 거신', lines: [
    { who: 'narrator', text: '째깍. 째깍. 폐광 전체가 하나의 시계처럼 울린다.' },
    { who: 'boss', name: '태엽 거신', text: '목표. 확인. 분해. 재조립. 반복.' },
    { who: 'hero', name: '나', text: '태엽 감은 사람이 책임져야 하는 거 아닌가요?' }] };
  D.STORY.abyssking = { title: '심연의 군주', lines: [
    { who: 'boss', name: '심연의 군주', text: '빛은 나에게 오는 길만 안다. 너도 마찬가지다.' },
    { who: 'hero', name: '나', text: '몽둥이는 빛을 반사 안 하는데요.' },
    { who: 'boss', name: '심연의 군주', text: '...그래서 더 맛있겠군.' }] };
  D.STORY.timeweaver = { title: '시간의 직조자', lines: [
    { who: 'boss', name: '시간의 직조자', text: '한계를 넘었구나. 네 실이 너무 길어져 엉키기 시작했다.' },
    { who: 'hero', name: '나', text: '그럼 좀 풀어 주세요.' },
    { who: 'boss', name: '시간의 직조자', text: '푸는 방법은 하나뿐. 끊는 것이다.' }] };
  D.LORE.frostqueen = '여제의 왕좌가 녹자 숲에 처음으로 봄비가 내렸다. 여제는 사실 더위를 많이 탔다고 한다.';
  D.LORE.clockwork = '거신의 태엽은 아직 반 바퀴 남아 있었다. 누가 감았는지는 영원히 미스터리다.';
  D.LORE.abyssking = '군주의 왕관은 빛을 삼키지 않았다. 빛이 너무 눈부셔서 감추고 있었을 뿐이다.';
  D.LORE.timeweaver = '끊어진 실 끝에는 작은 매듭이 있었다. 첫 번째 몽둥이를 받던 날의 기억이었다.';

  /* 전용 칭호 (Titles.LIST 에 등록 — 조건은 해당 보스 처치) */
  function clears(p, id) { return (p.bosses && p.bosses[id] && p.bosses[id].clears) || 0; }
  B6.TITLES = [
    { id: 'v6_frost', cat: 'boss', name: '얼음을 깬 자', icon: '❄️', color: '#9fe6ff', tier: 'rare', cond: '빙결의 여제 처치', bonus: { def: 0.03 }, boss: 'frostqueen' },
    { id: 'v6_clock', cat: 'boss', name: '태엽 해체반', icon: '⚙️', color: '#ffcf7a', tier: 'rare', cond: '태엽 거신 처치', bonus: { atk: 0.02, gold: 0.02 }, boss: 'clockwork' },
    { id: 'v6_abyss', cat: 'boss', name: '심연을 들여다본 자', icon: '🌑', color: '#b48cff', tier: 'epic', cond: '심연의 군주 처치', bonus: { atk: 0.04 }, boss: 'abyssking' },
    { id: 'v6_weaver', cat: 'boss', name: '실을 끊은 자', icon: '🧵', color: '#ffe9a3', tier: 'legend', cond: '시간의 직조자 처치', bonus: { atk: 0.04, exp: 0.04 }, boss: 'timeweaver' },
    { id: 'v6_all', cat: 'boss', name: '새 시대의 정복자', icon: '🏵️', color: '#ff9ad5', tier: 'legend', cond: 'v2.4 신규 던전 보스 4종 모두 처치', bonus: { atk: 0.03, hp: 0.03, drop: 0.03 } }
  ];
  if (C.Titles && C.Titles.LIST) {
    B6.TITLES.forEach(function (t) {
      if (C.Titles.MAP[t.id]) return;
      t.p = t.boss ? (function (bid) { return function (p) { return { cur: Math.min(clears(p, bid), 1), max: 1 }; }; })(t.boss)
        : function (p) { var n = B6.IDS.filter(function (id) { return clears(p, id) > 0; }).length; return { cur: n, max: B6.IDS.length }; };
      C.Titles.LIST.push(t); C.Titles.MAP[t.id] = t;
    });
    /* '보스 정복자'(보스 11종) 칭호는 기존 11종 기준 유지 */
    var all = C.Titles.MAP.bossall;
    if (all) all.p = function (p) { var n = B6.ORIGINAL.filter(function (id) { return clears(p, id) > 0; }).length; return { cur: Math.min(n, B6.ORIGINAL.length), max: B6.ORIGINAL.length }; };
  }

  /* ══════════════ 고유 패턴 ══════════════ */
  function isV6(p) { return p && typeof p.type === 'string' && p.type.indexOf('v6') === 0; }
  function hurt(world, dmg) { C.Combat.damagePlayer(world, dmg, {}); }
  var Boss = C.Boss;
  var origChoose = Boss.choosePattern;
  Boss.choosePattern = function (world, b) {
    var r = origChoose.apply(Boss, arguments);
    var p = b.pat, pl = world.player;
    if (!isV6(p)) return r;
    if (p.type === 'v6grid') {
      var n = p.n || 5, cs = p.cell || 150, parity = Math.random() < 0.5 ? 0 : 1;
      var ox = U.clamp(pl.x - cs * n / 2, 20, world.w - cs * n - 20), oy = U.clamp(pl.y - cs * n / 2, 20, world.h - cs * n - 20);
      b.v6cells = [];
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) b.v6cells.push({ x: ox + i * cs, y: oy + j * cs, s: cs, on: (i + j) % 2 === parity });
    } else if (p.type === 'v6vortex') {
      b.target = { x: pl.x, y: pl.y };
    } else if (p.type === 'v6blink') {
      var a = Math.atan2(pl.y - b.y, pl.x - b.x);
      b.v6blinkTo = { x: U.clamp(pl.x + Math.cos(a) * 140, 60, world.w - 60), y: U.clamp(pl.y + Math.sin(a) * 140, 60, world.h - 60) };
      b.target = { x: pl.x, y: pl.y };
    }
    return r;
  };
  function cellHit(pl, c) { return pl.x >= c.x && pl.x <= c.x + c.s && pl.y >= c.y && pl.y <= c.y + c.s; }
  var origFire = Boss.fire;
  Boss.fire = function (world, b) {
    var p = b.pat;
    if (!isV6(p)) return origFire.apply(Boss, arguments);
    var pl = world.player, col = p.color || b.def.color;
    b.state = 'recover'; b.timer = 0.65; b.patCount = (b.patCount || 0) + 1;
    C.Audio.play('bigskill');
    B6.lastFire = { type: p.type, boss: b.def.id, at: Date.now() };
    switch (p.type) {
      case 'v6rings': {
        var d = U.dist(pl, b), hit = false;
        p.bands.forEach(function (bd) {
          FX.ring(b.x, b.y, Math.max(4, bd[0]), bd[1], col, { life: 0.5, width: Math.max(8, bd[1] - bd[0]) * 0.5 });
          if (d >= bd[0] - pl.r && d <= bd[1] + pl.r) hit = true;
        });
        FX.shake && FX.shake(12);
        if (hit) hurt(world, p.dmg);
        break;
      }
      case 'v6grid': {
        var cells = b.v6cells || [];
        var wave = function (on) {
          var hitG = false;
          cells.forEach(function (c) { if (c.on === on) { FX.impact(c.x + c.s / 2, c.y + c.s / 2, c.s * 0.55, col, { shake: 4, parts: 6 }); if (cellHit(world.player, c)) hitG = true; } });
          if (hitG) hurt(world, p.dmg);
        };
        wave(true);
        b.v6cells2 = cells;
        world.timers.push({ t: 0.75, fn: function () { if (!b.dead) { wave(false); b.v6cells2 = null; } } });
        break;
      }
      case 'v6vortex': {
        var t0 = b.target;
        b.v6pull = { x: t0.x, y: t0.y, r: p.radius, t: p.dur || 3, pull: p.pull || 160, dmg: p.dmg, tick: 0, color: col };
        FX.field(t0.x, t0.y, p.radius, col, p.dur || 3);
        break;
      }
      case 'v6spiral': {
        var arms = p.arms || 4, waves = p.waves || 5, base = Math.random() * Math.PI * 2;
        for (var wv = 0; wv < waves; wv++) {
          (function (k) {
            world.timers.push({ t: k * 0.16, fn: function () {
              if (b.dead) return;
              for (var a = 0; a < arms; a++) {
                C.Proj.spawn(world, { x: b.x, y: b.y - b.r * 0.3, ang: base + a * Math.PI * 2 / arms + k * 0.32, speed: p.speed, dmg: p.dmg, r: p.prad || 10, color: col, from: 'enemy', kind: 'orb', life: 3.2 });
              }
            } });
          })(wv);
        }
        break;
      }
      case 'v6blink': {
        var to = b.v6blinkTo || { x: pl.x, y: pl.y };
        FX.warp(b.x, b.y, col);
        b.x = to.x; b.y = to.y;
        FX.warp(b.x, b.y, col);
        FX.nova(b.target.x, b.target.y, p.radius, col, { shake: 14, parts: 26 });
        if (U.dist(pl, b.target) < p.radius + pl.r) hurt(world, p.dmg);
        break;
      }
    }
  };
  var origTele = Boss.drawTelegraph;
  Boss.drawTelegraph = function (ctx, b, world, t) {
    var p = b.pat;
    if (!isV6(p) || !p) return origTele.apply(Boss, arguments);
    var k = b.state === 'windup' ? U.clamp(b.telegraph, 0, 1) : 1;
    ctx.save();
    ctx.fillStyle = '#ff2d4d'; ctx.strokeStyle = '#ff5d6c'; ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]); ctx.lineDashOffset = -t * 30;
    if (b.state === 'windup') {
      if (p.type === 'v6rings') {
        p.bands.forEach(function (bd) {
          ctx.globalAlpha = 0.12 + k * 0.18;
          ctx.beginPath(); ctx.arc(b.x, b.y, bd[1], 0, Math.PI * 2); if (bd[0] > 0) ctx.arc(b.x, b.y, bd[0], 0, Math.PI * 2, true); ctx.fill('evenodd');
          ctx.globalAlpha = 0.65; ctx.beginPath(); ctx.arc(b.x, b.y, bd[1], 0, Math.PI * 2); ctx.stroke();
        });
      } else if (p.type === 'v6grid') {
        (b.v6cells || []).forEach(function (c) {
          ctx.globalAlpha = c.on ? 0.12 + k * 0.2 : 0.05;
          ctx.fillStyle = c.on ? '#ff2d4d' : '#ffb35c';
          ctx.fillRect(c.x + 3, c.y + 3, c.s - 6, c.s - 6);
          ctx.globalAlpha = c.on ? 0.6 : 0.2; ctx.strokeRect(c.x + 3, c.y + 3, c.s - 6, c.s - 6);
        });
      } else if (p.type === 'v6vortex' || p.type === 'v6blink') {
        var tx = b.target.x, ty = b.target.y, rr = p.radius;
        ctx.globalAlpha = 0.12 + k * 0.18; ctx.beginPath(); ctx.arc(tx, ty, rr, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(tx, ty, rr * (1 - k * 0.6), 0, Math.PI * 2); ctx.stroke();
        if (p.type === 'v6blink' && b.v6blinkTo) { ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.v6blinkTo.x, b.v6blinkTo.y); ctx.stroke(); }
      } else if (p.type === 'v6spiral') {
        ctx.globalAlpha = 0.25 + k * 0.3;
        for (var a = 0; a < (p.arms || 4); a++) {
          var ang = a * Math.PI * 2 / (p.arms || 4) + t;
          ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + Math.cos(ang) * 260 * k, b.y + Math.sin(ang) * 260 * k); ctx.stroke();
        }
      }
    }
    /* 격자 2파 예고 */
    if (b.v6cells2) {
      b.v6cells2.forEach(function (c) { if (!c.on) { ctx.globalAlpha = 0.18; ctx.fillStyle = '#ff2d4d'; ctx.fillRect(c.x + 3, c.y + 3, c.s - 6, c.s - 6); } });
    }
    ctx.restore();
  };
  /* 소용돌이/격자 2파 텔레그래프는 패턴이 끝난 뒤에도 표시되므로 draw 훅에서 따로 그린다 */
  var origBossDraw = Boss.draw;
  Boss.draw = function (ctx, b, t) {
    if (b && b.v6pull) {
      var v = b.v6pull;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 3; i++) { ctx.globalAlpha = 0.25; ctx.strokeStyle = v.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(v.x, v.y, v.r * (1 - ((t * 0.8 + i / 3) % 1)), 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    }
    if (b && b.v6cells2 && b.state !== 'windup') {
      ctx.save(); ctx.globalAlpha = 0.2; ctx.fillStyle = '#ff2d4d';
      b.v6cells2.forEach(function (c) { if (!c.on) ctx.fillRect(c.x + 3, c.y + 3, c.s - 6, c.s - 6); });
      ctx.restore();
    }
    return origBossDraw.apply(Boss, arguments);
  };

  /* ══════════════ 고유 기믹 ══════════════ */
  var origUpdate = Boss.update;
  Boss.update = function (world, b, dt) {
    var r = origUpdate.apply(Boss, arguments);
    if (!b || b.dead || !b.def || !b.def.v6) return r;
    var g = b.def.gimmick || {}, pl = world.player;
    b.flags = b.flags || {};
    try {
      /* 얼음 갑옷: 체력 구간마다 보호막 + 얼음 수정 소환 */
      if (g.v6IceArmor) g.v6IceArmor.forEach(function (th, i) {
        if (!b.flags['ice' + i] && b.hp / b.maxHp <= th) {
          b.flags['ice' + i] = true;
          b.shield = b.maxHp * 0.06;
          for (var s = 0; s < 2; s++) C.Mon.spawn(world, g.v6Add, b.x + (s ? 160 : -160), b.y + 40, { bossAdd: true, summon: true });
          b.say = '얼음 갑옷!'; b.sayT = 1.8;
          FX.ring(b.x, b.y, 10, b.r * 2, '#9fe6ff', { life: 0.6, width: 8 });
        }
      });
      /* 과부하: 주기적으로 가속 → 과열 기절(공격 기회) */
      if (g.v6Overclock) {
        var oc = g.v6Overclock;
        b.v6oc = (b.v6oc == null ? oc.every : b.v6oc) - dt;
        if (!b.v6ocOn && b.v6oc <= 0) { b.v6ocOn = oc.dur; b.enraged = true; b.say = '과부하!'; b.sayT = 1.6; FX.text(b.x, b.y - b.r * 2, '⚙️ 과부하', '#ffcf7a', { size: 20, life: 1.4 }); }
        if (b.v6ocOn) {
          b.v6ocOn -= dt;
          if (b.state === 'idle') b.timer -= dt * 0.8; /* 패턴 간격 단축 */
          if (b.v6ocOn <= 0) { b.v6ocOn = 0; b.v6oc = oc.every; b.enraged = b.phase === 2; b.stun = oc.stun; b.vuln = oc.stun; FX.text(b.x, b.y - b.r * 2, '과열! 기절!', '#ffb03d', { size: 20, life: 1.6 }); }
        }
      }
      /* 심연 확장: 상시 약한 흡인 */
      if (g.v6AbyssPull && pl && !pl.dead) {
        var dx = b.x - pl.x, dy = b.y - pl.y, dd = Math.hypot(dx, dy) || 1;
        if (dd > b.r * 1.5) { pl.x += dx / dd * g.v6AbyssPull * dt; pl.y += dy / dd * g.v6AbyssPull * dt; }
      }
      /* 시간 역행: 체력 구간에서 1회 회복 + 잔상 소환 */
      if (g.v6Rewind && !b.flags.v6rew && b.hp / b.maxHp <= g.v6Rewind) {
        b.flags.v6rew = true;
        b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.08);
        b.invuln = 1.2;
        for (var e = 0; e < 2; e++) C.Mon.spawn(world, g.v6Add, b.x + (e ? 180 : -180), b.y, { bossAdd: true, summon: true });
        FX.text(b.x, b.y - b.r * 2, '시간 역행!', '#ffe9a3', { size: 20, life: 1.6 });
      }
      /* 소용돌이 진행 */
      if (b.v6pull) {
        var v = b.v6pull;
        v.t -= dt; v.tick -= dt;
        var vx = v.x - pl.x, vy = v.y - pl.y, vd = Math.hypot(vx, vy) || 1;
        if (vd < v.r * 2.2 && !pl.dead) { pl.x += vx / vd * v.pull * dt; pl.y += vy / vd * v.pull * dt; }
        if (vd < v.r * 0.45 && v.tick <= 0) { v.tick = 0.6; hurt(world, v.dmg * 0.5); }
        if (v.t <= 0) { FX.nova(v.x, v.y, v.r, v.color, { shake: 10, parts: 20 }); if (vd < v.r + pl.r) hurt(world, v.dmg); b.v6pull = null; }
      }
    } catch (e) { }
    return r;
  };

  /* ══════════════ 보스 외형 ══════════════ */
  var Art = C.Art;
  var origDrawBoss = Art.drawBoss;
  B6.SHAPES = { v6_frostqueen: 1, v6_clockwork: 1, v6_abyssking: 1, v6_timeweaver: 1 };
  Art.drawBoss = function (ctx, b, t) {
    if (!b || !b.def || !B6.SHAPES[b.def.shape]) return origDrawBoss.apply(Art, arguments);
    var s = b.def.r, col = b.def.color, shape = b.def.shape, hurtF = b.hitFlash > 0, c = hurtF ? '#ffffff' : col;
    Art.shadow(ctx, b.x, b.y + s * 0.95, s * 1.25, 0.45);
    ctx.save(); ctx.translate(b.x, b.y + Math.sin(t * 1.6) * 4);
    ctx.globalCompositeOperation = 'lighter';
    var aura = ctx.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 1.9);
    aura.addColorStop(0, U.hexA(col, b.enraged ? 0.3 : 0.15)); aura.addColorStop(1, U.hexA(col, 0));
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, 0, s * 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    var g2 = ctx.createLinearGradient(0, -s * 1.6, 0, s);
    g2.addColorStop(0, C.Art.color2(c, 40)); g2.addColorStop(0.6, c); g2.addColorStop(1, C.Art.color2(c, -60));
    ctx.fillStyle = g2;
    if (shape === 'v6_frostqueen') {
      ctx.beginPath(); ctx.moveTo(0, -s * 1.5); ctx.lineTo(s * 0.9, s * 0.9); ctx.lineTo(-s * 0.9, s * 0.9); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -s * 0.9, s * 0.38, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (var i = 0; i < 5; i++) { var ax = -s * 0.4 + i * s * 0.2; ctx.beginPath(); ctx.moveTo(ax - 6, -s * 1.2); ctx.lineTo(ax, -s * 1.55 - (i % 2) * 10); ctx.lineTo(ax + 6, -s * 1.2); ctx.fill(); }
      ctx.fillStyle = '#1b3a52'; ctx.beginPath(); ctx.arc(-9, -s * 0.92, 4, 0, 7); ctx.arc(9, -s * 0.92, 4, 0, 7); ctx.fill();
    } else if (shape === 'v6_clockwork') {
      ctx.save(); ctx.rotate(t * (b.v6ocOn ? 3 : 0.8));
      for (var k = 0; k < 10; k++) { ctx.save(); ctx.rotate(k * Math.PI / 5); ctx.fillRect(-9, -s * 1.15, 18, s * 0.35); ctx.restore(); }
      ctx.beginPath(); ctx.arc(0, 0, s * 0.92, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffe9a3'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(t * 2) * s * 0.4, Math.sin(t * 2) * s * 0.4); ctx.stroke();
      ctx.fillStyle = b.v6ocOn ? '#ff5d3d' : '#ffcf7a'; ctx.beginPath(); ctx.arc(-14, -s * 0.15, 5, 0, 7); ctx.arc(14, -s * 0.15, 5, 0, 7); ctx.fill();
    } else if (shape === 'v6_abyssking') {
      ctx.beginPath(); ctx.ellipse(0, -s * 0.2, s * 1.0, s * 1.15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0b0618'; ctx.beginPath(); ctx.arc(0, -s * 0.3, s * 0.62, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166';
      for (var cr = 0; cr < 5; cr++) { var cx = -s * 0.5 + cr * s * 0.25; ctx.beginPath(); ctx.moveTo(cx - 8, -s * 1.2); ctx.lineTo(cx, -s * 1.55); ctx.lineTo(cx + 8, -s * 1.2); ctx.fill(); }
      ctx.fillStyle = '#ff6bd6'; ctx.beginPath(); ctx.arc(-12, -s * 0.35, 5, 0, 7); ctx.arc(12, -s * 0.35, 5, 0, 7); ctx.fill();
    } else {
      ctx.beginPath(); ctx.ellipse(0, -s * 0.3, s * 0.7, s * 1.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = U.hexA('#ffe9a3', 0.8); ctx.lineWidth = 2;
      for (var th = 0; th < 6; th++) { ctx.beginPath(); ctx.moveTo(-s * 1.6, -s * 1.2 + th * s * 0.45); ctx.quadraticCurveTo(0, -s * 0.6 + Math.sin(t * 2 + th) * 20, s * 1.6, -s * 1.2 + th * s * 0.45); ctx.stroke(); }
      ctx.strokeStyle = '#c3aaff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -s * 0.6, s * 0.4, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -s * 0.6); ctx.lineTo(Math.cos(t * 3) * s * 0.35, -s * 0.6 + Math.sin(t * 3) * s * 0.35); ctx.stroke();
    }
    ctx.restore();
    if (b.shield > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#8fe8ff'; ctx.lineWidth = 4; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(b.x, b.y - s * 0.4, s * 1.5, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    if (b.stun > 0) { ctx.save(); ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9a3'; for (var st = 0; st < 3; st++) { var sa = t * 4 + st * 2.1; ctx.fillText('★', b.x + Math.cos(sa) * 28, b.y - s * 2.1 + Math.sin(sa) * 8); } ctx.restore(); }
  };
})();
