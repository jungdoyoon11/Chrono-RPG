# 크로노 RPG — 신규 캐릭터 성장 속도 시뮬레이션 (v2.3.0 원본 vs v2.4.0)
# 실제 게임 코드(C.Stats.compute · C.Prog.addExp · C.Enhance.attempt · gearAttempt · Shop.buyGear · Prog.checkQuests · Jobs.promote)
# 를 브라우저에서 그대로 호출하고, 사냥(처치 시간 = 몬스터 체력 / 추정 DPS + 이동/리스폰 오버헤드)과 보스 첫 처치를
# 시간 축으로 적분한다. 두 버전에 같은 플레이 정책 · 같은 난수 시드를 쓴다.
# 실행: python3 tests/sim_growth.py <원본 index.html 경로> <v2.4 index.html 경로>   (결과 JSON 출력)
import asyncio, json, sys, os
from playwright.async_api import async_playwright

SIM_JS = r"""
(cfg) => {
  var seed = cfg.seed >>> 0;
  Math.random = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  var D = C.DATA, P = C.Prog;
  try { C.Settings.data.skipStory = true; } catch (e) {}
  var p = P.newPlayer('시뮬');
  if (C.V6 && C.V6.ensure) C.V6.ensure(p);
  if (C.V5 && C.V5.ensure) { C.V5.ensure(p); C.V5.LB.sync(p); }
  C.Game.player = p;
  var t = 0, LIMIT = cfg.limitMin * 60, marks = {}, want = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  var kills = 0, bossT = 0, nextShop = 60;
  function st() { return C.Stats.compute(p); }
  function dps(s) { return s.atk * 1.7 * (1 + s.crit * (s.critDmg - 1)) * 1.15; }
  function zoneRate(z, s) {
    var d = dps(s), tot = 0, n = 0;
    z.monsters.forEach(function (id) { var m = D.MONSTERS[id]; var tt = Math.max(1.1, m.hp / d + 0.6); tot += (m.exp * s.expMul) / tt; n++; });
    return tot / n;
  }
  function pickZone(s) {
    var best = null, br = -1;
    D.ZONES.forEach(function (z) { if (p.level < z.reqLevel) return; var r = zoneRate(z, s); if (r > br) { br = r; best = z; } });
    return best || D.ZONES[0];
  }
  function shop() {
    var guard = 0;
    /* 무기: +39까지(파괴 구간 이전) 강화 */
    while (guard++ < 400) {
      var ws = C.W.state(p, p.weapon); if (ws.lv >= 39) break;
      var r = C.Enhance.attempt(p, p.weapon, {}); if (!r.ok) break;
    }
    /* 장비: 티어 구매 → 강화 (부위 순회) */
    var slots = Object.keys(D.GEAR).filter(function (k) { return k !== 'club'; });
    slots.forEach(function (sl) { if (C.Shop.buyGear) { var g = C.Shop.gearEntry(p, sl); if (g.next && !g.next.cores && p.gold > g.next.cost * 1.5) C.Shop.buyGear(p, sl); } });
    for (var i = 0; i < 60; i++) { var sl2 = slots[i % slots.length]; if ((p.gear[sl2] || 0) >= 15) continue; var c = C.Enhance.gearCost(p, sl2); if (p.gold < c.gold * 2) continue; C.Enhance.gearAttempt(p, sl2); }
  }
  function tryBosses(s) {
    D.BOSSES.forEach(function (b) {
      if (p.bosses[b.id] && p.bosses[b.id].clears) return;
      if (p.level < b.reqLevel + 3) return;
      var ft = b.hp / dps(s) * 1.4 + 10;
      if (ft > 240) return;
      t += ft; bossT += ft;
      P.addExp(p, Math.round(b.exp * s.expMul)); p.gold += b.gold; p.stones += b.stones;
      p.bosses[b.id] = { clears: 1, best: ft, noHit: false };
      s = st();
    });
  }
  var lastLv = 0;
  while (t < LIMIT && p.level < 100) {
    var s = st();
    if (p.level >= 10 && D.JOBS[p.jobId].tier === 1) C.Jobs.promote(p, 'berserker');
    if (p.level >= 40 && D.JOBS[p.jobId].tier === 2) C.Jobs.promote(p, 'warlord');
    if (p.level !== lastLv) { tryBosses(s); s = st(); lastLv = p.level; }
    var z = pickZone(s), d = dps(s);
    var id = z.monsters[Math.floor(Math.random() * z.monsters.length)], m = D.MONSTERS[id];
    var tt = Math.max(1.1, m.hp / d + 0.6);
    t += tt; kills++;
    P.addExp(p, Math.round(m.exp * s.expMul));
    p.gold += Math.round(m.gold * s.goldMul);
    var zi = D.ZONES.indexOf(z);
    if (Math.random() < 0.75) p.stones += Math.max(1, Math.round((D.STONE_DROP.base + D.STONE_DROP.perZone * zi)));
    (m.drops || []).forEach(function (dr) { if (Math.random() < dr.c * s.dropMul) P.giveItem(p, dr.id, dr.n || 1); });
    p.zoneKills[z.id] = (p.zoneKills[z.id] || 0) + 1;
    p.kills[id] = (p.kills[id] || 0) + 1;
    try { P.checkQuests(p); } catch (e) {}
    if (t >= nextShop) { shop(); nextShop = t + 60; }
    want.forEach(function (lv) { if (marks[lv] == null && p.level >= lv) marks[lv] = Math.round(t / 6) / 10; });
  }
  return { version: CHRONO_CONFIG.VERSION, minutes: marks, reached: p.level, totalMin: Math.round(t / 6) / 10, kills: kills, bossMin: Math.round(bossT / 6) / 10,
    expTo100: (function () { var s = 0; for (var l = 1; l < 100; l++) s += D.expNeed(l); return s; })(), atk: Math.round(st().atk), weapon: C.W.state(p, p.weapon).lv };
}
"""

async def run(path, seed):
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); pg = await b.new_page()
        await pg.goto('file://' + os.path.abspath(path)); await pg.wait_for_timeout(1200)
        r = await pg.evaluate(SIM_JS, {'seed': seed, 'limitMin': 3000})
        await b.close(); return r

async def main():
    old, new = sys.argv[1], sys.argv[2]
    out = {'old': [], 'new': []}
    for seed in (11, 22, 33):
        out['old'].append(await run(old, seed))
        out['new'].append(await run(new, seed))
    print(json.dumps(out, ensure_ascii=False))

if __name__ == '__main__':
    asyncio.run(main())
