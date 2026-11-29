/* weapons.js — 무기 45종 · 상점 · 장비 티어 */
(function () {
  'use strict';
  var C = window.C, D = C.DATA, U = C.U;

  var RARITY = (D.RARITY = {
    normal: { name: '일반', color: '#b8c4d8', mul: 1.00 },
    rare: { name: '레어', color: '#5cc8ff', mul: 1.14 },
    epic: { name: '에픽', color: '#b48cff', mul: 1.3 },
    legendary: { name: '전설', color: '#ffb347', mul: 1.52 },
    mythic: { name: '신화', color: '#ff5d7a', mul: 1.78 },
    hidden: { name: '히든', color: '#ff6bd6', mul: 2.1 }
  });
  D.CATS = {
    club: { name: '몽둥이', icon: '🪵' }, sword: { name: '검', icon: '🗡️' },
    greatsword: { name: '대검', icon: '⚔️' }, axe: { name: '도끼', icon: '🪓' },
    spear: { name: '창', icon: '🔱' }, dagger: { name: '단검', icon: '🔪' },
    bow: { name: '활', icon: '🏹' }, staff: { name: '지팡이', icon: '🪄' },
    special: { name: '특수', icon: '🌙' }
  };

  /* visual: club | sword | greatsword | axe | spear | dagger | bow | staff | scythe | hammer | clock | wraps | blade
     공격 스타일: melee(기본) | rangedArrow | rangedBolt
     passive: atk, crit, critDmg, spd, lifesteal, gold, exp, drop, skill, burn, poison, chain, slow, knock, cdr, regen, pierce */
  D.WEAPONS = [
    /* ── 일반 ── */
    { id: 'wooden_club', name: '훈련용 몽둥이', cat: 'club', rarity: 'normal', icon: '🪵', visual: 'club', color: '#c98a4b', atk: 1.0, spd: 1.0, range: 1.0, arc: 1.0, desc: '마을 촌장이 건네준, 온 세상에서 가장 강해질 나무토막. 이 게임의 주인공.', passive: {}, sig: true },
    { id: 'rusty_sword', name: '낡은 검', cat: 'sword', rarity: 'normal', icon: '🗡️', visual: 'sword', color: '#cfd8e6', atk: 1.03, spd: 1.06, range: 1.06, arc: 1.0, desc: '녹슬었지만 날은 살아있다.', passive: {} },
    { id: 'hand_axe', name: '손도끼', cat: 'axe', rarity: 'normal', icon: '🪓', visual: 'axe', color: '#dd9a5b', atk: 1.09, spd: 0.94, range: 1.0, arc: 1.1, desc: '장작패기용. 사람에게 쓰라고 만든 건 아니다.', passive: {} },
    { id: 'hunting_spear', name: '사냥 창', cat: 'spear', rarity: 'normal', icon: '🔱', visual: 'spear', color: '#c2cfdd', atk: 1.05, spd: 0.98, range: 1.4, arc: 0.62, desc: '멀리서 찌르는 맛이 있다.', passive: {} },
    { id: 'old_dagger', name: '낡은 단검', cat: 'dagger', rarity: 'normal', icon: '🔪', visual: 'dagger', color: '#d7e0ee', atk: 0.94, spd: 1.38, range: 0.82, arc: 0.9, desc: '짧지만 빠르다. 인생도 그렇다.', passive: { crit: 0.02 } },
    { id: 'hunter_bow', name: '사냥꾼 활', cat: 'bow', rarity: 'normal', icon: '🏹', visual: 'bow', color: '#c98a4b', atk: 1.0, spd: 1.0, range: 1.0, arc: 1.0, ranged: 'arrow', desc: '화살은 무한이다. 어디서 나오는지는 묻지 말자.', passive: {} },
    { id: 'wood_staff', name: '나무 지팡이', cat: 'staff', rarity: 'normal', icon: '🪄', visual: 'staff', color: '#a6e3b8', atk: 0.98, spd: 0.96, range: 1.0, arc: 1.0, ranged: 'bolt', desc: '훈련용 몽둥이의 사촌. 마법이 조금 나온다.', passive: { mp: 0.05 } },
    { id: 'old_scythe', name: '낡은 낫', cat: 'special', rarity: 'normal', icon: '🌙', visual: 'scythe', color: '#b9c6d8', atk: 1.07, spd: 0.92, range: 1.2, arc: 1.15, desc: '풀을 베다 사람을 베면 안 되는데.', passive: {} },

    /* ── 레어 ── */
    { id: 'iron_club', name: '철몽둥이', cat: 'club', rarity: 'rare', icon: '🪵', visual: 'club', color: '#9fb3cc', atk: 1.16, spd: 0.97, range: 1.0, arc: 1.02, desc: '나무 대신 쇠. 무겁지만 확실하다.', passive: { crit: 0.02 } },
    { id: 'spiked_club', name: '가시 몽둥이', cat: 'club', rarity: 'rare', icon: '🪵', visual: 'club', color: '#e0a86a', atk: 1.18, spd: 0.98, range: 1.0, arc: 1.0, desc: '맞으면 아프다. 당연한데 왜 이제 알았을까.', passive: { crit: 0.04, knock: 0.2 } },
    { id: 'knight_sword', name: '기사의 검', cat: 'sword', rarity: 'rare', icon: '🗡️', visual: 'sword', color: '#dbe7ff', atk: 1.17, spd: 1.04, range: 1.08, arc: 1.0, desc: '어느 몰락한 기사의 유품.', passive: { def: 0.06 } },
    { id: 'battle_axe', name: '전투 도끼', cat: 'axe', rarity: 'rare', icon: '🪓', visual: 'axe', color: '#e6b07a', atk: 1.23, spd: 0.9, range: 1.0, arc: 1.12, desc: '전투에서 태어난 도끼. 이름값은 한다.', passive: { knock: 0.3 } },
    { id: 'knight_spear', name: '기사 창', cat: 'spear', rarity: 'rare', icon: '🔱', visual: 'spear', color: '#d9e6f5', atk: 1.2, spd: 0.96, range: 1.45, arc: 0.6, desc: '밀어내는 맛이 있는 창.', passive: { knock: 0.4 } },
    { id: 'fang_dagger', name: '독니 단검', cat: 'dagger', rarity: 'rare', icon: '🔪', visual: 'dagger', color: '#8fe0a8', atk: 1.1, spd: 1.4, range: 0.84, arc: 0.9, desc: '늑대 이빨로 만든 단검. 독이 오른다.', passive: { poison: 0.35, crit: 0.03 } },
    { id: 'precision_bow', name: '정밀 활', cat: 'bow', rarity: 'rare', icon: '🏹', visual: 'bow', color: '#d8b078', atk: 1.18, spd: 1.02, range: 1.0, arc: 1.0, ranged: 'arrow', desc: '조준만 잘하면 다 맞는다.', passive: { crit: 0.06 } },
    { id: 'crystal_staff', name: '수정 지팡이', cat: 'staff', rarity: 'rare', icon: '🪄', visual: 'staff', color: '#8fd8ff', atk: 1.18, spd: 0.96, range: 1.0, arc: 1.0, ranged: 'bolt', desc: '수정이 스스로 빛난다. 전기세는 없다.', passive: { mp: 0.1, skill: 0.05 } },
    { id: 'war_hammer', name: '전쟁 망치', cat: 'special', rarity: 'rare', icon: '🔨', visual: 'hammer', color: '#b8c4d8', atk: 1.26, spd: 0.84, range: 1.0, arc: 1.15, desc: '못을 박는 망치가 아니라 사람을 박는 망치.', passive: { knock: 0.6 } },

    /* ── 에픽 ── */
    { id: 'flame_club', name: '화염 몽둥이', cat: 'club', rarity: 'epic', icon: '🔥', visual: 'club', color: '#ff8a3d', atk: 1.35, spd: 0.98, range: 1.0, arc: 1.03, desc: '나무가 타지 않는 게 신기하다.', passive: { burn: 0.4 } },
    { id: 'frost_sword', name: '서리 검', cat: 'sword', rarity: 'epic', icon: '🗡️', visual: 'sword', color: '#9fe8ff', atk: 1.33, spd: 1.05, range: 1.1, arc: 1.0, desc: '베인 자리가 얼어붙는다.', passive: { slow: 0.25, cold: 1 } },
    { id: 'steel_greatsword', name: '강철 대검', cat: 'greatsword', rarity: 'epic', icon: '⚔️', visual: 'greatsword', color: '#cfd8e6', atk: 1.43, spd: 0.84, range: 1.32, arc: 1.5, desc: '한 번 휘두르면 두 명이 쓰러진다.', passive: { knock: 0.5 } },
    { id: 'berserk_axe', name: '학살 도끼', cat: 'axe', rarity: 'epic', icon: '🪓', visual: 'axe', color: '#ff6b5d', atk: 1.46, spd: 0.88, range: 1.02, arc: 1.16, desc: '도끼날에 웃는 얼굴이 새겨져 있다. 웃기지 않다.', passive: { lifesteal: 0.08 } },
    { id: 'thunder_spear', name: '번개 창', cat: 'spear', rarity: 'epic', icon: '🔱', visual: 'spear', color: '#9fd8ff', atk: 1.38, spd: 0.98, range: 1.5, arc: 0.62, desc: '찌를 때마다 천둥이 친다.', passive: { chain: 0.3 } },
    { id: 'shadow_dagger', name: '그림자 단검', cat: 'dagger', rarity: 'epic', icon: '🔪', visual: 'dagger', color: '#b48cff', atk: 1.31, spd: 1.46, range: 0.85, arc: 0.92, desc: '그림자에 숨으면 그림자도 못 찾는다.', passive: { crit: 0.08, critDmg: 0.25 } },
    { id: 'storm_bow', name: '폭풍 활', cat: 'bow', rarity: 'epic', icon: '🏹', visual: 'bow', color: '#8fe8ff', atk: 1.36, spd: 1.05, range: 1.0, arc: 1.0, ranged: 'arrow', desc: '시위를 놓으면 바람이 운다.', passive: { pierce: 1, crit: 0.04 } },
    { id: 'flame_staff', name: '화염 지팡이', cat: 'staff', rarity: 'epic', icon: '🪄', visual: 'staff', color: '#ff9b52', atk: 1.38, spd: 0.96, range: 1.0, arc: 1.0, ranged: 'bolt', desc: '지팡이 끝에서 불꽃이 춤춘다.', passive: { burn: 0.35, skill: 0.08 } },
    { id: 'chrono_clock', name: '크로노 시계', cat: 'special', rarity: 'epic', icon: '⏰', visual: 'clock', color: '#a9c4ff', atk: 1.4, spd: 1.0, range: 1.0, arc: 1.0, desc: '두드리면 시간이 1초씩 어긋난다.', passive: { cdr: 0.1 } },

    /* ── 전설 ── */
    { id: 'rune_club', name: '룬 몽둥이', cat: 'club', rarity: 'legendary', icon: '🔮', visual: 'club', color: '#7fd3ff', atk: 1.6, spd: 1.0, range: 1.0, arc: 1.05, desc: '룬이 스스로 강화하고 있다. 게으름뱅이의 꿈.', passive: { skill: 0.15, enhance: 0.03 } },
    { id: 'judgement_sword', name: '심판의 검', cat: 'sword', rarity: 'legendary', icon: '⚔️', visual: 'sword', color: '#ffe9a3', atk: 1.62, spd: 1.06, range: 1.12, arc: 1.05, desc: '빛이 칼날을 감싼다. 심판은 늘 화려하다.', passive: { holy: 1, critDmg: 0.3 } },
    { id: 'lava_greatsword', name: '용암 대검', cat: 'greatsword', rarity: 'legendary', icon: '⚔️', visual: 'greatsword', color: '#ff5a2d', atk: 1.68, spd: 0.84, range: 1.34, arc: 1.55, desc: '들고만 있어도 신발이 녹는다.', passive: { burn: 0.6, knock: 0.5 } },
    { id: 'dragon_spear', name: '용창', cat: 'spear', rarity: 'legendary', icon: '🔱', visual: 'spear', color: '#ffb347', atk: 1.66, spd: 0.98, range: 1.55, arc: 0.63, desc: '용의 이빨로 만든 창. 이빨이 아직 아프다고 한다.', passive: { pierce: 2, crit: 0.05 } },
    { id: 'assassin_blade', name: '암살자의 칼날', cat: 'dagger', rarity: 'legendary', icon: '🔪', visual: 'dagger', color: '#9b6bff', atk: 1.56, spd: 1.5, range: 0.88, arc: 0.95, desc: '그림자 군주가 쓰다 버린 칼날.', passive: { crit: 0.12, critDmg: 0.5 } },
    { id: 'world_bow', name: '세계수 장궁', cat: 'bow', rarity: 'legendary', icon: '🏹', visual: 'bow', color: '#8dffb0', atk: 1.6, spd: 1.04, range: 1.0, arc: 1.0, ranged: 'arrow', desc: '세계수의 가지로 만든 활. 나무가 아프다고 울고 있다.', passive: { pierce: 2, lifesteal: 0.05 } },
    { id: 'time_staff', name: '시간 지팡이', cat: 'staff', rarity: 'legendary', icon: '🪄', visual: 'staff', color: '#c3aaff', atk: 1.62, spd: 0.98, range: 1.0, arc: 1.0, ranged: 'bolt', desc: '휘두르면 늦게 맞는다. 미래에.', passive: { cdr: 0.15, skill: 0.12 } },
    { id: 'death_scythe', name: '사신의 낫', cat: 'special', rarity: 'legendary', icon: '🌙', visual: 'scythe', color: '#b8a6ff', atk: 1.66, spd: 0.94, range: 1.25, arc: 1.2, desc: '사신이 잠깐 빌려준 낫. 반납 기한은 없다.', passive: { lifesteal: 0.12, critDmg: 0.2 } },

    /* ── 신화 ── */
    { id: 'chrono_club', name: '크로노 몽둥이', cat: 'club', rarity: 'mythic', icon: '⌛', visual: 'club', color: '#8fe8ff', atk: 1.95, spd: 1.02, range: 1.03, arc: 1.08, desc: '과거의 나무, 현재의 나무, 미래의 나무가 동시에 존재한다.', passive: { skill: 0.25, cdr: 0.1, enhance: 0.05 } },
    { id: 'end_greatsword', name: '종말 대검', cat: 'greatsword', rarity: 'mythic', icon: '🌑', visual: 'greatsword', color: '#ff5d7a', atk: 2.0, spd: 0.86, range: 1.36, arc: 1.6, desc: '이 검을 뽑으면 세계가 한 번 쉰다.', passive: { knock: 0.8, critDmg: 0.5 } },
    { id: 'abyss_axe', name: '심연 도끼', cat: 'axe', rarity: 'mythic', icon: '🪓', visual: 'axe', color: '#a77bff', atk: 1.98, spd: 0.9, range: 1.05, arc: 1.2, desc: '도끼날 너머로 심연이 보인다. 눈이 아프다.', passive: { lifesteal: 0.15, burn: 0.3 } },
    { id: 'void_spear', name: '공허 창', cat: 'spear', rarity: 'mythic', icon: '🔱', visual: 'spear', color: '#8fe8ff', atk: 1.95, spd: 1.0, range: 1.6, arc: 0.64, desc: '찌른 자리에 구멍이 남는다. 공간에.', passive: { pierce: 3, chain: 0.4 } },
    { id: 'storm_dagger', name: '폭풍 단검', cat: 'dagger', rarity: 'mythic', icon: '🌪️', visual: 'dagger', color: '#8ff0ff', atk: 1.86, spd: 1.55, range: 0.9, arc: 1.0, desc: '한 번 휘두르면 열 번 베인다. 산수는 무시하자.', passive: { crit: 0.15, critDmg: 0.6, spd: 0.08 } },
    { id: 'phoenix_bow', name: '불사조 활', cat: 'bow', rarity: 'mythic', icon: '🏹', visual: 'bow', color: '#ff9b52', atk: 1.9, spd: 1.06, range: 1.0, arc: 1.0, ranged: 'arrow', desc: '화살이 불사조 깃털이다. 뽑으면 다시 자란다.', passive: { pierce: 3, burn: 0.4 } },
    { id: 'astral_staff', name: '성운 지팡이', cat: 'staff', rarity: 'mythic', icon: '🌌', visual: 'staff', color: '#d4b7ff', atk: 1.92, spd: 1.0, range: 1.0, arc: 1.0, ranged: 'bolt', desc: '끝에서 은하가 소용돌이친다. 청소가 힘들다.', passive: { skill: 0.3, cdr: 0.12, mp: 0.2 } },
    { id: 'doom_hammer', name: '종말의 망치', cat: 'special', rarity: 'mythic', icon: '🔨', visual: 'hammer', color: '#ff6b6b', atk: 2.05, spd: 0.82, range: 1.05, arc: 1.2, desc: '내려치면 지진이 나고, 들어올리면 모두 도망간다.', passive: { knock: 1.0, critDmg: 0.4 } },

    /* ── 히든 ── */
    { id: 'world_tree_club', name: '세계수 몽둥이', cat: 'club', rarity: 'hidden', icon: '🌳', visual: 'club', color: '#7dff9b', atk: 2.2, spd: 1.04, range: 1.04, arc: 1.1, desc: '세계수의 심장부에서 자란 가지. 아직 자라고 있다.', passive: { regen: 0.015, atk: 0.1 } },
    { id: 'clockwork_blade', name: '시계태엽 검', cat: 'sword', rarity: 'hidden', icon: '⏱️', visual: 'blade', color: '#ffd166', atk: 2.15, spd: 1.1, range: 1.12, arc: 1.05, desc: '태엽을 감으면 과거의 일격이 한 번 더 재생된다.', passive: { cdr: 0.2, critDmg: 0.35 } },
    { id: 'fist_wraps', name: '종말의 붕대', cat: 'special', rarity: 'hidden', icon: '👊', visual: 'wraps', color: '#ff6bd6', atk: 2.1, spd: 1.2, range: 0.95, arc: 1.0, desc: '몽둥이를 놓아버린 자의 손에 감기는 붕대. 주먹이 곧 무기다.', passive: { crit: 0.1, critDmg: 0.4, spd: 0.1 } }
  ];

  D.WMAP = {};
  D.WEAPONS.forEach(function (w) { D.WMAP[w.id] = w; });

  /* 상점 · 드롭 배치 */
  D.WEAPON_UNLOCK = {
    rusty_sword: { level: 1, shop: 300 }, hand_axe: { level: 4, shop: 500 }, hunting_spear: { level: 6, shop: 650 },
    old_dagger: { level: 3, shop: 420 }, hunter_bow: { level: 5, shop: 600 }, wood_staff: { level: 5, shop: 620 },
    old_scythe: { level: 8, shop: 800 },
    iron_club: { level: 10, shop: 2000 }, spiked_club: { level: 14, shop: 3200 }, knight_sword: { level: 12, shop: 2600 },
    battle_axe: { level: 16, shop: 3800 }, knight_spear: { level: 15, shop: 3500 }, fang_dagger: { level: 13, shop: 3000 },
    precision_bow: { level: 17, shop: 4200 }, crystal_staff: { level: 18, shop: 4600 }, war_hammer: { level: 20, shop: 5200 },
    flame_club: { level: 26, shop: 12000 }, frost_sword: { level: 28, shop: 14000 }, steel_greatsword: { level: 27, shop: 13500 },
    berserk_axe: { level: 30, shop: 16000 }, thunder_spear: { level: 29, shop: 15000 }, shadow_dagger: { level: 31, shop: 17000 },
    storm_bow: { level: 33, shop: 19000 }, flame_staff: { level: 32, shop: 18000 }, chrono_clock: { level: 35, shop: 22000 }
  };

  /* 무기 강화 배율 */
  C.W = {
    def: function (id) { return D.WMAP[id]; },
    state: function (p, id) {
      if (!p.weapons) p.weapons = {};
      if (!p.weapons[id]) p.weapons[id] = { lv: 0, tr: 0, broken: false, best: 0 };
      return p.weapons[id];
    },
    owned: function (p, id) { return !!(p.weaponOwned && p.weaponOwned[id]) || id === 'wooden_club'; },
    grant: function (p, id) {
      if (!p.weaponOwned) p.weaponOwned = { wooden_club: true };
      if (p.weaponOwned[id]) return false;
      p.weaponOwned[id] = true;
      this.state(p, id);
      return true;
    },
    equipped: function (p) { return D.WMAP[p.weapon] || D.WMAP.wooden_club; },
    mult: function (lv, tr, broken) {
      var m = 1 + (lv || 0) * 0.05 + Math.pow(lv || 0, 2) * 0.0012;
      m *= Math.pow(1.75, tr || 0);
      if (broken) m *= 0.18;
      return m;
    },
    clubState: function (p) { return this.state(p, 'wooden_club'); },
    equippedState: function (p) { return this.state(p, p.weapon || 'wooden_club'); },
    attackStyle: function (w) { return w.ranged || 'melee'; },
    sellPrice: function (p, id) {
      var w = D.WMAP[id]; if (!w) return 0;
      var rar = RARITY[w.rarity].mul;
      var st = p.weapons && p.weapons[id];
      var lv = st ? st.lv : 0, tr = st ? st.tr : 0;
      return Math.floor((w.sig ? 0 : 800) * rar * (1 + lv * 0.35) * Math.pow(2, tr) * (st && st.broken ? 0.3 : 1));
    },
    /* 필드 드롭 */
    zonePool: function (zoneId) {
      var map = {
        slime: ['rusty_sword', 'hand_axe', 'old_dagger', 'hunter_bow'],
        mine: ['knight_sword', 'battle_axe', 'knight_spear', 'war_hammer'],
        forest: ['fang_dagger', 'precision_bow', 'crystal_staff', 'frost_sword', 'world_bow'],
        volcano: ['flame_club', 'berserk_axe', 'thunder_spear', 'steel_greatsword', 'lava_greatsword', 'flame_staff'],
        rift: ['shadow_dagger', 'storm_bow', 'chrono_clock', 'void_spear', 'astral_staff', 'chrono_club']
      };
      return map[zoneId] || [];
    },
    rollDrop: function (p, zoneId, bossBonus) {
      var pool = this.zonePool(zoneId).filter(function (id) { return !C.W.owned(p, id); });
      if (!pool.length) return null;
      var chance = bossBonus ? 0.5 : 0.012 * (C.GM ? C.GM.dropMul : 1);
      if (Math.random() > chance) return null;
      var id = pool[Math.floor(Math.random() * pool.length)];
      return id;
    }
  };

  /* ══════════ 상점 ══════════ */
  D.SHOP = {
    /* 종류: item | stone | gear | weapon */
    stock: [
      { kind: 'item', id: 'potion_hp', qty: 1, price: 60, req: { level: 1 }, tag: '입문' },
      { kind: 'item', id: 'potion_hp', qty: 10, price: 540, req: { level: 1 }, tag: '묶음' },
      { kind: 'item', id: 'potion_mp', qty: 1, price: 70, req: { level: 1 }, tag: '입문' },
      { kind: 'item', id: 'potion_mp', qty: 10, price: 630, req: { level: 5 }, tag: '묶음' },
      { kind: 'item', id: 'potion_hp2', qty: 1, price: 320, req: { level: 15 }, tag: '중급' },
      { kind: 'item', id: 'potion_mp2', qty: 1, price: 360, req: { level: 18 }, tag: '중급' },
      { kind: 'item', id: 'potion_hp2', qty: 10, price: 2900, req: { level: 22 }, tag: '묶음' },
      { kind: 'item', id: 'potion_hp3', qty: 1, price: 1400, req: { level: 40 }, tag: '상급' },
      { kind: 'item', id: 'potion_mp3', qty: 1, price: 1500, req: { level: 45 }, tag: '상급' },

      { kind: 'stone', amount: 10, price: 1050, req: { level: 1 }, tag: '강화석' },
      { kind: 'stone', amount: 50, price: 4800, req: { level: 15 }, tag: '강화석' },
      { kind: 'stone', amount: 200, price: 17500, req: { level: 30 }, tag: '고급 강화석' },
      { kind: 'stone', amount: 1000, price: 78000, req: { level: 50 }, tag: '고급 강화석' },
      { kind: 'stone', amount: 5000, price: 350000, req: { level: 70, tier: 3 }, tag: '최고급 강화석' },
      { kind: 'stone', amount: 20000, price: 1200000, req: { level: 85, tier: 3 }, tag: '최고급 강화석' },

      { kind: 'item', id: 'scroll_luck', qty: 1, price: 1500, req: { level: 12 }, tag: '주문서' },
      { kind: 'item', id: 'scroll_luck', qty: 5, price: 6800, req: { level: 25 }, tag: '주문서 묶음' },
      { kind: 'item', id: 'scroll_protect', qty: 1, price: 6000, req: { level: 20 }, tag: '주문서' },
      { kind: 'item', id: 'scroll_protect', qty: 5, price: 27000, req: { level: 38 }, tag: '주문서 묶음' },
      { kind: 'item', id: 'scroll_restore', qty: 1, price: 12000, req: { level: 33 }, tag: '주문서' },
      { kind: 'item', id: 'scroll_restore', qty: 3, price: 33000, req: { level: 55 }, tag: '주문서 묶음' },
      { kind: 'item', id: 'scroll_awaken', qty: 1, price: 90000, req: { level: 60, boss: 'guardian' }, tag: '특수 주문서' },
      { kind: 'item', id: 'seed_world', qty: 1, price: 0, shards: 25, req: { level: 50, boss: 'guardian' }, tag: '특수' },

      { kind: 'gear', slot: 'armor', price: 2600, req: { level: 5 }, tag: '장비' },
      { kind: 'gear', slot: 'gloves', price: 2400, req: { level: 5 }, tag: '장비' },
      { kind: 'gear', slot: 'boots', price: 2200, req: { level: 5 }, tag: '장비' },

      { kind: 'weapon', id: 'rusty_sword', price: 300, req: { level: 1 }, tag: '무기' },
      { kind: 'weapon', id: 'old_dagger', price: 420, req: { level: 3 }, tag: '무기' },
      { kind: 'weapon', id: 'hand_axe', price: 500, req: { level: 4 }, tag: '무기' },
      { kind: 'weapon', id: 'hunter_bow', price: 600, req: { level: 5 }, tag: '무기' },
      { kind: 'weapon', id: 'wood_staff', price: 620, req: { level: 5 }, tag: '무기' },
      { kind: 'weapon', id: 'hunting_spear', price: 650, req: { level: 6 }, tag: '무기' },
      { kind: 'weapon', id: 'old_scythe', price: 800, req: { level: 8 }, tag: '무기' },
      { kind: 'weapon', id: 'iron_club', price: 2000, req: { level: 10 }, tag: '무기' },
      { kind: 'weapon', id: 'knight_sword', price: 2600, req: { level: 12 }, tag: '무기' },
      { kind: 'weapon', id: 'fang_dagger', price: 3000, req: { level: 13 }, tag: '무기' },
      { kind: 'weapon', id: 'spiked_club', price: 3200, req: { level: 14 }, tag: '무기' },
      { kind: 'weapon', id: 'knight_spear', price: 3500, req: { level: 15 }, tag: '무기' },
      { kind: 'weapon', id: 'battle_axe', price: 3800, req: { level: 16 }, tag: '무기' },
      { kind: 'weapon', id: 'precision_bow', price: 4200, req: { level: 17 }, tag: '무기' },
      { kind: 'weapon', id: 'crystal_staff', price: 4600, req: { level: 18 }, tag: '무기' },
      { kind: 'weapon', id: 'war_hammer', price: 5200, req: { level: 20 }, tag: '무기' },
      { kind: 'weapon', id: 'flame_club', price: 12000, req: { level: 26 }, tag: '무기' },
      { kind: 'weapon', id: 'steel_greatsword', price: 13500, req: { level: 27 }, tag: '무기' },
      { kind: 'weapon', id: 'frost_sword', price: 14000, req: { level: 28 }, tag: '무기' },
      { kind: 'weapon', id: 'thunder_spear', price: 15000, req: { level: 29 }, tag: '무기' },
      { kind: 'weapon', id: 'berserk_axe', price: 16000, req: { level: 30 }, tag: '무기' },
      { kind: 'weapon', id: 'shadow_dagger', price: 17000, req: { level: 31 }, tag: '무기' },
      { kind: 'weapon', id: 'flame_staff', price: 18000, req: { level: 32 }, tag: '무기' },
      { kind: 'weapon', id: 'storm_bow', price: 19000, req: { level: 33 }, tag: '무기' },
      { kind: 'weapon', id: 'chrono_clock', price: 22000, req: { level: 35 }, tag: '무기' },
      { kind: 'weapon', id: 'rune_club', price: 90000, req: { level: 45, boss: 'goblinlord' }, tag: '전설' },
      { kind: 'weapon', id: 'judgement_sword', price: 110000, req: { level: 48, boss: 'guardian' }, tag: '전설' },
      { kind: 'weapon', id: 'lava_greatsword', price: 150000, req: { level: 52, boss: 'ifrit' }, tag: '전설' },
      { kind: 'weapon', id: 'dragon_spear', price: 190000, req: { level: 60, boss: 'ifrit' }, tag: '전설' },
      { kind: 'weapon', id: 'assassin_blade', price: 210000, req: { level: 62, boss: 'guardian' }, tag: '전설' },
      { kind: 'weapon', id: 'death_scythe', price: 260000, req: { level: 64, boss: 'prophet' }, tag: '전설' },
      { kind: 'weapon', id: 'chrono_club', price: 0, shards: 120, req: { level: 80, boss: 'chronodragon' }, tag: '신화' },
      { kind: 'weapon', id: 'end_greatsword', price: 0, shards: 120, req: { level: 80, boss: 'chronodragon' }, tag: '신화' },
      { kind: 'weapon', id: 'astral_staff', price: 0, shards: 100, req: { level: 78, boss: 'prophet' }, tag: '신화' },
      { kind: 'weapon', id: 'phoenix_bow', price: 0, shards: 100, req: { level: 72, boss: 'ifrit' }, tag: '신화' },
      { kind: 'weapon', id: 'doom_hammer', price: 0, shards: 150, req: { level: 85, boss: 'chronodragon' }, tag: '신화' }
    ]
  };

  /* 장비 티어 */
  D.GEAR_TIERS = {
    armor: [
      { name: '가죽 갑옷', icon: '🥼', cost: 2600, req: 5, mul: 1.0 },
      { name: '사슬 갑옷', icon: '🧥', cost: 14000, req: 22, mul: 1.7 },
      { name: '강철 갑옷', icon: '🛡️', cost: 68000, req: 40, mul: 2.6 },
      { name: '용비늘 갑옷', icon: '🐲', cost: 320000, req: 62, mul: 3.8 }
    ],
    gloves: [
      { name: '가죽 장갑', icon: '🧤', cost: 2400, req: 5, mul: 1.0 },
      { name: '사슬 장갑', icon: '🧤', cost: 13000, req: 22, mul: 1.7 },
      { name: '강철 건틀릿', icon: '🛡️', cost: 64000, req: 40, mul: 2.6 },
      { name: '용비늘 건틀릿', icon: '🐲', cost: 300000, req: 62, mul: 3.8 }
    ],
    boots: [
      { name: '가죽 장화', icon: '👢', cost: 2200, req: 5, mul: 1.0 },
      { name: '사슬 장화', icon: '👢', cost: 12000, req: 22, mul: 1.7 },
      { name: '강철 장화', icon: '🥾', cost: 60000, req: 40, mul: 2.6 },
      { name: '용비행 장화', icon: '🐲', cost: 280000, req: 62, mul: 3.8 }
    ]
  };
})();
