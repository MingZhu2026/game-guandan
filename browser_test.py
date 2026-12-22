from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width,height in [(1366,850),(375,812),(320,680)]:
  page=b.new_page(viewport=dict(width=width,height=height),offline=True)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_default_timeout(5000)
  page.route('https://offline.test/',lambda route:route.fulfill(content_type='text/html',body=Path('index.html').read_text()))
  page.add_init_script('const later=window.setTimeout; window.setTimeout=(f,n,...args)=>later(f,Math.min(n,15),...args)')
  page.goto('https://offline.test/')
  def click(id):page.locator('[data-act="'+id+'"]').first.click()
  if width>500:click('lang')
  page.screenshot(path=f'/tmp/gdh{width}.png',full_page=True)
  assert page.locator('select[data-bot]').evaluate_all('els => els.map(e=>e.value)')==['20']*3
  labels = ['Easy','Medium','Hard'] if width>500 else ['简单','中等','困难']
  for seat in ['1','2','3']:
   assert page.locator(f'select[data-bot="{seat}"] option').all_text_contents()==labels
  page.fill('#seed','1000089')
  click('start')
  assert page.evaluate('g.bots')==[20,20,20,20]
  for card in [93,46,100,44,59]:page.locator(f'[data-act=c{card}]').click(position=dict(x=10,y=12))
  click('play')
  assert page.locator('dialog [data-act^="as"]').count()==2
  page.screenshot(path=f'/tmp/gdw{width}.png',full_page=True)
  click('as1')
  assert page.evaluate('g.events[0].a.r===9 && g.events[0].a.extra===7 && g.events[0].a.as[0]===9')
  page.evaluate('localStorage.clear()')
  page.reload()
  if width>500:click('lang')
  page.select_option('select[data-bot="1"]','2')
  page.select_option('select[data-bot="2"]','4')
  page.fill('#seed','7324140')
  click('start')
  if page.locator('[data-act=replace]').count():click('replace')
  page.wait_for_function('myTurn()')
  page.wait_for_timeout(260)
  page.screenshot(path=f'/tmp/gdp{width}.png',full_page=True)
  print(width,page.evaluate('[document.documentElement.scrollWidth,document.documentElement.scrollHeight]'),errors,flush=True)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  click('hint')
  click('select')
  page.reload()
  click('resume')
  assert page.evaluate('g.bots')==[20,2,4,20]
  assert page.evaluate("g.seed==='7324140'")
  for j in range(120):
   page.wait_for_function("myTurn()||(!settling&&g.phase==='end')")
   if page.evaluate("g.phase==='end'"):break
   page.evaluate("""()=>{const click=a=>document.querySelector('[data-act="'+a+'"]').click();click('hint');click('select');click(sel.length?'play':'pass');if(modal.open)click('as0')}""")
  assert page.evaluate("g.phase==='end'"),errors
  click('review')
  page.select_option('#seat','0')
  click('forward')
  click('close')
  click('result')
  click('next')
  page.wait_for_function("myTurn()")
  assert page.evaluate('g.num===2')
  click('log')
  click('review')
  assert page.evaluate('reviewData.history.length===1')
  assert not errors,errors
  print('passed',width,flush=True)
  page.close()
 b.close()
