/* Complete practice sets converted from the user's local PDF/audio collection. */
const ETS_SECTIONS={reading:'阅读',listening:'听力',writing:'写作',speaking:'口语'};
let ETS_PROGRESS={};
try { ETS_PROGRESS=JSON.parse(localStorage.getItem('toefl-ets-progress-v1')||'{}'); } catch(e) {}
let officialPlayer=null;
function saveETS(){try {localStorage.setItem('toefl-ets-progress-v1',JSON.stringify(ETS_PROGRESS));}catch(e){toast('存储空间不足，请导出学习进度。');}}
function etsSet(sid){return OFFICIAL_TESTS.find(s=>s.id===sid);}
function etsRecord(sid,uid){ETS_PROGRESS[sid]=ETS_PROGRESS[sid]||{};return ETS_PROGRESS[sid][uid]||(ETS_PROGRESS[sid][uid]={answers:{},done:false});}
function etsCount(u){return u.mode==='ctw'?(u.text.match(/\{/g)||[]).length:u.mode==='rep'?u.lines.length:u.mode==='int'?u.qs.length:u.qs?u.qs.length:1;}
function etsUnits(sid,sec){return etsSet(sid).units.filter(u=>!sec||u.section===sec);}
function etsRemaining(sid,sec){const us=etsUnits(sid,sec);return us.find(u=>!etsRecord(sid,u.id).done)||us[0];}
function beginOfficialScope(sid,scope){
 const us=etsUnits(sid,scope==='all'?null:scope);let u=us.find(u=>!etsRecord(sid,u.id).done);
 if(!u){for(const row of us)ETS_PROGRESS[sid][row.id]={answers:{},done:false};saveETS();u=us[0];}
 if(u)startOfficial(sid,u.id,scope);
}
function officialCurrentUnit(){
 if(!G)return null;
 const r=G.refs&&G.refs[G.i];
 if(!r||!r.sid)return null;
 const set=etsSet(r.sid);return set&&set.units.find(u=>u.id===r.uid);
}
function officialSourceHTML(){
 const u=officialCurrentUnit();if(!u)return '';
 const ref=G.refs[G.i],set=etsSet(ref.sid);
 return `<p class="hint practice-source ets-source">${esc(set.name)} · ${ETS_SECTIONS[u.section]}${['reading','listening'].includes(u.section)?`模块 ${u.module}`:''} · 原题号 ${esc(u.number)}<br>ETS 官方公开练习 · 原题与录音来自你的本地资料${u.erratum?`<br>${esc(u.erratum)}`:''}</p>`;
}
function officialItem(u,ref,qi){
 if(u.mode==='ctw')return {text:u.text};
 if(u.mode==='bas'||u.mode==='eml'||u.mode==='acd')return u;
 if(u.mode==='rep')return u.lines[ref.li||0];
 if(u.mode==='int')return u.qs[qi||0];
 if(u.mode==='lcr')return {g:u.id,k:0,total:1,doc:{title:'原题 '+u.number,lines:[['N',u.s]],audio:u.audio},q:null,o:u.o,a:u.a,x:u.x};
 const q=u.qs[qi||0];return {g:u.id,k:qi||0,total:u.qs.length,doc:u,q:q.q,o:q.o,a:q.a,x:q.x};
}
function officialItemFromRef(ref){const set=etsSet(ref.sid),u=set&&set.units.find(x=>x.id===ref.uid);return u?officialItem(u,ref,ref.qi):null;}
function startOfficial(sid,uid,scope){
 const set=etsSet(sid),u=set&&set.units.find(x=>x.id===uid);if(!u)return;
 stopAll();loadDict();closeOff();
 const m=MODES.find(m=>m.id===u.mode);
 G={m,i:0,units:0,right:0,combo:0,maxCombo:0,xp:0,xpBase:0,xpBonus:0,res:[],log:[],ans:[],wrongs:[],hearts:DIFF[S.diff].hearts,crashed:false,review:false,official:{sid,uid,scope:scope||u.section},refs:[],items:[]};
 const n=u.mode==='rep'?u.lines.length:u.mode==='int'?u.qs.length:u.mode==='lcr'?1:u.qs?u.qs.length:1;
 for(let i=0;i<n;i++){
  const r={m:u.mode,d:S.diff,gi:'ets-'+uid,sid,uid,qi:i,li:i};
  G.refs.push(r);G.items.push(officialItem(u,r,i));
 }
 if(u.mode==='rep')G.scene=u;if(u.mode==='int')G.set=u;
 const rec=etsRecord(sid,uid);
 if(!rec.done&&rec.state){
  for(const k of ['i','units','right','xp','xpBase','xpBonus','maxCombo','combo','log','res','ans'])if(rec.state[k]!=null)G[k]=rec.state[k];
  G.wrongs=rec.state.wrongs||[];
 }
 if(rec.done){rec.answers={};rec.state=null;rec.done=false;saveETS();}
 if(G.i>=G.items.length)return renderResult();
 renderQ();
 if(rec.draft&&$('essay')){$('essay').value=rec.draft;$('essay').dispatchEvent(new Event('input',{bubbles:true}));}
}
function officialCheckpoint(nextIndex){
 if(!G||!G.official)return;
 const {sid,uid}=G.official,rec=etsRecord(sid,uid),it=G.items[G.i];
 if(!it){if(rec.state)rec.state.i=G.items.length;saveETS();return;}
 let value=null,correct=null;
 if(G.m.kind==='mcq'){value=G.sel!=null?G.order[G.sel].k:null;correct=value===it.a;}
 else if(G.m.kind==='ctw'){value=[...app.querySelectorAll('.blank')].map(b=>b.querySelector('input').value);correct=[...app.querySelectorAll('.blank')].every(b=>b.querySelector('input').value.toLowerCase()===b.dataset.ans.toLowerCase());}
 else if(G.m.kind==='bas'){value=G.chunkMode?chunkSentence():G.picked.map(i=>G.chips[i].w).join(' ');correct=normSent(value)===normSent(G.full);}
 else if(G.m.kind==='write')value=$('essay')?$('essay').value:'';
 else if(G.m.kind==='rep')value=G.lr&&(G.lr.heard||G.lr.marks);
 else if(G.m.kind==='int')value=G.ans;
 if(G.answered||G.m.kind==='rep'||G.m.kind==='int')rec.answers[G.i]={value,correct,result:G.res[G.i]||null,t:Date.now()};
 rec.state={};for(const k of ['units','right','xp','xpBase','xpBonus','maxCombo','combo','log','res','ans','wrongs'])rec.state[k]=G[k];
 rec.state.i=nextIndex==null?G.i:nextIndex;rec.updated=Date.now();saveETS();
}
function officialAfterResult(){
 if(!G||!G.official)return;
 const {sid,uid,scope}=G.official,set=etsSet(sid),rec=etsRecord(sid,uid);
 rec.done=true;rec.draft='';rec.right=G.right;rec.total=G.units;saveETS();
 const us=etsUnits(sid,scope==='all'?null:scope),at=us.findIndex(u=>u.id===uid),next=us.slice(at+1).find(u=>!etsRecord(sid,u.id).done)||us.find(u=>!etsRecord(sid,u.id).done);
 const buttons=app.querySelector('.rbtns');
 if(buttons)buttons.innerHTML=`${next?`<button class="main" data-act="etsUnit" data-s="${sid}" data-u="${next.id}" data-scope="${scope}">继续${ETS_SECTIONS[next.section]} · ${MODES.find(m=>m.id===next.mode).name}</button>`:`<button class="main" data-act="etsContents" data-s="${sid}">本部分已完成，查看套题进度</button>`}<button class="ghost" data-act="etsContents" data-s="${sid}">返回 ${esc(set.name)}</button>`;
}
function renderOfficial(){
 stopAll();G=null;hideDock();closeSheet();closeOff();SYNC.page='official';
 app.innerHTML=backbar('官方整套 · 站内答题','7 套已导入')+`<section class="card"><p>题目已按原顺序接入，包含四科、答案和配套录音。点击科目开始，或从材料目录选择题型。答错不会中断整套；作答进度保存在当前浏览器。</p><p class="hint">ETS 公开纸面练习转为手机答题格式；非实考自适应模考。写作与面试提供任务自评，练习分不换算正式考试分数。</p></section>`+
 OFFICIAL_TESTS.map(s=>{
  const done=s.units.filter(u=>etsRecord(s.id,u.id).done).length;
  return `<section class="sect"><div class="sect-h"><h2>${esc(s.name)}</h2><span>${done}/${s.units.length} 份材料</span></div><div class="card offset"><div class="offgrid">${Object.entries(ETS_SECTIONS).map(([key,name])=>{const units=etsUnits(s.id,key),n=units.reduce((n,u)=>n+etsCount(u),0),finished=units.filter(u=>etsRecord(s.id,u.id).done).length;return `<button class="offsec ${finished===units.length?'done':''}" data-act="etsSection" data-s="${s.id}" data-sec="${key}" style="--tc:${SECCOL[name]}">${secIcon(name)}<b>${name} · ${n} 个作答项</b><span>${finished?'继续 / 重练':'开始答题'} · ${finished}/${units.length} 材料</span></button>`;}).join('')}</div><div class="btns" style="margin-top:16px"><button class="main" data-act="etsAll" data-s="${s.id}">按整套顺序做</button><button class="ghost" data-act="etsContents" data-s="${s.id}">材料目录</button></div></div></section>`;
 }).join('')+`<p class="foot">录音已转为手机通用 MP3，无需打开 PDF 或解压音频。原题、答案和版权归 ETS；此转换使用你的本地资料合集。</p><button class="linkbtn" data-act="etsTracker">原有手动成绩登记与下载链接</button>`;
 window.scrollTo(0,0);
}
function renderOfficialContents(sid){
 stopAll();G=null;hideDock();closeOff();SYNC.page='ets:'+sid;const set=etsSet(sid);
 app.innerHTML=backbar(set.name,'站内套题目录')+Object.entries(ETS_SECTIONS).map(([sec,name])=>`<section class="sect"><div class="sect-h"><h2>${name}</h2><button class="pill" data-act="etsSection" data-s="${sid}" data-sec="${sec}">顺序做本部分</button></div><div class="panel">${etsUnits(sid,sec).map(u=>{const rec=etsRecord(sid,u.id),mode=MODES.find(m=>m.id===u.mode);return `<button class="mode" data-act="etsUnit" data-s="${sid}" data-u="${u.id}"><span class="tile" style="--tc:${SECCOL[name]}">${mode.s}</span><span class="mt"><b>${mode.name} · 原题 ${esc(u.number)}</b><small>${['reading','listening'].includes(sec)?'模块 '+u.module+' · ':''}${etsCount(u)} 个作答项${rec.done?' · 已完成':rec.state?' · 已保存进度':''}</small></span><span>${rec.done?'重练':rec.state?'继续':'开始'} →</span></button>`;}).join('')}</div></section>`).join('')+`<p class="foot">保留 ETS 原题和原题号。© ETS。个别原文件排版或答案不一致之处会在题目内注明。</p><button class="ghost" data-act="official">返回全部套题</button>`;
 window.scrollTo(0,0);
}
function officialAudioSource(){
 const u=officialCurrentUnit();if(!u)return null;
 if(u.mode==='rep'||u.mode==='int'){const ref=G.refs[G.i];return u.audio[u.mode==='rep'?ref.li:ref.qi]||null;}
 return u.audio||null;
}
function officialAudioForLines(lines){
 if(!G)return null;const u=officialCurrentUnit();if(!u)return null;
 const it=G.items[G.i];
 if(G.m.kind==='mcq'&&it.doc&&lines===it.doc.lines)return officialAudioSource();
 if(['rep','int'].includes(G.m.kind)&&lines.length===1&&lines[0][1]===it)return officialAudioSource();
 return null;
}
function canPlayPrompt(){return canSpeak()||!!officialAudioSource();}
function stopOfficialAudio(){
 if(!officialPlayer)return;
 officialPlayer.onended=null;officialPlayer.onerror=null;officialPlayer.pause();officialPlayer.remove();officialPlayer=null;
}
function playOfficialAudio(src,onend){
 stopSpeech();const startedG=G,index=G.i;
 const audio=document.createElement('audio');audio.controls=true;audio.preload='metadata';audio.src=src;audio.className='ets-audio';audio.setAttribute('aria-label','ETS 官方题目录音');
 const card=$('audcard')||($('playBtn')&&$('playBtn').closest('.card'));if(card)card.appendChild(audio);
 officialPlayer=audio;
 audio.onplay=()=>{if(G!==startedG||G.i!==index)return;if(G.lr&&['ready','ready2'].includes(G.lr.phase)){G.lr.phase='playing';drawStage();}if(G.iv&&['ready','ready2'].includes(G.iv.phase)){G.iv.phase='playing';drawIv();}};
 audio.onended=()=>{if(G===startedG&&G.i===index&&onend)onend();};
 const fail=()=>{
  if(G!==startedG||G.i!==index)return;
  const pb=$('playBtn');if(pb)pb.disabled=false;
  if($('wave'))$('wave').classList.remove('on');
  if($('aud-sub'))$('aud-sub').textContent='录音未播放，请点击下方播放器重试。';
  if(G.lr)G.lr.phase='ready';if(G.iv)G.iv.phase='ready';
  if($('qa')){$('qa').hidden=false;setDock('', '<p>可以重试播放或先作答。</p>','检查',G.sel!=null);}
 };
 audio.onerror=fail;audio.play().catch(fail);
}
document.addEventListener('input',e=>{
 if(!G||!G.official||e.target.id!=='essay')return;
 const rec=etsRecord(G.official.sid,G.official.uid);rec.draft=e.target.value;saveETS();
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;const sid=b.dataset.s;
 if(b.dataset.act==='etsContents')renderOfficialContents(sid);
 if(b.dataset.act==='etsUnit')startOfficial(sid,b.dataset.u,b.dataset.scope);
 if(b.dataset.act==='etsSection')beginOfficialScope(sid,b.dataset.sec);
 if(b.dataset.act==='etsAll')beginOfficialScope(sid,'all');
 if(b.dataset.act==='etsTracker')renderOfficialTracker();
});
