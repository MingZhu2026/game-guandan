import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width in [360,1280]:
        page=b.new_page(viewport={'width':width,'height':860},offline=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(Path(sys.argv[1]).read_text())
        page.get_by_text('Use bomb',exact=True).click()
        assert page.locator('article').count()==2
        page.locator('summary').first.click()
        page.get_by_text('Next →').click()
        assert page.locator('article').count()==0
        page.get_by_text('Pass',exact=True).click()
        assert page.evaluate("""()=>data.every((r,i)=>{
            show(i);reveal(i%2);
            return document.body.scrollWidth<=innerWidth&&document.querySelectorAll('article').length===2
        })""")
        assert not errors, errors
        print(width,'passed')
        page.close()
    b.close()
