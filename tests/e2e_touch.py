# v2.2.1 — PC 조이스틱 숨김 / 입력 장치 동적 전환 E2E (Playwright · Chromium)
# 실행: 서버 기동 후  BASE=http://127.0.0.1:3111 python3 tests/e2e_touch.py
import asyncio, json, os, sys
from playwright.async_api import async_playwright

BASE = os.environ.get('BASE', 'http://127.0.0.1:3111')
URL = BASE + '/?server=' + BASE
results, errors = [], {}

def ok(c, label, extra=''):
    results.append((bool(c), label, extra))
    print(('PASS' if c else 'FAIL') + ' — ' + label + ((' (' + str(extra) + ')') if extra != '' else ''), flush=True)

async def ev(p, js, arg=None):
    return await p.evaluate(js, arg) if arg is not None else await p.evaluate(js)

async def wait_for(p, js, t=8000):
    try:
        await p.wait_for_function(js, timeout=t); return True
    except Exception:
        return False

VIS = """() => { var t=document.getElementById('touch'), j=document.getElementById('joyzone'), b=document.getElementById('touchbtns');
  var vis=function(el){ return !!el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0; };
  return { active: C.Game.touchActive, touchOn: !!t && t.classList.contains('on'), joy: vis(j), btns: vis(b), isTouchUI: !!C.UI.isTouch, screen: C.UI.screen,
           coarse: matchMedia('(pointer: coarse)').matches, hoverNone: matchMedia('(hover: none)').matches, joyX: C.Game.input.joyX, joyY: C.Game.input.joyY }; }"""

LAPTOP_MQ = """(() => { var o = window.matchMedia.bind(window);
  window.matchMedia = function (q) { var m = o(q); var map = {'(pointer: coarse)': false, '(hover: none)': false, '(pointer: fine)': true, '(hover: hover)': true};
    if (q in map) return { matches: map[q], media: q, onchange: null, addListener: function(){}, removeListener: function(){}, addEventListener: function(){}, removeEventListener: function(){}, dispatchEvent: function(){ return false; } };
    return m; }; })();"""

async def boot(browser, name, user, laptop=False, **ctx):
    c = await browser.new_context(**ctx)
    if laptop: await c.add_init_script(LAPTOP_MQ)
    p = await c.new_page()
    errors[name] = []
    p.on('pageerror', lambda e: errors[name].append(str(e)))
    await p.goto(URL)
    await wait_for(p, "() => C.Net && C.Net.online === true", 15000)
    return c, p

async def enter_game(p, user, tap=False):
    clk = p.tap if tap else p.click
    await clk('#tab-signup')
    await p.fill('#signup-user', user); await p.fill('#signup-pass', 'pw1234'); await p.fill('#signup-pass2', 'pw1234')
    await clk('text=계정 만들기')
    await wait_for(p, "() => C.UI.screen === 'slots'", 12000)
    await clk('.slot-card.empty >> nth=0')
    await p.fill('#new-char-name', user[:6])
    await clk('text=시작하기')
    await p.wait_for_timeout(500)
    for _ in range(30):
        if not await ev(p, "() => !!(document.getElementById('story-root') && document.getElementById('story-root').innerHTML)"): break
        await ev(p, "() => { try { C.UI.storyEnd(); } catch(e){} }")
        await p.wait_for_timeout(100)
    await ev(p, "() => { try { var pl=C.Game.player; if(pl&&pl.tutorial){pl.tutorial.active=false;pl.tutorial.done=true;} if (C.UI.tut) C.UI.tut.active=false; C.UI.tutRender&&C.UI.tutRender(); if (C.UI.screen==='game') C.Game.toLobby(); C.UI.close(); } catch(e){} }")
    await wait_for(p, "() => C.UI.screen === 'lobby'")
    await ev(p, "() => C.Game.startHunt('slime')")
    return await wait_for(p, "() => C.UI.screen === 'game' && C.Game.world && C.Game.world.player")

async def main():
    async with async_playwright() as pw:
        br = await pw.chromium.launch()

        print('\n[1] 일반 PC (마우스·키보드, 1440px)', flush=True)
        c, p = await boot(br, 'pc', 'pcuser1', viewport={'width': 1440, 'height': 900})
        ok(await enter_game(p, 'pcuser1'), 'PC 사냥터 입장')
        v = await ev(p, VIS)
        ok(v['active'] is False and not v['touchOn'] and not v['joy'] and not v['btns'], 'PC: #touch · #joyzone · #touchbtns 숨김', json.dumps(v))
        await p.mouse.move(300, 300); await p.keyboard.press('d')
        v = await ev(p, VIS)
        ok(not v['joy'], 'PC: 마우스·키보드 입력 후에도 숨김 유지')
        await c.close()

        print('\n[2] 창 폭 820px 미만 PC (700px)', flush=True)
        c, p = await boot(br, 'narrow', 'nrwuser1', viewport={'width': 700, 'height': 800})
        ok(await enter_game(p, 'nrwuser1'), '좁은 창 PC 사냥터 입장')
        v = await ev(p, VIS)
        ok(v['isTouchUI'] is True, 'C.UI.isTouch(반응형 UI용)는 그대로 true 유지', v['isTouchUI'])
        ok(v['active'] is False and not v['joy'] and not v['btns'], '좁은 창 PC: 조이스틱 숨김', json.dumps(v))
        await c.close()

        print('\n[3] 터치스크린 노트북 (has_touch · pointer: fine) → 동적 전환', flush=True)
        c, p = await boot(br, 'laptop', 'tchuser1', laptop=True, viewport={'width': 1366, 'height': 820}, has_touch=True)
        ok(await enter_game(p, 'tchuser1'), '터치 노트북 사냥터 입장')
        v = await ev(p, VIS)
        mtp = await ev(p, "() => navigator.maxTouchPoints")
        ok(v['coarse'] is False and mtp > 0, '환경: pointer: fine · maxTouchPoints > 0', json.dumps({'coarse': v['coarse'], 'mtp': mtp}))
        ok(v['active'] is False and not v['joy'], '초기: 조이스틱 숨김 (구 버전에서는 노출되던 환경)', json.dumps(v))
        await p.touchscreen.tap(700, 400)
        await p.wait_for_timeout(80)
        v = await ev(p, VIS)
        ok(v['active'] is True and v['touchOn'] and v['joy'] and v['btns'], '화면 터치(touchstart) → 조이스틱 표시', json.dumps(v))
        await ev(p, "() => window.dispatchEvent(new MouseEvent('mousemove', {clientX: 702, clientY: 401}))")
        v = await ev(p, VIS)
        ok(v['active'] is True and v['joy'], '터치 직후(800ms 이내) 합성 mousemove 무시 → 표시 유지')
        # 조이스틱 드래그 (터치 포인터)
        box = await p.locator('#joyzone').bounding_box()
        cx, cy = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
        await ev(p, """(a) => { var z=document.getElementById('joyzone'); var o={pointerId:7,pointerType:'touch',bubbles:true,cancelable:true,isPrimary:true};
            z.dispatchEvent(new PointerEvent('pointerdown', Object.assign({clientX:a[0],clientY:a[1]},o)));
            document.getElementById('touch').dispatchEvent(new PointerEvent('pointermove', Object.assign({clientX:a[0]+50,clientY:a[1]},o))); }""", [cx, cy])
        jx = await ev(p, "() => C.Game.input.joyX")
        ok(jx > 0.5, '조이스틱 조작 → joyX 입력', round(jx, 2))
        await p.wait_for_timeout(900)
        await p.mouse.move(400, 300)
        await p.mouse.move(420, 310)
        await p.wait_for_timeout(50)
        v = await ev(p, VIS)
        ok(v['active'] is False and not v['joy'] and not v['btns'], '800ms 이후 실제 마우스 이동 → 조이스틱 숨김', json.dumps(v))
        ok(v['joyX'] == 0 and v['joyY'] == 0, '전환 시 잔여 조이스틱 입력 초기화 (joyX=0, joyY=0)')
        await p.touchscreen.tap(700, 400)
        await p.wait_for_timeout(50)
        ok((await ev(p, VIS))['joy'], '다시 터치 → 표시')
        await ev(p, """(a) => { var z=document.getElementById('joyzone'); var o={pointerId:9,pointerType:'touch',bubbles:true,cancelable:true,isPrimary:true};
            z.dispatchEvent(new PointerEvent('pointerdown', Object.assign({clientX:a[0],clientY:a[1]},o)));
            document.getElementById('touch').dispatchEvent(new PointerEvent('pointermove', Object.assign({clientX:a[0],clientY:a[1]-50},o))); }""", [cx, cy])
        await p.keyboard.press('a')
        v = await ev(p, VIS)
        ok(v['active'] is False and not v['joy'] and v['joyX'] == 0 and v['joyY'] == 0, 'keydown → 숨김 + 조이스틱 입력 초기화', json.dumps(v))
        await p.touchscreen.tap(700, 400)
        await p.wait_for_timeout(900)
        await ev(p, "() => window.dispatchEvent(new PointerEvent('pointerdown', {pointerType:'mouse', bubbles:true, clientX:10, clientY:10}))")
        ok(not (await ev(p, VIS))['joy'], "pointerdown(pointerType 'mouse') → 숨김")
        await ev(p, "() => C.Game.toLobby()")
        await wait_for(p, "() => C.UI.screen === 'lobby'")
        await p.touchscreen.tap(30, 30)
        v = await ev(p, VIS)
        ok(v['active'] is True and not v['touchOn'] and not v['joy'], "로비에서는 touchActive=true 여도 숨김 (screen === 'game' 조건)")
        ln = await ev(p, "() => C.Game._inputModeBound === true")
        ok(ln, '전역 입력 리스너 1회 등록 (_inputModeBound)')
        await c.close()

        print('\n[4] 모바일 (390×844 · is_mobile · has_touch)', flush=True)
        c, p = await boot(br, 'mobile', 'mobuser1', viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
        v0 = await ev(p, VIS)
        ok(v0['coarse'] and v0['hoverNone'] and v0['active'] is True, '초기 touchActive=true (pointer: coarse + hover: none)', json.dumps(v0))
        ok(await enter_game(p, 'mobuser1', tap=True), '모바일 사냥터 입장 (UI 탭 조작)')
        v = await ev(p, VIS)
        ok(v['active'] and v['touchOn'] and v['joy'] and v['btns'], '모바일: 조이스틱 · 터치 버튼 표시', json.dumps(v))
        await p.tap('#qp-hp')
        await p.wait_for_timeout(50)
        ok((await ev(p, VIS))['joy'], '모바일 탭 조작 후에도 표시 유지 (합성 마우스 이벤트 무시)')
        n0 = await ev(p, "() => { var pl=C.Game.world.player; pl.hp = pl.stats.hpMax*0.3; C.Game.world.potionCd={hp:0,mp:0}; return C.Prog.countItem(C.Game.player,'potion_hp'); }")
        await p.tap('#qp-hp')
        await p.wait_for_timeout(100)
        ok(await ev(p, "() => C.Prog.countItem(C.Game.player,'potion_hp')") == n0 - 1, '모바일 포션 퀵슬롯 탭 정상 (v2.2 회귀)')
        ab = await p.locator('#btn-atk').bounding_box()
        await p.tap('#btn-atk')
        ok(ab is not None and (await ev(p, VIS))['btns'], '모바일 공격 버튼 탭 정상')
        await c.close()

        print('\n[5] 태블릿 (1024×1366 · is_mobile · has_touch)', flush=True)
        c, p = await boot(br, 'tablet', 'tabuser1', viewport={'width': 1024, 'height': 1366}, has_touch=True, is_mobile=True)
        ok(await enter_game(p, 'tabuser1', tap=True), '태블릿 사냥터 입장')
        v = await ev(p, VIS)
        ok(v['active'] and v['joy'] and v['btns'], '태블릿(820px 이상)도 조이스틱 표시', json.dumps(v))
        await c.close()
        await br.close()

    errs = sum(len(v) for v in errors.values())
    ok(errs == 0, 'JS 페이지 에러 0', json.dumps(errors, ensure_ascii=False)[:300])
    n = sum(1 for r in results if r[0]); f = len(results) - n
    print('\n%d PASS / %d FAIL' % (n, f))
    sys.exit(1 if f else 0)

asyncio.run(main())
