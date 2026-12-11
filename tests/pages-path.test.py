#!/usr/bin/env python3
"""Test GitHub Pages project-subpath assets using an isolated Node static server.

Run from any directory: python3 tests/pages-path.test.py
After publication: python3 tests/pages-path.test.py --base-url https://HOST/toefl-passport/
No GitHub writes, credentials, or mutations to application files.
"""
from pathlib import Path
import argparse, concurrent.futures, json, os, shutil, subprocess, urllib.parse, urllib.request
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SERVER=r'''
const http=require('http'),fs=require('fs'),path=require('path');
const root=process.argv[1],base='/toefl-passport/';
const mime={'.html':'text/html; charset=utf-8','.json':'application/json','.txt':'text/plain; charset=utf-8','.mp3':'audio/mpeg','.js':'application/javascript','.css':'text/css'};
const server=http.createServer((req,res)=>{
 let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch(e){res.writeHead(400);return res.end()}
 if(pathname==='/toefl-passport'){res.writeHead(301,{Location:base});return res.end()}
 if(!pathname.startsWith(base)){res.writeHead(404);return res.end()}
 let target=path.resolve(root,pathname.slice(base.length)||'index.html');
 if(target!==root&&!target.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 fs.stat(target,(err,stat)=>{
  if(err||!stat.isFile()){res.writeHead(404);return res.end()}
  let from=0,to=stat.size-1,status=200,headers={'Content-Type':mime[path.extname(target)]||'application/octet-stream','Accept-Ranges':'bytes'};
  if(req.headers.range){const r=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
   if(!r||Number(r[1])>=stat.size){res.writeHead(416,{'Content-Range':'bytes */'+stat.size});return res.end()}
   from=Number(r[1]);to=r[2]?Math.min(Number(r[2]),stat.size-1):to;status=206;headers['Content-Range']='bytes '+from+'-'+to+'/'+stat.size;
  }
  headers['Content-Length']=to-from+1;res.writeHead(status,headers);
  if(req.method==='HEAD')return res.end();const stream=fs.createReadStream(target,{start:from,end:to});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
 });
});server.listen(0,'127.0.0.1',()=>console.log(server.address().port));
'''

def main():
 p=argparse.ArgumentParser();p.add_argument('--base-url');p.add_argument('--skip-browser',action='store_true');args=p.parse_args()
 server=None
 if args.base_url:
  base=args.base_url.rstrip('/')+'/'
  opener=urllib.request.build_opener()
 else:
  server=subprocess.Popen([shutil.which('node') or 'node','-e',SERVER,str(ROOT/'dist')],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
  port=server.stdout.readline().strip();assert port.isdigit(),'Node static server did not start'
  base=f'http://127.0.0.1:{port}/toefl-passport/'
  opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
 try:
  manifest=json.loads((ROOT/'content/official-audio-map.json').read_text())
  entries=[entry for rows in manifest.values() for entry in rows]
  assert len(entries)==238
  assert (ROOT/'dist/index.html').read_bytes()==(ROOT/'dist/toefl-passport.html').read_bytes(),'Entry HTML files differ'
  def audio(entry):
   relative=entry['path'];assert not relative.startswith(('/', 'http:', 'https:'))
   url=urllib.parse.urljoin(base,relative)
   with opener.open(urllib.request.Request(url,method='HEAD'),timeout=25) as r:
    assert r.status==200,(relative,r.status)
    assert r.headers.get_content_type()=='audio/mpeg',(relative,r.headers.get('Content-Type'))
    assert int(r.headers['Content-Length'])==entry['bytes'],relative
   with opener.open(urllib.request.Request(url,headers={'Range':'bytes=0-1023'}),timeout=25) as r:
    assert r.status==206,(relative,'Range not supported',r.status)
    data=r.read();assert len(data)==1024,(relative,len(data))
    assert r.headers['Content-Range']==f"bytes 0-1023/{entry['bytes']}",relative
    assert data==(ROOT/'dist'/relative).read_bytes()[:1024],relative
   return relative
  with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:paths=list(pool.map(audio,entries))
  for relative in ['index.html','toefl-passport.html','toefl-dict.json','toefl-words.txt','supplement-reference.html','supplement-2026.json']:
   with opener.open(urllib.request.Request(urllib.parse.urljoin(base,relative),method='HEAD'),timeout=25) as r:assert r.status==200,(relative,r.status)
  print('PASS: 238 MP3 paths, MIME/size, exact 1024-byte HTTP206 ranges; HTML/dictionary/wordlist/reference assets under project subpath.',flush=True)
  if not args.skip_browser:
   with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('google-chrome') or '/usr/bin/google-chrome',headless=True,args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page=context.new_page();errors=[];requests=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:requests.append(r.url))
    page.route('https://fonts.googleapis.com/**',lambda r:r.abort())
    page.route('https://fonts.gstatic.com/**',lambda r:r.abort())
    page.goto(base,wait_until='domcontentloaded');page.wait_for_function('typeof OFFICIAL_TESTS!=="undefined"')
    assert page.evaluate('OFFICIAL_TESTS.length')==7
    refs=page.evaluate('OFFICIAL_TESTS.flatMap(s=>s.units.flatMap(u=>u.audio?(Array.isArray(u.audio)?u.audio:[u.audio]):[]))')
    assert set(refs)==set(paths),'Playable unit recording paths differ from audio manifest'
    assert page.evaluate('typeof capStart==="function" && typeof capUseText==="function" && typeof voicePointerEnd==="function"'),'Updated microphone controls missing'
    assert page.evaluate('typeof capNew().status==="string" && capNew().mode!=="dict"')
    loaded=page.evaluate('async()=>{await loadDict();await loadWords();return {dict:!!DICT,words:!!WORDS};}')
    assert loaded['dict'] and loaded['words'],loaded
    page.evaluate('S.diff="n";S.exam=false;S.sound=false;S.intro=true;document.getElementById("intro")?.remove();const s=OFFICIAL_TESTS[0],u=s.units.find(u=>u.mode==="lcr");startOfficial(s.id,u.id);')
    page.locator('#playBtn').click();page.wait_for_function('officialPlayer&&officialPlayer.currentTime>0.1')
    assert page.evaluate('officialPlayer.currentSrc').startswith(base+'official-audio/')
    page.evaluate('renderSupplement()')
    href=page.locator('a[href="supplement-reference.html"]').get_attribute('href')
    assert urllib.parse.urljoin(base,href).startswith(base)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    # Force optional dictionary/wordlist failure on a clean origin context; Pages must not request host-root /_blob.
    fresh=browser.new_context();p2=fresh.new_page();fallbacks=[]
    p2.on('request',lambda r:fallbacks.append(r.url))
    p2.route('**/toefl-dict.json',lambda r:r.fulfill(status=404,body='missing'))
    p2.route('**/toefl-words.txt',lambda r:r.fulfill(status=404,body='missing'))
    p2.goto(base,wait_until='domcontentloaded');p2.wait_for_function('typeof loadDict==="function"')
    p2.evaluate('async()=>{await loadDict();await loadWords();}')
    root=urllib.parse.urlsplit(base)
    invalid=[u for u in fallbacks if urllib.parse.urlsplit(u).netloc==root.netloc and urllib.parse.urlsplit(u).path.startswith('/_blob/')]
    assert not invalid,'Legacy Claude-only root /_blob fallbacks escaped the Pages project path'
    assert not errors,errors
    browser.close()
   print('PASS: mobile browser loaded 7 sets, all recording refs, real subpath audio playback, dictionary/wordlist, reference link, microphone module, failure fallback and layout.',flush=True)
 finally:
  if server:
   server.terminate();server.wait(timeout=5)

if __name__=='__main__':main()
