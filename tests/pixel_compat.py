import asyncio, hashlib
from playwright.async_api import async_playwright
JS = """() => { var c=document.createElement('canvas'); c.width=200; c.height=200; var x=c.getContext('2d');
  var out=[]; ['apprentice','mage','paladin'].forEach(function(j){ x.clearRect(0,0,200,200);
  C.Art.drawHero(x,100,140,1,-0.2,C.DATA.WMAP.wooden_club,45,1,{t:1.3,walk:0.4,scale:2,jobId:j});
  C.Art.drawHero(x,60,140,-1,0.4,C.DATA.WMAP.wooden_club,0,0,{t:2.1,walk:0,scale:1.5,jobId:j,swing:true});
  out.push(c.toDataURL()); }); return out.join('|'); }"""
async def run(path):
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page()
        await pg.goto('file://'+path+'/index.html?server=http://127.0.0.1:1')
        await pg.wait_for_function("()=>window.C&&C.Art&&C.DATA", timeout=10000)
        r=await pg.evaluate(JS); await b.close(); return hashlib.md5(r.encode()).hexdigest()
async def main():
    import sys; a=await run(sys.argv[1]); b=await run(sys.argv[2])
    print('orig',a,'new',b,'IDENTICAL' if a==b else 'DIFF')
asyncio.run(main())
