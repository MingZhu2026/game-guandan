from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for w, h in [(1366,850),(375,812),(320,680)]:
        page = browser.new_page(viewport=dict(width=w,height=h),offline=True)
        page.route('https://offline.test/',lambda r:r.fulfill(content_type='text/html',body=Path('index.html').read_text()))
        page.goto('https://offline.test/')
        page.evaluate("""()=>{
          g=G.create(15,[2,1,2,1])
          while(g.finish.length<2) G.step(g)
          theme="premium";zh=innerWidth<500;draw()
        }""")
        assert page.locator('.p2 .place-1').count()==1
        assert page.locator('.p1 .place-2').count()==1
        assert all("0" in x for x in page.locator('.finished small').all_text_contents())
        assert page.locator('.m1 .card').count()
        page.screenshot(path=f'/tmp/finish{w}.png',full_page=True)
        page.evaluate("""()=>{
          for(let i=1;i<=10;i++){
            g=G.create(i)
            while(g.phase!=="end"){
              G.step(g)
              if (g.finish.length && !g.hands[0].length && g.phase!=="end") {
                draw()
                if(!document.querySelector('.my-count .medal'))throw Error('missing human place')
                break
              }
            }
            while(g.phase!=="end")G.step(g)
            draw()
            if(document.querySelectorAll('.medal').length!==g.hands.filter(h=>!h.length).length)
              throw Error("incorrect settlement medals")
          }
          G.next(g);draw()
        }""")
        assert page.locator('.medal').count()==0
        page.close()
    browser.close()
