# 크로노 RPG v2.1 E2E — 실제 Chromium 2클라이언트 (Playwright)
import asyncio, json, os, sys, time
from playwright.async_api import async_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:3111')
URL = BASE + '/?server=' + BASE
SHOTS = os.environ.get('SHOTS', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots'))
os.makedirs(SHOTS, exist_ok=True)
results = []
errors = {}

def ok(cond, label, extra=''):
    results.append((bool(cond), label, extra))
    print(('PASS' if cond else 'FAIL') + ' — ' + label + ((' (' + str(extra) + ')') if extra != '' else ''), flush=True)

async def ev(page, js, arg=None):
    return await page.evaluate(js, arg) if arg is not None else await page.evaluate(js)

async def wait_for(page, js, timeout=8000):
    try:
        await page.wait_for_function(js, timeout=timeout)
        return True
    except Exception:
        return False

def attach(page, name):
    errors[name] = []
    page.on('pageerror', lambda e: errors[name].append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors[name].append('console: ' + m.text) if m.type == 'error' else None)

async def end_story(page):
    for _ in range(30):
        open_ = await ev(page, "() => !!(document.getElementById('story-root') && document.getElementById('story-root').innerHTML)")
        if not open_: break
        await ev(page, "() => { try { C.UI.storyEnd(); } catch(e){} }")
        await page.wait_for_timeout(100)
    await ev(page, "() => { try { if (C.UI.tut) { C.UI.tut.active=false; } var p=C.Game.player; if(p&&p.tutorial){p.tutorial.active=false;p.tutorial.done=true;} C.UI.tutRender&&C.UI.tutRender(); if (C.UI.screen==='game' && C.Game.world && !C.Game.world.multi) C.Game.toLobby(); } catch(e){} }")
    await page.wait_for_timeout(300)
    await page.evaluate("() => { try { C.UI.close(); } catch(e){} }")

async def login_ui(page, user, pw):
    await page.fill('#login-user', user)
    await page.fill('#login-pass', pw)
    await page.click('text=입장하기')
    return await wait_for(page, "() => C.UI.screen === 'slots'", 12000)

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        ctxA = await browser.new_context(viewport={'width': 1440, 'height': 900})
        ctxB = await browser.new_context(viewport={'width': 1280, 'height': 860})
        A = await ctxA.new_page(); attach(A, 'A')
        B = await ctxB.new_page(); attach(B, 'B')

        # ───────── A: 회원가입 ─────────
        print('\n[A] 회원가입 · 캐릭터 생성 커스터마이즈', flush=True)
        await A.goto(URL)
        ok(await wait_for(A, "() => C.Net && C.Net.online === true", 15000), '서버 온라인 연결')
        await A.click('#tab-signup')
        await A.fill('#signup-user', 'tester1')
        await A.fill('#signup-pass', 'pw1234')
        await A.fill('#signup-pass2', 'pw1234')
        await A.click('text=계정 만들기')
        ok(await wait_for(A, "() => C.UI.screen === 'slots'", 12000), '회원가입 → 슬롯 화면')

        # 생성 화면 커스터마이즈
        await A.click('.slot-card.empty >> nth=0')
        ok(await wait_for(A, "() => !!document.getElementById('cz-canvas') && !!document.getElementById('new-char-name')"), '생성 화면에 커스터마이즈 + 실시간 캔버스')
        await A.wait_for_timeout(300)
        px1 = await ev(A, "() => { var c=document.getElementById('cz-canvas'); var d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; var n=0; for(var i=3;i<d.length;i+=4) if(d[i]>0) n++; return n; }")
        ok(px1 > 500, '미리보기 캔버스 렌더링', px1)
        hair_n = await ev(A, "() => C.Look.HAIRS.length")
        ok(hair_n >= 6, '헤어스타일 6종 이상', hair_n)
        await A.click(".cz-chip:has-text('포니테일')")
        await A.click(".cz-chip:has-text('고양이')")
        await A.click(".cz-chip:has-text('마법사 로브')")
        await A.click(".cz-chip:has-text('긴 망토')")
        await A.click(".cz-chip:has-text('불꽃')")
        await ev(A, "() => { C.Look.set('skin','#c68a5e'); C.Look.set('hairColor','#ff7aa8'); C.Look.set('capeColor','#b8323f'); C.Look.set('outfitColor','#5a3a8a'); C.Look.set('eyeColor','#2c6cff'); }")
        await A.wait_for_timeout(200)
        d = await ev(A, "() => C.Look.draft")
        ok(d['hair'] == 'ponytail' and d['eyes'] == 'cat' and d['aura'] == 'flame' and d['outfit'] == 'robe' and d['cape'] == 'long', '선택 상태 반영(draft)', json.dumps(d))
        await A.screenshot(path=SHOTS + '/01_create_customize.png')
        await A.fill('#new-char-name', '테스터')
        await A.click('text=시작하기')
        await A.wait_for_timeout(500)
        await end_story(A)
        ok(await wait_for(A, "() => C.UI.screen === 'lobby' && C.Game.player && C.Game.player.name === '테스터'"), '캐릭터 생성 → 로비')
        app = await ev(A, "() => C.Game.player.appearance")
        ok(app and app.get('hair') == 'ponytail' and app.get('skin') == '#c68a5e' and app.get('aura') == 'flame', '생성 외형이 세이브에 저장', json.dumps(app))

        # 로비 커스터마이즈 모달
        print('\n[A] 로비 커스터마이즈 모달 · 칭호', flush=True)
        ok(await A.locator('#btn-customize').count() == 1 and await A.locator('#btn-titles').count() == 1, '로비에 커스터마이즈/칭호 버튼')
        await A.click('#btn-customize')
        ok(await wait_for(A, "() => !!document.getElementById('cz-canvas')"), '로비 커스터마이즈 모달 + 미리보기')
        await A.click(".cz-chip:has-text('트윈테일')")
        await A.click(".cz-chip:has-text('시간의 빛')")
        await A.wait_for_timeout(400)
        await A.screenshot(path=SHOTS + '/02_lobby_customize_modal.png')
        await A.click('#cz-apply')
        app2 = await ev(A, "() => C.Game.player.appearance")
        ok(app2['hair'] == 'twin' and app2['aura'] == 'chrono', '로비에서 외형 변경 적용', json.dumps(app2))

        # 칭호
        await ev(A, "() => { var p=C.Game.player; p.level=10; C.Titles.check(p, true); }")
        owned = await ev(A, "() => C.Game.player.titles.owned")
        ok('lv10' in owned, '레벨 조건 칭호 해금(lv10)', owned)
        await ev(A, "() => { C.Enhance && C.bus.emit('enhanced', {outcome:'success'}); }")
        await A.click('#btn-titles')
        ok(await wait_for(A, "() => document.querySelectorAll('.title-card').length > 10"), '칭호 모달: 목록·조건 표시')
        cond_txt = await A.locator('.title-card >> nth=0').inner_text()
        ok('조건' in cond_txt, '칭호 조건 텍스트', cond_txt.split('\n')[0])
        atk0 = await ev(A, "() => C.Stats.compute(C.Game.player).atk")
        await A.click(".title-card:has-text('풋내기 모험가') >> text=장착")
        exp_mul = await ev(A, "() => C.Stats.compute(C.Game.player).expMul")
        ok(abs(exp_mul - 1.01) < 1e-6 or exp_mul > 1.0, '칭호 장착 패시브(경험치 +1%) 적용', exp_mul)
        await ev(A, "() => C.UI.close()")
        badge = await A.locator('#lobby-main .char-name-row .title-badge').inner_text()
        ok('풋내기 모험가' in badge, '로비 닉네임 앞 칭호 배지', badge)
        await A.screenshot(path=SHOTS + '/03_lobby_title.png')
        # 장착 해제 시 스탯 원복
        await ev(A, "() => C.Titles.equipUI(null)")
        atk1 = await ev(A, "() => C.Stats.compute(C.Game.player).expMul")
        ok(abs(atk1 - 1.0) < 1e-9 or atk1 < exp_mul, '해제 시 보너스 제거', atk1)
        await ev(A, "() => C.Titles.equipUI('lv10')")

        # ───────── 긴급 버그: 세이브 값 유지 ─────────
        print('\n[A] 세이브 불러오기 버그 수정 검증 (레벨·골드·강화석)', flush=True)
        await ev(A, "() => { var p=C.Game.player; p.level=37; p.gold=123456; p.stones=789; p.exp=12; C.Game.autosave(); C.Auth.flushCloud(); }")
        await A.wait_for_timeout(1800)
        cloud = await ev(A, "async () => { var r = await C.Net.load(0); return r.data && r.data.data ? {lv:r.data.data.level, g:r.data.data.gold, s:r.data.data.stones} : null; }")
        ok(cloud and cloud['lv'] == 37 and cloud['g'] == 123456 and cloud['s'] == 789, '클라우드 저장값 확인', json.dumps(cloud))
        await ev(A, "() => { C.Auth.logout(); C.UI.show('login'); }")
        await A.wait_for_timeout(900)
        ok(await ev(A, "() => C.UI.screen") == 'login', '로그아웃')
        ok(await login_ui(A, 'tester1', 'pw1234'), '재로그인')
        await A.click('.slot-card.filled >> nth=0')
        await A.wait_for_timeout(500)
        await end_story(A)
        v = await ev(A, "() => { var p=C.Game.player; return {lv:p.level, g:p.gold, s:p.stones, hair:(p.appearance||{}).hair, title:p.titles&&p.titles.equipped}; }")
        ok(v['lv'] == 37, '재로그인 후 레벨 유지 (37)', v['lv'])
        ok(v['g'] == 123456, '재로그인 후 골드 유지 (123456)', v['g'])
        ok(v['s'] == 789, '재로그인 후 강화석 유지 (789)', v['s'])
        ok(v['hair'] == 'twin', '재로그인 후 외형 유지', v['hair'])
        ok(v['title'] == 'lv10', '재로그인 후 장착 칭호 유지', v['title'])
        # 다른 기기 시나리오: 로컬 저장소 비우고 서버 세이브로 복원
        await ev(A, "() => { C.Auth.logout(); C.UI.show('login'); }")
        await A.wait_for_timeout(700)
        await ev(A, "() => { Object.keys(localStorage).filter(function(k){return k.indexOf('chrono')===0 && k!=='chrono.serverUrl' && k!=='chrono.settings.v1';}).forEach(function(k){localStorage.removeItem(k);}); }")
        await A.reload()
        ok(await wait_for(A, "() => C.Net && C.Net.online === true && C.UI.screen === 'login'", 15000), '로컬 세이브 삭제 후 새로고침')
        ok(await login_ui(A, 'tester1', 'pw1234'), '재로그인(클라우드 복원)')
        await A.click('.slot-card.filled >> nth=0')
        await A.wait_for_timeout(500)
        await end_story(A)
        v2 = await ev(A, "() => { var p=C.Game.player; return {lv:p.level, g:p.gold, s:p.stones, hair:(p.appearance||{}).hair}; }")
        ok(v2['lv'] == 37 and v2['g'] == 123456 and v2['s'] == 789 and v2['hair'] == 'twin', '클라우드 복원 시에도 레벨·골드·강화석·외형 유지', json.dumps(v2))
        # 오프라인 세이브(구 형식, appearance/titles 없음) 호환
        compat = await ev(A, """() => { var old = { name:'구캐릭', level:22, gold:999, stones:5, weapons:{wooden_club:{lv:7,tr:0,broken:false,best:7}}, weapon:'wooden_club' };
            var p = C.Auth.normalize(old); return { lv:p.level, g:p.gold, wlv:p.weapons.wooden_club.lv, app:p.appearance===undefined, items:!!p.items.potion_hp }; }""")
        ok(compat['lv'] == 22 and compat['g'] == 999 and compat['wlv'] == 7 and compat['app'] and compat['items'], '기존 세이브(외형/칭호 없음) normalize 호환', json.dumps(compat))

        # ───────── 설정 유지 버그 ─────────
        print('\n[A] 설정 저장 버그 수정 검증', flush=True)
        await ev(A, "() => { if (!C.Settings.data.autoHunt) C.UI.toggleSetting('autoHunt'); if (C.Settings.data.sound) C.UI.toggleSetting('sound'); if (!C.Settings.data.protectAuto) C.UI.toggleSetting('protectAuto'); if (C.Settings.data.shake) C.UI.toggleSetting('shake'); }")
        before = await ev(A, "() => ({a:C.Settings.data.autoHunt, s:C.Settings.data.sound, p:C.Settings.data.protectAuto, sh:C.Settings.data.shake})")
        await A.reload()
        await wait_for(A, "() => C.Net && C.Net.online === true", 15000)
        after = await ev(A, "() => ({a:C.Settings.data.autoHunt, s:C.Settings.data.sound, p:C.Settings.data.protectAuto, sh:C.Settings.data.shake})")
        ok(after['a'] is True, '새로고침 후 자동사냥 ON 유지', after['a'])
        ok(after['s'] is False, '새로고침 후 사운드 OFF 유지', after['s'])
        ok(after['p'] is True and after['sh'] is False, '보호 주문서 자동·화면 흔들림 설정 유지', json.dumps(after))
        dm = await ev(A, "() => { var t={a:1,b:{c:1}}; C.U.deepMerge(t,{a:2,b:{c:2,d:3},e:4}); return t; }")
        ok(dm == {'a': 1, 'b': {'c': 1, 'd': 3}, 'e': 4}, 'U.deepMerge 기존 동작(빈 키만 채움) 그대로', json.dumps(dm))
        # 원복 (이후 테스트 편의)
        await ev(A, "() => { C.Settings.set('autoHunt', false); }")

        # 로비로 복귀 (세션 유지)
        await wait_for(A, "() => C.UI.screen === 'slots' || C.UI.screen === 'login'", 8000)
        if await ev(A, "() => C.UI.screen") == 'login':
            await login_ui(A, 'tester1', 'pw1234')
        await A.click('.slot-card.filled >> nth=0')
        await A.wait_for_timeout(500)
        await end_story(A)
        # 슬롯 카드 배지/아바타
        await ev(A, "() => C.UI.show('slots')")
        await A.wait_for_timeout(300)
        ok(await A.locator('#slots-wrap .slot-title .title-badge').count() == 1 and await A.locator('#slots-wrap canvas.slot-avatar').count() == 1, '슬롯 카드: 칭호 배지 + 외형 아바타')
        await A.screenshot(path=SHOTS + '/04_slots.png')
        await A.click('.slot-card.filled >> nth=0')
        await A.wait_for_timeout(400)
        await end_story(A)

        # ───────── B: 관리자 ─────────
        print('\n[B] 관리자 로그인 · GM 패널 확장', flush=True)
        await B.goto(URL)
        await wait_for(B, "() => C.Net && C.Net.online === true", 15000)
        ok(await login_ui(B, 'admin', 'admin1234!!'), 'admin / admin1234!! 로그인')
        has_char = await ev(B, "() => C.Auth.slots().some(Boolean)")
        if not has_char:
            await B.click('.slot-card.empty >> nth=0')
            await B.wait_for_timeout(200)
            await B.fill('#new-char-name', 'GM')
            await B.click('text=시작하기')
        else:
            await B.click('.slot-card.filled >> nth=0')
        await B.wait_for_timeout(500)
        await end_story(B)
        ok(await wait_for(B, "() => C.UI.screen === 'lobby'"), 'admin 로비')
        ok(await ev(B, "() => C.Titles.has(C.Game.player, 'gm')"), 'GM 계정 → GM 칭호 자동 보유')
        await ev(B, "() => C.UI.openGM()")
        tabs = await B.locator('.gm-tabs button').count()
        ok(tabs == 6, 'GM 패널 탭 6개', tabs)
        for t in ['basic', 'combat', 'items', 'social', 'world', 'server']:
            await B.click('.gm-tabs button[data-gmtab="%s"]' % t)
            await B.wait_for_timeout(120)
            await B.screenshot(path=SHOTS + '/05_gm_%s.png' % t)
        await B.click('.gm-tabs button[data-gmtab="basic"]')
        legacy = await ev(B, "() => ['gm-level','gm-gold','gm-stones','gm-shards','gm-str','gm-weapon','gm-gear-armor'].every(function(id){return !!document.getElementById(id);})")
        ok(legacy, '기존 GM 기능(자원·스탯·무기·장비) 유지')
        await B.fill('#gm-gold', '777777')
        await B.click('button[onclick="C.GM.applyResources()"]')
        ok(await ev(B, "() => C.Game.player.gold") == 777777, '기존 GM 자원 적용 동작')

        # 전투 치트
        await B.click('.gm-tabs button[data-gmtab="combat"]')
        crit0 = await ev(B, "() => C.Stats.compute(C.Game.player).crit")
        spd0 = await ev(B, "() => C.Stats.compute(C.Game.player).spd")
        await B.click('#gmx-sw-crit100'); await B.click('#gmx-sw-noCd'); await B.click('#gmx-sw-infMp')
        await B.click('#gmx-mv-3')
        crit1 = await ev(B, "() => C.Stats.compute(C.Game.player).crit")
        spd1 = await ev(B, "() => C.Stats.compute(C.Game.player).spd")
        ok(crit1 == 1 and crit0 < 1, '크리티컬 100%', '%s → %s' % (crit0, crit1))
        ok(abs(spd1 - spd0 * 3) < 1e-6, '이속 3x', '%.1f → %.1f' % (spd0, spd1))
        lv0 = await ev(B, "() => C.Game.player.level")
        await B.click('#gmx-lv1'); await B.click('#gmx-lv10')
        lv1 = await ev(B, "() => C.Game.player.level")
        ok(lv1 == min(100, lv0 + 11), '레벨업 +1 / +10', '%s → %s' % (lv0, lv1))
        await ev(B, "() => C.UI.close()")

        # 재화·아이템·도감
        await ev(B, "() => { C.UI.gmTab='items'; C.UI.openGM(); }")
        await B.fill('#gmx-stones', '55555'); await B.click('#gmx-cur-apply')
        ok(await ev(B, "() => C.Game.player.stones") == 55555, '재화 적용(강화석)')
        await B.select_option('#gmx-item', 'scroll_protect'); await B.fill('#gmx-item-n', '7'); await B.click('#gmx-item-give')
        ok(await ev(B, "() => C.Prog.countItem(C.Game.player,'scroll_protect')") >= 7, '보호 주문서 지급')
        await B.click('#gmx-codex')
        ok(await ev(B, "() => Object.keys(C.DATA.MONSTERS).every(function(id){return (C.Game.player.kills||{})[id]>0;}) && C.DATA.BOSSES.every(function(b){return C.Game.player.bosses[b.id] && C.Game.player.bosses[b.id].clears>0;})"), '도감 전체 해금')
        # 동료·길드·칭호
        await ev(B, "() => { var p=C.Game.player; if(!p.guild){ C.Guild.join(p,'npc_steel'); } C.UI.gmTab='social'; C.UI.openGM(); }")
        await B.click('#gmx-ally-unlock')
        ok(await ev(B, "() => C.Game.player.party.length") >= 2, '동료 해금·편성')
        lvA = await ev(B, "() => C.Guild.roster(C.Game.player)[0].level")
        await B.click('#gmx-ally-lv')
        lvB = await ev(B, "() => C.Guild.roster(C.Game.player)[0].level")
        ok(lvB == lvA + 10, '동료 레벨업 +10', '%s → %s' % (lvA, lvB))
        await B.fill('#gmx-glv', '7'); await B.fill('#gmx-gfund', '4321'); await B.click('#gmx-guild-apply')
        ok(await ev(B, "() => C.Guild.levelOf(C.Guild.guildOf(C.Game.player))") == 7 and await ev(B, "() => C.Game.player.guildPoints") == 4321, '길드 레벨·자금 설정')
        await B.click('#gmx-title-all')
        ok(await ev(B, "() => C.Game.player.titles.owned.length") == await ev(B, "() => C.Titles.LIST.length"), '칭호 전체 해금')
        await B.select_option('#gmx-title', 'gm'); await B.click('#gmx-title-give')
        ok(await ev(B, "() => C.Game.player.titles.equipped") == 'gm', '특정 칭호 지급+장착(GM)')
        await ev(B, "() => C.UI.close()")

        # ───────── 멀티 동기화 ─────────
        print('\n[A+B] 멀티플레이 외형·칭호 동기화', flush=True)
        await ev(A, "() => C.Multi.createRoom({mode:'hunt', zoneId:'slime', name:'테스트 방', max:4})")
        ok(await wait_for(A, "() => C.Multi.room && C.Multi.room.code", 10000), 'A 방 생성')
        code = await ev(A, "() => C.Multi.room.code")
        await ev(B, "(c) => C.Multi.joinRoom(c)", code)
        ok(await wait_for(B, "() => C.Multi.room && Object.keys(C.Multi.players).length === 1", 10000), 'B 코드 입장')
        await A.wait_for_timeout(800)
        rpA = await ev(B, "() => { var k=Object.keys(C.Multi.players)[0]; var p=C.Multi.players[k]; return {name:p.name, app:p.app, title:p.title}; }")
        ok(rpA['app'] and rpA['app'].get('hair') == 'twin' and rpA['app'].get('aura') == 'chrono', 'B 화면: A의 외형 동기화', json.dumps(rpA['app']))
        ok(rpA['title'] and rpA['title'].get('name') == '풋내기 모험가', 'B 화면: A의 칭호 동기화', rpA['title'])
        rpB = await ev(A, "() => { var k=Object.keys(C.Multi.players)[0]; return C.Multi.players[k] ? C.Multi.players[k].title : null; }")
        ok(rpB and rpB.get('id') == 'gm', 'A 화면: B의 GM 칭호 동기화', rpB)
        # 실시간 외형 변경 반영
        await ev(A, "() => { C.Game.player.appearance = Object.assign({}, C.Game.player.appearance, {hair:'mohawk'}); C.Multi.sendProfile(); }")
        await B.wait_for_timeout(500)
        ok(await ev(B, "() => C.Multi.players[Object.keys(C.Multi.players)[0]].app.hair") == 'mohawk', '외형 변경 실시간 반영(profile)')
        # 서로 가까이 이동 후 스크린샷
        await ev(A, "() => { var w=C.Game.world; w.player.x=w.w/2; w.player.y=w.h/2; }")
        await ev(B, "() => { var w=C.Game.world; w.player.x=w.w/2+90; w.player.y=w.h/2; }")
        await A.wait_for_timeout(900)
        await A.screenshot(path=SHOTS + '/06_multi_A.png')
        await B.screenshot(path=SHOTS + '/07_multi_B.png')
        hud_badge = await A.locator('#hud-title .title-badge').count()
        ok(hud_badge == 1, '전투 HUD 닉네임 위 칭호 배지')
        # 일괄 처치
        await ev(B, "() => { var w=C.Game.world; if(!w.monsters.filter(function(m){return !m.dead;}).length && C.Mon) C.Mon.spawn(w, (C.DATA.ZONES[0].mobs||['slime'])[0] || 'slime', w.w/2+200, w.h/2); }")
        alive0 = await ev(B, "() => C.Game.world.monsters.filter(function(m){return !m.dead;}).length")
        await ev(B, "() => { C.UI.gmTab='combat'; C.UI.openGM(); }")
        await B.click('#gmx-killall')
        alive1 = await ev(B, "() => C.Game.world.monsters.filter(function(m){return !m.dead;}).length")
        ok(alive0 > 0 and alive1 == 0, '현재 맵 몹 일괄 처치', '%s → %s' % (alive0, alive1))
        # 쿨타임0 / 무한마나 실제 스킬 사용
        r = await ev(B, """() => { var w=C.Game.world, pl=w.player; pl.mp=1; var sk=C.Jobs.skills(pl.data); C.Player.cast(w, pl, 0); var cd=0; for (var k in pl.cds) cd+=pl.cds[k]; return {mp:pl.mp, max:pl.stats.mpMax, cd:cd}; }""")
        ok(r['mp'] == r['max'] and r['cd'] == 0, '무한 마나 + 쿨타임 0 (스킬 사용 직후)', json.dumps(r))
        await ev(B, "() => { C.GM.noCd=false; C.GM.infMp=false; C.GM.crit100=false; C.GM.moveMul=1; C.Player.restat(C.Game.world.player); }")
        r2 = await ev(B, """() => { var w=C.Game.world, pl=w.player; pl.mp=pl.stats.mpMax; pl.cds={}; C.Player.cast(w, pl, 0); var cd=0; for (var k in pl.cds) cd+=pl.cds[k]; return {mp:pl.mp, max:pl.stats.mpMax, cd:cd}; }""")
        ok(r2['mp'] < r2['max'] and r2['cd'] > 0, '치트 OFF 시 기존 마나 소모·쿨타임 그대로', json.dumps(r2))
        cdtick = await ev(B, "() => { var w=C.Game.world, pl=w.player; var k=Object.keys(pl.cds)[0]; var a=pl.cds[k]; C.Player.update(w, pl, 0.5); return [a, pl.cds[k]]; }")
        ok(cdtick[1] < cdtick[0], '기존 pl.cds 쿨타임 감소 동작 유지', cdtick)
        await ev(B, "() => C.UI.close()")

        # ───────── 서버/유저 관리 ─────────
        print('\n[B→A] 공지 · 선물 · 동기화 · 강퇴 · 삭제', flush=True)
        await ev(B, "() => { C.UI.gmTab='server'; C.UI.openGM(); }")
        await B.fill('#gmx-ann', '오늘 22시 서버 점검 예정입니다')
        await B.click('#gmx-ann-send')
        ok(await wait_for(A, "() => { var e=document.getElementById('gm-announce'); return e && e.classList.contains('on') && e.textContent.indexOf('22시 서버 점검')>=0; }", 6000), 'A 화면 공지 배너 표시')
        await A.screenshot(path=SHOTS + '/08_announce_A.png')
        g0 = await ev(A, "() => C.Game.player.gold")
        await B.fill('#gmx-gift-user', 'tester1'); await B.fill('#gmx-gift-gold', '5000'); await B.fill('#gmx-gift-stones', '11')
        await B.select_option('#gmx-gift-title', 'pioneer')
        await B.click('#gmx-gift-send')
        ok(await wait_for(A, "(g) => C.Game.player.gold === g + 5000", 8000) if False else await wait_for(A, "() => C.Game.player.gold === %d" % (g0 + 5000), 8000), '선물 실시간 반영(골드 +5000)', g0)
        ok(await ev(A, "() => C.Titles.has(C.Game.player,'pioneer')"), '선물 칭호(특별) 지급 반영')
        await A.wait_for_timeout(1500)
        saved_gold = await ev(A, "async () => { var r = await C.Net.load(0); return r.data.data.gold; }")
        ok(saved_gold == g0 + 5000, '선물 반영분 클라우드 저장', saved_gold)
        await B.click('#gmx-sync')
        await B.wait_for_timeout(800)
        note = await B.locator('#gmx-srv-note').inner_text()
        ok('DB_SYNC_URL' in note or '동기화' in note, '구글시트 동기화 버튼 → /api/admin/sync 응답 표시', note)
        # 유저 목록 + 강퇴
        await ev(B, "() => C.GM.loadUsers()")
        ok(await wait_for(B, "() => document.querySelectorAll('.gm-user').length >= 2", 6000), '유저 목록 로드')
        await B.click('.gm-user[data-user="tester1"] .gmx-kick-btn')
        ok(await wait_for(B, "() => !!document.getElementById('confirm-yes')"), '강퇴 확인 모달')
        await B.click('#confirm-yes')
        ok(await wait_for(A, "() => C.UI.screen === 'login'", 8000), 'A 강퇴 → 로그인 화면')
        await A.wait_for_timeout(300)
        await A.screenshot(path=SHOTS + '/09_kicked_A.png')
        modal = await A.locator('#modal-root').inner_text()
        ok('관리자' in modal, 'A 강퇴 안내 모달', modal[:40].replace('\n', ' '))
        # 삭제 대상 생성 후 삭제
        await ev(B, "async () => { var h = await C.sha256('pw9999'); var r = await fetch(C.Net.base + '/api/register', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({username:'deleteme', passwordHash:h})}); return r.status; }")
        await ev(B, "() => { C.UI.gmTab='server'; C.UI.openGM(); C.GM.loadUsers(); }")
        await wait_for(B, "() => !!document.querySelector('.gm-user[data-user=\"deleteme\"] .gmx-del-btn')", 6000)
        await B.click('.gm-user[data-user="deleteme"] .gmx-del-btn')
        await wait_for(B, "() => !!document.getElementById('confirm-yes')")
        await B.click('#confirm-yes')
        await B.wait_for_timeout(800)
        st = await ev(B, "async () => { var h = await C.sha256('pw9999'); var r = await fetch(C.Net.base + '/api/login', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({username:'deleteme', passwordHash:h})}); return r.status; }")
        ok(st == 401, '계정 삭제(확인 모달) → 로그인 불가', st)
        # 강퇴된 유저도 다시 로그인은 가능(계정 유지)
        await ev(A, "() => C.UI.close()")
        ok(await login_ui(A, 'tester1', 'pw1234'), '강퇴 유저 재로그인 가능(계정·세이브 유지)')
        await A.click('.slot-card.filled >> nth=0')
        await A.wait_for_timeout(500); await end_story(A)
        ok(await ev(A, "() => C.Game.player.level") == 37, '강퇴 후 재접속 세이브 유지')

        # 세션 만료(401) 처리 유지
        await A.wait_for_timeout(5200)  # 기존 onUnauthorized 의 5초 중복 안내 방지 창 이후
        await ev(A, "() => { C.Net.setToken('invalid-token-xyz'); }")
        await ev(A, "() => C.Net.api('/api/me', null, 'GET')")
        ok(await wait_for(A, "() => C.UI.screen === 'login' && document.getElementById('modal-root').textContent.indexOf('세션 만료')>=0", 5000), '기존 401 세션 만료 처리 유지')

        # 모바일
        print('\n[M] 모바일 뷰포트', flush=True)
        ctxM = await browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
        M = await ctxM.new_page(); attach(M, 'M')
        await M.goto(URL)
        await wait_for(M, "() => C.Net && C.Net.online === true", 15000)
        await login_ui(M, 'tester1', 'pw1234')
        await M.click('.slot-card.filled >> nth=0'); await M.wait_for_timeout(500); await end_story(M)
        await M.click('#btn-customize')
        await M.wait_for_timeout(400)
        await M.screenshot(path=SHOTS + '/10_mobile_customize.png')
        ok(await M.locator('#cz-canvas').count() == 1, '모바일 커스터마이즈 표시')

        await browser.close()

    real_errors = {k: [e for e in v if 'favicon' not in e and 'ERR_CONNECTION' not in e and 'Failed to load resource' not in e] for k, v in errors.items()}
    total_err = sum(len(v) for v in real_errors.values())
    ok(total_err == 0, 'JS 콘솔/페이지 에러 0', json.dumps(real_errors, ensure_ascii=False)[:400])
    n_pass = sum(1 for r in results if r[0]); n_fail = len(results) - n_pass
    print('\n%d PASS / %d FAIL' % (n_pass, n_fail))
    with open(SHOTS + '/../e2e_result.json', 'w') as f:
        json.dump([{'ok': r[0], 'label': r[1], 'extra': str(r[2])} for r in results], f, ensure_ascii=False, indent=1)
    sys.exit(1 if n_fail else 0)

asyncio.run(main())
