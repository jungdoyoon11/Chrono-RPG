# 크로노 RPG v6 (v2.4.0) E2E — 9개 기능 · 신규 캐릭터 성장 체감 · 2 브라우저 선물(온라인 WS + 오프라인 선물함) · 모바일 뷰포트
# 실행: 서버 기동 후  BASE=http://127.0.0.1:3111 SHOTS=/tmp/shots24 python3 tests/e2e_v24.py
import asyncio, json, os, sys, time
from playwright.async_api import async_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:3111')
URL = BASE + '/?server=' + BASE
SHOTS = os.environ.get('SHOTS', '/tmp/shots24')
os.makedirs(SHOTS, exist_ok=True)
SUF = os.environ.get('SUF', str(int(time.time()) % 100000))
results, errors = [], {}
SECRET_WORDS = ['종말의 주먹', 'secret', '극비']

def ok(cond, label, extra=''):
    results.append((bool(cond), label, extra))
    print(('PASS' if cond else 'FAIL') + ' — ' + label + ((' (' + str(extra) + ')') if extra != '' else ''), flush=True)

async def ev(page, js, arg=None):
    return await page.evaluate(js, arg) if arg is not None else await page.evaluate(js)

async def wait_for(page, js, timeout=8000, arg=None):
    try:
        await page.wait_for_function(js, arg=arg, timeout=timeout)
        return True
    except Exception:
        return False

def attach(page, name):
    errors[name] = []
    page.on('pageerror', lambda e: errors[name].append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors[name].append('console: ' + m.text) if m.type == 'error' else None)

async def end_story(page):
    for _ in range(30):
        if not await ev(page, "() => !!(document.getElementById('story-root') && document.getElementById('story-root').innerHTML)"): break
        await ev(page, "() => { try { C.UI.storyEnd(); } catch(e){} }")
        await page.wait_for_timeout(100)
    await ev(page, "() => { try { if (C.UI.tut) C.UI.tut.active=false; var p=C.Game.player; if(p&&p.tutorial){p.tutorial.active=false;p.tutorial.done=true;} C.UI.tutRender&&C.UI.tutRender(); if (C.UI.screen==='game' && C.Game.world && !C.Game.world.multi) C.Game.toLobby(); } catch(e){} }")
    await page.wait_for_timeout(300)
    await ev(page, "() => { try { C.UI.close(); } catch(e){} }")

async def login_ui(page, user, pw, timeout=12000, click=None):
    await page.fill('#login-user', user)
    await page.fill('#login-pass', pw)
    await (click or page.click)('text=입장하기')
    return await wait_for(page, "() => C.UI.screen === 'slots'", timeout)

async def signup(page, user, pw, click=None):
    clk = click or page.click
    await clk('#tab-signup')
    await page.fill('#signup-user', user); await page.fill('#signup-pass', pw); await page.fill('#signup-pass2', pw)
    await clk('text=계정 만들기')
    return await wait_for(page, "() => C.UI.screen === 'slots'", 12000)

async def new_char(page, name, click=None):
    clk = click or page.click
    await clk('.slot-card.empty >> nth=0')
    await page.wait_for_timeout(200)
    await page.fill('#new-char-name', name)
    await clk('text=시작하기')
    await page.wait_for_timeout(500)
    await end_story(page)
    return await wait_for(page, "() => C.UI.screen === 'lobby'")

async def enter_slot(page, click=None):
    clk = click or page.click
    await clk('.slot-card.filled >> nth=0')
    await page.wait_for_timeout(500)
    await end_story(page)
    return await wait_for(page, "() => C.UI.screen === 'lobby'")

async def cloud(page):
    return await ev(page, "async () => { C.Game.autosave(); await C.Auth.flushCloud(); await new Promise(function(r){setTimeout(r,700)}); var r = await C.Net.load(C.Auth.session.slot||0); return r.data.data; }")

async def modal_text(page):
    return await ev(page, "() => { var m=document.getElementById('modal-root'); return m ? m.innerHTML : ''; }")

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        ctxA = await browser.new_context(viewport={'width': 1440, 'height': 900})
        ctxB = await browser.new_context(viewport={'width': 1280, 'height': 860})
        A = await ctxA.new_page(); attach(A, 'A')
        B = await ctxB.new_page(); attach(B, 'B')
        UA, UB = 'v6a' + SUF, 'v6b' + SUF

        print('\n[0] 기동 · 버전 · 회귀 기준', flush=True)
        await A.goto(URL)
        ok(await wait_for(A, "() => C.Net && C.Net.online === true", 15000), '서버 온라인 연결')
        cfgsrc = await ev(A, "async () => await (await fetch('/js/config.js')).text()")
        ok(await ev(A, "() => CHRONO_CONFIG.VERSION") == '2.4.0' and "SERVER_URL: 'https://chrono-rpg-server.onrender.com'" in cfgsrc, "config.js VERSION='2.4.0' · SERVER_URL 유지")
        h = await ev(A, "async () => (await (await fetch(C.Net.base + '/health')).json())")
        ok(h['version'] == '2.4.0' and 'initialSyncFailed' in h and h['syncTimeout'] == 12000, '/health v2.4.0 · initialSyncFailed · syncTimeout 12000')
        reg = await ev(A, "() => ({ dm: (function(){ var t={a:1,b:{c:1}}; C.U.deepMerge(t,{a:2,b:{c:2,d:3},e:4}); return t; })(), sl: typeof C.Settings.load, ta: typeof C.Game.setTouchActive === 'function' && typeof C.Game.syncTouchUI === 'function', lo: typeof C.Auth.logout, v6: !!(C.V6 && C.Quests && C.Gift && C.PatchNotes && C.V6.Gear && C.V6.Bosses) })")
        ok(reg['dm'] == {'a': 1, 'b': {'c': 1, 'd': 3}, 'e': 4} and reg['sl'] == 'function' and reg['ta'] and reg['lo'] == 'function' and reg['v6'], '회귀 기준(U.deepMerge 원형 · Settings.load · touchActive · logout) + v6 모듈 로드')
        js = await ev(A, "async () => { var files=['js/v6.js','js/gear6.js','js/bosses6.js','js/quests.js','js/gift.js','js/patchnotes.js','css/v6.css']; var out={}; for (var i=0;i<files.length;i++){ var r=await fetch('/'+files[i]); out[files[i]]=r.status; } return out; }")
        ok(all(v == 200 for v in js.values()), '신규 파일 서빙 (v6 · gear6 · bosses6 · quests · gift · patchnotes · v6.css)', json.dumps(js))

        print('\n[1] 가입 · 신규 캐릭터 (A · B)', flush=True)
        ok(await signup(A, UA, 'pw1234'), 'A 회원가입')
        ok(await new_char(A, '알파' + SUF[-2:]), 'A 캐릭터 → 로비')
        await B.goto(URL)
        await wait_for(B, "() => C.Net && C.Net.online === true", 15000)
        ok(await signup(B, UB, 'pw1234'), 'B 회원가입')
        CHAR_B = '베타' + SUF[-2:]
        ok(await new_char(B, CHAR_B), 'B 캐릭터 → 로비')
        ok(await wait_for(A, "() => !!C.Multi.id", 8000) and await wait_for(B, "() => !!C.Multi.id", 8000), '로비 진입 시 WS 자동 연결 (선물 실시간 수신)')
        btns = await ev(A, "() => ['btn-quests','btn-gift','btn-gear6','btn-patch','btn-patch-top','btn-party','btn-tower'].map(function(i){return !!document.getElementById(i)})")
        ok(all(btns), '로비 v6 버튼 (퀘스트 · 선물 · 장비 · 패치노트 · 상단 📰) + 기존 v5 버튼 유지', btns)
        await A.screenshot(path=SHOTS + '/00_lobby_v6.png')

        print('\n[F9] 패치노트 (스포일러 금지)', flush=True)
        ok(await ev(A, "() => !!document.getElementById('patch-new')"), '처음에는 NEW 표시')
        await A.click('#btn-patch-top')
        ok(await wait_for(A, "() => document.querySelectorAll('#patch-list .pn-item').length === 9"), '패치노트 모달: v2.4.0 항목 9개')
        pn = await ev(A, "() => document.getElementById('modal-root').innerText")
        ok('v2.4.0' in pn and '일일' in pn and '무한의 탑' in pn and '파괴 의식' in pn and '장비' in pn and '던전 보스' in pn and '각성의 주문서' in pn and '경험치' in pn and '선물' in pn and '패치노트' in pn, '9가지 업데이트 모두 기재 (퀘스트·탑·파괴 의식·장비·보스·각성·난이도·선물·패치노트)')
        await A.screenshot(path=SHOTS + '/01_patchnotes.png')
        leak = []
        tabs = await ev(A, "() => Array.from(document.querySelectorAll('.pn-tabs button')).map(function(b){return b.getAttribute('data-pv')})")
        for v in tabs:
            await A.click('.pn-tabs button[data-pv="%s"]' % v)
            html = (await modal_text(A)) + (await ev(A, "() => document.getElementById('modal-root').innerText"))
            for w in SECRET_WORDS:
                if w in html: leak.append((v, w))
        sec = await ev(A, "() => { var h=C.DATA.HIDDEN_JOBS.find(function(x){return x.secret}); return h ? {id:h.id, name:h.name} : null; }")
        ok(len(tabs) >= 5 and not leak and sec and sec['name'] == '종말의 주먹', '모든 버전 탭에 극비 히든 직업 이름/아이디(%s) 미노출' % 'id', json.dumps({'tabs': tabs, 'leak': leak}, ensure_ascii=False))
        src = await ev(A, "async () => await (await fetch('/js/patchnotes.js')).text()")
        ok('종말의 주먹' not in src and "'secret'" not in src, 'patchnotes.js 소스에도 극비 직업 이름 없음')
        await ev(A, "() => C.UI.close()")
        ok(await ev(A, "() => { C.UI.renderLobby(); return !document.getElementById('patch-new') && C.PatchNotes.seen(); }"), '열람 후 NEW 표시 제거')
        await ev(A, "() => C.UI.openSettings()")
        ok(await wait_for(A, "() => !!document.getElementById('settings-patch')"), '설정 화면에서도 패치노트 진입')
        await ev(A, "() => C.UI.close()")

        print('\n[F7] 난이도 · 신규 캐릭터 성장 체감', flush=True)
        cur = await ev(A, """() => { var B=C.V6.Balance, D=C.DATA; var o=function(l){return B.expNeedV23(l)}; var n=function(l){return D.expNeed(l)};
            return { r1:n(1)/o(1), r10:n(10)/o(10), r30:n(30)/o(30), r50:n(50)/o(50), r80:n(80)/o(80), r99:n(99)/o(99), sumOld:(function(){var s=0;for(var l=1;l<100;l++)s+=o(l);return s})(), sumNew:(function(){var s=0;for(var l=1;l<100;l++)s+=n(l);return s})() }; }""")
        ok(cur['r1'] < 1.5 and cur['r10'] < cur['r30'] < cur['r50'] < cur['r80'] < cur['r99'] and cur['r99'] > 3.5, '경험치 곡선: 초반 소폭 · 중고레벨로 갈수록 크게 상향 (Lv.99 ×%.2f)' % cur['r99'], json.dumps({k: round(v, 2) for k, v in cur.items()}))
        lb = await ev(A, "() => { var B=C.V6.Balance, D=C.DATA, p=C.Game.player; var keep=D.MAX_LEVEL; D.MAX_LEVEL=9999; var r={r110:D.expNeed(110)/B.expNeedV23(110), r150:D.expNeed(150)/B.expNeedV23(150), r199:D.expNeed(199)/B.expNeedV23(199)}; D.MAX_LEVEL=keep; return r; }")
        ok(lb['r110'] > cur['r99'] and lb['r150'] > lb['r110'] and lb['r199'] > 10, '한계 돌파 구간(Lv.100+) 추가 상향', json.dumps({k: round(v, 2) for k, v in lb.items()}))
        bal = await ev(A, "() => { var B=C.V6.Balance, D=C.DATA; return { slime:[B.orig.monsters.slime.hp, D.MONSTERS.slime.hp], wisp:[B.orig.monsters.chrono_wisp.hp, D.MONSTERS.chrono_wisp.hp], king:[B.orig.bosses.slimeking.hp, D.BMAP.slimeking.hp], kingExp:[B.orig.bosses.slimeking.exp, D.BMAP.slimeking.exp], dragonAtk:[B.orig.bosses.chronodragon.atk, D.BMAP.chronodragon.atk] }; }")
        ok(bal['slime'][1] > bal['slime'][0] and bal['wisp'][1] / bal['wisp'][0] > bal['slime'][1] / bal['slime'][0] and bal['king'][1] > bal['king'][0] and bal['kingExp'][1] > bal['kingExp'][0] and bal['dragonAtk'][1] > bal['dragonAtk'][0], '사냥터(깊을수록 큰 폭)·보스 체력/공격 상향 · 보스 보상 조정', json.dumps(bal))
        # 실제 신규 캐릭터로 슬라임 초원 사냥 → 같은 경험치로 구 곡선이면 몇 레벨이었을지 비교
        await ev(A, "() => C.Game.startHunt('slime')")
        await wait_for(A, "() => C.UI.screen === 'game' && C.Game.world && C.Game.world.zone")
        grow = await ev(A, """() => { var w=C.Game.world, p=C.Game.player, D=C.DATA, B=C.V6.Balance, n=0, cum=[];
            function total(){ var s=0; for (var l=1;l<p.level;l++) s+=D.expNeed(l); return s+p.exp; }
            for (var i=0;i<1500 && p.level<8;i++){ var m=w.monsters.find(function(x){return !x.dead}); if(!m){ C.Game.spawnMonster(w,false); continue; }
              C.Combat.killMonster(w,m); n++; cum.push(total()); }
            var need=0; for (var l=1;l<8;l++) need+=B.expNeedV23(l);
            var oldKills=cum.findIndex(function(x){return x>=need})+1;
            return {killsToLv8:n, oldKillsToLv8:oldKills, lv:p.level, ratio:oldKills? n/oldKills : 0}; }""")
        ok(grow['lv'] >= 8 and grow['oldKillsToLv8'] > 0 and grow['ratio'] > 1.15, '실제 사냥(슬라임 초원): 신규 캐릭터 Lv.8까지 %d마리 (v2.3 곡선이면 %d마리, ×%.2f) — 초반은 진행되되 느려짐' % (grow['killsToLv8'], grow['oldKillsToLv8'], grow['ratio']), json.dumps(grow))
        await ev(A, "() => C.Game.toLobby()")
        await A.wait_for_timeout(600)
        print('  (로비 복귀 시 열린 창: %s)' % await ev(A, "() => C.UI.modalOpen ? document.querySelector('#modal-root .modal-h h3').textContent : '-'"))
        await ev(A, "() => C.UI.close()")
        sim = await ev(A, """() => { var D=C.DATA, B=C.V6.Balance;
          function run(old){ var keepNeed=D.expNeed, keepHp={}; if(old){ D.expNeed=function(l){return l>=D.MAX_LEVEL?Infinity:B.expNeedV23(l)}; Object.keys(B.orig.monsters).forEach(function(id){keepHp[id]=D.MONSTERS[id].hp; D.MONSTERS[id].hp=B.orig.monsters[id].hp;}); }
            var keepUI={emit:C.bus.emit, lb:C.UI.levelBanner, hu:C.UI.hiddenUnlock, toast:C.UI.toast, au:C.Audio.play}; C.bus.emit=function(){}; C.UI.levelBanner=function(){}; C.UI.hiddenUnlock=function(){}; C.UI.toast=function(){}; C.Audio.play=function(){};
            var p=C.Prog.newPlayer('sim'); var t=0, marks={}, keepRand=Math.random, seed=7; Math.random=function(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
            try { while (t < 3600*6 && p.level < 50) { if(p.level>=10&&D.JOBS[p.jobId].tier===1)C.Jobs.promote(p,'berserker'); if(p.level>=40&&D.JOBS[p.jobId].tier===2)C.Jobs.promote(p,'warlord');
              var s=C.Stats.compute(p), d=s.atk*1.7*(1+s.crit*(s.critDmg-1))*1.15, best=null, br=-1;
              D.ZONES.forEach(function(z){ if(p.level<z.reqLevel)return; var tot=0; z.monsters.forEach(function(id){var m=D.MONSTERS[id]; tot+=m.exp*s.expMul/Math.max(1.1,m.hp/d+0.6)}); if(tot>br){br=tot;best=z;} });
              var id=best.monsters[Math.floor(Math.random()*best.monsters.length)], m=D.MONSTERS[id]; t+=Math.max(1.1,m.hp/d+0.6); C.Prog.addExp(p, Math.round(m.exp*s.expMul)); p.gold+=m.gold;
              if (Math.random()<0.75) p.stones+=1; p.zoneKills[best.id]=(p.zoneKills[best.id]||0)+1; C.Prog.checkQuests(p);
              if (Math.floor(t/60)!==Math.floor((t-1.1)/60)) { for(var g=0;g<200;g++){ if(C.W.state(p,p.weapon).lv>=39)break; if(!C.Enhance.attempt(p,p.weapon,{}).ok)break; } }
              [5,10,20,30,40,50].forEach(function(l){ if(marks[l]==null&&p.level>=l) marks[l]=Math.round(t/6)/10; }); } }
            finally { Math.random=keepRand; D.expNeed=keepNeed; C.bus.emit=keepUI.emit; C.UI.levelBanner=keepUI.lb; C.UI.hiddenUnlock=keepUI.hu; C.UI.toast=keepUI.toast; C.Audio.play=keepUI.au; Object.keys(keepHp).forEach(function(id){D.MONSTERS[id].hp=keepHp[id];}); }
            return marks; }
          return { old: run(true), now: run(false) }; }""")
        await ev(A, "() => C.UI.close()")
        o, nw = sim['old'], sim['now']
        ok(nw['5'] / o['5'] < 2.0 and nw['30'] / o['30'] > 1.4 and nw['50'] / o['50'] > 1.8, '성장 시뮬레이션(실제 코드 · 동일 정책): Lv.5 ×%.2f · Lv.30 ×%.2f · Lv.50 ×%.2f (분)' % (nw['5'] / o['5'], nw['30'] / o['30'], nw['50'] / o['50']), json.dumps(sim))

        print('\n[F1] 일일 · 주간 · 메인 퀘스트', flush=True)
        await A.click('#btn-quests')
        ok(await wait_for(A, "() => document.querySelectorAll('.q6-tabs button').length === 4 && document.querySelectorAll('.q6-row').length === 7"), '퀘스트 창: 일일/주간/메인/지역 탭 · 일일 6종 + 올클리어 보너스')
        dk = await ev(A, "() => { var s=C.Quests.state(C.Game.player,'daily',C.Quests.DAILY[0]); var w=C.Quests.state(C.Game.player,'weekly',C.Quests.WEEKLY[0]); return {d:s, w:w}; }")
        ok(dk['d']['cur'] == 150 and dk['d']['done'] and dk['w']['cur'] >= 150 and not dk['w']['done'], '실제 사냥 처치 수 → 일일 처치(150) 완료 · 주간 처치(1500) 진행', json.dumps(dk))
        g0 = await ev(A, "() => C.Game.player.gold")
        await A.click('.q6-claim[data-claim="d_kill"]')
        st = await ev(A, "() => ({claimed:C.Game.player.questBook.daily.claimed.d_kill===true, g:C.Game.player.gold})")
        ok(st['claimed'] and st['g'] > g0, '일일 보상 수령 (레벨 비례 골드)', st['g'] - g0)
        await A.click('.q6-claim[data-claim="d_kill"]') if await A.locator('.q6-claim[data-claim="d_kill"]').count() else None
        ok(await ev(A, "() => C.Quests.claim(C.Game.player,'daily','d_kill').ok") is False, '같은 일일 보상 중복 수령 불가')
        # 강화 시도 15회 → 일일 강화 퀘스트
        await ev(A, "() => { var p=C.Game.player; p.gold+=1e6; p.stones+=500; for (var i=0;i<15;i++) C.Enhance.attempt(p,p.weapon,{}); C.UI.refresh(); }")
        ok(await ev(A, "() => C.Quests.state(C.Game.player,'daily',C.Quests.DAILY[3]).done"), '무기 강화 15회 → 일일 강화 퀘스트 완료 (enhanced 이벤트 연동)')
        await A.click('.q6-tabs button[data-qtab="main"]')
        ok(await wait_for(A, "() => !!document.querySelector('.q6-claim[data-claim=\"m01\"]:not([disabled])')"), '메인 1장(슬라임 초원 30마리) 달성 → 수령 가능')
        ok(await ev(A, "() => !!document.querySelector('.q6-row.locked[data-q=\"m02\"]')"), '다음 장은 잠금(스토리 순서)')
        await A.click('.q6-claim[data-claim="m01"]')
        ok(await wait_for(A, "() => C.Game.player.questBook.main.claimed.indexOf('m01')>=0 && !!document.querySelector('.q6-row[data-q=\"m02\"]:not(.locked)')"), '메인 1장 수령 → 2장(젤리 대장) 공개')
        ok(await ev(A, "() => C.Quests.claim(C.Game.player,'main','m03').ok === false"), '순서 건너뛰기 불가')
        await A.screenshot(path=SHOTS + '/02_quests_main.png')
        await A.click('.q6-tabs button[data-qtab="zone"]')
        ok(await wait_for(A, "() => document.querySelectorAll('#modal-root .quest-item').length === 5"), '지역 탭: 기존 킬 마일스톤 퀘스트 5개 유지')
        qc = await cloud(A)
        ok(qc['questBook']['daily']['claimed'].get('d_kill') and 'm01' in qc['questBook']['main']['claimed'] and qc['questBook']['weekly']['prog'].get('w_kill', 0) >= 150, '퀘스트 진행도 · 수령 기록 서버 세이브 동기화', json.dumps(qc['questBook']['daily']['claimed']))
        rs = await ev(A, "() => { var p=C.Game.player; p.questBook.day='2000-1-1'; var qb=C.Quests.book(p); return {d:qb.daily.claimed.d_kill||false, prog:qb.daily.prog.d_kill||0, main:qb.main.claimed.length}; }")
        ok(rs == {'d': False, 'prog': 0, 'main': 1}, '날짜 변경 → 일일 초기화 (메인 진행은 유지)', json.dumps(rs))
        old = await ev(A, "() => { var p=C.Auth.normalize({ name:'구', level:33, gold:7, weapons:{wooden_club:{lv:4,tr:0,broken:false,best:4}} }); return {lv:p.level, g:p.gold, w:p.weapons.wooden_club.lv, qb:!!p.questBook, helm:p.gear.helm, opts:typeof p.gearOpts}; }")
        ok(old == {'lv': 33, 'g': 7, 'w': 4, 'qb': True, 'helm': 0, 'opts': 'object'}, '구 세이브 호환: 기존 값 유지 + questBook/장비 신규 필드 자동 보정', json.dumps(old))
        await ev(A, "() => C.UI.close()")

        print('\n[F2] 무한의 탑 — 스폰 증가 · 필요 처치 감소', flush=True)
        tg = await ev(A, "() => { var T=C.V5.Tower, bad=[]; for (var f=1; f<=150; f++){ if(!(T.goal(f) < Math.min(30, 8+Math.floor(f/3)))) bad.push(f); } return {g1:T.goal(1), g30:T.goal(30), g100:T.goal(100), bad:bad, max:T.SPAWN_MAX, gap:T.SPAWN_GAP}; }")
        ok(not tg['bad'] and tg['g1'] < 8 and tg['g100'] <= 20, 'Tower.goal(f) < 기존 min(30, 8+floor(f/3)) (1~150층 전부)', json.dumps(tg))
        ok(tg['max'] > 14 and tg['gap'][1] < 1.0, '스폰 최대 > 14 · 재생성 간격 < 기존 1.0~2.2초', json.dumps(tg))
        await ev(A, "() => { var p=C.Game.player; p.level=20; C.V5.Tower.start(1); }")
        ok(await wait_for(A, "() => C.Game.world && C.Game.world.tower && C.Game.world.tower.floor === 1"), '탑 1층 입장')
        sp = await ev(A, "() => { var w=C.Game.world; return {spawn:w.zone.spawn, alive:w.monsters.filter(function(m){return !m.dead}).length, goal:w.tower.goal}; }")
        ok(sp['spawn'] > 14 and sp['alive'] > 14 and sp['goal'] == 5, '층 동시 스폰 %d마리 (> 14) · 목표 %d마리' % (sp['alive'], sp['goal']), json.dumps(sp))
        await ev(A, "() => { var w=C.Game.world; w.tower.goal = 999; w.monsters.forEach(function(m){ if(!m.dead){ m.dead=true; } }); w.monsters=[]; w.v6t0=w.time; }")
        await wait_for(A, "() => C.Game.world.time - C.Game.world.v6t0 >= 2.0", 30000)
        rate = await ev(A, "() => { var w=C.Game.world; return {alive:w.monsters.filter(function(m){return !m.dead}).length, gameSec:Math.round((w.time-w.v6t0)*100)/100}; }")
        ok(rate['alive'] >= 4, '전멸 후 게임 시간 2초 내 재생성 %d마리 (기존: 간격 1.0~2.2초 · 1마리씩 → 최대 2)' % rate['alive'], json.dumps(rate))
        await ev(A, "() => { var w=C.Game.world; w.tower.goal = C.V5.Tower.goal(1); for (var i=0;i<30 && !w.tower.done;i++){ var m=w.monsters.find(function(x){return !x.dead}); if(!m){ C.Game.spawnMonster(w,false); continue; } C.Combat.killMonster(w, m); } }")
        ok(await wait_for(A, "() => !!document.getElementById('tower-next')", 4000), '5마리 처치 → 1층 돌파')
        await A.screenshot(path=SHOTS + '/03_tower.png')
        ok(await ev(A, "() => C.Game.player.questBook.daily.prog.d_tower === 1"), '탑 돌파 → 일일 탑 퀘스트 진행 연동')
        await ev(A, "() => { C.UI.close(); C.Game.toLobby(); }")
        await A.wait_for_timeout(300)

        print('\n[F3] 파괴 의식 후 대장간 유지', flush=True)
        await ev(A, "() => { var p=C.Game.player; var ws=C.W.equippedState(p); ws.lv=25; ws.best=25; ws.broken=false; C.UI.openForge(); }")
        await wait_for(A, "() => !!document.getElementById('forge-scrolls')")
        d0 = await ev(A, "() => C.Game.player.destroyCount||0")
        await A.click("button:has-text('파괴 의식')")
        await wait_for(A, "() => !!document.getElementById('confirm-no')")
        await A.click('#confirm-no')
        ok(await wait_for(A, "() => C.UI.modalOpen && !!document.getElementById('forge-scrolls') && document.querySelector('#modal-root .modal-h h3').textContent.indexOf('대장간')>=0", 3000), '취소 → 대장간 화면 복귀 (마을로 나가지 않음)')
        await A.click("button:has-text('파괴 의식')")
        await wait_for(A, "() => !!document.getElementById('confirm-yes')")
        await A.click('#confirm-yes')
        ok(await wait_for(A, "() => C.UI.modalOpen && !!document.getElementById('forge-scrolls') && C.UI.screen==='lobby'", 3000), '확인 → 모달이 닫히지 않고 대장간 화면 유지')
        fs = await ev(A, "(d0) => ({broken:C.W.equippedState(C.Game.player).broken, txt:document.querySelector('.fclub-lv').textContent, dc:C.Game.player.destroyCount, d0:d0, restoreBtn:!!Array.from(document.querySelectorAll('#modal-root button')).find(function(b){return b.textContent.indexOf('복원의 주문서')>=0})})", d0)
        ok(fs['broken'] and '파괴됨' in fs['txt'] and fs['dc'] == d0 + 1 and fs['restoreBtn'], '대장간 즉시 갱신: 파괴됨 표시 · 파괴 횟수 +1 · 복원 버튼', json.dumps(fs, ensure_ascii=False))
        await A.screenshot(path=SHOTS + '/04_forge_after_shatter.png')
        ok(not [e for e in errors['A'] if 'FX' in e], '파괴 의식 확인 후 ReferenceError(FX) 없음')

        print('\n[F6] 대장간 각성의 주문서 표시 · 사용', flush=True)
        await ev(A, "() => { var p=C.Game.player; C.Prog.giveItem(p,'scroll_awaken',3); C.Prog.giveItem(p,'scroll_luck',2); C.Prog.giveItem(p,'scroll_restore',1); C.UI.refresh(); }")
        hd = await ev(A, "() => ({awk:+document.getElementById('fs-awaken').textContent, luck:+document.getElementById('fs-luck').textContent, rest:+document.getElementById('fs-restore').textContent, prot:document.getElementById('fs-protect')!==null, dis:document.getElementById('forge-awaken').disabled, title:document.getElementById('forge-awaken').title})")
        ok(hd['awk'] == 3 and hd['rest'] >= 1 and hd['luck'] >= 2 and hd['prot'], '대장간 상단: 축복·복원 + 각성의 주문서 보유량 표시', json.dumps(hd, ensure_ascii=False))
        ok(hd['dis'] and '파괴' in hd['title'], '파괴된 무기 → 각성 버튼 비활성 (기존 규칙)', hd['title'])
        r = await ev(A, "() => C.Prog.useItem(C.Game.player,'scroll_awaken')")
        ok(not r['ok'], '규칙 재확인: 파괴 무기 사용 시 거부', r['msg'])
        await A.click("button:has-text('복원의 주문서 사용')")
        await A.wait_for_timeout(200)
        lv0 = await ev(A, "() => C.W.equippedState(C.Game.player).lv")
        await A.click('#forge-awaken')
        aw = await ev(A, "() => ({lv:C.W.equippedState(C.Game.player).lv, n:C.Prog.countItem(C.Game.player,'scroll_awaken'), shown:+document.getElementById('fs-awaken').textContent, forge:!!document.getElementById('forge-scrolls'), log:document.getElementById('forge-log').textContent})")
        ok(aw['lv'] == lv0 + 3 and aw['n'] == 2 and aw['shown'] == 2 and aw['forge'] and '각성' in aw['log'], '각성 사용: 장착 무기 +%d → +%d · 보유 3→2 · 대장간 유지 · 강화 기록' % (lv0, aw['lv']), json.dumps(aw, ensure_ascii=False))
        await ev(A, "() => { var ws=C.W.equippedState(C.Game.player); ws.lv=98; C.UI.refresh(); }")
        await A.click('#forge-awaken')
        ok(await ev(A, "() => C.W.equippedState(C.Game.player).lv") == 99, '+98 → 각성 → +99 (상한 99 유지)')
        ok(await ev(A, "() => document.getElementById('forge-awaken').disabled"), '+99 → 각성 버튼 비활성')
        await A.screenshot(path=SHOTS + '/05_forge_awaken.png')
        await ev(A, "() => { var ws=C.W.equippedState(C.Game.player); ws.lv=12; C.UI.close(); }")

        print('\n[F4] 장비 — 티어 확장 · 신규 부위 · 옵션 · 세트', flush=True)
        await ev(A, "() => C.UI.renderLobby()")
        await A.click('#btn-gear6')
        ok(await wait_for(A, "() => document.querySelectorAll('.v6-gear[data-gear]').length === 6"), '장비 탭: 6부위 (갑옷·장갑·장화 + 투구·목걸이·반지)')
        gt = await ev(A, "() => ['armor','gloves','boots','helm','neck','ring'].map(function(s){return C.DATA.GEAR_TIERS[s].length})")
        ok(gt == [7, 7, 7, 7, 7, 7], '모든 부위 7티어 (기존 4티어 → 심연·크로노·초월 추가)', gt)
        orig4 = await ev(A, "() => C.DATA.GEAR_TIERS.armor.slice(0,4).map(function(t){return [t.name,t.mul]})")
        ok(orig4 == [['가죽 갑옷', 1.0], ['사슬 갑옷', 1.7], ['강철 갑옷', 2.6], ['용비늘 갑옷', 3.8]], '기존 4티어 수치 그대로', json.dumps(orig4, ensure_ascii=False))
        await ev(A, "() => { var p=C.Game.player; p.gold=5e8; p.stones=1e5; p.level=80; ['mat_slime','mat_goblin','mat_forest','mat_lava','mat_rift','relic_shard'].forEach(function(k){C.Prog.giveItem(p,k,500)}); C.UI.refresh(); }")
        h0 = await ev(A, "() => Math.round(C.Stats.compute(C.Game.player).hpMax)")
        for _ in range(4): await A.click('.v6-gear[data-gear="helm"] .gear-enh')
        h1 = await ev(A, "() => ({hp:Math.round(C.Stats.compute(C.Game.player).hpMax), lv:C.Game.player.gear.helm})")
        ok(h1['lv'] >= 2 and h1['hp'] > h0, '신규 투구 강화 → 최대 체력 상승', json.dumps([h0, h1]))
        await ev(A, "() => { var p=C.Game.player; p.gearTier.armor=3; C.UI.refresh(); }")
        await A.click('.v6-gear[data-gear="armor"] .gear-up')
        ok(await ev(A, "() => C.Game.player.gearTier.armor") == 3, '심연 티어: 보스 핵 없으면 티어업 거부')
        await ev(A, "() => { var p=C.Game.player; C.Prog.giveItem(p,'core_frost',3); C.Prog.giveItem(p,'core_gear',1); C.UI.refresh(); }")
        await A.click('.v6-gear[data-gear="armor"] .gear-up')
        t4 = await ev(A, "() => { var p=C.Game.player; return {tier:p.gearTier.armor, name:C.DATA.GEAR_TIERS.armor[p.gearTier.armor].name, cores:[C.Prog.countItem(p,'core_frost'),C.Prog.countItem(p,'core_gear')], opts:(p.gearOpts.armor||[]).length}; }")
        ok(t4['tier'] == 4 and t4['name'] == '심연 갑옷' and t4['cores'] == [0, 0] and t4['opts'] == 2, '보스 핵 소모 → 심연 갑옷(티어 5) · 추가 옵션 2줄 자동 부여', json.dumps(t4, ensure_ascii=False))
        o1 = await ev(A, "() => JSON.stringify(C.Game.player.gearOpts.armor)")
        sh0 = await ev(A, "() => C.Prog.countItem(C.Game.player,'relic_shard')")
        await A.click('.v6-gear[data-gear="armor"] .gear-roll')
        o2 = await ev(A, "() => ({o:JSON.stringify(C.Game.player.gearOpts.armor), n:C.Game.player.gearOpts.armor.length, sh:C.Prog.countItem(C.Game.player,'relic_shard'), txt:document.querySelector('.v6-gear[data-gear=\"armor\"] .gear-opts').textContent})")
        ok(o2['n'] == 2 and o2['sh'] == sh0 - 5 and len(o2['txt']) > 4, '옵션 재설정: 유물 파편 소모 · 2줄 재추첨 · 표시', json.dumps(o2, ensure_ascii=False)[:160])
        await ev(A, "() => { var p=C.Game.player; p.gear.armor=15; C.UI.refresh(); }")
        for _ in range(6): await A.click('.v6-gear[data-gear="armor"] .gear-enh')
        a16 = await ev(A, "() => C.Game.player.gear.armor")
        ok(a16 > 15, '강화 한도 확장: +15 → +%d (최대 +25)' % a16)
        ok(await ev(A, "() => { var p=C.Game.player; p.gear.armor=25; return C.Enhance.gearAttempt(p,'armor').ok === false; }"), '+25 최대 → 거부')
        s0 = await ev(A, "() => { var p=C.Game.player; ['gloves','boots','helm','neck','ring'].forEach(function(s){p.gearTier[s]=0}); p.gearOpts={}; return C.Stats.compute(p).atk; }")
        s1 = await ev(A, "() => { var p=C.Game.player; ['armor','gloves','boots','helm','neck','ring'].forEach(function(s){p.gearTier[s]=3}); var ss=C.V6.Gear.setState(p); C.UI.refresh(); return {atk:C.Stats.compute(p).atk, s3:ss.s3&&ss.s3.name, s6:ss.s6&&ss.s6.name, ui:document.getElementById('gear-set').textContent}; }")
        ok(s1['s3'] == '용비늘 세트' and s1['s6'] == '용비늘 세트' and s1['atk'] > s0 * 1.1 and '용비늘 세트' in s1['ui'], '6부위 용비늘 → 3/6세트 효과 발동 (공격 +6%+6%)', json.dumps({'s0': round(s0), 's1': round(s1['atk']), 's3': s1['s3']}, ensure_ascii=False))
        await A.screenshot(path=SHOTS + '/06_gear.png')
        gc = await cloud(A)
        ok(gc['gearTier']['ring'] == 3 and gc['gear']['armor'] == 25 and 'helm' in gc['gear'] and isinstance(gc.get('gearOpts'), dict), '장비 신규 필드 서버 세이브 동기화', json.dumps({'tier': gc['gearTier'], 'gear': gc['gear']}))
        await ev(A, "() => C.UI.close()")

        print('\n[F5] 신규 던전 보스 4종', flush=True)
        bl = await ev(A, "() => { var D=C.DATA; var n=D.BOSSES.filter(function(b){return b.v6}); return {total:D.BOSSES.length, dungeon:D.BOSSES.filter(function(b){return b.kind==='dungeon'}).length, ids:n.map(function(b){return b.id}), orig11:C.V6.Bosses.ORIGINAL.length, story:n.every(function(b){return !!D.STORY[b.intro]}), lore:n.every(function(b){return !!D.LORE[b.id]}), titles:C.V6.Bosses.TITLES.every(function(t){return !!C.Titles.MAP[t.id]}), types:[].concat.apply([], n.map(function(b){return b.patterns.map(function(p){return p.type})})).filter(function(t){return t.indexOf('v6')===0}).filter(function(t,i,a){return a.indexOf(t)===i}) }; }")
        ok(bl['total'] == 15 and bl['orig11'] == 11 and bl['dungeon'] == 10 and bl['ids'] == ['frostqueen', 'clockwork', 'abyssking', 'timeweaver'], '보스 11종 → 15종 (신규 던전 4) · 기존 11종 유지', json.dumps(bl))
        ok(bl['story'] and bl['lore'] and bl['titles'] and len(bl['types']) == 5, '전용 스토리 · 연대기(도감) · 칭호 5종 · 고유 패턴 5종', json.dumps(bl['types']))
        await ev(A, "() => { C.UI.renderLobby(); C.UI.openBossList(); }")
        ok(await wait_for(A, "() => document.querySelectorAll('#modal-root .job-choice').length === 15 && document.querySelector('#modal-root .modal-h .sub').textContent.indexOf('던전 10')>=0"), '보스 목록에 15종 표시 (던전 10 · 필드 5)')
        await ev(A, "() => { C.UI.close(); var p=C.Game.player; p.level=40; C.Settings.data.skipStory=true; C.GM && (C.GM.god=false); C.Game.startBoss('frostqueen'); }")
        ok(await wait_for(A, "() => C.Game.world && C.Game.world.boss && C.Game.world.boss.def.id==='frostqueen'", 6000), '빙결의 여제 던전 입장')
        pick = """(type) => { var w=C.Game.world, b=w.boss; for (var i=0;i<400;i++){ C.Boss.choosePattern(w,b); if (b.pat.type===type) return true; } return false; }"""
        ok(await ev(A, pick, 'v6rings'), '고유 패턴 선택: 서리 고리(v6rings)')
        await ev(A, "() => { var w=C.Game.world, b=w.boss; b.telegraph=0.7; }")
        await A.wait_for_timeout(250)
        await A.screenshot(path=SHOTS + '/07_boss_rings_telegraph.png')
        ring = await ev(A, """() => { var w=C.Game.world, b=w.boss, pl=w.player; pl.iframe=0; b.state='windup';
            pl.x=b.x+170; pl.y=b.y; pl.hp=pl.stats.hpMax; var h0=pl.hp; var keep=b.pat; C.Boss.fire(w,b); var safe=pl.hp===h0;
            b.pat=keep; b.state='windup'; pl.iframe=0; pl.x=b.x+40; pl.y=b.y; var h1=pl.hp; C.Boss.fire(w,b); var hit=pl.hp<h1; return {safe:safe, hit:hit, last:C.V6.Bosses.lastFire.type}; }""")
        ok(ring['safe'] and ring['hit'] and ring['last'] == 'v6rings', '동심원 충격파: 안전 고리(170px)는 무피해 · 내부 고리(40px)는 피격', json.dumps(ring))
        ok(await ev(A, pick, 'v6spiral'), '나선 탄막 선택')
        sp2 = await ev(A, "async () => { var w=C.Game.world, b=w.boss; var n0=w.projs.length; C.Boss.fire(w,b); await new Promise(function(r){setTimeout(r,900)}); return {n0:n0, n1:w.projs.length}; }")
        ok(sp2['n1'] > sp2['n0'], '나선 탄막: 시간차 투사체 생성', json.dumps(sp2))
        await ev(A, "() => { C.Game.toLobby(); }")
        await A.wait_for_timeout(300)
        await ev(A, "() => { var p=C.Game.player; p.level=70; C.Game.startBoss('clockwork'); }")
        await wait_for(A, "() => C.Game.world && C.Game.world.boss && C.Game.world.boss.def.id==='clockwork'", 6000)
        ok(await ev(A, pick, 'v6grid'), '태엽 거신: 격자 폭격(v6grid) 선택 · 격자 생성')
        await ev(A, "() => { C.Game.world.boss.telegraph=0.8; }")
        await A.wait_for_timeout(250)
        await A.screenshot(path=SHOTS + '/08_boss_grid_telegraph.png')
        grid = await ev(A, """async () => { var w=C.Game.world, b=w.boss, pl=w.player; var on=b.v6cells.filter(function(c){return c.on})[0], off=b.v6cells.filter(function(c){return !c.on})[0];
            pl.iframe=0; pl.x=on.x+on.s/2; pl.y=on.y+on.s/2; pl.hp=pl.stats.hpMax; var h0=pl.hp; C.Boss.fire(w,b); var hit1=pl.hp<h0;
            pl.x=off.x+off.s/2; pl.y=off.y+off.s/2; pl.iframe=0; b.stun=30; w.v6h1=pl.hp; return {cells:b.v6cells.length, hit1:hit1}; }""")
        await wait_for(A, "() => !C.Game.world.boss.v6cells2", 20000)
        grid['hit2'] = await ev(A, "() => C.Game.world.player.hp < C.Game.world.v6h1")
        ok(grid['cells'] == 25 and grid['hit1'] and grid['hit2'], '격자 폭격 2파: 1파(표시 칸) 피격 → 2파(반대 칸) 피격', json.dumps(grid))
        oc = await ev(A, "() => { var w=C.Game.world, b=w.boss; b.v6oc=0; b.state='idle'; C.Boss.update(w,b,0.016); var on=!!b.v6ocOn; b.v6ocOn=0.01; C.Boss.update(w,b,0.05); return {on:on, stun:b.stun>0}; }")
        ok(oc['on'] and oc['stun'], '고유 기믹 과부하 → 과열 기절(공격 기회)', json.dumps(oc))
        await ev(A, "() => C.Game.toLobby()")
        await A.wait_for_timeout(300)
        await ev(A, "() => { var p=C.Game.player; p.level=100; C.Game.startBoss('abyssking'); }")
        await wait_for(A, "() => C.Game.world && C.Game.world.boss && C.Game.world.boss.def.id==='abyssking'", 6000)
        ok(await ev(A, pick, 'v6vortex'), '심연의 군주: 중력 소용돌이(v6vortex) 선택')
        vx = await ev(A, "() => { var w=C.Game.world, b=w.boss, pl=w.player; C.Boss.fire(w,b); var v=b.v6pull; pl.x=v.x+250; pl.y=v.y; var d0=Math.hypot(pl.x-v.x,pl.y-v.y); for (var i=0;i<20;i++) C.Boss.update(w,b,0.05); var d1=Math.hypot(pl.x-v.x,pl.y-v.y); return {d0:d0, d1:d1}; }")
        ok(vx['d1'] < vx['d0'] - 50, '소용돌이: 플레이어를 중심으로 끌어당김', json.dumps(vx))
        await ev(A, "() => C.Game.toLobby()")
        await A.wait_for_timeout(300)
        await ev(A, "() => { var p=C.Game.player; p.level=40; C.Game.startBoss('frostqueen'); }")
        await wait_for(A, "() => C.Game.world && C.Game.world.boss && C.Game.world.boss.def.id==='frostqueen'", 6000)
        ice = await ev(A, "() => { var w=C.Game.world, b=w.boss; b.hp=b.maxHp*0.55; C.Boss.update(w,b,0.016); return {shield:b.shield>0, adds:w.monsters.filter(function(m){return !m.dead && m.id==='v6_icicle'}).length}; }")
        ok(ice['shield'] and ice['adds'] == 2, '빙결의 여제 기믹: 체력 60% → 얼음 갑옷(보호막) + 얼음 수정 2', json.dumps(ice))
        core0 = await ev(A, "() => C.Prog.countItem(C.Game.player,'core_frost')")
        await ev(A, "() => { var w=C.Game.world; C.Boss.kill(w, w.boss); }")
        ok(await wait_for(A, "() => C.UI.modalOpen && C.Game.player.bosses.frostqueen && C.Game.player.bosses.frostqueen.clears===1", 6000), '처치 → 결과 창 · 처치 기록')
        rw = await ev(A, "(c0) => { var p=C.Game.player; C.Titles.check(p, true); return {core:C.Prog.countItem(p,'core_frost')-c0, title:C.Titles.has(p,'v6_frost'), q:p.questBook.daily.prog.d_boss}; }", core0)
        ok(rw['core'] >= 2 and rw['title'] and rw['q'] >= 1, '전용 보상: 빙결 핵 +%d · 칭호 「얼음을 깬 자」 · 일일 보스 퀘스트 연동' % rw['core'], json.dumps(rw))
        await A.screenshot(path=SHOTS + '/09_boss_clear.png')
        await ev(A, "() => { C.UI.close(); C.Game.toLobby(); }")
        await A.wait_for_timeout(400)
        await ev(A, "() => C.UI.openCodex('lore')")
        await A.wait_for_timeout(300)
        lore = await ev(A, "() => { var t=document.getElementById('modal-root').innerText; return t.indexOf('빙결의 여제')>=0 && t.indexOf('봄비')>=0; }")
        ok(lore, '도감(연대기)에 신규 보스 기록 해금')
        await ev(A, "() => C.UI.close()")
        ok(await ev(A, "() => { C.UI.renderLobby(); var t=document.querySelector('#btn-bosslist .ab-tag'); return t && /\\/ 15$/.test(t.textContent); }"), '로비 보스 던전 카운트 N / 15')

        print('\n[F8] 유저 간 선물 (2 브라우저 · 온라인 WS)', flush=True)
        await ev(A, "() => { var p=C.Game.player; p.level=12; p.gold=200000; p.stones=900; p.rebirth.shards=40; C.Prog.giveItem(p,'scroll_luck',5); C.UI.renderLobby(); }")
        await ev(B, "() => C.UI.renderLobby()")
        bg0 = await ev(B, "() => ({g:C.Game.player.gold, s:C.Game.player.stones, l:C.Prog.countItem(C.Game.player,'scroll_luck'), sh:C.Game.player.rebirth.shards})")
        await A.click('#btn-gift')
        ok(await wait_for(A, "() => !!document.getElementById('gift-form')"), '선물 창 (보내기 · 선물함 · 보낸 기록)')
        async def fill_send(to, gold='', stones='', shards='', item='', qty='', msg=''):
            await A.fill('#gift-to', to); await A.fill('#gift-gold', gold); await A.fill('#gift-stones', stones); await A.fill('#gift-shards', shards)
            await A.select_option('#gift-item', item); await A.fill('#gift-qty', qty); await A.fill('#gift-msg', msg)
            await A.click('#gift-send')
            await wait_for(A, "() => C.Gift.last && !C.Gift.busy", 8000)
            r = await ev(A, "() => { var x=C.Gift.last; C.Gift.last=null; return {ok:x.ok, msg:x.msg||'', code:x.code||'', out:(document.getElementById('gift-out')||{}).textContent}; }")
            return r
        r = await fill_send(UB, gold='-50')
        ok(not r['ok'] and '정수' in r['msg'], '음수 입력 → 차단', r['msg'])
        r = await fill_send(UB, gold='1.5')
        ok(not r['ok'], '소수 입력 → 차단', r['msg'])
        r = await fill_send(UB, gold='99999999')
        ok(not r['ok'] and '부족' in r['msg'], '보유량 초과 → 차단', r['msg'])
        r = await fill_send(UA, gold='10')
        ok(not r['ok'] and '자기 자신' in r['msg'], '자기 자신 → 차단', r['msg'])
        r = await fill_send('nobody' + SUF, gold='10')
        ok(not r['ok'] and r['code'] == 'unknown_recipient', '존재하지 않는 유저 → 서버 404 안내', r['msg'])
        r = await fill_send(UB)
        ok(not r['ok'], '빈 선물 → 차단', r['msg'])
        ga0 = await ev(A, "() => ({g:C.Game.player.gold, s:C.Game.player.stones, l:C.Prog.countItem(C.Game.player,'scroll_luck'), sh:C.Game.player.rebirth.shards})")
        r = await fill_send(UB, gold='12345', stones='77', shards='9', item='scroll_luck', qty='2', msg='v2.4 선물!')
        ok(r['ok'] and '전송 완료' in r['out'], 'A → B 선물 전송 성공', r['out'])
        ga1 = await ev(A, "() => ({g:C.Game.player.gold, s:C.Game.player.stones, l:C.Prog.countItem(C.Game.player,'scroll_luck'), sh:C.Game.player.rebirth.shards, seq:C.Game.player.v6giftSeq})")
        ok(ga1['g'] == ga0['g'] - 12345 and ga1['s'] == ga0['s'] - 77 and ga1['l'] == ga0['l'] - 2 and ga1['sh'] == ga0['sh'] - 9 and ga1['seq'] == 1, 'A 로컬 차감 (골드·강화석·파편·아이템) · 원장 seq', json.dumps([ga0, ga1]))
        ca = await cloud(A)
        ok(ca['gold'] == ga1['g'] and ca['stones'] == ga1['s'] and ca['items']['scroll_luck'] == ga1['l'] and ca['rebirth']['shards'] == ga1['sh'], 'A 서버 저장 세이브도 동일 차감 (서버 권위)', json.dumps([ca['gold'], ca['stones']]))
        ok(await wait_for(B, "() => C.Gift.pending >= 1 && C.Gift.lastPush && C.Gift.lastPush.gold === 12345", 6000), 'B 실시간 WS 수신 (userGift)')
        ok(await wait_for(B, "() => Array.from(document.querySelectorAll('.toast')).some(function(t){return t.textContent.indexOf('선물을 보냈습니다')>=0}) && !!document.getElementById('gift-dot')", 4000), 'B 화면: 선물 도착 토스트 + 선물 버튼 배지')
        await B.screenshot(path=SHOTS + '/10_gift_push_B.png')
        await B.click('#btn-gift')
        await B.click('.gift-tabs button[data-gtab="inbox"]')
        ok(await wait_for(B, "() => document.querySelectorAll('#gift-inbox .gift-row').length === 1 && document.getElementById('gift-inbox').textContent.indexOf('v2.4 선물!')>=0", 6000), 'B 선물함: 보낸 사람 · 내용 · 메시지')
        await B.screenshot(path=SHOTS + '/11_gift_inbox_B.png')
        await B.click('#gift-inbox .gift-claim')
        ok(await wait_for(B, "() => C.Gift.last && C.Gift.last.ok && C.Gift.last.n === 1", 8000), 'B 선물 받기')
        bg1 = await ev(B, "() => ({g:C.Game.player.gold, s:C.Game.player.stones, l:C.Prog.countItem(C.Game.player,'scroll_luck'), sh:C.Game.player.rebirth.shards})")
        ok(bg1['g'] == bg0['g'] + 12345 and bg1['s'] == bg0['s'] + 77 and bg1['l'] == bg0['l'] + 2 and bg1['sh'] == bg0['sh'] + 9, 'B 로컬 지급 정확', json.dumps([bg0, bg1]))
        cb = await cloud(B)
        ok(cb['gold'] == bg1['g'] and cb['stones'] == bg1['s'] and cb['v6giftSeq'] == 1, 'B 서버 저장 세이브 지급 반영', json.dumps([cb['gold'], cb.get('v6giftSeq')]))
        gid = await ev(B, "async () => { var r = await C.Net.api('/api/gifts', null, 'GET'); return (r.data.mail||[]).length; }")
        dbl = await ev(B, "async () => { var r = await C.Net.api('/api/gifts/claim', {mail:true, mailIds:['nope'], slot:0}, 'POST'); return {s:r.status, c:r.code}; }")
        ok(gid == 0 and dbl['s'] == 409, '선물함 비움 · 중복/없는 선물 수령 → 409', json.dumps(dbl))
        await ev(B, "() => C.UI.close()")
        await ev(A, "() => C.UI.close()")

        print('\n[F8] 오프라인 선물함 (B 종료 → 캐릭터 이름으로 전송 → 재접속 수령)', flush=True)
        await ctxB.close()
        await A.wait_for_timeout(800)
        await ev(A, "() => C.Gift.open('send')")
        await wait_for(A, "() => !!document.getElementById('gift-form')")
        r = await fill_send(CHAR_B, gold='5000', item='scroll_luck', qty='1', msg='오프라인 선물')
        live = await ev(A, "() => C.Gift.sent.length ? true : false")
        ok(r['ok'] and '선물함 보관' in (await ev(A, "() => Array.from(document.querySelectorAll('.toast')).map(function(t){return t.textContent}).join('|')")), 'B 오프라인 → 캐릭터 이름으로 전송 · "선물함 보관"', r['out'])
        await ev(A, "() => C.UI.close()")
        ctxB2 = await browser.new_context(viewport={'width': 1280, 'height': 860})
        B2 = await ctxB2.new_page(); attach(B2, 'B2')
        await B2.goto(URL)
        await wait_for(B2, "() => C.Net && C.Net.online === true", 15000)
        ok(await login_ui(B2, UB, 'pw1234'), 'B 재접속 로그인')
        ok(await enter_slot(B2), 'B 캐릭터 입장')
        ok(await wait_for(B2, "() => C.Gift.pending === 1", 8000), '재접속 → 대기 선물 1건 (선물함)')
        bg2 = await ev(B2, "() => C.Game.player.gold")
        await ev(B2, "() => C.Gift.open('inbox')")
        await wait_for(B2, "() => document.querySelectorAll('#gift-inbox .gift-row').length === 1", 6000)
        await B2.click('#gift-claim-all')
        ok(await wait_for(B2, "() => C.Gift.last && C.Gift.last.ok && C.Gift.last.n === 1", 8000) and await ev(B2, "() => C.Game.player.gold") == bg2 + 5000, '오프라인 선물 "모두 받기" → +5,000 G')
        cb2 = await cloud(B2)
        ok(cb2['gold'] == bg2 + 5000 and cb2['v6giftSeq'] == 2, '서버 세이브 반영 (원장 seq 2)', json.dumps([cb2['gold'], cb2.get('v6giftSeq')]))
        await B2.screenshot(path=SHOTS + '/12_gift_offline_claim.png')
        await ev(B2, "() => C.UI.close()")
        hist = await ev(A, "async () => { await C.Gift.refresh(); return C.Gift.sent.length; }")
        ok(hist >= 2, '보낸 기록 2건', hist)

        print('\n[M] 모바일 뷰포트 (375 · 414) — 신규 창 가로 넘침 없음', flush=True)
        for wdt in (375, 414):
            ctxM = await browser.new_context(viewport={'width': wdt, 'height': 812}, has_touch=True, is_mobile=True, device_scale_factor=2)
            M = await ctxM.new_page(); attach(M, 'M%d' % wdt)
            await M.goto(URL)
            await wait_for(M, "() => C.Net && C.Net.online === true", 15000)
            await login_ui(M, UB, 'pw1234', click=M.tap)
            await enter_slot(M, click=M.tap)
            for opener, sel in (("C.Quests.open('daily')", '.q6-row'), ("C.Gift.open('send')", '#gift-form'), ("C.PatchNotes.open()", '.pn-item'), ("C.V6.Gear.open()", '.v6-gear'), ("C.UI.openForge()", '#forge-awaken')):
                await ev(M, "() => C.UI.close()")
                await ev(M, "() => " + opener)
                await wait_for(M, "(s) => !!document.querySelector(s)", 4000, sel)
                ov = await ev(M, "() => { var m=document.querySelector('#modal-root .modal'); var b=document.getElementById('modal-body'); return {mw:m?m.getBoundingClientRect().width:0, vw:window.innerWidth, sw:b?b.scrollWidth:0, cw:b?b.clientWidth:0}; }")
                ok(ov['mw'] <= ov['vw'] + 1 and ov['sw'] <= ov['cw'] + 2, '%dpx %s: 화면 안에 표시 · 가로 스크롤 없음' % (wdt, opener.split('(')[0]), json.dumps(ov))
            await M.screenshot(path=SHOTS + '/13_mobile_%d.png' % wdt)
            await ctxM.close()

        await browser.close()

    real_errors = {k: [e for e in v if 'favicon' not in e and 'ERR_CONNECTION' not in e and 'Failed to load resource' not in e] for k, v in errors.items()}
    ok(sum(len(v) for v in real_errors.values()) == 0, 'JS 콘솔/페이지 에러 0', json.dumps(real_errors, ensure_ascii=False)[:600])
    n_pass = sum(1 for r in results if r[0]); n_fail = len(results) - n_pass
    print('\n%d PASS / %d FAIL' % (n_pass, n_fail))
    with open(os.path.join(SHOTS, 'e2e_v24_result.json'), 'w') as f:
        json.dump([{'ok': r[0], 'label': r[1], 'extra': str(r[2])} for r in results], f, ensure_ascii=False, indent=1)
    sys.exit(1 if n_fail else 0)

asyncio.run(main())
