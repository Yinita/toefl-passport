/* Small practice sessions: progress records actual attempts, with rest kept separate. */
const MOTIVATION_KEY='toefl-kind-practice-v1';
const MOTIVATION_ENERGY={low:{goal:1,label:'电量低，先做 1 题'},normal:{goal:3,label:'还可以，做 3 题'},high:{goal:5,label:'状态不错，做 5 题'}};
const MOTIVATION_GAME_IDS=new WeakMap();
let motivationIdCounter=0;
function motivationEmptyState(){return {version:1,launches:0,preferredEnergy:'low',days:{}};}
function motivationDate(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const get=type=>parts.find(p=>p.type===type).value;
 return `${get('year')}-${get('month')}-${get('day')}`;
}
function motivationNormalize(raw){
 const out=motivationEmptyState();if(!raw||typeof raw!=='object')return out;
 out.launches=Number.isSafeInteger(raw.launches)&&raw.launches>0?raw.launches:0;
 if(Object.hasOwn(MOTIVATION_ENERGY,raw.preferredEnergy))out.preferredEnergy=raw.preferredEnergy;
 for(const [date,row] of Object.entries(raw.days||{})){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!row||typeof row!=='object')continue;
  const events={},sessions={};
  for(const [id,n] of Object.entries(row.events||{}))if(id.length<=180&&!['__proto__','constructor','prototype'].includes(id)&&Number.isSafeInteger(n)&&n>0&&n<=1000)events[id]=n;
  for(const [id,done] of Object.entries(row.sessions||{}))if(id.length<=180&&!['__proto__','constructor','prototype'].includes(id)&&done===true)sessions[id]=true;
  out.days[date]={events,sessions,rest:row.rest===true};
 }
 return out;
}
let MOTIVATION=motivationEmptyState();
try{MOTIVATION=motivationNormalize(JSON.parse(localStorage.getItem(MOTIVATION_KEY)||'null'));}catch(e){}
function motivationSave(){try{localStorage.setItem(MOTIVATION_KEY,JSON.stringify(MOTIVATION));}catch(e){/* Practice remains available when device storage is full. */}}
function motivationGetState(){return JSON.parse(JSON.stringify(MOTIVATION));}
function motivationImportState(raw){
 const incoming=motivationNormalize(raw);
 MOTIVATION.launches=Math.max(MOTIVATION.launches,incoming.launches);
 if(raw&&Object.hasOwn(MOTIVATION_ENERGY,raw.preferredEnergy))MOTIVATION.preferredEnergy=raw.preferredEnergy;
 for(const [date,row] of Object.entries(incoming.days)){
  const dest=MOTIVATION.days[date]||(MOTIVATION.days[date]={events:{},sessions:{},rest:false});
  for(const [id,n] of Object.entries(row.events))dest.events[id]=Math.max(dest.events[id]||0,n);
  Object.assign(dest.sessions,row.sessions);dest.rest=dest.rest||row.rest;
 }
 motivationSave();return motivationGetState();
}
function motivationDay(date){
 const row=MOTIVATION.days[date]||{events:{},sessions:{},rest:false};
 const answers=Object.values(row.events).reduce((n,v)=>n+v,0);
 return {date,answers,sessions:Object.keys(row.sessions).length,rest:!!row.rest,studied:answers>0};
}
function motivationWeek(now=new Date()){
 const end=motivationDate(now),anchor=Date.parse(end+'T04:00:00Z');
 const days=Array.from({length:7},(_,i)=>motivationDay(motivationDate(new Date(anchor-(6-i)*86400000))));
 return {days,studyDays:days.filter(d=>d.studied).length,answers:days.reduce((n,d)=>n+d.answers,0),restDays:days.filter(d=>d.rest&&!d.studied).length};
}
function motivationGameId(game){
 if(!MOTIVATION_GAME_IDS.has(game))MOTIVATION_GAME_IDS.set(game,game.motivation&&game.motivation.id||'practice-'+Date.now().toString(36)+'-'+(++motivationIdCounter).toString(36)+'-'+Math.random().toString(36).slice(2,8));
 return MOTIVATION_GAME_IDS.get(game);
}
/* Hook from award/check: attemptedUnits must exclude unanswered slots and blank timeouts.
   Repeated hooks for the same game object and item index count once. */
function motivationRecordAnswer({game=G,index=game&&game.i,attemptedUnits=0}={}){
 if(!game||!Number.isInteger(index)||index<0||!game.items||index>=game.items.length)return false;
 const numericUnits=Number(attemptedUnits);if(!Number.isFinite(numericUnits)||numericUnits<=0)return false;
 const units=Math.min(1000,Math.floor(numericUnits));if(!units)return false;
 const id=motivationGameId(game),key=id+':'+index,date=motivationDate();
 // A repeated hook after midnight is still the same answer, rather than a new study day.
 if(Object.values(MOTIVATION.days).some(row=>Object.hasOwn(row.events,key)))return false;
 const row=MOTIVATION.days[date]||(MOTIVATION.days[date]={events:{},sessions:{},rest:false});
 row.events[key]=units;
 if(game.motivation){game.motivation.answered=(game.motivation.answered||0)+1;if(game.motivation.answered>=game.motivation.goal)row.sessions[id]=true;}
 motivationSave();return true;
}
function motivationStart(energy='low'){
 if(!Object.hasOwn(MOTIVATION_ENERGY,energy))energy='low';
 const requested=MOTIVATION_ENERGY[energy].goal;
 // Reading appears only in the smaller sessions; the other modes always supply five short items.
 const rotation=requested===5?['lcr','bas']:['lcr','bas','rdl'];
 const mode=rotation[MOTIVATION.launches%rotation.length];
 S.diff='n';S.setU=Date.now();if(typeof save==='function')save();
 start(mode);if(!G||!Array.isArray(G.items)||!G.items.length)return false;
 const goal=Math.min(requested,G.items.length);
 G.items=G.items.slice(0,goal);G.refs=G.refs.slice(0,goal);
 if(mode==='rdl'){
  const totals={};G.items.forEach(it=>totals[it.g]=(totals[it.g]||0)+1);
  G.items=G.items.map(it=>Object.assign({},it,{total:totals[it.g]}));
 }
 G.motivation={id:'small-'+Date.now().toString(36)+'-'+(++motivationIdCounter).toString(36)+'-'+Math.random().toString(36).slice(2,8),energy,goal,answered:0};
 MOTIVATION.preferredEnergy=energy;MOTIVATION.launches++;motivationSave();
 // start() has rendered the original round. Re-render after the limit so its progress and refs agree.
 renderQ();return true;
}
function motivationRest(){
 const date=motivationDate(),row=MOTIVATION.days[date]||(MOTIVATION.days[date]={events:{},sessions:{},rest:false});
 row.rest=true;motivationSave();if(typeof renderHome==='function')renderHome();
 if(typeof toast==='function')toast('今天的休息安排已记下。');
}
function motivationHTML(){
 const date=motivationDate(),day=motivationDay(date),week=motivationWeek();
 const message=day.answers?`今天已经作答 ${day.answers} 项。现在停下来，也留下了真实的进展。`:day.rest?'今天已经留了休息时间。想练的时候，仍可以从 1 题开始。':'今天累一点，就把这一轮做小一点。';
 return `<section class="motivation-card" aria-label="按今天的精力开始"><p class="kicker">按今天的精力来</p><h2>先做一点，也很好。</h2><p>${message}</p><div class="motivation-energy">${Object.entries(MOTIVATION_ENERGY).map(([energy,item])=>`<button class="${energy==='low'?'main':'ghost'}" data-act="motivationStart" data-energy="${energy}">${item.label}</button>`).join('')}</div><button class="linkbtn motivation-rest" data-act="motivationRest">今天先休息</button><div class="motivation-week" role="list" aria-label="过去七天的实际学习记录">${week.days.map(d=>{const state=d.studied?'study':d.rest?'rest':'empty',label=d.studied?`作答 ${d.answers} 项`:d.rest?'休息安排':'暂无记录';return `<div class="motivation-day ${state}" role="listitem" aria-label="${d.date}：${label}"><span aria-hidden="true">${d.studied?'🌱':d.rest?'☕':'·'}</span><small>${d.date.slice(5).replace('-','/')}</small></div>`;}).join('')}</div><p class="hint">近 7 天，有 ${week.studyDays} 天留下学习记录，共作答 ${week.answers} 项。休息安排单独记录。</p></section>`;
}
function motivationResultHTML(game=G){
 if(!game||!game.motivation)return '';
 const session=game.motivation,n=session.answered||0,complete=n>=session.goal;
 return `<section class="motivation-finish"><span class="motivation-finish-icon" aria-hidden="true">${n?'🌱':'☕'}</span><h2>${complete?'这一小轮，完成了。':n?'这些作答，已经记下了。':'这一轮先停在这里。'}</h2><p>${n?`本轮实际作答 ${n} 题${complete?'':`，原计划 ${session.goal} 题`}。每一次认真选择和修改，都是一次练习。`:'还没有产生作答记录。休息好以后，再选一小轮就可以。'}</p><p class="hint">${n?'错题会留在错题本里，之后想复习时再回来。':'可以回到首页，按今天的精力安排。'}</p><div class="motivation-finish-actions"><button class="main" data-act="motivationStop">今天先到这里</button><button class="ghost" data-act="motivationStart" data-energy="low">还有余力，再做 1 题</button></div></section>`;
}
document.addEventListener('click',e=>{
 const button=e.target.closest&&e.target.closest('[data-act]');if(!button)return;
 if(button.dataset.act==='motivationStart')motivationStart(button.dataset.energy);
 if(button.dataset.act==='motivationRest')motivationRest();
 if(button.dataset.act==='motivationStop'&&typeof renderHome==='function')renderHome();
});
