/* Move real local progress between origins. Files stay on the user's device. */
const PROGRESS_FORMAT='toefl-passport-progress';
const PROGRESS_MAX_BYTES=10*1024*1024;
const PROGRESS_BACKUP_KEY='toefl-passport-progress-before-import-v1';
const PROGRESS_STATE_KEY='toefl-passport-v2';
const PROGRESS_OFFICIAL_KEY='toefl-ets-progress-v1';
const PROGRESS_MOTIVATION_KEY='toefl-kind-practice-v1';
let progressPending=null;
function progressObject(v){return !!v&&typeof v==='object'&&!Array.isArray(v);}
function progressClone(v){return JSON.parse(JSON.stringify(v));}
function progressBytes(s){return typeof TextEncoder!=='undefined'?new TextEncoder().encode(s).length:unescape(encodeURIComponent(s)).length;}
function progressInspect(v,depth=0,budget={left:200000}){
 if(depth>70||--budget.left<0)throw new Error('文件的层级或记录数量过多。');
 if(v===null||typeof v==='string'||typeof v==='boolean')return;
 if(typeof v==='number'){if(!Number.isFinite(v))throw new Error('文件包含无效数值。');return;}
 if(typeof v!=='object')throw new Error('文件包含不支持的数据。');
 if(!Array.isArray(v)&&Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null)throw new Error('文件包含不支持的对象。');
 for(const key of Object.keys(v)){
  if(['__proto__','prototype','constructor'].includes(key))throw new Error('文件包含不安全的字段，已停止导入。');
  progressInspect(v[key],depth+1,budget);
 }
}
function progressMap(v,label,records=false){
 if(v===undefined)return;
 if(!progressObject(v))throw new Error(label+'的格式不正确。');
 if(records&&Object.values(v).some(row=>!progressObject(row)))throw new Error(label+'中有格式不正确的记录。');
}
function progressValidate(raw){
 progressInspect(raw);
 if(!progressObject(raw)||raw.format!==PROGRESS_FORMAT||raw.version!==1)throw new Error('请选择托福护照导出的进度 JSON（版本 1）。');
 if(!progressObject(raw.state)||!progressObject(raw.official)||!progressObject(raw.motivation))throw new Error('进度文件缺少学习状态、套题或练习记录。');
 const s=raw.state;
 for(const k of ['xp','streak','setU'])if(s[k]!==undefined&&(!Number.isSafeInteger(s[k])||s[k]<0))throw new Error('学习状态中的计数不正确。');
 for(const k of ['best','stars','ach','q','st','del','wrong','vocab','dict','mine','off'])progressMap(s[k],k,['wrong','vocab','dict','mine','off'].includes(k));
 for(const k of ['best','stars'])for(const n of Object.values(s[k]||{}))if(typeof n!=='number'||!Number.isFinite(n)||n<0)throw new Error('最佳成绩或星星记录不正确。');
 if(s.hist!==undefined&&(!Array.isArray(s.hist)||s.hist.some(x=>!progressObject(x))))throw new Error('学习历史的格式不正确。');
 if(s.last!==undefined&&(typeof s.last!=='string'||(s.last!==''&&!/^\d{4}-\d{2}-\d{2}$/.test(s.last))))throw new Error('学习日期的格式不正确。');
 for(const k of ['intro','exam','sound'])if(s[k]!==undefined&&typeof s[k]!=='boolean')throw new Error('学习设置的格式不正确。');
 if(s.diff!==undefined&&!['n','h','x'].includes(s.diff))throw new Error('难度设置不正确。');
 if(s.rate!==undefined&&(typeof s.rate!=='number'||s.rate<=0||s.rate>3))throw new Error('语速设置不正确。');
 for(const k of ['wrong','vocab','mine'])progressMap(s.del&&s.del[k],k+'删除记录');
 progressMap(s.st&&s.st.played,'已练题型');progressMap(s.q&&s.q.done,'任务记录');
 for(const k of ['rounds','perfect','writes','fixed'])if(s.st&&s.st[k]!==undefined&&(!Number.isSafeInteger(s.st[k])||s.st[k]<0))throw new Error('累计练习次数不正确。');
 for(const k of ['wrong','vocab','mine'])for(const n of Object.values((s.del||{})[k]||{}))if(!Number.isSafeInteger(n)||n<0)throw new Error('删除记录的时间不正确。');
 for(const v of Object.values(s.ach||{}))if(typeof v!=='boolean')throw new Error('徽章记录不正确。');
 for(const v of Object.values((s.st||{}).played||{}))if(typeof v!=='boolean')throw new Error('已练题型记录不正确。');
 if(s.q&&s.q.day!==undefined&&typeof s.q.day!=='string')throw new Error('任务日期不正确。');
 for(const [k,v] of Object.entries(s.q||{}))if(k!=='day'&&k!=='done'&&(!Number.isSafeInteger(v)||v<0))throw new Error('任务计数不正确。');
 for(const [sid,units] of Object.entries(raw.official)){
  progressMap(units,'套题 '+sid,true);
  for(const rec of Object.values(units)){
   progressMap(rec.answers,'套题答案',true);if(rec.state!==null)progressMap(rec.state,'套题断点');
   if(rec.done!==undefined&&typeof rec.done!=='boolean')throw new Error('套题完成状态不正确。');
   if(rec.updated!==undefined&&(!Number.isSafeInteger(rec.updated)||rec.updated<0))throw new Error('套题更新时间不正确。');
   if(rec.draft!==undefined&&typeof rec.draft!=='string')throw new Error('写作草稿不正确。');
   for(const k of ['log','res','ans','wrongs'])if(rec.state&&rec.state[k]!==undefined&&!Array.isArray(rec.state[k]))throw new Error('套题断点记录不正确。');
   for(const k of ['i','units','right','xp','xpBase','xpBonus','maxCombo','combo'])if(rec.state&&rec.state[k]!==undefined&&(typeof rec.state[k]!=='number'||!Number.isFinite(rec.state[k])||rec.state[k]<0))throw new Error('套题断点计数不正确。');
  }
 }
 const m=raw.motivation;
 progressMap(m.days,'每日练习记录',true);
 if(m.launches!==undefined&&(!Number.isSafeInteger(m.launches)||m.launches<0))throw new Error('小轮练习记录不正确。');
 for(const [date,row] of Object.entries(m.days||{})){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error('每日练习日期不正确。');
  progressMap(row.events,'实际作答记录');progressMap(row.sessions,'小轮完成记录');
  for(const n of Object.values(row.events||{}))if(!Number.isSafeInteger(n)||n<=0||n>1000)throw new Error('实际作答数量不正确。');
  for(const done of Object.values(row.sessions||{}))if(done!==true)throw new Error('小轮完成记录不正确。');
 }
 return raw;
}
function progressParse(text){
 if(typeof text!=='string'||progressBytes(text)>PROGRESS_MAX_BYTES)throw new Error('进度文件不能超过 10 MB。');
 let raw;try{raw=JSON.parse(text);}catch(e){throw new Error('无法读取这个 JSON 文件，当前进度没有改变。');}
 return progressClone(progressValidate(raw));
}
function progressSnapshot(state,official,motivation,now=new Date()){
 return {format:PROGRESS_FORMAT,version:1,exportedAt:now instanceof Date?now.toISOString():String(now),state:progressClone(state),official:progressClone(official||{}),motivation:progressClone(motivation||{})};
}
function progressTime(r){if(!progressObject(r))return 0;return Math.max(0,...['updated','u','last','t'].map(k=>typeof r[k]==='number'&&Number.isFinite(r[k])?r[k]:0));}
function progressMaxMap(a,b){const out=Object.assign({},a||{});for(const [k,v] of Object.entries(b||{}))if(typeof v==='number'&&(out[k]===undefined||v>out[k]))out[k]=v;return out;}
function progressRecordMap(a,b){
 const out=progressClone(a||{});
 for(const [key,rec] of Object.entries(b||{})){
  if(!Object.hasOwn(out,key))out[key]=progressClone(rec);
  else if(progressTime(rec)>progressTime(out[key]))out[key]=Object.assign({},out[key],progressClone(rec));
  else out[key]=Object.assign({},progressClone(rec),out[key]);
 }
 return out;
}
function progressMergeMotivation(a,b){
 const out=Object.assign({version:1,launches:0,preferredEnergy:'low',days:{}},progressClone(a||{}));
 out.days=out.days||{};out.launches=Math.max(out.launches||0,b.launches||0);
 if(['low','normal','high'].includes(b.preferredEnergy))out.preferredEnergy=b.preferredEnergy;
 for(const [date,row] of Object.entries(b.days||{})){
  const current=out.days[date]||{events:{},sessions:{},rest:false};
  out.days[date]={events:progressMaxMap(current.events,row.events),sessions:Object.assign({},current.sessions||{},row.sessions||{}),rest:current.rest===true||row.rest===true};
 }
 return out;
}
function progressMergeOfficial(a,b){
 const out=progressClone(a||{});
 for(const [sid,units] of Object.entries(b||{})){
  const dest=out[sid]||(out[sid]={});
  for(const [uid,rec] of Object.entries(units)){
   const current=dest[uid];if(!current){dest[uid]=progressClone(rec);continue;}
   // Importing an unfinished copy cannot erase an already completed unit.
   let winner=progressTime(rec)>progressTime(current)?rec:current;
   if(current.done===true&&rec.done!==true)winner=current;
   if(rec.done===true&&current.done!==true)winner=rec;
   const other=winner===rec?current:rec;
   dest[uid]=Object.assign({},progressClone(other),progressClone(winner),{answers:progressRecordMap(current.answers,rec.answers),done:current.done===true||rec.done===true});
  }
 }
 return out;
}
function progressMerge(current,incoming){
 progressValidate(current);progressValidate(incoming);
 const a=current.state,b=incoming.state,out=progressClone(a);
 out.xp=Math.max(a.xp||0,b.xp||0);out.best=progressMaxMap(a.best,b.best);out.stars=progressMaxMap(a.stars,b.stars);
 out.ach=Object.assign({},a.ach||{});for(const [k,v] of Object.entries(b.ach||{}))if(v)out.ach[k]=true;
 out.intro=!!a.intro||!!b.intro;
 if((b.last||'')>(a.last||'')){out.last=b.last;out.streak=b.streak||0;}
 else if(b.last===a.last)out.streak=Math.max(a.streak||0,b.streak||0);
 out.st=Object.assign({},a.st||{});for(const k of ['rounds','perfect','writes','fixed'])out.st[k]=Math.max((a.st||{})[k]||0,(b.st||{})[k]||0);
 out.st.played=Object.assign({},(a.st||{}).played||{},(b.st||{}).played||{});for(const [k,v] of Object.entries((a.st||{}).played||{}))if(v===true)out.st.played[k]=true;
 out.del=progressClone(a.del||{});
 for(const key of ['wrong','vocab','mine']){
  out.del[key]=progressMaxMap((a.del||{})[key],(b.del||{})[key]);out[key]=progressRecordMap(a[key],b[key]);
  for(const [id,deletedAt] of Object.entries(out.del[key]))if(out[key][id]&&deletedAt>=progressTime(out[key][id]))delete out[key][id];
 }
 out.dict=progressRecordMap(a.dict,b.dict);out.off=progressRecordMap(a.off,b.off);
 const history=new Map();for(const row of [...a.hist||[],...b.hist||[]])history.set([row.t,row.m,row.df].join(':'),progressClone(row));
 out.hist=[...history.values()].sort((x,y)=>(x.t||0)-(y.t||0));
 if((b.q||{}).day>(a.q||{}).day||(!(a.q||{}).day&&(b.q||{}).day))out.q=progressClone(b.q);
 else if((b.q||{}).day&&(b.q||{}).day===(a.q||{}).day){out.q=Object.assign({},a.q);for(const [k,v] of Object.entries(b.q))if(typeof v==='number')out.q[k]=Math.max(out.q[k]||0,v);out.q.done=Object.assign({},a.q.done||{},b.q.done||{});for(const [k,v] of Object.entries(a.q.done||{}))if(v===true)out.q.done[k]=true;}
 if((b.setU||0)>(a.setU||0)){for(const k of ['rate','exam','diff','sound'])if(b[k]!==undefined)out[k]=b[k];out.setU=b.setU;}
 return progressSnapshot(out,progressMergeOfficial(current.official,incoming.official),progressMergeMotivation(current.motivation,incoming.motivation),current.exportedAt||new Date());
}
function progressCurrentSnapshot(){return progressSnapshot(S,typeof ETS_PROGRESS!=='undefined'?ETS_PROGRESS:{},typeof motivationGetState==='function'?motivationGetState():{});}
function progressCounts(file){
 return {xp:file.state.xp||0,wrong:Object.keys(file.state.wrong||{}).length,vocab:Object.keys(file.state.vocab||{}).length,mine:Object.keys(file.state.mine||{}).length,official:Object.values(file.official).reduce((n,units)=>n+Object.values(units).filter(r=>r.done===true).length,0),answers:Object.values(file.motivation.days||{}).reduce((n,row)=>n+Object.values(row.events||{}).reduce((sum,v)=>sum+v,0),0)};
}
function progressEscape(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function progressNotice(text){if(typeof toast==='function')toast(text);}
function progressPreview(file,restore=false){
 const n=progressCounts(file),title=restore?'恢复导入前的进度':'导入学习进度';
 progressPending={file,restore};
 if(typeof offOverlay!=='function')throw new Error('进度对话框暂不可用，请刷新页面。');
 offOverlay(`<div class="sh-top"><b class="sh-w">${title}</b><button class="iconbtn" data-act="offClose" aria-label="关闭">×</button></div><p>${restore?'恢复后会用导入前的备份替换本机当前记录。备份之后产生的新记录不会保留。':'文件已读取，尚未改变当前进度。合并会保留两边的记录，相同记录不会重复累计 XP 或作答数量。'}</p><ul><li>累计 XP：${n.xp}</li><li>错题 ${n.wrong} 道 · 生词 ${n.vocab} 个 · 自建材料 ${n.mine} 份</li><li>官方套题已完成材料 ${n.official} 份</li><li>实际作答记录 ${n.answers} 项</li></ul><p class="hint">${restore?'这是最近一次导入之前保存在本机的备份。':'导入前会先在本机保存备份，可通过“恢复导入前进度”撤回最近一次导入。'}</p><p class="hint" id="progressImportMessage" role="status"></p><button class="main" data-act="${restore?'progressRestoreConfirm':'progressConfirm'}">${restore?'恢复这份备份':'合并进度'}</button>`);
}
function progressPersist(next,backup){
 const keys=[PROGRESS_STATE_KEY,PROGRESS_OFFICIAL_KEY,PROGRESS_MOTIVATION_KEY],old=keys.map(k=>localStorage.getItem(k)),oldBackup=backup?localStorage.getItem(PROGRESS_BACKUP_KEY):null;
 // Abort before touching the current state if a rollback copy cannot be saved.
 if(backup){try{localStorage.setItem(PROGRESS_BACKUP_KEY,JSON.stringify(backup));}catch(error){throw new Error('导入前备份未能保存，当前进度没有改变。请先导出进度，或清理浏览器空间。');}}
 try{[next.state,next.official,next.motivation].forEach((value,i)=>localStorage.setItem(keys[i],JSON.stringify(value)));}
 catch(error){for(let i=0;i<keys.length;i++){try{if(old[i]===null)localStorage.removeItem(keys[i]);else localStorage.setItem(keys[i],old[i]);}catch(e){}}if(backup){try{if(oldBackup===null)localStorage.removeItem(PROGRESS_BACKUP_KEY);else localStorage.setItem(PROGRESS_BACKUP_KEY,oldBackup);}catch(e){}}throw new Error('设备存储空间不足，进度没有导入。请先导出当前进度，或清理浏览器空间。');}
}
function progressConfirm(restore=false){
 if(!progressPending||progressPending.restore!==restore)return false;
 try{
  const file=progressValidate(progressPending.file),current=progressCurrentSnapshot(),next=restore?progressClone(file):progressMerge(current,file);
  progressPersist(next,restore?null:current);
  S=next.state;if(typeof ETS_PROGRESS!=='undefined')ETS_PROGRESS=next.official;
  if(restore&&typeof MOTIVATION!=='undefined'&&typeof motivationNormalize==='function'){MOTIVATION=motivationNormalize(next.motivation);if(typeof motivationSave==='function')motivationSave();}
  else if(typeof motivationImportState==='function')motivationImportState(next.motivation);
  if(typeof save==='function')save();if(typeof saveETS==='function')saveETS();
  progressPending=null;if(typeof closeOff==='function')closeOff();if(typeof renderHome==='function')renderHome();
  progressNotice(restore?'已恢复导入前的本机进度。':'学习进度已合并，相同记录没有重复累计。');return true;
 }catch(error){const el=document.getElementById('progressImportMessage');if(el)el.textContent=error.message;else progressNotice(error.message);return false;}
}
async function progressReadFile(file){
 if(!file||file.size>PROGRESS_MAX_BYTES)throw new Error('进度文件不能超过 10 MB。');
 const text=typeof file.text==='function'?await file.text():await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('读取文件失败。'));reader.readAsText(file);});
 return progressParse(text);
}
function progressChooseImport(){
 const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.hidden=true;document.body.appendChild(input);
 input.addEventListener('change',async()=>{try{const file=input.files&&input.files[0];if(file)progressPreview(await progressReadFile(file));}catch(error){progressNotice(error.message);}finally{input.remove();}},{once:true});
 input.addEventListener('cancel',()=>input.remove(),{once:true});input.click();
}
function progressExport(){
 try{
  const snapshot=progressCurrentSnapshot();progressValidate(snapshot);
  const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download='toefl-progress-'+snapshot.exportedAt.slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  progressNotice('进度文件已生成。请妥善保存，其中含有你的作答和自建材料。');
 }catch(error){progressNotice('导出失败：'+error.message);}
}
function progressRestore(){
 try{const text=localStorage.getItem(PROGRESS_BACKUP_KEY);if(!text){progressNotice('这台设备还没有导入前的备份。');return;}progressPreview(progressParse(text),true);}
 catch(error){progressNotice('无法读取本机备份：'+error.message);}
}
if(typeof document!=='undefined')document.addEventListener('click',event=>{
 const button=event.target.closest&&event.target.closest('[data-act]');if(!button)return;
 const act=button.dataset.act;
 if(act==='progressExport')progressExport();
 else if(act==='progressImport')progressChooseImport();
 else if(act==='progressRestore')progressRestore();
 else if(act==='progressConfirm')progressConfirm(false);
 else if(act==='progressRestoreConfirm')progressConfirm(true);
});
if(typeof module!=='undefined'&&module.exports)module.exports={progressSnapshot,progressParse,progressValidate,progressMerge,progressMergeOfficial,progressMergeMotivation,progressCounts,progressPersist,PROGRESS_MAX_BYTES};
