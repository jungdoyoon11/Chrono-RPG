/* data.js — 직업 · 스킬 · 몬스터 · 보스 · 지역 · 아이템 */
(function () {
  'use strict';
  var C = window.C;
  var D = (C.DATA = {});

  /* ══════════════════════ 스킬 ══════════════════════ */
  /* type: arc | nova | dash | buff | projectile | meteor | beam | multi | blink | field | heal
     fx  : 연출 키 (entities/fx 에서 사용) */
  var SK = (D.SKILLS = {
    /* ── 견습 몽둥이꾼 ── */
    smash: {
      name: '강타', icon: '💥', desc: '몽둥이를 크게 휘둘러 전방을 내려찍는다. 강한 경직과 함께 큰 피해.',
      cd: 4.2, type: 'arc', pow: 3.0, range: 132, arc: 2.1, color: '#ffcf6b', fx: 'slash', shake: 8, hitstop: 0.055, knock: 130
    },
    whirl: {
      name: '회오리', icon: '🌀', desc: '몸을 돌려 주변을 두 번 후려친다. 다수의 적을 동시에 공격.',
      cd: 6.0, type: 'nova', pow: 1.9, radius: 142, hits: 2, color: '#7fe3ff', fx: 'whirl', shake: 6, hitstop: 0.04
    },
    charge: {
      name: '돌진', icon: '💨', desc: '앞으로 질주하며 몽둥이로 꿰뚫는다. 이동기 겸 공격기.',
      cd: 8.0, type: 'dash', pow: 2.6, dist: 280, radius: 46, color: '#ff9b52', fx: 'dash', shake: 7, hitstop: 0.05
    },
    rally: {
      name: '투지', icon: '🔥', desc: '8초 동안 공격력 35%, 이동속도 15% 증가.',
      cd: 18, type: 'buff', buff: { atk: 1.35, spd: 1.15 }, dur: 8, color: '#ff6b4a', fx: 'buff', shake: 3
    },

    /* ── 대장장이 ── */
    forge_slam: {
      name: '용광로 강타', icon: '🔨', desc: '지면을 내려찍어 용광로의 불기둥을 터뜨린다.',
      cd: 6.5, type: 'meteor', count: 1, radius: 140, pow: 3.6, dist: 120, color: '#ff8a3d', fx: 'forge', shake: 11, hitstop: 0.07
    },
    spark_burst: {
      name: '불똥 폭발', icon: '✨', desc: '쇳가루를 폭발시켜 주변을 세 번 태운다.',
      cd: 8.5, type: 'nova', pow: 2.1, radius: 168, hits: 3, color: '#ffd166', fx: 'spark', shake: 7, hitstop: 0.045
    },
    temper: {
      name: '담금질', icon: '🛡️', desc: '10초 동안 공격력 40%, 방어력 60% 증가.',
      cd: 20, type: 'buff', buff: { atk: 1.4, def: 1.6 }, dur: 10, color: '#7fd3ff', fx: 'buff', shake: 3
    },
    anvil_drop: {
      name: '모루 낙하', icon: '⬇️', desc: '하늘에서 거대 모루 세 개를 떨어뜨린다.',
      cd: 11, type: 'meteor', count: 3, radius: 96, pow: 2.7, color: '#bfc6d6', fx: 'anvil', shake: 9, hitstop: 0.06
    },

    /* ── 광전사 ── */
    frenzy: {
      name: '광란의 난타', icon: '⚡', desc: '전방을 여섯 번 미친 듯이 후려친다.',
      cd: 7.5, type: 'multi', pow: 0.95, hits: 6, range: 118, arc: 2.4, dur: 1.0, color: '#ff5d5d', fx: 'frenzy', shake: 5, hitstop: 0.03
    },
    bloodlust: {
      name: '피의 갈증', icon: '🩸', desc: '10초 동안 공격력 20% 증가, 피해의 25%를 흡수한다.',
      cd: 19, type: 'buff', buff: { atk: 1.2, lifesteal: 0.25 }, dur: 10, color: '#e03c56', fx: 'buff', shake: 3
    },
    rampage: {
      name: '폭주 돌진', icon: '🐂', desc: '거리를 무시하고 들이받아 길 위의 모든 적을 짓밟는다.',
      cd: 9.5, type: 'dash', pow: 3.4, dist: 400, radius: 56, color: '#ff7a3d', fx: 'dash', shake: 10, hitstop: 0.07
    },
    roar: {
      name: '분노의 포효', icon: '📢', desc: '충격파로 주변을 날리고 8초간 공격력이 오른다.',
      cd: 15, type: 'nova', pow: 2.2, radius: 200, buff: { atk: 1.25 }, dur: 8, color: '#ff9b3d', fx: 'roar', shake: 12, hitstop: 0.06
    },

    /* ── 성기사 ── */
    holy_slash: {
      name: '성광 참격', icon: '⚔️', desc: '빛의 궤적으로 전방을 넓게 베어낸다.',
      cd: 5.5, type: 'arc', pow: 3.2, range: 150, arc: 2.5, color: '#ffe9a3', fx: 'holy', shake: 8, hitstop: 0.055
    },
    judgement: {
      name: '심판의 빛', icon: '🌤️', desc: '전방에 거대한 빛기둥을 내리쳐 관통한다.',
      cd: 9, type: 'beam', pow: 3.8, range: 460, width: 96, color: '#fff0b8', fx: 'judgement', shake: 10, hitstop: 0.07
    },
    sanctuary: {
      name: '방패 성역', icon: '🕊️', desc: '6초간 성역을 펼쳐 체력을 회복하고 받는 피해를 줄인다.',
      cd: 20, type: 'field', pow: 0.9, radius: 170, dur: 6, heal: 0.18, buff: { def: 2.0 }, color: '#b8f0ff', fx: 'sanctuary', shake: 4
    },
    divine_wrath: {
      name: '신성한 분노', icon: '🌟', desc: '폭발하는 성광으로 주변을 정화한다.',
      cd: 13, type: 'nova', pow: 3.5, radius: 235, color: '#ffe9a3', fx: 'divine', shake: 12, hitstop: 0.08
    },

    /* ── 마도사 ── */
    fireball: {
      name: '화염구', icon: '🔥', desc: '불덩이를 발사해 폭발시킨다.',
      cd: 3.0, type: 'projectile', pow: 3.0, count: 1, speed: 560, radius: 92, color: '#ff7a2d', fx: 'fireball', shake: 5, hitstop: 0.03
    },
    frostwave: {
      name: '빙결 파동', icon: '❄️', desc: '전방 부채꼴로 냉기를 뿜어 적을 얼린다.',
      cd: 6.5, type: 'arc', pow: 2.4, range: 270, arc: 1.15, slow: 0.45, slowDur: 3.5, color: '#8fe8ff', fx: 'frost', shake: 7, hitstop: 0.05
    },
    timestop: {
      name: '시간 정지', icon: '⏳', desc: '4초간 주변 시간을 늦추고 지속 피해를 준다.',
      cd: 17, type: 'field', pow: 1.1, radius: 260, dur: 4, slow: 0.25, color: '#b9a3ff', fx: 'time', shake: 5
    },
    meteor: {
      name: '유성 낙하', icon: '☄️', desc: '하늘에서 유성 네 개를 소환한다.',
      cd: 11, type: 'meteor', count: 4, radius: 96, pow: 2.9, color: '#ff8a4a', fx: 'meteor', shake: 10, hitstop: 0.06
    },

    /* ── 그림자 암살자 ── */
    shadow_stab: {
      name: '그림자 찌르기', icon: '🗡️', desc: '가장 가까운 적의 등 뒤로 순간이동해 찌른다.',
      cd: 4.8, type: 'blink', pow: 4.2, range: 340, color: '#b48cff', fx: 'shadow', shake: 8, hitstop: 0.07
    },
    shadow_flurry: {
      name: '연속 암살', icon: '🌑', desc: '그림자 분신과 함께 여덟 번 난도질한다.',
      cd: 8.5, type: 'multi', pow: 0.8, hits: 8, range: 112, arc: 2.6, dur: 0.9, color: '#9b6bff', fx: 'flurry', shake: 5, hitstop: 0.03
    },
    smoke: {
      name: '연막', icon: '💨', desc: '6초간 회피율 40%, 이동속도 30% 증가. 주변 적을 둔화.',
      cd: 15, type: 'buff', buff: { dodge: 0.4, spd: 1.3 }, dur: 6, slowBurst: 200, color: '#8b7fd6', fx: 'smoke', shake: 4
    },
    venom: {
      name: '맹독 단검', icon: '🐍', desc: '독 단검 세 자루를 던져 지속 피해를 입힌다.',
      cd: 7.5, type: 'projectile', pow: 1.7, count: 3, spread: 0.34, speed: 480, radius: 60, poison: 0.5, color: '#7dff9b', fx: 'venom', shake: 5, hitstop: 0.03
    },

    /* ── 3차 전직 ── */
    rune_smash: {
      name: '룬 폭발 강타', icon: '🔮', desc: '룬이 새겨진 몽둥이로 지면을 갈라 폭발시킨다.',
      cd: 6.0, type: 'meteor', count: 1, radius: 168, pow: 4.6, dist: 110, color: '#7fd3ff', fx: 'forge', shake: 13, hitstop: 0.08
    },
    rune_storm: {
      name: '룬 파편 폭풍', icon: '💠', desc: '룬 파편이 사방으로 튀며 네 번 폭발한다.',
      cd: 8.0, type: 'nova', pow: 2.5, radius: 195, hits: 4, color: '#8fe8ff', fx: 'spark', shake: 8, hitstop: 0.05
    },
    rune_guard: {
      name: '룬의 가호', icon: '🛡️', desc: '12초간 공격력 50%, 방어력 80% 증가.',
      cd: 19, type: 'buff', buff: { atk: 1.5, def: 1.8 }, dur: 12, color: '#a9e9ff', fx: 'buff', shake: 3
    },
    rune_anvil: {
      name: '거대 모루', icon: '⚒️', desc: '거대한 룬 모루 다섯 개를 떨어뜨린다.',
      cd: 10.5, type: 'meteor', count: 5, radius: 100, pow: 3.2, color: '#d9f4ff', fx: 'anvil', shake: 11, hitstop: 0.06
    },
    warlord_frenzy: {
      name: '광폭 난타', icon: '⚡', desc: '열 번의 폭풍 같은 연타를 퍼붓는다.',
      cd: 7.0, type: 'multi', pow: 1.05, hits: 10, range: 126, arc: 2.6, dur: 1.1, color: '#ff4a4a', fx: 'frenzy', shake: 6, hitstop: 0.03
    },
    warlord_blood: {
      name: '피의 광란', icon: '🩸', desc: '12초간 공격력 35% 증가, 피해의 35% 흡수.',
      cd: 18, type: 'buff', buff: { atk: 1.35, lifesteal: 0.35 }, dur: 12, color: '#ff3d5e', fx: 'buff', shake: 4
    },
    warlord_charge: {
      name: '파괴 돌진', icon: '🐂', desc: '전장을 가로질러 모든 것을 부순다.',
      cd: 9, type: 'dash', pow: 4.4, dist: 520, radius: 64, color: '#ff6a2d', fx: 'dash', shake: 12, hitstop: 0.08
    },
    warlord_roar: {
      name: '전장의 포효', icon: '📢', desc: '거대한 충격파와 함께 10초간 공격력이 폭증한다.',
      cd: 14, type: 'nova', pow: 2.8, radius: 245, buff: { atk: 1.45 }, dur: 10, color: '#ffa03d', fx: 'roar', shake: 14, hitstop: 0.07
    },
    inquis_slash: {
      name: '심판의 참격', icon: '⚔️', desc: '거대한 빛의 십자가로 전방을 갈라낸다.',
      cd: 5.0, type: 'arc', pow: 4.0, range: 170, arc: 2.7, color: '#fff2bd', fx: 'holy', shake: 10, hitstop: 0.06
    },
    inquis_beam: {
      name: '천벌의 빛', icon: '🌤️', desc: '하늘에서 심판의 광선이 쏟아진다.',
      cd: 8.5, type: 'beam', pow: 4.6, range: 540, width: 116, color: '#fff6cf', fx: 'judgement', shake: 12, hitstop: 0.08
    },
    inquis_sanctuary: {
      name: '성역', icon: '🕊️', desc: '8초간 성역에서 회복하며 피해를 크게 줄인다.',
      cd: 20, type: 'field', pow: 1.2, radius: 200, dur: 8, heal: 0.22, buff: { def: 2.6 }, color: '#c6f4ff', fx: 'sanctuary', shake: 4
    },
    inquis_wrath: {
      name: '신의 분노', icon: '🌟', desc: '천상의 빛기둥이 사방으로 터진다.',
      cd: 12, type: 'nova', pow: 4.2, radius: 265, color: '#ffe9a3', fx: 'divine', shake: 14, hitstop: 0.09
    },
    arch_fireball: {
      name: '대화염구', icon: '🔥', desc: '거대한 화염구를 발사해 크게 폭발시킨다.',
      cd: 2.8, type: 'projectile', pow: 4.0, count: 1, speed: 620, radius: 130, color: '#ff6a1f', fx: 'fireball', shake: 7, hitstop: 0.04
    },
    arch_frost: {
      name: '절대 영도', icon: '❄️', desc: '전방을 얼려붙이고 큰 피해를 준다.',
      cd: 6.0, type: 'arc', pow: 3.2, range: 300, arc: 1.25, slow: 0.2, slowDur: 4.5, color: '#a4f0ff', fx: 'frost', shake: 8, hitstop: 0.06
    },
    arch_time: {
      name: '시간 왜곡', icon: '⏳', desc: '6초간 시간을 왜곡해 지속 피해를 준다.',
      cd: 16, type: 'field', pow: 1.6, radius: 300, dur: 6, slow: 0.18, color: '#c3aaff', fx: 'time', shake: 6
    },
    arch_meteor: {
      name: '유성우', icon: '☄️', desc: '여섯 개의 유성이 쏟아진다.',
      cd: 10, type: 'meteor', count: 6, radius: 102, pow: 3.4, color: '#ff8a4a', fx: 'meteor', shake: 12, hitstop: 0.07
    },
    shadow_strike: {
      name: '암흑 찌르기', icon: '🗡️', desc: '그림자 속에서 나타나 급소를 찌른다.',
      cd: 4.2, type: 'blink', pow: 5.4, range: 380, color: '#a87bff', fx: 'shadow', shake: 10, hitstop: 0.08
    },
    shadow_flurry2: {
      name: '그림자 난무', icon: '🌑', desc: '그림자 분신이 열두 번 난도질한다.',
      cd: 7.8, type: 'multi', pow: 0.92, hits: 12, range: 120, arc: 2.8, dur: 1.0, color: '#8c5cff', fx: 'flurry', shake: 6, hitstop: 0.03
    },
    shadow_mist: {
      name: '자욱한 연무', icon: '💨', desc: '8초간 회피율 50%, 이동속도 40% 증가.',
      cd: 14, type: 'buff', buff: { dodge: 0.5, spd: 1.4 }, dur: 8, slowBurst: 230, color: '#7a6bd0', fx: 'smoke', shake: 5
    },
    shadow_venom: {
      name: '맹독 폭풍', icon: '🐍', desc: '독 단검 다섯 자루를 흩뿌린다.',
      cd: 7.0, type: 'projectile', pow: 2.1, count: 5, spread: 0.5, speed: 520, radius: 66, poison: 0.6, color: '#6bff8f', fx: 'venom', shake: 6, hitstop: 0.03
    },

    /* ── 히든 직업 고유기 ── */
    endless_roar: {
      name: '무한의 포효', icon: '🪵', desc: '끝없이 자란 몽둥이가 대지를 갈라 거대한 충격파를 만든다.',
      cd: 17, type: 'nova', pow: 5.2, radius: 320, color: '#ffb347', fx: 'roar', shake: 18, hitstop: 0.1
    },
    time_rift: {
      name: '시간 균열', icon: '🌌', desc: '시간의 균열을 열어 적을 멈추고 갈아낸다.',
      cd: 19, type: 'field', pow: 2.2, radius: 300, dur: 4.5, slow: 0.05, color: '#9fd8ff', fx: 'time', shake: 9
    },
    annihilate: {
      name: '절멸', icon: '💀', desc: '파괴의 본능을 폭발시켜 전장을 지운다.',
      cd: 21, type: 'meteor', count: 5, radius: 150, pow: 6.0, color: '#ff4d6d', fx: 'anvil', shake: 16, hitstop: 0.1
    },
    aegis: {
      name: '무결의 방패', icon: '🛡️', desc: '10초간 피해를 거의 무시하고 체력을 회복한다.',
      cd: 23, type: 'buff', buff: { def: 3.4, atk: 1.15 }, dur: 10, heal: 0.3, color: '#ffe9a3', fx: 'sanctuary', shake: 5
    },
    blitz: {
      name: '질풍연격', icon: '🌪️', desc: '열네 번의 초고속 연격을 퍼붓는다.',
      cd: 14, type: 'multi', pow: 1.0, hits: 14, range: 130, arc: 3.0, dur: 0.9, color: '#8ff0ff', fx: 'flurry', shake: 7, hitstop: 0.03
    },
    nature_wrath: {
      name: '자연의 분노', icon: '🌳', desc: '세계수의 뿌리가 솟아 적을 꿰뚫고 체력을 회복한다.',
      cd: 19, type: 'field', pow: 2.4, radius: 290, dur: 5, heal: 0.12, color: '#7dff9b', fx: 'sanctuary', shake: 11
    },
    slime_rain: {
      name: '슬라임 소나기', icon: '🟢', desc: '하늘에서 거대 슬라임이 쏟아진다.',
      cd: 15, type: 'meteor', count: 7, radius: 86, pow: 2.6, color: '#7dff9b', fx: 'meteor', shake: 10, hitstop: 0.05
    },
    fist_of_end: {
      name: '천지파열권', icon: '👊', desc: '부서진 몽둥이 대신, 주먹으로 하늘을 가른다.',
      cd: 24, type: 'arc', pow: 9.5, range: 230, arc: 2.6, color: '#ff6bd6', fx: 'fist', shake: 22, hitstop: 0.13, knock: 400
    }
  });

  /* 3차 전직 스킬 자동 생성 (2차 스킬 강화판) */
  function tier3(baseId, newId, name) {
    var b = SK[baseId];
    var s = C.U.clone(b);
    s.name = name;
    s.pow = Math.round(b.pow * 1.35 * 10) / 10;
    s.radius = b.radius ? Math.round(b.radius * 1.15) : b.radius;
    s.range = b.range ? Math.round(b.range * 1.12) : b.range;
    s.cd = Math.round(b.cd * 0.92 * 10) / 10;
    SK[newId] = s;
    return newId;
  }
  tier3('forge_slam', 't3_forge', '용광로 대폭발');
  tier3('spark_burst', 't3_spark', '쇳가루 폭풍');
  tier3('anvil_drop', 't3_anvil', '천근 모루');
  tier3('frenzy', 't3_frenzy', '광란의 폭풍');
  tier3('rampage', 't3_rampage', '전장의 폭주');
  tier3('holy_slash', 't3_holy', '성광 대참격');
  tier3('judgement', 't3_judge', '최후의 심판');
  tier3('fireball', 't3_fire', '지옥불');
  tier3('meteor', 't3_meteor', '멸망의 유성');
  tier3('shadow_stab', 't3_stab', '그림자 처형');
  tier3('venom', 't3_venom', '역병의 칼날');

  /* ══════════════════════ 직업 ══════════════════════ */
  D.JOBS = {
    apprentice: {
      id: 'apprentice', name: '견습 몽둥이꾼', tier: 1, icon: '🪵', color: '#c98a4b',
      desc: '훈련용 몽둥이 하나를 쥐어준 마을의 견습. 모든 강함은 여기서 시작된다.',
      skills: ['smash', 'whirl', 'charge', 'rally'], bonus: { atk: 1.0, hp: 1.0, spd: 1.0 }
    },
    blacksmith: {
      id: 'blacksmith', name: '대장장이', tier: 2, from: 'apprentice', reqLevel: 10, icon: '🔨', color: '#ffa04d',
      desc: '몽둥이를 두드려 벼리는 자. 강화의 진정한 주인.',
      skills: ['forge_slam', 'spark_burst', 'temper', 'anvil_drop'], bonus: { atk: 1.1, hp: 1.05, spd: 1.0, enhanceDiscount: 0.2 }
    },
    berserker: {
      id: 'berserker', name: '광전사', tier: 2, from: 'apprentice', reqLevel: 10, icon: '🩸', color: '#ff5d5d',
      desc: '이성을 버리고 몽둥이에 모든 것을 맡긴 자.',
      skills: ['frenzy', 'bloodlust', 'rampage', 'roar'], bonus: { atk: 1.25, hp: 0.95, spd: 1.05 }
    },
    paladin: {
      id: 'paladin', name: '성기사', tier: 2, from: 'apprentice', reqLevel: 10, icon: '🛡️', color: '#ffe08a',
      desc: '몽둥이에 신성을 담아 세계를 지키는 자.',
      skills: ['holy_slash', 'judgement', 'sanctuary', 'divine_wrath'], bonus: { atk: 1.05, hp: 1.15, spd: 1.0, def: 1.3 }
    },
    mage: {
      id: 'mage', name: '마도사', tier: 2, from: 'apprentice', reqLevel: 10, icon: '🔮', color: '#a77bff',
      desc: '훈련용 몽둥이를 마법 지팡이로 쓰는 기행의 마법사.',
      skills: ['fireball', 'frostwave', 'timestop', 'meteor'], bonus: { atk: 1.2, hp: 0.95, spd: 1.0, cd: 0.9 }
    },
    assassin: {
      id: 'assassin', name: '그림자 암살자', tier: 2, from: 'apprentice', reqLevel: 10, icon: '🗡️', color: '#b48cff',
      desc: '몽둥이조차 그림자처럼 휘두르는 자.',
      skills: ['shadow_stab', 'shadow_flurry', 'smoke', 'venom'], bonus: { atk: 1.15, hp: 0.92, spd: 1.15, crit: 0.12 }
    },
    runesmith: {
      id: 'runesmith', name: '룬 대장장이', tier: 3, from: 'blacksmith', reqLevel: 40, icon: '🔮', color: '#7fd3ff',
      desc: '룬을 새겨 몽둥이 자체를 신기(神器)로 만든 대장장이.',
      skills: ['rune_smash', 'rune_storm', 'rune_guard', 'rune_anvil'], bonus: { atk: 1.3, hp: 1.15, spd: 1.0, enhanceDiscount: 0.3 }
    },
    warlord: {
      id: 'warlord', name: '광폭군', tier: 3, from: 'berserker', reqLevel: 40, icon: '🔥', color: '#ff4a4a',
      desc: '전장을 피로 물들인 몽둥이의 폭군.',
      skills: ['warlord_frenzy', 'warlord_blood', 'warlord_charge', 'warlord_roar'], bonus: { atk: 1.5, hp: 1.05, spd: 1.08 }
    },
    inquisitor: {
      id: 'inquisitor', name: '심판관', tier: 3, from: 'paladin', reqLevel: 40, icon: '🌟', color: '#fff0b8',
      desc: '신의 이름으로 불의를 심판하는 빛의 몽둥이.',
      skills: ['inquis_slash', 'inquis_beam', 'inquis_sanctuary', 'inquis_wrath'], bonus: { atk: 1.35, hp: 1.3, spd: 1.0, def: 1.6 }
    },
    archmage: {
      id: 'archmage', name: '대현자', tier: 3, from: 'mage', reqLevel: 40, icon: '🌌', color: '#c3aaff',
      desc: '시간과 공간을 몽둥이로 두드리는 대현자.',
      skills: ['arch_fireball', 'arch_frost', 'arch_time', 'arch_meteor'], bonus: { atk: 1.45, hp: 1.05, spd: 1.0, cd: 0.82 }
    },
    shadowlord: {
      id: 'shadowlord', name: '그림자 군주', tier: 3, from: 'assassin', reqLevel: 40, icon: '🌑', color: '#8c5cff',
      desc: '그림자 그 자체가 된 몽둥이의 군주.',
      skills: ['shadow_strike', 'shadow_flurry2', 'shadow_mist', 'shadow_venom'], bonus: { atk: 1.4, hp: 1.0, spd: 1.22, crit: 0.2 }
    }
  };

  D.JOB_TREE = {
    apprentice: ['blacksmith', 'berserker', 'paladin', 'mage', 'assassin'],
    blacksmith: ['runesmith'],
    berserker: ['warlord'],
    paladin: ['inquisitor'],
    mage: ['archmage'],
    assassin: ['shadowlord']
  };

  /* ══════════════════════ 히든 직업 ══════════════════════ */
  D.HIDDEN_JOBS = [
    {
      id: 'endless', name: '무한의 몽둥이꾼', icon: '🪵', color: '#ffb347',
      desc: '몽둥이의 무게를 견뎌낸 자만이 도달하는 경지. 공격력 +25%.',
      skill: 'endless_roar', passive: { atk: 0.25 },
      cond: { type: 'club', value: 30 }, hint: '훈련용 몽둥이를 +30강까지 단련하라.'
    },
    {
      id: 'chrono', name: '크로노 브레이커', icon: '🌌', color: '#9fd8ff',
      desc: '시간의 벽을 깬 자. 공격력 +40%, 강화 성공률 +8%.',
      skill: 'time_rift', passive: { atk: 0.4, enhance: 0.08, exp: 0.2 },
      cond: { type: 'club', value: 99 }, hint: '훈련용 몽둥이를 +99강까지 도달시켜라.'
    },
    {
      id: 'destroyer', name: '파괴의 화신', icon: '💀', color: '#ff4d6d',
      desc: '부서짐을 두려워하지 않는 자. 공격력 +90%, 치명타 +10%, 방어 -20%.',
      skill: 'annihilate', passive: { atk: 0.9, crit: 0.1, def: -0.2 },
      cond: { type: 'destroy', value: 10 }, hint: '몽둥이를 10번 파괴하라. (파괴 의식 포함)'
    },
    {
      id: 'flawless', name: '무결의 기사', icon: '🛡️', color: '#ffe9a3',
      desc: '단 한 번도 상처받지 않은 자. 방어 +60%, 회피 +15%, 체력 +20%.',
      skill: 'aegis', passive: { def: 0.6, dodge: 0.15, hp: 0.2 },
      cond: { type: 'noHitBoss', value: 1 }, hint: '보스 던전을 피격 없이 클리어하라.'
    },
    {
      id: 'blitz', name: '시간의 추격자', icon: '🌪️', color: '#8ff0ff',
      desc: '시간보다 빠른 자. 이동속도 +35%, 공격속도 +25%, 치명타 +10%.',
      skill: 'blitz', passive: { spd: 0.35, atkSpeed: 0.25, crit: 0.1 },
      cond: { type: 'speedBoss', value: 1 }, hint: '보스 던전을 30초 이내에 클리어하라.'
    },
    {
      id: 'dryad', name: '세계수의 수호자', icon: '🌳', color: '#7dff9b',
      desc: '세계수의 씨앗을 품은 자. 초당 체력 2% 회복, 체력 +30%.',
      skill: 'nature_wrath', passive: { regen: 0.02, hp: 0.3 },
      cond: { type: 'item', id: 'seed_world', value: 1 }, hint: '망각의 숲에서 세계수의 씨앗을 찾아라.'
    },
    {
      id: 'slimeking', name: '슬라임 대왕', icon: '🟢', color: '#7dff9b',
      desc: '슬라임을 너무 많이 잡은 자. 골드 획득 +50%, 체력 +20%.',
      skill: 'slime_rain', passive: { gold: 0.5, hp: 0.2 },
      cond: { type: 'kills', id: 'slime', value: 300 }, hint: '슬라임을 300마리 처치하라.'
    },
    /* ── 극비 ── 조건·이름은 해금 전까지 절대 노출 금지 */
    {
      id: 'secret', name: '종말의 주먹', icon: '👊', color: '#ff6bd6',
      desc: '몽둥이도, 강화도, 신도 없이 맨손으로 종말을 이겨낸 자. 공격력 +75%, 이동속도 +20%.',
      skill: 'fist_of_end', passive: { atk: 0.75, spd: 0.2 },
      cond: { type: 'brokenBoss', value: 1 }, secret: true, hint: ''
    }
  ];

  /* ══════════════════════ 아이템 ══════════════════════ */
  D.ITEMS = {
    potion_hp: { name: '회복 물약', icon: '🧪', type: 'consumable', desc: '최대 체력의 35%를 회복한다.', color: '#ff8a95', price: 60 },
    potion_big: { name: '대회복 물약', icon: '⚗️', type: 'consumable', desc: '최대 체력의 100%를 회복한다.', color: '#ff5d6c', price: 220 },
    scroll_protect: { name: '보호의 주문서', icon: '📜', type: 'consumable', desc: '강화 실패로 몽둥이가 파괴될 때, 한 번 대신 막아준다.', color: '#ffe08a', price: 0, rare: true },
    scroll_restore: { name: '복원의 주문서', icon: '🧾', type: 'consumable', desc: '파괴된 몽둥이를 파괴 직전의 강화 단계로 되돌린다.', color: '#b8f0ff', price: 0, rare: true },
    scroll_luck: { name: '축복의 주문서', icon: '✨', type: 'consumable', desc: '다음 강화 1회의 성공률을 +12% 높인다.', color: '#c3aaff', price: 400 },
    seed_world: { name: '세계수의 씨앗', icon: '🌱', type: 'special', desc: '푸른빛이 감도는 신비한 씨앗. 무언가의 증표다.', color: '#7dff9b', price: 0, rare: true },
    mat_slime: { name: '슬라임 젤리', icon: '🟩', type: 'material', desc: '장비 강화에 쓰이는 끈적한 젤리.', color: '#7dff9b' },
    mat_goblin: { name: '고블린 광석', icon: '🟫', type: 'material', desc: '폐광에서 캔 거친 광석.', color: '#d3a86b' },
    mat_forest: { name: '고목 정수', icon: '🟪', type: 'material', desc: '망각의 숲이 응축한 수액.', color: '#b48cff' },
    mat_lava: { name: '용암 핵', icon: '🟥', type: 'material', desc: '화산 심층의 뜨거운 핵.', color: '#ff7a3d' },
    mat_rift: { name: '균열 파편', icon: '🔷', type: 'material', desc: '시간의 균열에서 떨어져 나온 조각.', color: '#8fe8ff' }
  };

  D.GEAR = {
    club: { name: '훈련용 몽둥이', icon: '🪵', max: 99 },
    armor: { name: '가죽 갑옷', icon: '🥼', stat: 'def', per: 0.03, max: 15, desc: '방어력 +3% / 강화당' },
    gloves: { name: '가죽 장갑', icon: '🧤', stat: 'atk', per: 0.02, max: 15, desc: '공격력 +2% / 강화당' },
    boots: { name: '가죽 장화', icon: '👢', stat: 'spd', per: 0.012, max: 15, desc: '이동속도 +1.2% / 강화당' }
  };

  /* ══════════════════════ 몬스터 ══════════════════════ */
  D.MONSTERS = {
    slime: { name: '슬라임', shape: 'slime', color: '#5ee08a', hp: 34, atk: 5, spd: 52, size: 20, exp: 11, gold: 7, drops: [{ id: 'mat_slime', c: 0.5, n: 1 }] },
    slime_blue: { name: '푸른 슬라임', shape: 'slime', color: '#5cc8ff', hp: 58, atk: 7, spd: 46, size: 24, exp: 16, gold: 10, drops: [{ id: 'mat_slime', c: 0.6, n: 1 }, { id: 'potion_hp', c: 0.06 }] },
    spike_slime: { name: '가시 슬라임', shape: 'slime', color: '#b48cff', hp: 96, atk: 11, spd: 62, size: 26, exp: 26, gold: 15, drops: [{ id: 'mat_slime', c: 0.7, n: 2 }] },
    goblin: { name: '고블린', shape: 'goblin', color: '#7ccf5a', hp: 170, atk: 14, spd: 88, size: 21, exp: 36, gold: 18, drops: [{ id: 'mat_goblin', c: 0.45, n: 1 }, { id: 'potion_hp', c: 0.09 }] },
    goblin_archer: { name: '고블린 궁수', shape: 'archer', color: '#a6d96a', hp: 130, atk: 17, spd: 72, size: 21, exp: 34, gold: 20, ranged: { speed: 260, cd: 2.2, range: 360 }, drops: [{ id: 'mat_goblin', c: 0.4, n: 1 }] },
    goblin_brute: { name: '고블린 투사', shape: 'brute', color: '#5f9e42', hp: 330, atk: 25, spd: 56, size: 28, exp: 64, gold: 34, drops: [{ id: 'mat_goblin', c: 0.8, n: 2 }, { id: 'scroll_protect', c: 0.02 }] },
    wolf: { name: '그림 늑대', shape: 'wolf', color: '#8d9ac7', hp: 680, atk: 36, spd: 122, size: 24, exp: 100, gold: 48, drops: [{ id: 'mat_forest', c: 0.4, n: 1 }] },
    wraith: { name: '망각의 망령', shape: 'wraith', color: '#a77bff', hp: 540, atk: 44, spd: 80, size: 24, exp: 118, gold: 55, ranged: { speed: 240, cd: 2.6, range: 330 }, drops: [{ id: 'mat_forest', c: 0.5, n: 1 }, { id: 'potion_hp', c: 0.14 }] },
    treant: { name: '고대 나무정령', shape: 'treant', color: '#67c98a', hp: 1500, atk: 58, spd: 42, size: 34, exp: 190, gold: 88, drops: [{ id: 'mat_forest', c: 1, n: 2 }, { id: 'seed_world', c: 0.004 }] },
    imp: { name: '화염 임프', shape: 'imp', color: '#ff8a3d', hp: 3400, atk: 92, spd: 98, size: 22, exp: 320, gold: 140, ranged: { speed: 300, cd: 2.0, range: 320 }, drops: [{ id: 'mat_lava', c: 0.45, n: 1 }] },
    lava_golem: { name: '용암 골렘', shape: 'golem', color: '#ff5a2d', hp: 6400, atk: 125, spd: 40, size: 34, exp: 450, gold: 200, drops: [{ id: 'mat_lava', c: 0.9, n: 2 }, { id: 'scroll_protect', c: 0.03 }] },
    magma_hound: { name: '마그마 하운드', shape: 'hound', color: '#ffb03d', hp: 4400, atk: 110, spd: 134, size: 24, exp: 400, gold: 180, drops: [{ id: 'mat_lava', c: 0.55, n: 1 }] },
    riftling: { name: '균열 아귀', shape: 'rift', color: '#8fe8ff', hp: 12600, atk: 215, spd: 102, size: 26, exp: 720, gold: 330, drops: [{ id: 'mat_rift', c: 0.5, n: 1 }] },
    void_knight: { name: '공허 기사', shape: 'knight', color: '#9b8cff', hp: 21000, atk: 265, spd: 76, size: 30, exp: 980, gold: 430, drops: [{ id: 'mat_rift', c: 0.85, n: 2 }, { id: 'scroll_restore', c: 0.015 }] },
    chrono_wisp: { name: '크로노 위습', shape: 'wisp', color: '#c3aaff', hp: 14800, atk: 245, spd: 88, size: 22, exp: 880, gold: 390, ranged: { speed: 330, cd: 2.4, range: 380 }, drops: [{ id: 'mat_rift', c: 0.6, n: 1 }, { id: 'scroll_luck', c: 0.02 }] }
  };

  /* ══════════════════════ 사냥터 ══════════════════════ */
  D.ZONES = [
    {
      id: 'slime', name: '슬라임 초원', emoji: '🟢', reqLevel: 1,
      desc: '초보 몽둥이꾼이 첫 몽둥이를 휘두르는 푸른 들판.',
      monsters: ['slime', 'slime', 'slime_blue'], spawn: 9,
      theme: { sky: ['#0b1f26', '#123b43', '#1b5a52'], ground: '#24503c', ground2: '#1a3f2f', accent: '#6ee7a8', deco: 'grass', fog: 'rgba(80,200,150,0.10)' },
      quest: { name: '슬라임 퇴치', milestones: [30, 120, 400], gold: [300, 1200, 5000], stone: [8, 30, 120], exp: [200, 900, 4000] }
    },
    {
      id: 'mine', name: '고블린 폐광', emoji: '⛏️', reqLevel: 10,
      desc: '버려진 광산에 고블린들이 다시 모여들었다.',
      monsters: ['goblin', 'goblin_archer', 'goblin_brute'], spawn: 10,
      theme: { sky: ['#1a1008', '#2b1a0c', '#3d2611'], ground: '#3a2a1a', ground2: '#2a1d11', accent: '#ffb35c', deco: 'rock', fog: 'rgba(255,150,70,0.08)' },
      quest: { name: '폐광 정리', milestones: [40, 150, 500], gold: [1200, 5000, 20000], stone: [25, 90, 350], exp: [900, 4000, 16000] }
    },
    {
      id: 'forest', name: '망각의 숲', emoji: '🌲', reqLevel: 25,
      desc: '들어간 자의 기억을 먹는 안개 낀 숲.',
      monsters: ['wolf', 'wraith', 'treant'], spawn: 10,
      theme: { sky: ['#07160f', '#0e2a1c', '#143a28'], ground: '#1c3327', ground2: '#13251b', accent: '#8dffc0', deco: 'tree', fog: 'rgba(120,255,180,0.07)' },
      quest: { name: '숲의 안개 걷기', milestones: [50, 180, 600], gold: [4000, 16000, 60000], stone: [70, 250, 900], exp: [4000, 16000, 60000] }
    },
    {
      id: 'volcano', name: '화산 심층', emoji: '🌋', reqLevel: 45,
      desc: '지하에서 끓어오르는 용암이 세상을 태우려 한다.',
      monsters: ['imp', 'lava_golem', 'magma_hound'], spawn: 11,
      theme: { sky: ['#1a0705', '#3a0e06', '#5c1a08'], ground: '#3a1510', ground2: '#2a0e0a', accent: '#ff7a3d', deco: 'lava', fog: 'rgba(255,90,40,0.12)' },
      quest: { name: '용암 진압', milestones: [60, 220, 700], gold: [14000, 55000, 200000], stone: [180, 650, 2200], exp: [14000, 55000, 200000] }
    },
    {
      id: 'rift', name: '크로노 균열', emoji: '🌌', reqLevel: 70,
      desc: '시간이 찢어진 틈. 모든 시대의 것이 뒤섞여 있다.',
      monsters: ['riftling', 'void_knight', 'chrono_wisp'], spawn: 12,
      theme: { sky: ['#0a0618', '#1b0f3a', '#2b1660'], ground: '#1a1233', ground2: '#120c24', accent: '#8fe8ff', deco: 'crystal', fog: 'rgba(140,120,255,0.14)' },
      quest: { name: '균열 봉쇄', milestones: [80, 300, 1000], gold: [50000, 200000, 800000], stone: [600, 2200, 8000], exp: [50000, 200000, 800000] }
    }
  ];

  /* ══════════════════════ 보스 ══════════════════════ */
  D.BOSSES = [
    {
      id: 'slimeking', name: '슬라임 대왕', emoji: '👑', reqLevel: 8, shape: 'slime', color: '#5ee08a',
      hp: 3400, atk: 18, r: 62, exp: 900, gold: 700, stones: 25, scale: 2.4,
      desc: '초원의 모든 슬라임을 이끄는 왕. 왕관은 아마도 젤리.',
      patterns: [
        { name: '왕의 내리찍기', type: 'circle', radius: 130, windup: 0.95, active: 0.2, dmg: 26, cd: 3.4, color: '#5ee08a' },
        { name: '젤리 탄막', type: 'projectiles', count: 12, speed: 230, prad: 10, windup: 0.7, dmg: 16, cd: 4.8, color: '#5ee08a' },
        { name: '슬라임 소환', type: 'summon', mon: 'slime', count: 3, windup: 0.8, cd: 11 },
        { name: '분노의 구르기', type: 'line', length: 620, width: 120, windup: 0.85, active: 0.35, dmg: 34, cd: 6.0, color: '#7dff9b', phase: 2 }
      ],
      drops: [{ id: 'scroll_protect', c: 1 }, { id: 'potion_big', c: 1, n: 2 }, { id: 'mat_slime', c: 1, n: 5 }]
    },
    {
      id: 'goblinlord', name: '고블린 대왕', emoji: '🪓', reqLevel: 22, shape: 'goblin', color: '#a6d96a',
      hp: 18000, atk: 34, r: 54, exp: 4200, gold: 3200, stones: 110, scale: 2.2,
      desc: '폐광最深부의 왕좌에 앉은 거대 고블린. 도끼 대신 몽둥이를 들었다.',
      patterns: [
        { name: '돌진 베기', type: 'line', length: 640, width: 110, windup: 0.8, active: 0.3, dmg: 46, cd: 4.2, color: '#ffb35c' },
        { name: '낙석', type: 'meteor', count: 4, radius: 90, windup: 0.9, dmg: 38, cd: 6.0, color: '#d3a86b' },
        { name: '회전 도끼', type: 'nova', radius: 210, windup: 0.8, active: 0.3, dmg: 40, cd: 5.2, color: '#ffb35c' },
        { name: '부하 소환', type: 'summon', mon: 'goblin', count: 2, windup: 0.7, cd: 12 },
        { name: '광폭화', type: 'shield', phase: 2, shieldHp: 0, windup: 0.6, dmg: 0 }
      ],
      drops: [{ id: 'scroll_protect', c: 1, n: 2 }, { id: 'scroll_luck', c: 1 }, { id: 'potion_big', c: 1, n: 3 }, { id: 'mat_goblin', c: 1, n: 8 }]
    },
    {
      id: 'guardian', name: '망각의 수호자', emoji: '🗿', reqLevel: 40, shape: 'guardian', color: '#a77bff',
      hp: 82000, atk: 70, r: 64, exp: 24000, gold: 14000, stones: 420, scale: 2.3,
      desc: '숲의 기억을 지키는 석상. 잊힌 자들의 얼굴이 새겨져 있다.',
      patterns: [
        { name: '심판의 광선', type: 'beam', length: 760, width: 120, windup: 1.15, active: 0.3, dmg: 82, cd: 6.0, color: '#c3aaff' },
        { name: '기억의 파편', type: 'projectiles', count: 16, speed: 250, prad: 11, windup: 0.8, dmg: 46, cd: 5.5, color: '#a77bff' },
        { name: '석화의 장판', type: 'meteor', count: 5, radius: 105, windup: 1.0, dmg: 58, cd: 7.0, color: '#8d7bbd' },
        { name: '수호자의 방패', type: 'shield', phase: 2, shieldHp: 22000, windup: 0.8, dmg: 0 },
        { name: '전면 붕괴', type: 'nova', radius: 300, windup: 1.2, active: 0.35, dmg: 96, cd: 8.0, color: '#c3aaff' }
      ],
      drops: [{ id: 'scroll_restore', c: 1 }, { id: 'scroll_protect', c: 1, n: 2 }, { id: 'scroll_luck', c: 1, n: 2 }, { id: 'mat_forest', c: 1, n: 10 }]
    },
    {
      id: 'chronodragon', name: '크로노 드래곤', emoji: '🐉', reqLevel: 65, shape: 'dragon', color: '#8fe8ff',
      hp: 420000, atk: 130, r: 86, exp: 120000, gold: 80000, stones: 2400, scale: 2.6,
      desc: '시간의 끝에서 모든 시대를 삼킨 용. 눈동자에 멸망한 세계가 비친다.',
      patterns: [
        { name: '시간의 브레스', type: 'cone', length: 660, arc: 0.95, windup: 1.1, active: 0.45, dmg: 150, cd: 6.5, color: '#8fe8ff' },
        { name: '유성 소환', type: 'meteor', count: 7, radius: 100, windup: 1.0, dmg: 110, cd: 7.5, color: '#ff8a4a' },
        { name: '꼬리 휩쓸기', type: 'nova', radius: 280, windup: 0.85, active: 0.3, dmg: 140, cd: 5.0, color: '#c3aaff' },
        { name: '균열 폭발', type: 'projectiles', count: 20, speed: 300, prad: 12, windup: 0.9, dmg: 90, cd: 6.0, color: '#8fe8ff' },
        { name: '시간 정지', type: 'shield', phase: 2, shieldHp: 70000, windup: 0.9, dmg: 0 },
        { name: '종말의 숨결', type: 'beam', length: 900, width: 160, windup: 1.4, active: 0.5, dmg: 220, cd: 10, color: '#ff6bd6', phase: 2 }
      ],
      drops: [{ id: 'scroll_restore', c: 1, n: 2 }, { id: 'scroll_protect', c: 1, n: 3 }, { id: 'scroll_luck', c: 1, n: 3 }, { id: 'mat_rift', c: 1, n: 20 }]
    }
  ];

  /* ══════════════════════ 강화 ══════════════════════ */
  D.ENHANCE = {
    max: 99,
    transcendMax: 5,
    /* 레벨별 기본 성공률 (%) */
    rates: [
      { from: 0, to: 10, success: 100, great: 12, destroy: 0 },
      { from: 10, to: 20, success: 88, great: 10, destroy: 0 },
      { from: 20, to: 30, success: 70, great: 8, destroy: 0 },
      { from: 30, to: 40, success: 54, great: 7, destroy: 0 },
      { from: 40, to: 50, success: 42, great: 6, destroy: 3 },
      { from: 50, to: 60, success: 32, great: 5, destroy: 5 },
      { from: 60, to: 70, success: 24, great: 4, destroy: 7 },
      { from: 70, to: 80, success: 17, great: 3, destroy: 9 },
      { from: 80, to: 90, success: 11, great: 2.5, destroy: 12 },
      { from: 90, to: 99, success: 6.5, great: 1.5, destroy: 16 }
    ],
    /* 강화 비용 */
    cost: function (lv) {
      return {
        gold: Math.floor(45 * Math.pow(lv + 1, 1.45)),
        stone: Math.max(1, Math.floor(1 + lv / 4))
      };
    },
    transcend: function (t) {
      return { gold: 120000 * Math.pow(2.2, t), stone: 900 * Math.pow(1.9, t) };
    }
  };

  /* 아이템 드롭 공통: 강화석 */
  D.STONE_DROP = { base: 1, perZone: 0.35 };

  /* ══════════════════════ 레벨 ══════════════════════ */
  D.MAX_LEVEL = 100;
  D.expNeed = function (lv) {
    if (lv >= D.MAX_LEVEL) return Infinity;
    return Math.floor(26 * Math.pow(lv, 1.72) + 18 * lv + 40);
  };

  /* 튜토리얼 */
  D.TUTORIAL = [
    { id: 'move', title: '몽둥이꾼의 첫걸음', desc: 'WASD / 방향키 또는 왼쪽 조이스틱으로 움직여 보세요.', reward: { gold: 150 }, count: 1 },
    { id: 'attack', title: '몽둥이를 휘둘러라', desc: 'Space 또는 공격 버튼으로 허수아비를 3번 공격하세요.', reward: { stone: 6 }, count: 3 },
    { id: 'skill', title: '기술의 각성', desc: '1번 키 또는 스킬 버튼으로 스킬을 사용해 보세요.', reward: { item: 'potion_hp', n: 3 }, count: 1 },
    { id: 'back', title: '마을로 돌아가기', desc: '수련을 마치고 마을로 돌아가 대장간을 찾으세요.', reward: { gold: 100 }, count: 1 },
    { id: 'forge', title: '강화의 시작', desc: '대장간에서 훈련용 몽둥이를 1회 강화하세요.', reward: { gold: 250, stone: 8 }, count: 1 },
    { id: 'hunt', title: '사냥터로', desc: '슬라임 초원에 입장해 몬스터를 처치하세요.', reward: { item: 'potion_hp', n: 3 }, count: 1 },
    { id: 'codex', title: '기록의 힘', desc: '직업 도감을 열어 히든 직업의 조건을 확인하세요.', reward: { gold: 400, stone: 10 }, count: 1 }
  ];

  /* ══════════════════════ v2.2 신규 직업 계열 (궁수 · 창술사 · 정령술사) ══════════════════════
     - 기존 직업·히든 직업(극비 secret 포함) 수치는 그대로, 새 계열만 추가
     - 2차: Lv.10 (견습 몽둥이꾼에서) · 3차: Lv.40 */
  var SK2 = {
    /* ── 궁수 ── */
    arrow_volley: { name: '연사', icon: '🏹', desc: '화살 다섯 발을 부채꼴로 날린다.', cd: 5.0, type: 'projectile', pow: 1.45, count: 5, spread: 0.18, speed: 640, radius: 0, color: '#d8b078', fx: 'venom', shake: 3, hitstop: 0.02 },
    piercing_arrow: { name: '관통 사격', icon: '🎯', desc: '시위를 끝까지 당겨 일직선의 적을 모두 꿰뚫는다.', cd: 7.0, type: 'beam', pow: 3.2, range: 560, width: 58, color: '#ffe0a3', fx: 'judgement', shake: 7, hitstop: 0.05 },
    arrow_rain: { name: '화살비', icon: '🌧️', desc: '하늘로 쏜 화살이 비처럼 쏟아진다.', cd: 10.5, type: 'meteor', count: 6, radius: 82, pow: 1.9, color: '#c9e8a0', fx: 'meteor', shake: 6, hitstop: 0.03 },
    hawk_eye: { name: '매의 눈', icon: '🦅', desc: '9초 동안 공격력 30%, 이동속도 20% 증가.', cd: 18, type: 'buff', buff: { atk: 1.3, spd: 1.2 }, dur: 9, color: '#ffd166', fx: 'buff', shake: 2 },
    /* ── 창술사 ── */
    spear_thrust: { name: '일섬 찌르기', icon: '🔱', desc: '창을 길게 내질러 전방을 관통한다.', cd: 4.5, type: 'beam', pow: 2.9, range: 300, width: 72, color: '#cfe6ff', fx: 'judgement', shake: 6, hitstop: 0.05 },
    spear_whirl: { name: '창 회전베기', icon: '🌀', desc: '창을 크게 돌려 주변을 두 번 쓸어낸다.', cd: 6.5, type: 'nova', pow: 1.8, radius: 172, hits: 2, color: '#9fd8ff', fx: 'whirl', shake: 6, hitstop: 0.04 },
    dragon_leap: { name: '용의 도약', icon: '🐉', desc: '높이 뛰어올라 착지 지점까지 돌진한다.', cd: 8.5, type: 'dash', pow: 3.0, dist: 340, radius: 58, color: '#ffb347', fx: 'dash', shake: 9, hitstop: 0.06 },
    iron_will: { name: '강철 의지', icon: '🛡️', desc: '10초 동안 공격력 20%, 방어력 50% 증가.', cd: 18, type: 'buff', buff: { atk: 1.2, def: 1.5 }, dur: 10, color: '#bfc6d6', fx: 'buff', shake: 3 },
    /* ── 정령술사 ── */
    spirit_orb: { name: '정령구', icon: '🔵', desc: '정령의 구슬 두 개를 날려 폭발시킨다.', cd: 3.6, type: 'projectile', pow: 2.2, count: 2, spread: 0.22, speed: 500, radius: 76, color: '#7fe3ff', fx: 'fireball', shake: 4, hitstop: 0.03 },
    spirit_field: { name: '정령의 숲', icon: '🍃', desc: '정령이 깃든 영역을 펼쳐 적을 느리게 하고 갉아낸다.', cd: 14, type: 'field', pow: 1.0, radius: 220, dur: 5, slow: 0.22, color: '#7dffb0', fx: 'time', shake: 4 },
    spirit_storm: { name: '정령 폭풍', icon: '🌪️', desc: '네 개의 정령 폭풍을 소환한다.', cd: 11, type: 'meteor', count: 4, radius: 112, pow: 2.4, color: '#a0f0ff', fx: 'meteor', shake: 8, hitstop: 0.04 },
    spirit_bless: { name: '정령의 축복', icon: '💚', desc: '정령이 상처를 감싸 체력을 30% 회복한다.', cd: 20, type: 'heal', heal: 0.3, pow: 0, color: '#9dffc8', fx: 'sanctuary', shake: 2 }
  };
  Object.keys(SK2).forEach(function (k) { SK[k] = SK2[k]; });
  tier3('arrow_volley', 't3_volley', '폭풍 연사');
  tier3('piercing_arrow', 't3_pierce', '천공의 일격');
  tier3('arrow_rain', 't3_rain', '유성 화살비');
  tier3('spear_thrust', 't3_thrust', '용아 일섬');
  tier3('spear_whirl', 't3_swhirl', '창룡 회전');
  tier3('dragon_leap', 't3_leap', '천룡 강림');
  tier3('spirit_orb', 't3_orb', '대정령구');
  tier3('spirit_field', 't3_sfield', '정령왕의 숲');
  tier3('spirit_storm', 't3_sstorm', '원소 대폭풍');
  SK.deadeye = { name: '데드아이', icon: '👁️', desc: '10초 동안 공격력 45%, 이동속도 25% 증가.', cd: 19, type: 'buff', buff: { atk: 1.45, spd: 1.25 }, dur: 10, color: '#ffe08a', fx: 'buff', shake: 3 };
  SK.dragon_dive = { name: '드래곤 다이브', icon: '☄️', desc: '용의 힘으로 낙하해 거대한 충격을 일으킨다.', cd: 12, type: 'meteor', count: 1, radius: 210, pow: 6.0, color: '#ff8a3d', fx: 'forge', shake: 14, hitstop: 0.09 };
  SK.spirit_judgement = { name: '정령의 심판', icon: '✳️', desc: '사방으로 정령의 빛을 내뿜는다.', cd: 13, type: 'beam', pow: 3.6, range: 480, width: 90, cross: true, color: '#b8fff0', fx: 'judgement', shake: 11, hitstop: 0.07 };

  var NEW_JOBS = {
    archer: {
      id: 'archer', name: '궁수', tier: 2, from: 'apprentice', reqLevel: 10, icon: '🏹', color: '#d8b078', line: 'archer',
      desc: '몽둥이를 활대 삼아 시위를 건 기행의 사수. 멀리서 정확하게.',
      skills: ['arrow_volley', 'piercing_arrow', 'arrow_rain', 'hawk_eye'], bonus: { atk: 1.12, hp: 0.95, spd: 1.1, crit: 0.08 }
    },
    lancer: {
      id: 'lancer', name: '창술사', tier: 2, from: 'apprentice', reqLevel: 10, icon: '🔱', color: '#9fd8ff', line: 'lancer',
      desc: '몽둥이에 창날을 묶은 자. 길고 묵직하게 찌른다.',
      skills: ['spear_thrust', 'spear_whirl', 'dragon_leap', 'iron_will'], bonus: { atk: 1.15, hp: 1.08, spd: 1.03, def: 1.15 }
    },
    summoner: {
      id: 'summoner', name: '정령술사', tier: 2, from: 'apprentice', reqLevel: 10, icon: '🌿', color: '#7dffb0', line: 'summoner',
      desc: '몽둥이에 깃든 나무 정령과 대화하는 자.',
      skills: ['spirit_orb', 'spirit_field', 'spirit_storm', 'spirit_bless'], bonus: { atk: 1.14, hp: 1.0, spd: 1.0, cd: 0.92 }
    },
    sharpshooter: {
      id: 'sharpshooter', name: '명사수', tier: 3, from: 'archer', reqLevel: 40, icon: '🎯', color: '#ffe0a3', line: 'archer',
      desc: '시간의 틈새까지 꿰뚫는 화살의 주인.',
      skills: ['t3_volley', 't3_pierce', 't3_rain', 'deadeye'], bonus: { atk: 1.38, hp: 1.0, spd: 1.16, crit: 0.16 }
    },
    dragoon: {
      id: 'dragoon', name: '용기사', tier: 3, from: 'lancer', reqLevel: 40, icon: '🐲', color: '#ffb347', line: 'lancer',
      desc: '용의 비늘을 두른 창술의 정점.',
      skills: ['t3_thrust', 't3_swhirl', 't3_leap', 'dragon_dive'], bonus: { atk: 1.42, hp: 1.22, spd: 1.06, def: 1.35 }
    },
    spiritlord: {
      id: 'spiritlord', name: '정령왕', tier: 3, from: 'summoner', reqLevel: 40, icon: '🌳', color: '#b8fff0', line: 'summoner',
      desc: '숲과 바람과 시간의 정령을 거느린 왕.',
      skills: ['t3_orb', 't3_sfield', 't3_sstorm', 'spirit_judgement'], bonus: { atk: 1.44, hp: 1.1, spd: 1.0, cd: 0.84 }
    }
  };
  Object.keys(NEW_JOBS).forEach(function (k) { D.JOBS[k] = NEW_JOBS[k]; });
  D.JOB_TREE.apprentice = D.JOB_TREE.apprentice.concat(['archer', 'lancer', 'summoner']);
  D.JOB_TREE.archer = ['sharpshooter'];
  D.JOB_TREE.lancer = ['dragoon'];
  D.JOB_TREE.summoner = ['spiritlord'];
  D.NEW_JOB_IDS = Object.keys(NEW_JOBS);
})();
