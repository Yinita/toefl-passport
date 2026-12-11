const {JSDOM}=require('jsdom'),fs=require('fs'),assert=require('assert/strict'),vm=require('vm');
const errors=[],dom=new JSDOM(fs.readFileSync('../dist/toefl-passport.html','utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://test.local/',beforeParse(w){w.matchMedia=()=>({matches:false});w.scrollTo=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{}});w.SpeechSynthesisUtterance=class{};w.speechSynthesis={getVoices:()=>[],cancel(){},speak(u){if(u.onend)u.onend();}};w.addEventListener('error',e=>errors.push(e.message));}});
const w=dom.window,d=w.document,ev=s=>w.eval(s),plain=x=>JSON.parse(JSON.stringify(x)),m=plain(ev('SUPPLEMENT')),ranges=plain(ev('SUPPLEMENT_RANGES'));
const original=vm.createContext({});vm.runInContext(['data1','data2','data3','data4'].map(f=>fs.readFileSync('../src/'+f+'.js','utf8')).join('\n')+';globalThis.bank=DATA;',original);
let units=0,items=0;
for(const [mode,levels] of Object.entries(m.questions))for(const [level,rows] of Object.entries(levels)){
 assert.equal(ranges[mode][level].from,original.bank[mode][level].length);
 rows.forEach(r=>{
  units++;assert(r.id&&r.kind==='原创仿真题');
  if(mode==='ctw'){assert.equal((r.text.match(/\{[^|{}]+\|[^{}]+\}/g)||[]).length,10);assert(r.zh);items+=10;}
  else if(mode==='bas'){let i=0;assert.equal(r.tmpl.replace(/___/g,()=>r.solutionChunks[i++]),r.a);assert(r.x);items++;}
  else if(mode==='eml'||mode==='acd'){assert(r.sample&&r.checks.length>=3);if(mode==='eml')assert.equal(r.tasks.length,3);else assert(r.sample.split(/\s+/).length>=100);items++;}
  else if(mode==='rep'){assert.equal(r.lines.length,7);items+=7;}
  else if(mode==='int'){assert.equal(r.qs.length,4);assert.equal(r.samples.length,4);assert.equal(r.outlines.length,4);items+=4;}
  else{const qs=mode==='lcr'?[r]:r.qs;if(mode==='rap')assert.equal(qs.length,5);if(mode==='lat')assert.equal(qs.length,4);if(mode==='lcv')assert.equal(qs.length,2);qs.forEach(q=>{assert.equal(q.o.length,4);assert.equal(new Set(q.o).size,4);assert(q.a>=0&&q.a<4);assert(q.x);items++;});}
 });
}
assert.equal(units,81);assert.equal(items,228);
assert.equal(new Set(Object.values(m.questions).flatMap(v=>Object.values(v).flat()).map(r=>r.id)).size,81);
for(const level of ['n','h','x'])for(const mode of Object.keys(m.questions)){
 ev(`S.diff=${JSON.stringify(level)};start(${JSON.stringify(mode)},false,null,true)`);assert(ev('G.suppOnly'));assert(d.querySelector('.practice-source'));
 if(['ctw','rdl','rap','lcr','lcv','lan','lat','bas'].includes(mode)){
  if(mode==='bas'||mode==='lcr')ev('G.m=Object.assign({},G.m,{n:99});G.items=buildItems(G.m,false);G.i=0;renderQ()');
  const n=ev('G.items.length');
  for(let i=0;i<n;i++){
   assert(ev('!!currentSupplement()'));
   if(mode==='ctw'){assert.equal(d.querySelectorAll('.blank').length,10);d.querySelectorAll('.blank').forEach(b=>b.querySelector('input').value=b.dataset.ans);ev('checkCTW(false)');assert.equal(ev('G.right'),(i+1)*10);}
   else if(mode==='bas'){ev('G.picked=G.items[G.i].solutionChunks.map(s=>G.chips.findIndex(c=>c.w===s));checkBAS(false)');assert.equal(ev('G.right'),i+1);assert(d.querySelector('#fb').textContent.includes(ev('G.items[G.i].x')));}
   else{ev('G.sel=G.order.findIndex(o=>o.k===G.items[G.i].a);checkMCQ(false)');assert.equal(ev('G.right'),i+1);}
   const ref=ev('G.refs[G.i]');assert(ev(`itemFromRef(${JSON.stringify(ref)})!==null`));if(i<n-1)ev('next()');
  }
 }else if(['eml','acd','int'].includes(mode)){
  assert(!d.querySelector('#supp-reference'));ev(`document.getElementById('ai') || document.getElementById('app').insertAdjacentHTML('beforeend','<div id="ai"></div>')`);ev(`selfCheck(${JSON.stringify(mode)},'test')`);assert(d.querySelector('#supp-reference'));
 }else assert.equal(ev('G.items.length'),7);
 ev('renderHome()');
}
ev('renderSupplement()');assert.equal(d.querySelectorAll('[data-act=suppStart]').length,12);
ev('renderOfficial()');assert.equal(d.querySelectorAll('[data-act=etsSection]').length,28);assert.equal(d.querySelectorAll('.offset').length,7);assert(!d.querySelector('#app').textContent.includes('01_ETS官方整套'));
assert.deepEqual(plain(ev('OFF_SETS.map(s=>s.id)')),['s1','s2','t1','t2','t3','t4','t5']);assert.deepEqual(errors,[]);
ev('stopAll()');dom.window.close();console.log(`PASS: ${units} units, ${items} response items, 12 modes x 3 levels, answers, references, provenance, links, offline samples.`);
