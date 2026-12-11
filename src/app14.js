/* Direct microphone controls: click to toggle, or hold to speak. */
let voiceHold=null;
function speechPhase(){return G && (G.m.kind==='rep'?G.lr:G.m.kind==='int'?G.iv:null);}
function capReplayHTML(C){return C&&C.hasAudio&&C.audioUrl?`<div class="voice-replay"><b>回听我的录音</b><audio class="voice-playback" controls preload="metadata" src="${esc(C.audioUrl)}" aria-label="回听我的回答"></audio></div>`:'';}
function speechCaptureLabel(C){return C.mode==='text'?'文字回答':C.status==='recording'?'正在录音':C.status==='requesting'?'等待麦克风权限':C.status==='error'?'麦克风尚未开启':'点击按钮打开麦克风';}
function voiceControlsUpdate(){
 const stage=$('stage'),P=speechPhase();if(!stage||!P)return;
 let box=$('voiceControls');
 if(!box){stage.insertAdjacentHTML('afterend',`<div class="voice-controls" id="voiceControls" hidden><div class="voice-actions"><button class="bigmain voice-toggle" data-act="recBegin" aria-pressed="false">点击开始录音</button><button class="voice-hold" data-act="recHold" aria-pressed="false" aria-describedby="voiceHint">按住说话</button></div><p class="hint" id="voiceHint">点一下开始，再点一下结束；也可按住说话、松开结束。首次使用请先允许麦克风。</p><button class="linkbtn" data-act="capText">改用文字回答</button></div>`);box=$('voiceControls');}
 const C=G.cap,visible=['ready2','speaking'].includes(P.phase);box.hidden=!visible;
 if(!visible)return;
 const toggle=box.querySelector('[data-act=recBegin]'),hold=box.querySelector('[data-act=recHold]');
 const text=C&&(C.mode==='text'||C.mode==='dict'),status=P.phase==='speaking'&&C?C.status:'idle';
 toggle.textContent=text?'提交文字回答':status==='recording'?'结束录音':status==='requesting'?'取消录音请求':status==='error'?'重试麦克风':'点击开始录音';
 toggle.setAttribute('aria-pressed',String(status==='recording'));
 hold.textContent=voiceHold&&voiceHold.G===G?'松开结束':'按住说话';hold.setAttribute('aria-pressed',String(!!voiceHold&&voiceHold.G===G));
 hold.disabled=!!text;
}
function speechCaptureUpdate(C){
 if(!G||G.cap!==C)return;const P=speechPhase();if(!P||P.phase!=='speaking')return;
 if(C.status==='recording')P.captureStarted=true;
 if(G.m.kind==='rep')drawStage();else drawIv();
}
function speechStartCurrent(){
 const P=speechPhase();if(!P)return;
 if(P.phase==='ready2')return G.m.kind==='rep'?lrBegin(true):ivBegin(true);
 if(P.phase!=='speaking')return;
 const C=G.cap;if(!C)return;
 if(C.status==='error')return G.m.kind==='rep'?lrBegin(true):ivBegin(true);
 if(['idle','ready'].includes(C.status)&&C.mode!=='text')capStart(C,true,speechCaptureUpdate);
}
function speechStopCurrent(){
 voiceResetHold();const P=speechPhase();if(!P||P.phase!=='speaking')return;
 if(G.m.kind==='rep')lrStop();else ivStop();
}
function speechToggle(){
 const P=speechPhase();if(!P)return;
 if(P.phase==='speaking'&&G.cap&&(['recording','requesting'].includes(G.cap.status)||G.cap.mode==='text'))speechStopCurrent();
 else speechStartCurrent();
}
function speechUseText(){
 voiceResetHold();const P=speechPhase();if(!P)return;
 if(P.phase==='ready2'||!G.cap||G.cap.status==='requesting'){
  const previous=G.cap&&G.cap.transcript||'';
  if(G.m.kind==='rep')lrBegin(true,true);else ivBegin(true,true);
  G.cap.transcript=previous;speechCaptureUpdate(G.cap);return;
 }
 if(P.phase!=='speaking')return;
 const C=G.cap;capUseText(C).then(ok=>{if(ok&&G&&G.cap===C)speechCaptureUpdate(C);});
}
function voiceResetHold(){
 const h=voiceHold;voiceHold=null;if(!h)return;
 try{if(h.box.hasPointerCapture(h.id))h.box.releasePointerCapture(h.id);}catch(e){}
 if(G&&G===h.G)voiceControlsUpdate();
}
function voiceReleaseAttempt(game){
 voiceResetHold();if(!game)return;
 (game.voiceClips||[]).forEach(x=>{if(x&&x.url){try{URL.revokeObjectURL(x.url);}catch(e){}}});game.voiceClips=[];
}
function voiceKeepAnswer(C){
 if(!G||!C||!C.hasAudio||!C.audioBlob)return;
 G.voiceClips=G.voiceClips||[];const old=G.voiceClips[G.i];if(old&&old.url)URL.revokeObjectURL(old.url);
 G.voiceClips[G.i]={url:URL.createObjectURL(C.audioBlob),blob:C.audioBlob};
}
function voiceInterviewHTML(){
 if(!G||!G.voiceClips||!G.voiceClips.some(x=>x&&x.url))return '';
 return `<section class="card voice-interview"><h3>回听本轮回答</h3>${G.voiceClips.map((x,i)=>x&&x.url?`<div class="voice-replay"><b>第 ${i+1} 题</b><audio class="voice-playback" controls preload="metadata" src="${esc(x.url)}" aria-label="回听第 ${i+1} 题回答"></audio></div>`:'').join('')}<p class="hint">录音回放保留到本轮结束；刷新或离开本轮后会清除。</p></section>`;
}
document.addEventListener('pointerdown',e=>{
 const button=e.target.closest&&e.target.closest('[data-act=recHold]');if(!button||button.disabled||e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0))return;
 const P=speechPhase();if(!P||!['ready2','speaking'].includes(P.phase))return;
 e.preventDefault();voiceResetHold();const box=$('voiceControls');voiceHold={id:e.pointerId,box,G};
 try{box.setPointerCapture(e.pointerId);}catch(err){}
 speechStartCurrent();voiceControlsUpdate();
});
function voicePointerEnd(e){const h=voiceHold;if(!h||h.id!==e.pointerId)return;e.preventDefault();const game=h.G;voiceResetHold();if(G===game)speechStopCurrent();}
document.addEventListener('pointerup',voicePointerEnd,true);
document.addEventListener('pointercancel',voicePointerEnd,true);
document.addEventListener('lostpointercapture',e=>{if(voiceHold&&voiceHold.id===e.pointerId)voicePointerEnd(e);},true);
document.addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('[data-act=recHold]'))e.preventDefault();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&G.cap&&['recording','requesting'].includes(G.cap.status))speechStopCurrent();});
window.addEventListener('pagehide',()=>{if(G){capAbort(G.cap);voiceReleaseAttempt(G);}});
