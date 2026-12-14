from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess,json
reference=json.loads(subprocess.check_output(['node','-e',"""
const G=require('./engine'),T=require('./research/4f/timing.cjs')
const rows=[]
for(let i=1;i<=20;i++){
 const g=G.create(i)
 while(g.phase!=='end'){
   const v=G.view(g),d=T.decide(v,G.policy(v),()=>G.learned.visible(g.events,g.l))
   rows.push([d.a,d.delta??null])
   G.act(g,d.a)
 }
}
console.log(JSON.stringify(rows))
"""]))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(1366,850),(360,800)]:
        page=b.new_page(viewport=dict(width=width,height=height),offline=True)
        page.set_default_timeout(6000)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.route('https://offline.test/',lambda r:r.fulfill(content_type='text/html',body=Path('index.html').read_text()))
        page.goto('https://offline.test/')
        def click(action):
            page.locator('[data-act="'+action+'"]').first.click()
        if width>500:click('lang')
        page.fill('#seed','13')
        click('start')
        page.wait_for_function('myTurn()')
        click('hint')
        box=page.locator('dialog')
        assert '4F' in box.inner_text() and ('splits a group of 5' if width>500 else '还剩 1 张') in box.inner_text(),box.inner_text()
        assert box.evaluate('x=>x.scrollWidth<=x.clientWidth+1')
        click('select')
        assert page.evaluate('sel.length')==4
        click('play')
        assert page.evaluate('g.events[1].a.b===4')
        actual=page.evaluate("""()=>{
            const rows=[]
            for(let i=1;i<=20;i++){
              const h=G.create(i,[4,4,4,4])
              while(h.phase!=='end'){
                G.step(h)
                const d=h.events.at(-1).why
                if(d.delta!=null&&!why(d).includes('4F'))throw Error('missing timing explanation')
                rows.push([d.a,d.delta??null])
              }
            }
            return rows
        }""")
        assert actual==reference
        assert not errors,errors
        print(width,len(actual),sum(x[1]!=None for x in actual))
        page.close()
    b.close()
