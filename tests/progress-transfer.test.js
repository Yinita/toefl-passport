/* Run with Node >=18 and jsdom. No network or browser account required. */
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const api=require('../src/progress-transfer.js');
const root=path.resolve(__dirname,'..');
function state(extra={}){return Object.assign({xp:20,streak:1,last:'2026-12-10',best:{'rdl:n':60},stars:{'rdl:n':1},rate:.95,exam:true,diff:'n',sound:true,setU:1,q:{day:'2026-12-10',rounds:1,xp:20,done:{one:true}},ach:{first:true},st:{rounds:1,perfect:0,writes:0,fixed:0,played:{rdl:true}},wrong:{local:{k:'local',last:10,right:'B'}},vocab:{book:{w:'book',u:12,zh:'书'}},dict:{book:{zh:'书',t:12}},mine:{my1:{id:'my1',u:14,text:'Local material'}},off:{'s1:阅读':{c:20,n:40,t:10}},del:{wrong:{},vocab:{},mine:{}},hist:[{t:10,m:'rdl',df:'n',x:20}],intro:true},extra);}
function snap(s=state(),official={},motivation={version:1,launches:1,preferredEnergy:'low',days:{}}){return api.progressSnapshot(s,official,motivation,new Date('2026-12-11T01:00:00Z'));}
const local=snap(state(),{s1:{u1:{answers:{0:{value:'A',t:10}},done:true,updated:20,total:1,right:1}}},{version:1,launches:2,preferredEnergy:'low',days:{'2026-12-10':{events:{attempt1:1},sessions:{small1:true},rest:false}}});
const remote=snap(state({xp:80,last:'2026-12-11',streak:2,best:{'rdl:n':50,'bas:h':90},stars:{'rdl:n':2},setU:3,sound:false,wrong:{remote:{k:'remote',last:11},local:{k:'local',last:5,right:'A'}},vocab:{book:{w:'book',u:20,zh:'图书'},word:{w:'word',u:21}},dict:{book:{t:5,zh:'旧释义'},word:{t:22,zh:'词'}},mine:{my2:{id:'my2',u:24,text:'Remote material'}},hist:[{t:10,m:'rdl',df:'n',x:20},{t:11,m:'bas',df:'h',x:60}],st:{rounds:3,perfect:1,writes:0,fixed:0,played:{bas:true}},q:{day:'2026-12-11',rounds:2,xp:60,done:{two:true}}}),{s1:{u1:{answers:{0:{value:'B',t:30},1:{value:'C',t:31}},done:false,updated:40,state:{i:1}},u2:{answers:{0:{value:'D',t:25}},done:true,updated:25}}},{version:1,launches:3,preferredEnergy:'normal',days:{'2026-12-10':{events:{attempt1:1,attempt2:2},sessions:{small1:true},rest:false},'2026-12-11':{events:{attempt3:1},sessions:{small2:true},rest:true}}});
// A genuine export can be read unchanged; merge is pure and doesn't count a file twice.
assert.deepEqual(api.progressParse(JSON.stringify(local)),local);
assert.doesNotThrow(()=>api.progressValidate(snap(state(),{s1:{u1:{answers:{},state:null,done:false}}})));
const original=JSON.stringify(local),merged=api.progressMerge(local,remote);
assert.equal(JSON.stringify(local),original,'merge must not mutate the current state');
assert.equal(merged.state.xp,80);assert.equal(merged.state.best['rdl:n'],60);assert.equal(merged.state.best['bas:h'],90);assert.equal(merged.state.stars['rdl:n'],2);
assert.equal(merged.state.wrong.local.right,'B');assert(merged.state.wrong.remote);
assert.equal(merged.state.vocab.book.zh,'图书');assert(merged.state.vocab.word);
assert.equal(merged.state.dict.book.zh,'书');assert(merged.state.dict.word);
assert(merged.state.mine.my1&&merged.state.mine.my2);assert.equal(merged.state.hist.length,2);assert.equal(merged.state.st.rounds,3);assert.equal(merged.state.sound,false);
assert.equal(merged.official.s1.u1.done,true);assert.equal(merged.official.s1.u1.right,1);assert.equal(merged.official.s1.u1.answers[0].value,'B');assert.equal(merged.official.s1.u1.answers[1].value,'C');assert(merged.official.s1.u2.done);
assert.deepEqual(api.progressMerge(merged,remote),merged,'reimporting the same file must be idempotent');
assert.equal(api.progressCounts(merged).answers,4);assert.equal(api.progressCounts(merged).official,2);
assert.deepEqual(api.progressMerge(merged,local).state.wrong,merged.state.wrong,'old exports cannot replace newer records');
// An explicit newer deletion wins; a later recreation wins over an older deletion.
const del=snap(state({wrong:{},del:{wrong:{local:50},vocab:{},mine:{}}}));assert(!api.progressMerge(local,del).state.wrong.local);
const recreated=snap(state({wrong:{local:{k:'local',last:60}},del:{wrong:{local:50},vocab:{},mine:{}}}));assert(api.progressMerge(recreated,del).state.wrong.local);
// Bad structures, unsafe keys, unsupported versions and oversized files are rejected.
const invalid=['{bad json','null',JSON.stringify({format:'other',version:1,state:{},official:{},motivation:{}}),JSON.stringify({...local,version:2}),JSON.stringify({...local,state:{...local.state,xp:-1}}),JSON.stringify({...local,state:{...local.state,wrong:[]}}),JSON.stringify({...local,state:{...local.state,st:{rounds:'many'}}}),JSON.stringify({...local,official:{s1:{u1:{answers:[]}}}}),'{"format":"toefl-passport-progress","version":1,"state":{"xp":5,"__proto__":{"polluted":true}},"official":{},"motivation":{}}','{"format":"toefl-passport-progress","version":1,"state":{},"official":{},"motivation":{"constructor":{"prototype":{"polluted":true}}}}',' '.repeat(api.PROGRESS_MAX_BYTES+1)];
for(const bad of invalid)assert.throws(()=>api.progressParse(bad));assert.equal({}.polluted,undefined);assert.equal(JSON.stringify(local),original);
// Previewing a file is not an import. Confirmation backs up all three stores; restore is exact.
const {JSDOM}=require('jsdom');
const prelude=`let S=${JSON.stringify(local.state)};let ETS_PROGRESS=${JSON.stringify(local.official)};let G=null;const notices=[];let rendered=0;function toast(s){notices.push(s);}function save(){localStorage.setItem('toefl-passport-v2',JSON.stringify(S));}function saveETS(){localStorage.setItem('toefl-ets-progress-v1',JSON.stringify(ETS_PROGRESS));}function renderHome(){rendered++;}function offOverlay(html){document.body.innerHTML='<div id="offsheet">'+html+'</div>';}function closeOff(){document.getElementById('offsheet')?.remove();}`;
const dom=new JSDOM('<!doctype html><body></body>',{runScripts:'dangerously',url:'https://new-origin.example/'}),w=dom.window;
w.localStorage.setItem('toefl-kind-practice-v1',JSON.stringify(local.motivation));
w.eval(prelude+'\n'+fs.readFileSync(path.join(root,'src/motivation.js'),'utf8')+'\n'+fs.readFileSync(path.join(root,'src/progress-transfer.js'),'utf8'));
const ev=x=>w.eval(x),read=()=>{const value=JSON.parse(ev('JSON.stringify(progressCurrentSnapshot())'));delete value.exportedAt;return value;},click=selector=>w.document.querySelector(selector).dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
ev(`progressPreview(progressParse(${JSON.stringify(JSON.stringify(remote))}))`);
assert.deepEqual(read().state,local.state);assert.equal(w.localStorage.getItem('toefl-passport-progress-before-import-v1'),null);
click('[data-act=progressConfirm]');
assert.deepEqual(read().state,merged.state);assert.deepEqual(read().official,merged.official);assert.equal(api.progressCounts(read()).answers,4);
const savedBackup=JSON.parse(w.localStorage.getItem('toefl-passport-progress-before-import-v1'));assert.deepEqual(savedBackup.state,local.state);assert.deepEqual(savedBackup.motivation,local.motivation);
// A damaged file never changes live state, official checkpoints or activity events.
const before=JSON.stringify(read());for(const bad of invalid.slice(0,-1)){assert.throws(()=>ev(`progressParse(${JSON.stringify(bad)})`));assert.equal(JSON.stringify(read()),before);}
ev('progressRestore()');assert.deepEqual(read().state,merged.state);click('[data-act=progressRestoreConfirm]');
assert.deepEqual(read().state,local.state);assert.deepEqual(read().official,local.official);assert.deepEqual(read().motivation,local.motivation);
// If backup storage fails, no import is applied. If a write fails, previous stores are restored.
ev(`progressPreview(progressParse(${JSON.stringify(JSON.stringify(remote))}))`);
ev(`globalThis.originalSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='toefl-passport-progress-before-import-v1')throw new Error('full');return originalSet.call(this,k,v);}`);
assert.equal(ev('progressConfirm(false)'),false);assert.deepEqual(read().state,local.state);
ev('Storage.prototype.setItem=originalSet');
ev(`globalThis.failedOnce=false;Storage.prototype.setItem=function(k,v){if(k==='toefl-ets-progress-v1'&&!failedOnce){failedOnce=true;throw new Error('full');}return originalSet.call(this,k,v);}`);
const backupBeforeFailure=w.localStorage.getItem('toefl-passport-progress-before-import-v1');
const storedBefore=['toefl-passport-v2','toefl-ets-progress-v1','toefl-kind-practice-v1'].map(k=>w.localStorage.getItem(k));
assert.equal(ev('progressConfirm(false)'),false);assert.deepEqual(read().state,local.state);
assert.deepEqual(['toefl-passport-v2','toefl-ets-progress-v1','toefl-kind-practice-v1'].map(k=>w.localStorage.getItem(k)),storedBefore);
assert.equal(w.localStorage.getItem('toefl-passport-progress-before-import-v1'),backupBeforeFailure,'a failed import must retain the last successful backup');
dom.window.close();
console.log('PASS progress transfer: roundtrip, merge without double counting, record retention, malformed/unsafe file rejection, preview, backup, exact restore, storage-failure rollback.');
