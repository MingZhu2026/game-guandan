from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for w,h in [(380,820),(1366,820)]:
        page=browser.new_page(viewport=dict(width=w,height=h),offline=True)
        errors=[]
        page.on('pageerror',lambda err: errors.append(str(err)))
        page.route('https://offline.test/',lambda r:r.fulfill(content_type='text/html',body=Path('index.html').read_text()))
        page.goto('https://offline.test/')
        page.evaluate("""()=>{
            zh=innerWidth<500
            g=G.create("36",[3,3,3,3])
            while(g.phase==="play"&&(g.turn!==0||G.view(g).played.length<60))G.step(g)
            draw()
        }""")
        page.locator('[data-act=hint]').click(timeout=4000)
        body=page.locator('dialog').inner_text()
        assert 'KK' in body or '对 K' in body,body
        assert page.locator('dialog').evaluate('x=>x.scrollWidth<=x.clientWidth+1')
        assert not errors,errors
        print(w,body[:300])
        page.close()
    browser.close()
