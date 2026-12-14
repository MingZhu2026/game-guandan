import json
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(1366,850),(375,812),(320,680)]:
  page=b.new_page(viewport=dict(width=w,height=h),offline=True)
  page.route('https://offline.test/',lambda r:r.fulfill(content_type='text/html',body=Path('index.html').read_text()))
  page.goto('https://offline.test/')
  if w>500:page.click('[data-act=lang]')
  page.click('[data-act=menu]')
  label = 'Game version' if w>500 else '游戏版本'
  version = json.loads(Path('manifest.json').read_text())['version']
  assert page.locator('.game-version').inner_text()==f'{label} · v{version}'
  for skin in ['moon','jade','lantern','premium']:
   page.click(f'[data-theme={skin}]')
   assert page.locator('body').get_attribute('data-skin')==skin
  page.screenshot(path=f'/tmp/settings{w}.png')
  page.click('dialog .gold')
  page.reload()
  assert page.locator('body').get_attribute('data-skin')=='premium'
  page.screenshot(path=f'/tmp/premium{w}.png')
  page.evaluate("""()=>{
    g=G.create('seat-demo');g.turn=0
    const play=cards=>G.act(g,G.choices(G.view(g),cards)[0])
    // Pick a real shuffled deal with two or more beats and a pass.
    for(let i=1;i<500;i++){
      g=G.create(i)
      if(g.turn!==0)continue
      for(let k=0;k<4;k++){
        const opts=G.choices(G.view(g)).filter(a=>a.t==='pair').sort((a,b)=>a.p-b.p)
        if(k===1)play([])
        else if(opts.length)play(opts[0].cards)
        else break
      }
      if(g.events.length===4)break
    }
    draw()
  }""")
  page.screenshot(path=f'/tmp/dark{w}.png')
  page.evaluate("sel=[g.hands[0][0]];draw()")
  state=page.evaluate("JSON.stringify([g,sel])")
  page.click('[data-act=menu]')
  label = 'Game version' if w>500 else '游戏版本'
  version = json.loads(Path('manifest.json').read_text())['version']
  assert page.locator('.game-version').inner_text()==f'{label} · v{version}'
  page.click('[data-theme=lotus]')
  page.click('dialog .gold')
  assert page.evaluate("JSON.stringify([g,sel])")==state
  page.evaluate("sel=[];draw()")
  assert page.locator('.move').count()==4
  assert page.locator('.m1 .passed').count()==1
  assert page.locator('.high.m3').count()==1
  page.screenshot(path=f'/tmp/lotus{w}.png',full_page=True)
  print(w,page.evaluate('[g.seed,document.documentElement.scrollWidth,document.documentElement.scrollHeight]'))
  page.evaluate("""()=>{for(let i=0;i<3;i++) G.act(g,G.choices(G.view(g),[])[0]); afterPlay()}""")
  assert page.locator('.move').count()==4 and page.locator('.passed').count()==3
  page.evaluate('clearTimeout(timer);settling=false;draw()')
  assert page.locator('.move').count()==0
  # Seed 10: West leads a three, South and East pass, North plays a four.
  page.evaluate("""()=>{
    g=G.create(10)
    window.respond=rank=>{
      G.act(g,G.choices(G.view(g)).find(a=>rank?a.t==='one'&&a.r===rank:a.t==='pass'))
      draw()
    }
    respond(3);respond();respond()
  }""")
  assert page.locator('.m0 .passed').count()==1
  page.evaluate('respond(4)')
  assert page.locator('.m0').count()==0
  assert page.locator('.m1 .passed').count()==1
  page.evaluate('respond()')
  assert page.evaluate("myTurn() && g.events[1].a.t==='pass'")
  assert page.locator('.m0').count()==0
  assert page.locator('[data-act=pass]').is_visible()
  page.evaluate('respond()')
  assert page.locator('.m0 .passed').count()==1
  page.evaluate('''()=>{
   g=G.create(2);g.turn=0
   for(let i=0;i<4;i++){
    const cards=[0,1,2,3,4].map(n=>i*13+n)
    g.events.push({seat:i,phase:'play',a:{t:'flush',cards,r:6,s:i,as:[]}})
   }
   g.top={...g.events.at(-1).a,seat:3};draw()
  }''')
  assert page.evaluate('''()=>{
   const boxes=[...document.querySelectorAll('.move,.seat')].map(el=>el.getBoundingClientRect())
   return boxes.every((a,i)=>boxes.slice(i+1).every(b=>a.bottom<=b.top||a.top>=b.bottom||a.right<=b.left||a.left>=b.right))
  }''')
  page.close()
 b.close()
