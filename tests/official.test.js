const fs=require('fs'),assert=require('assert/strict'),{JSDOM}=require('jsdom');
const errors=[];
const dom=new JSDOM(fs.readFileSync('../dist/toefl-passport.html','utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost:8000/toefl-passport.html',beforeParse(w){w.scrollTo=()=>{};w.matchMedia=()=>({matches:false});w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{}});w.SpeechSynthesisUtterance=class{};w.speechSynthesis={getVoices:()=>[],cancel(){},speak(u){if(u.onend)u.onend();}};w.addEventListener('error',e=>errors.push(e.message));}});
const w=dom.window,d=w.document,ev=s=>w.eval(s),bank=JSON.parse(JSON.stringify(ev('OFFICIAL_TESTS')));
let responses=0,materials=0,recordings=0;
ev('S.diff="n";S.intro=true;S.xp=0;S.sound=false');
for(const set of bank){
 const count={reading:0,listening:0,writing:0,speaking:0};
 for(const u of set.units){
  materials++;count[u.section]+=ev(`etsCount(${JSON.stringify(u)})`);if(u.audio)recordings+=Array.isArray(u.audio)?u.audio.length:1;
  ev(`startOfficial(${JSON.stringify(set.id)},${JSON.stringify(u.id)},${JSON.stringify(u.section)})`);
  assert(d.querySelector('.ets-source'));
  assert.equal(ev('G.items.length'),u.mode==='ctw'?1:u.mode==='rep'?7:u.mode==='int'?4:u.qs?u.qs.length:1);
  const len=ev('G.items.length');
  for(let i=0;i<len;i++){
   const ref=JSON.parse(JSON.stringify(ev('G.refs[G.i]')));assert(ev(`officialItemFromRef(${JSON.stringify(ref)})!==null`));
   if(u.mode==='ctw'){
    assert.equal(d.querySelectorAll('.blank').length,10);
    d.querySelectorAll('.blank').forEach(b=>b.querySelector('input').value=b.dataset.ans);ev('checkCTW(false)');responses+=10;assert.equal(ev('G.right'),10);
   }else if(ev('G.m.kind')==='mcq'){
    ev('G.sel=G.items[G.i].a;checkMCQ(false)');assert.equal(ev('G.right'),i+1);responses++;
   }else if(u.mode==='bas'){
    ev('G.picked=G.items[G.i].solutionChunks.map(s=>G.chips.findIndex(c=>c.w===s));checkBAS(false)');assert.equal(ev('G.right'),1);responses++;
   }else if(['eml','acd'].includes(u.mode)){
    d.querySelector('#essay').value='This is a complete practice response for checking that my written work remains available when I return.';
    d.querySelector('#essay').dispatchEvent(new w.Event('input',{bubbles:true}));
    assert(ev(`!!etsRecord(${JSON.stringify(set.id)},${JSON.stringify(u.id)}).draft`));
    ev('finishScored(4)');responses++;
   }else if(u.mode==='rep'){
    assert(ev('officialAudioSource()').endsWith(`q0${i+1}.mp3`));
    ev('G.lr={pending:1,phase:"review",heard:G.items[G.i]};G.answered=true;award({units:1,right:1,ok:true,fail:false,silent:true})');responses++;
   }else if(u.mode==='int'){
    assert(ev('officialAudioSource()').endsWith(`q0${i+1}.mp3`));
    ev('G.ans[G.i]={q:G.items[G.i],a:"My spoken response"};G.answered=true;officialCheckpoint(G.i+1)');responses++;
   }
   // next performs checkpoint and invokes original result machinery at unit end.
   if(u.mode==='int'&&i===len-1)ev('finishScored(4)');
   if(['eml','acd'].includes(u.mode)||(u.mode==='int'&&i===len-1))ev('renderResult()');else ev('next()');
  }
  assert(d.querySelector('.result'),u.id);
  if(['eml','acd'].includes(u.mode))assert(ev(`etsRecord(${JSON.stringify(set.id)},${JSON.stringify(u.id)}).answers[0].value`).startsWith('This is a complete')); 
  assert(ev(`etsRecord(${JSON.stringify(set.id)},${JSON.stringify(u.id)}).done`));
  const xp=ev('S.xp');ev('renderResult()');assert.equal(ev('S.xp'),xp,'result does not award twice');
  assert.equal(ev(`Object.keys(etsRecord(${JSON.stringify(set.id)},${JSON.stringify(u.id)}).answers).length`),len,'no extra end-of-unit answer');
 }
 assert.deepEqual(count,{reading:40,listening:34,writing:12,speaking:11});
}
assert.equal(materials,315);assert.equal(responses,679);assert.equal(recordings,238);
// Resume a partially answered reading group, preserving its reference and accumulated score.
const group=bank[0].units.find(u=>u.qs&&u.section==='reading');
ev(`startOfficial('s1',${JSON.stringify(group.id)},'reading');G.sel=G.items[0].a;checkMCQ(false);renderHome();startOfficial('s1',${JSON.stringify(group.id)},'reading')`);
assert.equal(ev('G.i'),1);assert.equal(ev('G.right'),1);
// Replaying a completed scope must reset all its units, rather than only its first unit.
ev(`for(const u of etsUnits('s1','reading'))etsRecord('s1',u.id).done=true;beginOfficialScope('s1','reading')`);
assert(ev(`etsUnits('s1','reading').every(u=>!etsRecord('s1',u.id).done)`));
// Wrong-book replay must use the referenced sentence's audio rather than its position in the review round.
const rep=bank[0].units.find(u=>u.mode==='rep');ev(`G.refs=[{m:'rep',d:'n',sid:'s1',uid:${JSON.stringify(rep.id)},li:3,qi:3}];G.i=0`);
assert(ev('officialAudioSource()').endsWith('q04.mp3'));
ev('renderOfficial()');assert.equal(d.querySelectorAll('[data-act=etsSection]').length,28);assert.equal(d.querySelectorAll('[data-act=etsAll]').length,7);
assert.deepEqual(errors,[]);ev('stopAll()');dom.window.close();
console.log('PASS: 7 complete sets, 315 units, 679 response items, 238 audio references; all objective/BAS answer paths; writing and speaking completion; resume, replay, stable references and result idempotence.');
