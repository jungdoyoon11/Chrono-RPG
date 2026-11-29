/* bosses.js — 보스 11종 (던전 6 + 필드 5) · 스토리 */
(function () {
  'use strict';
  var C = window.C, D = C.DATA;

  /* ─────────────────────────────────────────────
     type: circle | line | cone | beam | projectiles | meteor | nova | summon | shield | field | charge
     gimmick: 보스별 고유 기믹
     ───────────────────────────────────────────── */
  D.BOSSES = [
    /* ══ 던전 1 ══ */
    {
      id: 'slimeking', name: '슬라임 대왕', title: '젤리 왕좌의 주인', emoji: '👑', kind: 'dungeon', shape: 'slimeking',
      color: '#5ee08a', reqLevel: 8, hp: 3400, atk: 18, r: 62, exp: 900, gold: 700, stones: 25, scale: 1, arena: 'grove',
      desc: '초원의 모든 슬라임을 이끄는 왕. 왕관은 사실 젤리 mould다.',
      intro: 'slimeking', win: 'slimeking',
      gimmick: { splitAt: [0.66, 0.33], stunAfter: '왕의 내리찍기', healMinion: true },
      patterns: [
        { name: '왕의 내리찍기', type: 'circle', radius: 135, windup: 0.95, active: 0.2, dmg: 26, cd: 3.4, color: '#5ee08a', stun: 1.2 },
        { name: '젤리 탄막', type: 'projectiles', count: 12, speed: 225, prad: 11, windup: 0.7, dmg: 15, cd: 5.0, color: '#5ee08a' },
        { name: '슬라임 소환', type: 'summon', mon: 'slime', count: 3, windup: 0.8, cd: 12 },
        { name: '분노의 구르기', type: 'charge', length: 560, width: 100, windup: 0.85, active: 0.4, dmg: 34, cd: 6.2, color: '#7dff9b', phase: 2 }
      ],
      drops: [{ id: 'scroll_protect', c: 1 }, { id: 'potion_big', c: 1, n: 2 }, { id: 'mat_slime', c: 1, n: 6 }],
      weapons: ['spiked_club', 'iron_club']
    },
    /* ══ 던전 2 ══ */
    {
      id: 'goblinlord', name: '고블린 대왕', title: '폐광의 뚱뚱한 왕', emoji: '🪓', kind: 'dungeon', shape: 'goblinking',
      color: '#a6d96a', reqLevel: 22, hp: 18000, atk: 34, r: 56, exp: 4200, gold: 3200, stones: 110, scale: 1, arena: 'mine',
      desc: '폐광最深부의 왕좌에 앉은 거대 고블린. 도끼 대신 금화 자루를 들고 있다.',
      intro: 'goblinlord', win: 'goblinlord',
      gimmick: { coinBags: true, enrageAt: 0.5, summonFlee: true },
      patterns: [
        { name: '돌진 베기', type: 'line', length: 640, width: 110, windup: 0.8, active: 0.3, dmg: 46, cd: 4.4, color: '#ffb35c' },
        { name: '금화 폭탄', type: 'meteor', count: 4, radius: 92, windup: 0.9, dmg: 38, cd: 6.0, color: '#f5c451', coin: true },
        { name: '회전 도끼', type: 'nova', radius: 215, windup: 0.8, active: 0.3, dmg: 40, cd: 5.4, color: '#ffb35c' },
        { name: '부하 소환', type: 'summon', mon: 'goblin', count: 2, windup: 0.7, cd: 13 },
        { name: '왕의 도망', type: 'charge', length: 460, width: 90, windup: 0.7, active: 0.35, dmg: 30, cd: 7.5, color: '#a6d96a', phase: 2 }
      ],
      drops: [{ id: 'scroll_protect', c: 1, n: 2 }, { id: 'scroll_luck', c: 1 }, { id: 'potion_big', c: 1, n: 3 }, { id: 'mat_goblin', c: 1, n: 8 }],
      weapons: ['battle_axe', 'war_hammer']
    },
    /* ══ 던전 3 ══ */
    {
      id: 'guardian', name: '망각의 수호자', title: '기억을 먹는 석상', emoji: '🗿', kind: 'dungeon', shape: 'guardian',
      color: '#a77bff', reqLevel: 40, hp: 82000, atk: 70, r: 66, exp: 24000, gold: 14000, stones: 420, scale: 1, arena: 'forest',
      desc: '숲의 기억을 지키는 석상. 잊힌 자들의 얼굴이 몸에 새겨져 있다.',
      intro: 'guardian', win: 'guardian',
      gimmick: { orbs: true, orbHeal: 0.04, counterWindow: 1.6 },
      patterns: [
        { name: '심판의 광선', type: 'beam', length: 780, width: 120, windup: 1.15, active: 0.3, dmg: 82, cd: 6.0, color: '#c3aaff' },
        { name: '기억의 파편', type: 'projectiles', count: 16, speed: 250, prad: 11, windup: 0.8, dmg: 46, cd: 5.5, color: '#a77bff' },
        { name: '석화의 장판', type: 'meteor', count: 5, radius: 105, windup: 1.0, dmg: 58, cd: 7.0, color: '#8d7bbd' },
        { name: '기억의 회전톱', type: 'beam', length: 620, width: 70, windup: 0.9, active: 0.6, dmg: 60, cd: 8.0, color: '#c3aaff', spin: true },
        { name: '전면 붕괴', type: 'nova', radius: 300, windup: 1.2, active: 0.35, dmg: 96, cd: 8.5, color: '#c3aaff', phase: 2 }
      ],
      drops: [{ id: 'scroll_restore', c: 1 }, { id: 'scroll_protect', c: 1, n: 2 }, { id: 'scroll_luck', c: 1, n: 2 }, { id: 'mat_forest', c: 1, n: 10 }],
      weapons: ['world_bow', 'judgement_sword']
    },
    /* ══ 던전 4 ══ */
    {
      id: 'ifrit', name: '화산 군주 이프리트', title: '과열된 분노', emoji: '🔥', kind: 'dungeon', shape: 'ifrit',
      color: '#ff5a2d', reqLevel: 52, hp: 190000, atk: 95, r: 72, exp: 60000, gold: 40000, stones: 1100, scale: 1, arena: 'volcano',
      desc: '화산의 심장에서 태어난 불의 군주. 화가 나면 몸이 빨개진다. 항상 빨갛다.',
      intro: 'ifrit', win: 'ifrit',
      gimmick: { overheat: 3, overheatStun: 2.4, lavaFloor: true },
      patterns: [
        { name: '불기둥 소환', type: 'meteor', count: 6, radius: 95, windup: 0.95, dmg: 95, cd: 6.0, color: '#ff7a3d' },
        { name: '화염 벽', type: 'line', length: 700, width: 120, windup: 1.0, active: 0.35, dmg: 110, cd: 7.0, color: '#ff5a2d' },
        { name: '용암 파동', type: 'nova', radius: 280, windup: 1.1, active: 0.35, dmg: 105, cd: 6.5, color: '#ff8a3d' },
        { name: '불의 탄막', type: 'projectiles', count: 18, speed: 260, prad: 12, windup: 0.85, dmg: 70, cd: 6.0, color: '#ffb03d' },
        { name: '대폭발', type: 'circle', radius: 240, windup: 1.6, active: 0.4, dmg: 160, cd: 11, color: '#ff3d1f', phase: 2 }
      ],
      drops: [{ id: 'scroll_restore', c: 1, n: 2 }, { id: 'scroll_protect', c: 1, n: 3 }, { id: 'scroll_luck', c: 1, n: 3 }, { id: 'mat_lava', c: 1, n: 16 }],
      weapons: ['lava_greatsword', 'dragon_spear', 'flame_staff']
    },
    /* ══ 던전 5 ══ */
    {
      id: 'prophet', name: '심연의 예언자', title: '거짓말을 하는 눈', emoji: '👁️', kind: 'dungeon', shape: 'prophet',
      color: '#8fe8ff', reqLevel: 72, hp: 340000, atk: 150, r: 58, exp: 150000, gold: 100000, stones: 2600, scale: 1, arena: 'rift',
      desc: '미래를 본다고 주장하는 거대한 눈. 정작 자기 죽음은 못 봤다.',
      intro: 'prophet', win: 'prophet',
      gimmick: { decoys: true, markDetonate: true, beamCross: true },
      patterns: [
        { name: '예언의 표식', type: 'meteor', count: 5, radius: 120, windup: 1.3, dmg: 140, cd: 6.5, color: '#8fe8ff', mark: true },
        { name: '십자 광선', type: 'beam', length: 820, width: 110, windup: 1.2, active: 0.45, dmg: 160, cd: 7.0, color: '#c3aaff', cross: true },
        { name: '환영 분신', type: 'summon', mon: 'decoy', count: 3, windup: 0.8, cd: 12 },
        { name: '심연의 손', type: 'circle', radius: 150, windup: 1.0, dmg: 130, cd: 5.5, color: '#8fe8ff', grab: true },
        { name: '종말 예언', type: 'projectiles', count: 24, speed: 280, prad: 12, windup: 1.0, dmg: 110, cd: 8.0, color: '#a77bff', phase: 2 }
      ],
      drops: [{ id: 'scroll_restore', c: 1, n: 2 }, { id: 'scroll_protect', c: 1, n: 3 }, { id: 'scroll_luck', c: 1, n: 3 }, { id: 'mat_rift', c: 1, n: 18 }],
      weapons: ['assassin_blade', 'death_scythe', 'astral_staff', 'void_spear']
    },
    /* ══ 던전 6 ══ */
    {
      id: 'chronodragon', name: '크로노 드래곤', title: '시간을 삼킨 용', emoji: '🐉', kind: 'dungeon', shape: 'dragon',
      color: '#8fe8ff', reqLevel: 85, hp: 700000, atk: 190, r: 92, exp: 400000, gold: 260000, stones: 6000, scale: 1, arena: 'rift',
      desc: '시간의 끝에서 모든 시대를 삼킨 용. 눈동자에 멸망한 세계가 비친다.',
      intro: 'chronodragon', win: 'chronodragon',
      gimmick: { rewindAt: 0.5, timeSlowField: true, enrageAt: 0.3 },
      patterns: [
        { name: '시간의 브레스', type: 'cone', length: 680, arc: 0.95, windup: 1.1, active: 0.45, dmg: 190, cd: 6.0, color: '#8fe8ff' },
        { name: '유성 소환', type: 'meteor', count: 8, radius: 100, windup: 1.0, dmg: 150, cd: 7.0, color: '#ff8a4a' },
        { name: '꼬리 휩쓸기', type: 'nova', radius: 300, windup: 0.85, active: 0.3, dmg: 180, cd: 5.5, color: '#c3aaff' },
        { name: '균열 폭발', type: 'projectiles', count: 22, speed: 300, prad: 12, windup: 0.9, dmg: 120, cd: 6.5, color: '#8fe8ff' },
        { name: '시간 정지', type: 'field', radius: 320, dur: 4, windup: 0.7, dmg: 40, slow: 0.2, cd: 10, color: '#c3aaff' },
        { name: '종말의 숨결', type: 'beam', length: 950, width: 170, windup: 1.5, active: 0.5, dmg: 300, cd: 11, color: '#ff6bd6', phase: 2 }
      ],
      drops: [{ id: 'scroll_restore', c: 1, n: 2 }, { id: 'scroll_protect', c: 1, n: 3 }, { id: 'scroll_luck', c: 1, n: 3 }, { id: 'mat_rift', c: 1, n: 24 }],
      weapons: ['chrono_club', 'end_greatsword', 'doom_hammer', 'phoenix_bow']
    },

    /* ══════════ 필드 보스 ══════════ */
    {
      id: 'jellycaptain', name: '젤리 대장', title: '초원의 쫀득한 폭군', emoji: '🟢', kind: 'field', zone: 'slime', shape: 'jelly', color: '#7dffb0',
      reqLevel: 5, hp: 1600, atk: 12, r: 48, exp: 420, gold: 380, stones: 12, scale: 1, arena: 'grove',
      desc: '슬라임 초원을 점령한 쫀득한 폭군. 부하 슬라임을 먹고 커진다.',
      intro: 'jellycaptain', win: 'jellycaptain',
      gimmick: { eatMinion: true, puddles: true },
      patterns: [
        { name: '젤리 점프', type: 'circle', radius: 110, windup: 0.85, dmg: 18, cd: 3.0, color: '#7dffb0' },
        { name: '끈적한 웅덩이', type: 'field', radius: 130, dur: 4, windup: 0.5, dmg: 8, slow: 0.4, cd: 5.0, color: '#5ee08a' },
        { name: '부하 소환', type: 'summon', mon: 'slime', count: 3, windup: 0.7, cd: 9 },
        { name: '몸통 박치기', type: 'charge', length: 380, width: 80, windup: 0.7, active: 0.3, dmg: 24, cd: 4.5, color: '#7dffb0' }
      ],
      drops: [{ id: 'potion_hp', c: 1, n: 3 }, { id: 'mat_slime', c: 1, n: 8 }, { id: 'scroll_luck', c: 0.5 }],
      weapons: ['iron_club', 'spiked_club']
    },
    {
      id: 'madminer', name: '광산의 미치광이', title: '다이너마이트 애호가', emoji: '🧨', kind: 'field', zone: 'mine', shape: 'miner', color: '#ffb35c',
      reqLevel: 16, hp: 7000, atk: 28, r: 46, exp: 1800, gold: 1500, stones: 45, scale: 1, arena: 'mine',
      desc: '폐광에서 혼자 다이너마이트를 터뜨리며 노래 부르는 고블린.',
      intro: 'madminer', win: 'madminer',
      gimmick: { dynamite: true, collapse: true },
      patterns: [
        { name: '다이너마이트 투척', type: 'meteor', count: 5, radius: 80, windup: 1.1, dmg: 30, cd: 4.5, color: '#ff8a3d' },
        { name: '곡괭이 돌진', type: 'charge', length: 480, width: 90, windup: 0.75, active: 0.3, dmg: 40, cd: 5.0, color: '#ffb35c' },
        { name: '갱도 붕괴', type: 'meteor', count: 3, radius: 150, windup: 0.9, dmg: 34, cd: 7.0, color: '#d3a86b', rocks: true },
        { name: '노래 부르기', type: 'nova', radius: 180, windup: 1.0, dmg: 20, cd: 9, color: '#a6d96a', heal: 0.04 }
      ],
      drops: [{ id: 'potion_hp2', c: 1, n: 2 }, { id: 'mat_goblin', c: 1, n: 10 }, { id: 'scroll_protect', c: 0.35 }],
      weapons: ['battle_axe', 'precision_bow']
    },
    {
      id: 'fogwolf', name: '안개 늑대왕', title: '기억을 물어뜯는 이빨', emoji: '🐺', kind: 'field', zone: 'forest', shape: 'fogwolf', color: '#9fb0d8',
      reqLevel: 32, hp: 30000, atk: 55, r: 58, exp: 9000, gold: 7000, stones: 180, scale: 1, arena: 'forest',
      desc: '안개 속에서만 보이는 거대 늑대. 안개가 걷히면 화를 낸다.',
      intro: 'fogwolf', win: 'fogwolf',
      gimmick: { fog: true, pounceTell: true },
      patterns: [
        { name: '안개 포효', type: 'nova', radius: 250, windup: 0.9, dmg: 50, cd: 6.0, color: '#9fb0d8', fogBurst: true },
        { name: '그림자 도약', type: 'charge', length: 520, width: 100, windup: 0.6, active: 0.3, dmg: 65, cd: 4.5, color: '#b8c8ef' },
        { name: '무리 소환', type: 'summon', mon: 'wolf', count: 2, windup: 0.7, cd: 11 },
        { name: '할퀴기', type: 'circle', radius: 130, windup: 0.7, dmg: 55, cd: 3.6, color: '#9fb0d8' },
        { name: '안개의 이빨', type: 'projectiles', count: 10, speed: 320, prad: 10, windup: 0.8, dmg: 45, cd: 6.0, color: '#d8e2ff', phase: 2 }
      ],
      drops: [{ id: 'potion_hp2', c: 1, n: 3 }, { id: 'mat_forest', c: 1, n: 10 }, { id: 'scroll_protect', c: 0.4 }],
      weapons: ['fang_dagger', 'world_bow', 'assassin_blade']
    },
    {
      id: 'lavaturtle', name: '용암 거북', title: '등껍질이 곧 화산', emoji: '🐢', kind: 'field', zone: 'volcano', shape: 'lavaturtle', color: '#ff6a2d',
      reqLevel: 50, hp: 120000, atk: 90, r: 70, exp: 40000, gold: 28000, stones: 800, scale: 1, arena: 'volcano',
      desc: '등껍질에서 용암이 흘러내리는 거대 거북. 등껍질에 들어가면 아무도 못 이긴다.',
      intro: 'lavaturtle', win: 'lavaturtle',
      gimmick: { shellCycle: true, geysers: true },
      patterns: [
        { name: '용암 토사물', type: 'cone', length: 520, arc: 0.8, windup: 1.0, dmg: 90, cd: 5.0, color: '#ff7a3d' },
        { name: '등껍질 회전', type: 'nova', radius: 320, windup: 1.0, dmg: 110, cd: 7.0, color: '#ff5a2d' },
        { name: '간헐천', type: 'meteor', count: 6, radius: 90, windup: 0.9, dmg: 80, cd: 6.0, color: '#ffb03d' },
        { name: '화산탄', type: 'projectiles', count: 14, speed: 240, prad: 13, windup: 0.8, dmg: 70, cd: 5.5, color: '#ff8a3d' }
      ],
      drops: [{ id: 'potion_big', c: 1, n: 3 }, { id: 'mat_lava', c: 1, n: 14 }, { id: 'scroll_restore', c: 0.35 }],
      weapons: ['lava_greatsword', 'steel_greatsword', 'flame_staff']
    },
    {
      id: 'timespider', name: '시간의 거미', title: '과거를 거미줄에 매단 자', emoji: '🕷️', kind: 'field', zone: 'rift', shape: 'timespider', color: '#c3aaff',
      reqLevel: 72, hp: 260000, atk: 150, r: 64, exp: 90000, gold: 60000, stones: 1800, scale: 1, arena: 'rift',
      desc: '균열 사이에 거미줄을 친 거대 거미. 걸린 시간은 다시 흐르지 않는다.',
      intro: 'timespider', win: 'timespider',
      gimmick: { web: true, teleport: true, spawnlings: true },
      patterns: [
        { name: '시간의 거미줄', type: 'field', radius: 240, dur: 5, windup: 0.6, dmg: 30, slow: 0.25, cd: 6.0, color: '#c3aaff' },
        { name: '순간이동 강타', type: 'charge', length: 400, width: 90, windup: 0.5, active: 0.25, dmg: 120, cd: 4.0, color: '#8fe8ff' },
        { name: '거미줄 광선', type: 'beam', length: 760, width: 90, windup: 1.0, active: 0.35, dmg: 140, cd: 6.5, color: '#a77bff', cross: true },
        { name: '새끼 소환', type: 'summon', mon: 'spiderling', count: 4, windup: 0.7, cd: 10 },
        { name: '독니', type: 'projectiles', count: 20, speed: 300, prad: 10, windup: 0.8, dmg: 90, cd: 6.0, color: '#8fe8ff', phase: 2 }
      ],
      drops: [{ id: 'potion_big', c: 1, n: 4 }, { id: 'mat_rift', c: 1, n: 16 }, { id: 'scroll_restore', c: 0.4 }],
      weapons: ['chrono_clock', 'void_spear', 'storm_dagger']
    }
  ];

  D.BMAP = {};
  D.BOSSES.forEach(function (b) { D.BMAP[b.id] = b; });
  D.FIELD_BOSS = { slime: 'jellycaptain', mine: 'madminer', forest: 'fogwolf', volcano: 'lavaturtle', rift: 'timespider' };

  /* 보스/필드 몬스터 추가 */
  D.MONSTERS.dummy = { name: '수련 허수아비', shape: 'dummy', color: '#b98a5a', hp: 260, atk: 0, spd: 0, size: 26, exp: 0, gold: 0, drops: [] };
  D.MONSTERS.slime_small = { name: '아기 슬라임', shape: 'slime', color: '#8dffb0', hp: 42, atk: 4, spd: 60, size: 14, exp: 4, gold: 2, drops: [] };
  D.MONSTERS.decoy = { name: '예언자의 환영', shape: 'wisp', color: '#8fe8ff', hp: 9000, atk: 80, spd: 70, size: 22, exp: 0, gold: 0, drops: [], explode: true };
  D.MONSTERS.spiderling = { name: '시간 새끼거미', shape: 'spider', color: '#a77bff', hp: 9000, atk: 90, spd: 120, size: 18, exp: 300, gold: 200, drops: [] };
  D.MONSTERS.wolf = D.MONSTERS.wolf || {};

  /* ═══════════ 스토리 ═══════════ */
  D.STORY = {
    intro: {
      title: '훈련용 몽둥이 수여식', bg: 'grove',
      lines: [
        { who: 'narrator', text: '평화로운 몽둥이 마을. 오늘은 견습 몽둥이꾼에게 첫 몽둥이를 주는 날이다.' },
        { who: 'elder', name: '촌장', text: '도윤아... 아니, 네 이름이 뭐였더라. 아무튼! 이 훈련용 몽둥이를 받아라.' },
        { who: 'hero', name: '나', text: '감사합니다. 근데 이거 그냥 나무토막 아닌가요?' },
        { who: 'elder', name: '촌장', text: '그래. 하지만 +99강까지 강화하면 세계를 구할 수 있단다. 아마도. 아마.' },
        { who: 'hero', name: '나', text: '...아마도요?' },
        { who: 'narrator', text: '이렇게, 아무도 예상하지 못한 99강의 여정이 시작되었다. (그리고 3번은 다시 시작될 것이다.)' }
      ]
    },
    slimeking: {
      title: '슬라임 대왕', lines: [
        { who: 'boss', name: '슬라임 대왕', text: '크흠... 네가 그 유명한 몽둥이 꼬마인가? 나는 젤리계의 왕, 슬라임 대왕이다!' },
        { who: 'hero', name: '나', text: '왕관이 흘러내리고 있어요.' },
        { who: 'boss', name: '슬라임 대왕', text: '...이건 왕관이 아니라 젤리 mould다! 아무튼 젤리 왕좌를 지켜라!' }
      ]
    },
    goblinlord: {
      title: '고블린 대왕', lines: [
        { who: 'boss', name: '고블린 대왕', text: '크하하! 폐광最深部까지 온 용감한 바보여! 금화가 필요한가?' },
        { who: 'hero', name: '나', text: '네. 근데 왜 그 금화를 던지죠?' },
        { who: 'boss', name: '고블린 대왕', text: '버릇이다! 아프다! 아프든 말든!' }
      ]
    },
    guardian: {
      title: '망각의 수호자', lines: [
        { who: 'boss', name: '망각의 수호자', text: '이 숲의 기억은... 내 것이다. 너의 기억도... 곧 내 것이 된다.' },
        { who: 'hero', name: '나', text: '제 기억 중엔 숙제가 절반인데, 가져가실래요?' },
        { who: 'boss', name: '망각의 수호자', text: '...그건 좀 아닌 것 같다.' }
      ]
    },
    ifrit: {
      title: '화산 군주 이프리트', lines: [
        { who: 'boss', name: '이프리트', text: '불꽃이여! 나를 불태워라! ...아니, 네놈을!' },
        { who: 'hero', name: '나', text: '너무 뜨거워요. 혹시 에어컨은?' },
        { who: 'boss', name: '이프리트', text: '이 화산에 에어컨이 있을 리가! ...없다. 없어서 열받는다!' }
      ]
    },
    prophet: {
      title: '심연의 예언자', lines: [
        { who: 'boss', name: '예언자', text: '나는 미래를 본다... 네가 여기서 죽는다는 것을.' },
        { who: 'hero', name: '나', text: '그거 방금 제가 정했는데요.' },
        { who: 'boss', name: '예언자', text: '...예언은 원래 유동적인 거다. 다시 본다.' }
      ]
    },
    chronodragon: {
      title: '크로노 드래곤', lines: [
        { who: 'boss', name: '크로노 드래곤', text: '나는 시간을 삼킨 자다. 네놈의 몽둥이가 몇 강이든—' },
        { who: 'hero', name: '나', text: '99강.' },
        { who: 'boss', name: '크로노 드래곤', text: '...뭐?' },
        { who: 'hero', name: '나', text: '아홉아홉. 구십구.' },
        { who: 'boss', name: '크로노 드래곤', text: '그건... 반칙이다. 시간을 되감아야겠다.' }
      ]
    },
    jellycaptain: {
      title: '젤리 대장', lines: [
        { who: 'boss', name: '젤리 대장', text: '이 초원은 내 거다! 부하들, 나를 먹여라! ...아니, 지켜라!' },
        { who: 'hero', name: '나', text: '먹여달라고 하셨죠?' }
      ]
    },
    madminer: {
      title: '광산의 미치광이', lines: [
        { who: 'boss', name: '미치광이', text: '♪ 다이너마이트 다이너마이트~ 하나 둘 셋~!' },
        { who: 'hero', name: '나', text: '잠깐, 세는 거 맞아요?' },
        { who: 'boss', name: '미치광이', text: '넷! (폭발)' }
      ]
    },
    fogwolf: {
      title: '안개 늑대왕', lines: [
        { who: 'boss', name: '안개 늑대왕', text: '안개 속에선 네 눈도 쓸모없다... 크르릉.' },
        { who: 'hero', name: '나', text: '저도 안개 속에선 제 몽둥이가 어디 있는지 모르겠어요.' }
      ]
    },
    lavaturtle: {
      title: '용암 거북', lines: [
        { who: 'boss', name: '용암 거북', text: '...느리다고 무시하지 마라. 등껍질은 빠르다.' },
        { who: 'hero', name: '나', text: '등껍질이 빠르다는 건 처음 듣네요.' }
      ]
    },
    timespider: {
      title: '시간의 거미', lines: [
        { who: 'boss', name: '시간의 거미', text: '너의 과거, 현재, 미래가 모두 내 거미줄 위에 있다.' },
        { who: 'hero', name: '나', text: '그럼 제 숙제도 좀 처리해주시죠.' },
        { who: 'boss', name: '시간의 거미', text: '...그건 내 전문 분야가 아니다.' }
      ]
    },
    rebirth: {
      title: '크로노 회귀', lines: [
        { who: 'narrator', text: '99강의 몽둥이가 빛을 발한다. 세계가 뒤집히고, 시간이 접힌다.' },
        { who: 'hero', name: '나', text: '...또 마을이네. 또 촌장이네. 또 훈련용 몽둥이네.' },
        { who: 'elder', name: '촌장', text: '도윤아... 아니, 네 이름이 뭐였더라. 아무튼! 이 훈련용 몽둥이를—' },
        { who: 'hero', name: '나', text: '됐고요. 이번엔 시간의 파편부터 챙길게요.' }
      ]
    }
  };

  /* 보스 처치 후 연대기 (코덱스) */
  D.LORE = {
    slimeking: '초원의 슬라임들은 왕이 죽은 뒤에도 왕관을 찾고 있다. 젤리는 영원하니까.',
    goblinlord: '폐광의 금화 자루는 비어 있었다. 고블린 대왕은 금화를 던지는 게 아니라, 금화가 없어서 던진 것이었다.',
    guardian: '수호자가 지키던 기억 중에는 자기 이름도 있었다. 이제는 아무도 그 이름을 모른다.',
    ifrit: '이프리트의 재에서 새 화산이 태어났다. 너무 뜨거워서 아무도 확인하지 못했다.',
    prophet: '예언자의 마지막 예언: "다음 생에는 에어컨을 설치하겠다."',
    chronodragon: '시간을 삼킨 용의 배 속에서 99개의 시간이 흘러나왔다. 그중 하나가 당신의 첫 번째 삶이었다.',
    jellycaptain: '젤리 대장의 부하들은 지금도 대장을 먹을 사람을 찾고 있다. 사랑이란 그런 것.',
    madminer: '미치광이의 노래는 아직 갱도에 울려 퍼진다. 다이너마이트 재고는 아직 남아 있다.',
    fogwolf: '안개 늑대왕이 사라진 뒤, 숲의 안개가 조금 걷혔다. 조금만.',
    lavaturtle: '용암 거북의 등껍질은 이제 화산 박물관에 전시되어 있다. 관람객은 없다.',
    timespider: '거미줄에 걸린 시간들이 풀려났다. 그중 하나가 당신의 숙제였다.'
  };
})();
