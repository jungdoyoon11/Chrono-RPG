/* guild.js — 길드 · 길드 미션 · 길드 상점 · 동료 로스터 */
(function () {
  'use strict';
  var C = window.C, U = C.U, D = C.DATA;

  var KEY = 'chrono.guilds.v1';

  var Guild = (C.Guild = {
    data: null,
    init: function () {
      this.load();
      this.seed();
      if (C.bus) {
        var self = this;
        C.bus.on('kill', function (d) { if (C.Game.player) self.onKill(C.Game.player); });
      }
    },
    load: function () {
      this.data = U.store.get(KEY, null);
      if (!this.data || !this.data.guilds) this.data = { guilds: {} };
    },
    save: function () { U.store.set(KEY, this.data); },
    seed: function () {
      if (Object.keys(this.data.guilds).length) return;
      var mk = function (id, name, emblem, xp, npcs, desc) {
        return {
          id: id, name: name, emblem: emblem, xp: xp, created: Date.now(), npc: npcs, desc: desc
        };
      };
      this.data.guilds.npc_steel = mk('npc_steel', '강철 몽둥이단', '🛡️', 840, [
        { name: '발두르', job: 'berserker', level: 42 },
        { name: '리나', job: 'paladin', level: 38 },
        { name: '그롬', job: 'blacksmith', level: 45 },
        { name: '세라', job: 'mage', level: 36 }
      ], '몽둥이는 강철처럼. 두드리고, 또 두드린다.');
      this.data.guilds.npc_moon = mk('npc_moon', '달빛 사냥꾼', '🌙', 410, [
        { name: '아이리스', job: 'assassin', level: 33 },
        { name: '카이', job: 'mage', level: 30 },
        { name: '루나', job: 'paladin', level: 28 }
      ], '달이 뜨면 사냥을 시작한다. 낮에는 잔다.');
      this.data.guilds.npc_slime = mk('npc_slime', '느긋한 슬라임', '🟢', 60, [
        { name: '슬라임 애호가', job: 'apprentice', level: 12 },
        { name: '젤리 장인', job: 'blacksmith', level: 16 }
      ], '우리는 싸우지 않는다. 우리는 젤리를 먹는다.');
      this.data.guilds.npc_chrono = mk('npc_chrono', '크로노 감시자', '⏳', 1600, [
        { name: '시간의 파수꾼', job: 'mage', level: 68 },
        { name: '되감는 자', job: 'assassin', level: 61 },
        { name: '역행자', job: 'paladin', level: 55 }
      ], '시간은 흐르고, 우리는 본다. 주로 야근을.');
      this.save();
    },

    levelOf: function (g) { if (!g) return 1; return U.clamp(1 + Math.floor((g.xp || 0) / 200), 1, 10); },
    xpToNext: function (g) { var lv = this.levelOf(g); return lv >= 10 ? 0 : lv * 200 - (g.xp || 0); },
    guildOf: function (p) {
      if (!p || !p.guild || !p.guild.id) return null;
      return this.data.guilds[p.guild.id] || null;
    },
    buffs: function (p) {
      var g = this.guildOf(p);
      if (!g) return { atk: 0, gold: 0, exp: 0, drop: 0, level: 0 };
      var lv = this.levelOf(g);
      return { atk: lv * 0.02, gold: lv * 0.03, exp: lv * 0.03, drop: lv * 0.01, level: lv };
    },

    create: function (p, name) {
      name = (name || '').trim();
      if (name.length < 2 || name.length > 14) return { ok: false, msg: '길드 이름은 2~14자로 입력하세요.' };
      if (p.guild) return { ok: false, msg: '이미 길드에 가입되어 있습니다.' };
      if (p.level < 5) return { ok: false, msg: 'Lv.5 이상이어야 길드를 만들 수 있습니다.' };
      if (p.gold < 3000) return { ok: false, msg: '골드 3,000이 필요합니다.' };
      var id = 'g_' + Date.now().toString(36);
      p.gold -= 3000;
      this.data.guilds[id] = {
        id: id, name: name, emblem: '🪵', xp: 100, created: Date.now(), npc: [], desc: p.name + '의 길드', founder: p.name
      };
      p.guild = { id: id, name: name, points: 30, joined: Date.now() };
      p.guildPoints = 30;
      this.save();
      return { ok: true, id: id };
    },
    join: function (p, id) {
      var g = this.data.guilds[id];
      if (!g) return { ok: false, msg: '존재하지 않는 길드입니다.' };
      if (p.guild) return { ok: false, msg: '이미 길드에 가입되어 있습니다.' };
      p.guild = { id: id, name: g.name, points: 0, joined: Date.now() };
      p.guildPoints = p.guildPoints || 0;
      p.party = p.party || [];
      this.save();
      return { ok: true };
    },
    leave: function (p) {
      if (!p.guild) return false;
      p.guild = null;
      p.party = [];
      this.save();
      return true;
    },
    addXp: function (p, amt) {
      var g = this.guildOf(p);
      if (!g) return;
      var before = this.levelOf(g);
      g.xp = (g.xp || 0) + amt;
      if (this.levelOf(g) > before) {
        C.bus.emit('guild:levelup', { level: this.levelOf(g) });
        if (C.UI) C.UI.toast('길드 레벨 상승! Lv.' + this.levelOf(g), 'gold');
      }
      this.save();
    },
    onKill: function (p) {
      this.addXp(p, 1);
      this.touchDay(p);
      p.guildStats.kills++;
    },
    onBoss: function (p) {
      this.addXp(p, 40);
      this.touchDay(p);
      p.guildStats.bosses++;
    },
    onEnhance: function (p) {
      this.addXp(p, 2);
      this.touchDay(p);
      p.guildStats.enhances++;
    },
    today: function () {
      var d = new Date();
      return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    },
    touchDay: function (p) {
      if (!p.guildStats) p.guildStats = { kills: 0, bosses: 0, enhances: 0, claimed: [] };
      if (p.guildDay !== this.today()) {
        p.guildDay = this.today();
        p.guildStats = { kills: 0, bosses: 0, enhances: 0, claimed: [] };
      }
      if (!p.guildStats.claimed) p.guildStats.claimed = [];
    },
    missions: function (p) {
      this.touchDay(p);
      var st = p.guildStats;
      var defs = [
        { id: 'kills', name: '몬스터 40마리 처치', desc: '사냥터에서 몬스터를 처치', goal: 40, cur: st.kills, reward: { points: 40, gold: 3000 } },
        { id: 'boss', name: '보스 1회 처치', desc: '던전 또는 필드 보스 격파', goal: 1, cur: st.bosses, reward: { points: 80, item: 'scroll_luck', n: 1 } },
        { id: 'enhances', name: '강화 5회 시도', desc: '대장간에서 무기 강화', goal: 5, cur: st.enhances, reward: { points: 50, stone: 20 } }
      ];
      return defs.map(function (d) {
        d.claimed = st.claimed.indexOf(d.id) >= 0;
        d.done = d.cur >= d.goal;
        return d;
      });
    },
    claim: function (p, id) {
      this.touchDay(p);
      var m = this.missions(p).find(function (x) { return x.id === id; });
      if (!m) return { ok: false, msg: '미션이 없습니다.' };
      if (!m.done) return { ok: false, msg: '아직 완료되지 않았습니다.' };
      if (m.claimed) return { ok: false, msg: '이미 수령했습니다.' };
      p.guildStats.claimed.push(id);
      p.guildPoints = (p.guildPoints || 0) + (m.reward.points || 0);
      if (m.reward.gold) p.gold += m.reward.gold;
      if (m.reward.stone) p.stones += m.reward.stone;
      if (m.reward.item) C.Prog.giveItem(p, m.reward.item, m.reward.n || 1);
      this.save();
      return { ok: true };
    },

    shop: [
      { id: 'g_potion', name: '길드 회복 꾸러미', icon: '🧪', cost: 20, desc: '중급 회복 물약 3개', give: { item: 'potion_hp2', n: 3 } },
      { id: 'g_stone', name: '강화석 100개', icon: '💎', cost: 30, desc: '강화석 100개', give: { stone: 100 } },
      { id: 'g_luck', name: '축복의 주문서', icon: '✨', cost: 40, desc: '다음 강화 성공률 +12%', give: { item: 'scroll_luck', n: 1 } },
      { id: 'g_protect', name: '보호의 주문서', icon: '📜', cost: 70, desc: '파괴를 1회 막는다', give: { item: 'scroll_protect', n: 1 } },
      { id: 'g_restore', name: '복원의 주문서', icon: '🧾', cost: 100, desc: '파괴된 무기 복원', give: { item: 'scroll_restore', n: 1 } },
      { id: 'g_awaken', name: '각성의 주문서', icon: '🌟', cost: 300, desc: '강화 +3 (실패 없음)', give: { item: 'scroll_awaken', n: 1 } }
    ],
    buy: function (p, id) {
      var it = this.shop.find(function (x) { return x.id === id; });
      if (!it) return { ok: false, msg: '상품이 없습니다.' };
      if (!p.guild) return { ok: false, msg: '길드에 가입해야 합니다.' };
      if ((p.guildPoints || 0) < it.cost) return { ok: false, msg: '길드 포인트가 부족합니다.' };
      p.guildPoints -= it.cost;
      if (it.give.stone) p.stones += it.give.stone;
      if (it.give.item) C.Prog.giveItem(p, it.give.item, it.give.n || 1);
      this.save();
      return { ok: true };
    },

    /* 로컬 다른 계정 캐릭터까지 길드 멤버로 */
    localMembers: function (g) {
      var out = [];
      try {
        var accs = C.Auth.accounts || {};
        Object.keys(accs).forEach(function (u) {
          (accs[u].chars || []).forEach(function (ch) {
            if (!ch || !ch.guild || ch.guild.id !== g.id) return;
            out.push({ name: ch.name, job: ch.jobId, level: ch.level, local: true, username: u });
          });
        });
      } catch (e) { }
      return out;
    },
    members: function (g) {
      var npcs = (g.npc || []).map(function (m) { return { name: m.name, job: m.job, level: m.level, local: false }; });
      return npcs.concat(this.localMembers(g));
    },

    /* 동료 로스터 (용병 + 길드 멤버) */
    ROLES: {
      paladin: 'healer', mage: 'mage', assassin: 'dps', berserker: 'dps',
      blacksmith: 'dps', apprentice: 'dps', runesmith: 'mage', warlord: 'dps',
      inquisitor: 'healer', archmage: 'mage', shadowlord: 'dps',
      archer: 'dps', lancer: 'dps', summoner: 'mage', sharpshooter: 'dps', dragoon: 'dps', spiritlord: 'healer'
    },
    BASE: [
      { id: 'merc_leo', name: '레오', job: 'berserker', level: 15, note: '용병 · 광전사' },
      { id: 'merc_mia', name: '미아', job: 'paladin', level: 15, note: '용병 · 성기사' },
      { id: 'merc_kain', name: '카인', job: 'mage', level: 15, note: '용병 · 마도사' }
    ],
    roster: function (p) {
      var out = this.BASE.map(function (m) {
        return { id: m.id, name: m.name, job: m.job, level: m.level, role: Guild.ROLES[m.job] || 'dps', note: m.note };
      });
      var g = this.guildOf(p);
      if (g) {
        this.members(g).forEach(function (m, i) {
          out.push({
            id: 'guild_' + (m.username || 'npc') + '_' + i,
            name: m.name, job: m.job, level: m.level,
            role: Guild.ROLES[m.job] || 'dps',
            note: (m.local ? '길드원(로컬)' : '길드원') + ' · ' + (D.JOBS[m.job] || {}).name
          });
        });
      }
      return out;
    },
    allyByKey: function (p, key) {
      return this.roster(p).find(function (m) { return m.id === key; });
    }
  });

  /* 미션 진행 이벤트 */
  C.bus.on('boss:kill', function () { });
})();
