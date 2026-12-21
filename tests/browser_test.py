from playwright.sync_api import sync_playwright
import json, urllib.parse, os
from pathlib import Path
URL='http://localhost:8765/lectures/2027-knu/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1280,'height':800}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(URL);page.locator('#dist-question option').first.wait_for(state='attached')
 assert page.locator('#data-mode').inner_text()=='데이터: 예시 (S)'
 page.keyboard.press('ArrowRight');assert page.locator('#pageNum').inner_text()=='2 / 6'
 page.keyboard.press('q');assert page.locator('#qrModal').is_visible();assert page.locator('#qrUrl').inner_text().endswith('#quiz');page.keyboard.press('Escape')
 page.goto(URL+'#quiz');page.locator('.q-card').first.wait_for();assert page.locator('.q-card').count()==4
 for i in range(4): page.locator('.q-card').nth(i).locator('input').first.check()
 page.locator('.submit-btn').click();assert '미전송' in page.locator('#quizDone').inner_text()
 page.goto(URL);page.locator('#dist-question option').first.wait_for(state='attached');page.locator('#data-mode').click()
 assert '로컬' in page.locator('#dist-source').inner_text()
 for _ in range(4):page.locator('button[onclick="next()"]').click()
 assert '1명' in page.locator('#dist-bars').inner_text()
 page.locator('#dist-question').select_option('q4');assert page.locator('#dist-bars .bar-row').count()==7
 assert not errors,errors
 # Mock Google web app across two distinct browser contexts, without writing any real cloud data.
 config=json.load(open(Path(__file__).resolve().parents[1]/'lectures/2027-knu/config.json'));config['webhook_url']='https://script.google.com/macros/s/test/exec'
 records={}
 def route(r):
  req=r.request
  if req.method=='POST':
   x=json.loads(req.post_data);records[x['response_id']]=x;r.fulfill(status=200,body='OK');return
  params=urllib.parse.parse_qs(urllib.parse.urlparse(req.url).query);cb=params['callback'][0]
  if params['action'][0]=='receipt': out={'ok':True,'received':params['response_id'][0] in records}
  else:
   questions={}
   for q in config['questions']:
    values=[str(i) for i in range(q['min'],q['max']+1)] if q.get('type')=='scale' else [o['value'] for o in q['options']]
    questions[q['id']]={'n':len(records),'counts':{v:sum(x[q['id']]==v for x in records.values()) for v in values}}
   out={'ok':True,'lecture_id':config['lecture_id'],'total':len(records),'questions':questions,'updated_at':'2026-12-21T07:00:00Z'}
  r.fulfill(content_type='application/javascript',body=cb+'('+json.dumps(out)+');')
 host=b.new_page(viewport={'width':1280,'height':800}); mobile=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 for tab in [host,mobile]:
  tab.route('**/config.json',lambda r:r.fulfill(json=config));tab.route('https://script.google.com/macros/s/test/exec*',route);tab.on('pageerror',lambda e:errors.append(str(e)))
 host.goto(URL);host.locator('#dist-question option').first.wait_for(state='attached')
 for _ in range(4):host.keyboard.press('ArrowRight')
 mobile.goto(URL+'#quiz');mobile.locator('.q-card').first.wait_for()
 assert mobile.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
 for i in range(4):mobile.locator('.q-card').nth(i).locator('input').first.check()
 mobile.locator('.submit-btn').click();mobile.wait_for_function("document.querySelector('#quizDone').textContent.includes('저장 확인')")
 assert len(records)==1
 host.locator('#refresh').click();host.wait_for_function("document.querySelector('#dist-source').textContent.includes('n=1')")
 assert '1명' in host.locator('#dist-bars').inner_text()
 mobile.reload();mobile.wait_for_function("document.querySelector('#quizDone').textContent.includes('이미 제출')");assert len(records)==1
 assert not errors,errors
 print('PASS: slide navigation, QR modal/link, mobile quiz, local mode, scale distribution, separate-device mock POST/GET receipt and polling, reload duplicate prevention; no JS errors')
 b.close()
