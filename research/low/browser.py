import sys, subprocess,json
from pathlib import Path
from playwright.sync_api import sync_playwright
expected=json.loads(subprocess.check_output(['node','-e',"""
const G=require('./engine'),L=require('./research/low/strategy')(G),out=[]
for(let m=1;m<=3;m++)for(let i=1;i<=8;i++){
 const g=G.create(i)
 while(g.phase!=='end'){
   const v=G.view(g),d=m===3?G.timing(v,g.events,16):L.choose(v,G.timing(v,g.events,11),m)
   out.push(d.a)
   G.act(g,d.a)
 }
}
console.log(JSON.stringify(out))
"""]))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(375,812),(1366,850)]:
    page=b.new_page(viewport=dict(width=w,height=h),offline=True)
    page.set_default_timeout(10000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://offline.test/',lambda r:r.fulfill(content_type='text/html',body=Path(sys.argv[1]).read_text()))
    page.goto('https://offline.test/')
    if w>500:page.click('[data-act=lang]')
    page.fill('#seed','3')
    page.click('[data-act=start]')
    page.wait_for_function('g.events.length>0')
    assert page.evaluate("g.events[0].a.t==='run'&&g.events[0].a.r===7&&g.events[0].seat===2")
    rows=page.evaluate("""()=>{
     const out=[]
     for(let m=14;m<=16;m++)for(let i=1;i<=8;i++){
       const h=G.create(i,[m,m,m,m])
       while(h.phase!=='end'){
          const v=G.view(h)
          G.step(h)
          const e=h.events.at(-1)
          if(['lowSingle','lowRun','intactBomb','saveHigh'].includes(e.why.reason)&&why(e.why,v).includes('undefined'))throw Error('Explanation')
          out.push(e.a)
       }
     }
     return out
    }""")
    assert rows==expected
    assert not errors,errors
    print(w,len(rows))
    page.close()
 b.close()
