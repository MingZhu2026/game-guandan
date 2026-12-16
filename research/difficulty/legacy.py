"""Load an unmodified v0.9.3 save in the new lobby, using an offline origin."""
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright

previous = subprocess.check_output(['git','show','v0.9.3:index.html'])
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page = b.new_page(offline=True)
    page.set_default_timeout(8000)
    url = 'https://offline.test/'
    def load(html):
        page.unroute(url)
        page.route(url, lambda route: route.fulfill(content_type='text/html', body=html))
        page.goto(url)
    load(previous)
    page.fill('#seed','1000089')
    for seat,bot in enumerate(['11','1','6'],1):
        page.select_option(f'select[data-bot="{seat}"]',bot)
    page.click('[data-act=start]')
    page.wait_for_function('myTurn()')
    expected = page.evaluate('[g.bots,g.seed,g.hands[0]]')
    assert expected[0]==[16,11,1,6]
    load(Path('index.html').read_bytes())
    page.click('[data-act=resume]')
    page.wait_for_function('myTurn()')
    assert page.evaluate('[g.bots,g.seed,g.hands[0]]')==expected
    print('Legacy seats, seed and hand preserved')
    b.close()
