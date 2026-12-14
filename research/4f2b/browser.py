from pathlib import Path
import json,subprocess
from playwright.sync_api import sync_playwright

reference=json.loads(subprocess.check_output(['node','-e',"""
const G=require('./engine'), {choose}=require('./research/4f2b/run.cjs')
const rows=[]
for(const id of ['15/0','15/10','15/-10','last']){
 for(let i=0;i<5;i++){
  const g=G.create('gd4f2b-test-'+i)
  while(g.phase!=='end'){
    const v=G.view(g),d=G.timing(v,g.events)
    const move=d.delta==null?d.a:choose(v,d,id).move
    G.act(g,move)
    rows.push(move)
  }
 }
}
console.log(JSON.stringify(rows))
"""]))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(375,812),(1366,850)]:
        page=b.new_page(viewport=dict(width=width,height=height),offline=True)
        page.set_default_timeout(10000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('https://offline.test/',lambda r:r.fulfill(content_type='text/html',body=Path('index.html').read_text()))
        page.goto('https://offline.test/')
        for i in [1,2,3]:page.select_option(f'select[data-bot="{i}"]',str(10+i))
        assert page.evaluate('draft.bots')==[11,11,12,13]
        actual=page.evaluate("""()=>{
            const rows=[]
            for(let id=10;id<=13;id++)for(let i=0;i<5;i++){
              const h=G.create('gd4f2b-test-'+i,[id,id,id,id])
              while(h.phase!=='end'){
                const v=G.view(h)
                G.step(h)
                const d=h.events.at(-1).why
                if(d.delta!=null&&!why(d,v).includes('→'))throw Error('missing inventory')
                rows.push(d.a)
              }
            }
            return rows
        }""")
        assert actual==reference
        assert not errors, errors
        print(width,len(actual),'moves agree')
        page.close()
    b.close()
