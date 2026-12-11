/* Microphone regression tests. Run with Node >=18 and jsdom26 (not the old system jsdom). */
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
const pause=(ms=0)=>new Promise(resolve=>setTimeout(resolve,ms));
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject};}
function fixture(options={}){
 const spy={gum:0,tracks:[],recorders:[],recognizers:[],created:[],revoked:[],errors:[]};
 let html='<!doctype html><main id="app"></main><div id="stage"></div>';
 if(options.app){
  const build=fs.readFileSync(path.join(root,'src/build.py'),'utf8');
  const names=JSON.parse(build.match(/order\s*=\s*(\[[\s\S]*?\])/)[1].replace(/'/g,'"'));
  const code=names.map(n=>fs.readFileSync(path.join(root,'src',n),'utf8')).join('\n');
  html=fs.readFileSync(path.join(root,'src/shell.html'),'utf8').replace('/*CSS*/','').replace('/*JS*/',code);
 }else{
  const code=fs.readFileSync(path.join(root,'src/voice.js'),'utf8');
  html+='<script>const $=id=>document.getElementById(id);const esc=s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll("\\\"","&quot;");let G=null;'+code+'</script>';
 }
 const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://practice.example/',beforeParse(w){
  w.scrollTo=()=>{};w.matchMedia=()=>({matches:false});
  w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:()=>()=>{}});
  w.SpeechSynthesisUtterance=class{};w.speechSynthesis={getVoices:()=>[],cancel(){},speak(u){setTimeout(()=>u.onend&&u.onend(),0);}};
  w.Element.prototype.setPointerCapture=function(id){this._capturedPointer=id;};w.Element.prototype.releasePointerCapture=function(){this._capturedPointer=null;};w.Element.prototype.hasPointerCapture=function(id){return this._capturedPointer===id;};
  w.HTMLMediaElement.prototype.pause=function(){};w.HTMLMediaElement.prototype.load=function(){};w.HTMLMediaElement.prototype.play=function(){return Promise.resolve()};
  w.URL.createObjectURL=blob=>{const url='blob:voice-test/'+(spy.created.length+1);spy.created.push({url,blob});return url;};
  w.URL.revokeObjectURL=url=>spy.revoked.push(url);
  const stream=()=>{
   const track={kind:'audio',readyState:'live',stops:0,stop(){this.stops++;this.readyState='ended';}};spy.tracks.push(track);
   return {getTracks:()=>[track],getAudioTracks:()=>[track]};
  };
  spy.stream=stream;
  Object.defineProperty(w.navigator,'mediaDevices',{configurable:true,value:options.noMediaDevices?undefined:{getUserMedia(){spy.gum++;return options.gum?options.gum(stream,w):Promise.resolve(stream());}}});
  class Recorder extends w.EventTarget{
   static isTypeSupported(type){return /audio\/(webm|mp4|ogg)/.test(type);}
   constructor(media,settings={}){super();this.stream=media;this.mimeType=settings.mimeType||'audio/webm';this.state='inactive';this.starts=0;this.stops=0;spy.recorders.push(this);}
   emit(type,data){const e=new w.Event(type);if(data)Object.assign(e,data);this.dispatchEvent(e);if(typeof this['on'+type]==='function')this['on'+type](e);}
   start(){if(this.state!=='inactive')throw Error('recorder already active');this.starts++;this.state='recording';setTimeout(()=>this.emit('start'),0);}
   stop(){if(this.state==='inactive')return;this.stops++;this.state='inactive';setTimeout(()=>{this.emit('dataavailable',{data:new w.Blob(['recorded audio bytes'],{type:this.mimeType})});this.emit('stop');},0);}
   requestData(){this.emit('dataavailable',{data:new w.Blob(['partial audio'],{type:this.mimeType})});}
  }
  if(!options.noRecorder)w.MediaRecorder=Recorder;
  if(options.sr){
   class Recognition{
    constructor(){this.started=false;this.stops=0;this.aborts=0;spy.recognizers.push(this);}
    start(){this.started=true;setTimeout(()=>this.onstart&&this.onstart(),0);}
    stop(){this.stops++;this.started=false;setTimeout(()=>this.onend&&this.onend(),0);}
    abort(){this.aborts++;this.started=false;setTimeout(()=>this.onend&&this.onend(),0);}
    result(text){const result=[{transcript:text,confidence:0.9}];result.isFinal=true;this.onresult&&this.onresult({resultIndex:0,results:[result]});}
    error(name){this.onerror&&this.onerror({error:name});}
   }
   w.SpeechRecognition=Recognition;
  }
  w.addEventListener('error',e=>spy.errors.push(e.message));
 }});
 const w=dom.window,ev=s=>w.eval(s);
 return{w,d:w.document,spy,ev,close(){try{ev('if(typeof stopAll==="function")stopAll();if(window.testCap)capAbort(window.testCap)')}finally{dom.window.close()}}};
}
async function capture(f){f.ev('window.testCap=capNew()');return f.w.testCap;}
const tests=[];function test(name,run){tests.push([name,run]);}
test('non-gesture start waits for explicit microphone permission gesture',async()=>{
 const f=fixture();try{const c=await capture(f);const ok=await f.ev('capStart(window.testCap,false)');assert.equal(ok,false);assert.equal(f.spy.gum,0);assert(c.needTap);assert(!c.active);}finally{f.close();}
});
test('no SpeechRecognition records actual audio and releases microphone',async()=>{
 const f=fixture();try{const c=await capture(f);assert(await f.ev('capStart(window.testCap,true)'));assert.equal(c.mode,'audio');assert.equal(c.status,'recording');assert(c.recOn);assert(c.active);
  let calls=0;await f.w.capStop(c,()=>calls++);await pause(5);assert.equal(calls,1);assert(c.hasAudio);assert(c.audioBlob.size>0);assert(c.audioUrl.startsWith('blob:'));assert.equal(c.status,'ready');assert(!c.recOn);assert(f.spy.tracks.every(t=>t.readyState==='ended'));
 }finally{f.close();}
});
test('optional browser recognition supplies transcript while audio is retained',async()=>{
 const f=fixture({sr:true});try{const c=await capture(f);assert(await f.ev('capStart(window.testCap,true)'));await pause(5);assert(f.spy.recognizers.length);f.spy.recognizers[0].result('This is my recorded answer.');assert(c.transcript.includes('recorded answer'));await f.w.capStop(c,()=>{});assert(c.hasAudio);assert(f.spy.tracks.every(t=>t.readyState==='ended'));}finally{f.close();}
});
test('recognition rejection preserves audio-only recording fallback',async()=>{
 const f=fixture({sr:true});try{const c=await capture(f);await f.ev('capStart(window.testCap,true)');await pause(5);f.spy.recognizers[0].error('not-allowed');assert.equal(c.mode,'audio');assert.equal(c.status,'recording');await f.w.capStop(c,()=>{});assert(c.hasAudio);}finally{f.close();}
});
test('microphone permission denial is recoverable and creates no recording',async()=>{
 const f=fixture({gum:(stream,w)=>Promise.reject(new w.DOMException('Permission denied','NotAllowedError'))});try{const c=await capture(f);assert.equal(await f.ev('capStart(window.testCap,true)'),false);assert.equal(c.status,'error');assert(c.error);assert(!c.active);assert(!c.recOn);assert.equal(f.spy.recorders.length,0);assert.equal(f.spy.created.length,0);assert(f.ev('capHTML(window.testCap)').length>0);}finally{f.close();}
});
test('navigation abort while permission is pending releases any late stream',async()=>{
 const permission=deferred();const f=fixture({gum:()=>permission.promise});try{const c=await capture(f);const started=f.ev('capStart(window.testCap,true)');assert.equal(c.status,'requesting');await Promise.resolve();assert.equal(f.spy.gum,1);f.w.capAbort(c);permission.resolve(f.spy.stream());assert.equal(await started,false);await pause(5);assert(f.spy.tracks.every(t=>t.readyState==='ended'));assert(!c.active);assert(f.spy.recorders.every(r=>r.starts===0));assert.equal(f.spy.created.length,0);}finally{f.close();}
});
test('release before permission resolves never starts a late recording',async()=>{
 const permission=deferred();const f=fixture({gum:()=>permission.promise});try{const c=await capture(f);const started=f.ev('capStart(window.testCap,true)');await Promise.resolve();assert.equal(f.spy.gum,1);let calls=0;const stopped=f.w.capStop(c,()=>calls++);permission.resolve(f.spy.stream());await started;await stopped;await pause(5);assert.equal(calls,1);assert(f.spy.tracks.every(t=>t.readyState==='ended'));assert(f.spy.recorders.every(r=>r.starts===0));assert(!c.recOn);}finally{f.close();}
});
test('abort during recording suppresses callbacks and drops audio URL',async()=>{
 const f=fixture();try{const c=await capture(f);await f.ev('capStart(window.testCap,true)');f.w.capAbort(c);await pause(5);assert(!c.active);assert(!c.recOn);assert(f.spy.tracks.every(t=>t.readyState==='ended'));assert.equal(c.audioUrl,'');assert.equal(f.spy.created.length,0);}finally{f.close();}
});
test('completed recording object URL is revoked when leaving the question',async()=>{
 const f=fixture();try{const c=await capture(f);await f.ev('capStart(window.testCap,true)');await f.w.capStop(c,()=>{});const url=c.audioUrl;assert(url);f.w.capAbort(c);f.w.capAbort(c);assert.equal(f.spy.revoked.filter(x=>x===url).length,1);assert.equal(c.audioUrl,'');}finally{f.close();}
});
test('MediaRecorder error waits for queued final dataavailable and stop',async()=>{
 const f=fixture();try{const c=await capture(f);await f.ev('capStart(window.testCap,true)');const r=f.spy.recorders[0];r.state='inactive';let callbacks=0,callbackHadAudio=false;const stopped=f.w.capStop(c,()=>{callbacks++;callbackHadAudio=c.hasAudio;});r.emit('error',{error:new f.w.DOMException('Device interrupted','NotReadableError')});await pause(1);r.emit('dataavailable',{data:new f.w.Blob(['final buffered bytes'],{type:r.mimeType})});r.emit('stop');await stopped;assert.equal(callbacks,1);assert(callbackHadAudio,'stop callback must wait until final buffered audio exists');assert(c.hasAudio);assert(c.audioBlob.size>0);assert(f.spy.tracks.every(t=>t.readyState==='ended'));}finally{f.close();}
});
test('no recording APIs reports unsupported without forcing keyboard mode',async()=>{
 const f=fixture({noRecorder:true,noMediaDevices:true});try{const c=await capture(f);assert.equal(await f.ev('capStart(window.testCap,true)'),false);assert.equal(c.status,'error');assert.equal(c.error.name,'UnsupportedError');assert.notEqual(c.mode,'text');assert(!/id="dict"/.test(f.ev('capHTML(window.testCap)')));}finally{f.close();}
});
test('concurrent stop requests share completion and callback is called once',async()=>{
 const f=fixture();try{const c=await capture(f);await f.ev('capStart(window.testCap,true)');let calls=0;const callback=()=>calls++;const first=f.w.capStop(c,callback),second=f.w.capStop(c,callback);await Promise.all([first,second]);await pause(5);assert.equal(calls,1);assert.equal(f.spy.created.length,1);assert(c.hasAudio);}finally{f.close();}
});
test('navigation abort drops an already pending stop callback',async()=>{
 const f=fixture();try{const c=await capture(f);await f.ev('capStart(window.testCap,true)');let callbacks=0;const stopped=f.w.capStop(c,()=>callbacks++);f.w.capAbort(c);assert.equal(await stopped,false);await pause(5);assert.equal(callbacks,0);assert.equal(f.spy.created.length,0);assert(f.spy.tracks.every(t=>t.readyState==='ended'));}finally{f.close();}
});
function click(f,selector){const el=f.d.querySelector(selector);assert(el,'Missing control '+selector);el.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true,cancelable:true}));return el;}
function pointer(f,target,type,id=7){const e=new f.w.MouseEvent(type,{bubbles:true,cancelable:true,button:0});Object.defineProperties(e,{pointerId:{value:id},pointerType:{value:'touch'},isPrimary:{value:true}});target.dispatchEvent(e);}
function ready(f,kind){f.ev(`S.diff='n';S.exam=false;S.sound=false;S.intro=true;start('${kind}')`);f.ev(kind==='rep'?"G.lr.phase='ready2';drawStage()":"G.iv.phase='ready2';drawIv()");}
test('click start/stop records repeat and reaches playback plus self-check without keyboard',async()=>{
 const f=fixture({app:true});try{ready(f,'rep');click(f,'[data-act=recBegin]');await pause(15);assert.equal(f.ev('G.cap.status'),'recording');assert.equal(f.spy.gum,1);assert(!f.d.querySelector('#dict'));assert(!/TEXTAREA/.test(f.d.activeElement.tagName));click(f,'[data-act=recBegin]');await pause(15);assert(f.ev('G.cap.hasAudio'));assert.equal(f.ev('G.lr.phase'),'self');assert(f.d.querySelector('audio.voice-playback'));assert(f.d.querySelector('[data-act=mark]'));assert(f.spy.tracks.every(t=>t.readyState==='ended'));}finally{f.close();}
});
test('press-hold control stays connected and releases capture on pointerup',async()=>{
 const f=fixture({app:true});try{ready(f,'rep');const hold=f.d.querySelector('[data-act=recHold]');assert(hold);pointer(f,hold,'pointerdown');await pause(15);assert(hold.isConnected,'Held button must remain in DOM during capture');assert.equal(f.ev('G.cap.status'),'recording');pointer(f,f.d,'pointerup');await pause(15);assert(f.ev('G.cap.hasAudio'));assert(f.spy.tracks.every(t=>t.readyState==='ended'));assert.equal(f.spy.gum,1);hold.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true}));await pause(5);assert.equal(f.spy.gum,1,'Ghost click must not restart capture');}finally{f.close();}
});
test('pointercancel ends hold recording and releases microphone',async()=>{
 const f=fixture({app:true});try{ready(f,'int');const hold=f.d.querySelector('[data-act=recHold]');assert(hold);pointer(f,hold,'pointerdown',9);await pause(15);pointer(f,f.d,'pointercancel',9);await pause(15);assert(f.spy.tracks.every(t=>t.readyState==='ended'));assert.notEqual(f.ev('G.cap.status'),'recording');assert.notEqual(f.ev('G.iv.phase'),'speaking');}finally{f.close();}
});
test('hold release during permission prompt cannot start recording later',async()=>{
 const permission=deferred();const f=fixture({app:true,gum:()=>permission.promise});try{ready(f,'rep');const hold=f.d.querySelector('[data-act=recHold]');pointer(f,hold,'pointerdown',10);await pause(0);assert.equal(f.spy.gum,1);pointer(f,f.d,'pointerup',10);permission.resolve(f.spy.stream());await pause(15);assert(f.spy.recorders.every(r=>r.starts===0));assert(f.spy.tracks.every(t=>t.readyState==='ended'));assert.notEqual(f.ev('G.cap.status'),'recording');assert.equal(f.ev('G.lr.phase'),'ready2');assert.equal(f.ev('G.units'),0);assert(!f.ev('G.answered'));}finally{f.close();}
});
test('leaving question aborts capture and cleans recorded playback URLs',async()=>{
 const f=fixture({app:true});try{ready(f,'rep');click(f,'[data-act=recBegin]');await pause(15);click(f,'[data-act=recBegin]');await pause(15);const url=f.ev('G.cap.audioUrl');assert(url);f.ev('renderHome()');assert(f.spy.revoked.includes(url));assert(f.spy.tracks.every(t=>t.readyState==='ended'));ready(f,'int');click(f,'[data-act=recBegin]');await pause(15);f.ev('renderHome()');assert(f.spy.tracks.every(t=>t.readyState==='ended'));}finally{f.close();}
});
test('four audio-only interview answers reach self-evaluation without forced typing',async()=>{
 const f=fixture({app:true});try{ready(f,'int');for(let i=0;i<4;i++){if(i)f.ev("G.iv.phase='ready2';drawIv()");click(f,'[data-act=recBegin]');await pause(12);click(f,'[data-act=recBegin]');await pause(12);assert.equal(f.ev('G.iv.phase'),'review');assert(f.d.querySelector('audio.voice-playback'));f.ev('ivNext()');await pause(5);}assert(f.ev('G.selfMode'),'Audio-only interview must use self-check, not a zero score for empty transcript');assert(f.d.querySelectorAll('[data-act=chk]').length>0);assert.equal(f.ev('G.ans.length'),4);assert.equal(f.d.querySelectorAll('.voice-interview audio').length,4);}finally{f.close();}
});
test('UI permission denial offers retry and opt-in text without forced keyboard',async()=>{
 const f=fixture({app:true,gum:(stream,w)=>Promise.reject(new w.DOMException('Denied','NotAllowedError'))});try{ready(f,'rep');click(f,'[data-act=recBegin]');await pause(10);assert.equal(f.ev('G.cap.status'),'error');assert(f.d.querySelector('[role=alert]'));assert(!f.d.querySelector('#dict'));assert.equal(f.ev('G.units'),0);const calls=f.spy.gum;click(f,'#voiceControls [data-act=capText]');await pause(5);assert.equal(f.ev('G.cap.mode'),'text');assert(f.d.querySelector('#dict'));assert.equal(f.spy.gum,calls);f.d.querySelector('#dict').value=f.ev('G.items[G.i]');click(f,'[data-act=recBegin]');await pause(5);assert.equal(f.ev('G.lr.phase'),'review');assert.equal(f.ev('G.lr.band'),5);}finally{f.close();}
});
async function run(){let failed=0;for(const[name,fn]of tests){try{await fn();console.log('PASS '+name);}catch(e){failed++;console.error('FAIL '+name+'\n'+e.stack);}}if(failed)process.exitCode=1;console.log(`${tests.length-failed}/${tests.length} microphone lifecycle tests passed`);}
run();
