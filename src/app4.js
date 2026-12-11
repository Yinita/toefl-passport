/* ================= cloud sync across devices ================= */
/* Each signed-in person keeps four private documents under data/users/<id>/:
   progress, wrong (mistake book), vocab (vocabulary book) and dict (cached word explanations).
   Devices merge entry by entry, so practice on the phone and the computer both survive. */
const SYNC = {db:null, col:null, state:"local", last:{}, seen:{}, busy:false, again:false, timer:null, page:"home"};
const SECS_SYNC = ["progress","wrong","vocab","dict","mine","mine1","mine2","mine3"];
const MINE_DOCS = ["mine","mine1","mine2","mine3"];
const mineShard = id => [...String(id)].reduce((a,c)=>a+c.charCodeAt(0),0) % 4;
const SYNC_LABEL = {connecting:"连接中", ok:"已同步", syncing:"同步中", offline:"暂未同步", local:"仅本机", readonly:"无法同步", full:"空间已满"};

function canon(v){
  if(Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
  if(v && typeof v==="object") return "{" + Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+":"+canon(v[k])).join(",") + "}";
  return JSON.stringify(v===undefined ? null : v);
}
function pruneDel(map){ const cut = Date.now() - 90*864e5; Object.keys(map).forEach(k=>{ if(map[k]<cut) delete map[k]; }); return map; }
function sectionBody(sec){
  S.del = S.del || {wrong:{}, vocab:{}};
  if(sec==="progress") return {xp:S.xp, streak:S.streak, last:S.last, best:S.best, stars:S.stars, q:S.q, ach:S.ach, st:S.st, hist:(S.hist||[]).slice(-400), intro:!!S.intro, off:S.off||{}, set:{rate:S.rate, exam:S.exam, diff:S.diff, sound:S.sound, at:S.setU||0}};
  if(sec==="wrong") return {items:Object.values(S.wrong), del:Object.entries(pruneDel(S.del.wrong))};
  if(sec==="vocab") return {items:Object.values(S.vocab), del:Object.entries(pruneDel(S.del.vocab))};
  if(MINE_DOCS.includes(sec)){ const sh = MINE_DOCS.indexOf(sec); return {items:Object.values(S.mine||{}).filter(x=>mineShard(x.id)===sh), del:Object.entries(pruneDel(S.del.mine||(S.del.mine={}))).filter(([k])=>mineShard(k)===sh)}; }
  if(sec==="dict"){
    const ents = Object.entries(S.dict).sort((a,b)=>(b[1].t||0)-(a[1].t||0)), keep = [];
    let size = 0;
    for(const e of ents){ size += JSON.stringify(e).length; if(size>200000) break; keep.push(e); }
    return {items:keep};
  }
}
function setSync(st){
  SYNC.state = st;
  const c = $("syncchip");
  if(c){ c.className = "sync " + st; c.lastChild.textContent = SYNC_LABEL[st]; }
}
function schedulePush(){
  if(!SYNC.col) return;
  clearTimeout(SYNC.timer);
  SYNC.timer = setTimeout(()=>{ if(SYNC.busy) SYNC.again = true; else pushNow(); }, 1500);
}
async function pushNow(){
  if(!SYNC.col || SYNC.state==="readonly") return;
  SYNC.busy = true;
  let wrote = false;
  try{
    for(const sec of SECS_SYNC){
      if(!SYNC.seen[sec]) continue;
      const body = sectionBody(sec), js = canon(body);
      if(js===SYNC.last[sec]) continue;
      if(js.length>240000){ setSync("full"); continue; }
      if(!wrote){ setSync("syncing"); wrote = true; }
      await SYNC.col.doc(sec).set(JSON.parse(JSON.stringify(body)));
      SYNC.last[sec] = js;
    }
    if(SYNC.state!=="full") setSync("ok");
  }catch(e){
    const c = e && e.code;
    if(c==="invalid_argument") setSync("readonly");
    else if(c==="quota_exceeded") setSync("full");
    else { setSync("offline"); setTimeout(schedulePush, 8000 + Math.random()*4000); }
  }
  SYNC.busy = false;
  if(SYNC.again){ SYNC.again = false; schedulePush(); }
}

/* merging */
function mergeItems(localMap, delLocal, remote, keyOf, timeOf){
  const del = Object.assign({}, delLocal);
  (remote.del||[]).forEach(([k,t])=>{ if(!del[k] || t>del[k]) del[k] = t; });
  const out = {};
  const put = e=>{ const k = keyOf(e); if(!k) return; const cur = out[k]; if(!cur || timeOf(e)>timeOf(cur)) out[k] = e; };
  Object.values(localMap).forEach(put);
  (remote.items||[]).forEach(e=>put(JSON.parse(JSON.stringify(e))));
  Object.keys(out).forEach(k=>{ if(del[k] && del[k]>=timeOf(out[k])) delete out[k]; });
  return {map:out, del};
}
function mergeProgress(r){
  if(Array.isArray(r.hist)){ const seen = new Set((S.hist||[]).map(h=>h.t)); S.hist = (S.hist||[]).concat(r.hist.filter(h=>!seen.has(h.t)).map(h=>Object.assign({}, h))).sort((a,b)=>a.t-b.t).slice(-400); }
  if(r.intro) S.intro = true;
  S.off = S.off || {}; Object.entries(r.off||{}).forEach(([k,v])=>{ if(!S.off[k] || (v.t||0) > (S.off[k].t||0)) S.off[k] = Object.assign({}, v); });
  S.xp = Math.max(S.xp||0, r.xp||0);
  if((r.last||"") > (S.last||"")){ S.last = r.last; S.streak = r.streak||0; }
  else if(r.last===S.last) S.streak = Math.max(S.streak||0, r.streak||0);
  Object.entries(r.best||{}).forEach(([k,v])=>{ if(S.best[k]==null || v>S.best[k]) S.best[k] = v; });
  Object.entries(r.stars||{}).forEach(([k,v])=>{ if(!(S.stars[k]>=v)) S.stars[k] = v; });
  Object.keys(r.ach||{}).forEach(k=>{ S.ach[k] = true; });
  const st = r.st||{};
  ["rounds","perfect","writes","fixed"].forEach(k=>{ S.st[k] = Math.max(S.st[k]||0, st[k]||0); });
  Object.keys(st.played||{}).forEach(k=>{ S.st.played[k] = true; });
  const rq = r.q;
  if(rq && rq.day){
    if(!S.q || !S.q.day || rq.day > S.q.day) S.q = JSON.parse(JSON.stringify(rq));
    else if(rq.day===S.q.day){ Object.keys(rq).forEach(k=>{ if(typeof rq[k]==="number") S.q[k] = Math.max(S.q[k]||0, rq[k]); }); S.q.done = Object.assign({}, rq.done||{}, S.q.done||{}); }
  }
  const set = r.set||{};
  if((set.at||0) > (S.setU||0)){ ["rate","exam","diff","sound"].forEach(k=>{ if(set[k]!==undefined) S[k] = set[k]; }); S.setU = set.at; }
}
function onRemote(sec, snap){
  if(!snap.metadata.fromCache) SYNC.seen[sec] = true;
  if(snap.exists){
    const r = snap.data();
    SYNC.last[sec] = canon(r);
    S.del = S.del || {wrong:{}, vocab:{}};
    if(sec==="progress") mergeProgress(r);
    else if(sec==="wrong"){ const m = mergeItems(S.wrong, S.del.wrong, r, e=>e.k, e=>e.last||e.t||0); S.wrong = m.map; S.del.wrong = m.del; }
    else if(sec==="vocab"){ const m = mergeItems(S.vocab, S.del.vocab, r, v=>v.w && v.w.toLowerCase(), v=>v.u||v.t||0); S.vocab = m.map; S.del.vocab = m.del; }
    else if(MINE_DOCS.includes(sec)){ const m = mergeItems(S.mine||{}, S.del.mine||{}, r, x=>x.id, x=>x.u||x.t||0); S.mine = m.map; S.del.mine = m.del; }
    else if(sec==="dict"){ (r.items||[]).forEach(([k,v])=>{ if(!S.dict[k]) S.dict[k] = JSON.parse(JSON.stringify(v)); }); }
    saveLocal();
    refreshPage();
  }
  if(SYNC.seen[sec]){
    if(SECS_SYNC.every(s=>SYNC.seen[s]) && SYNC.state==="connecting") setSync("ok");
    schedulePush();
  }
}
let refreshT = null;
function refreshPage(){
  clearTimeout(refreshT);
  refreshT = setTimeout(()=>{
    if(G || $("sheet") || document.querySelector(".overlay")) return;
    if(SYNC.page==="home") renderHome(true);
    else if(SYNC.page==="book:wrong") renderBook("wrong", true);
    else if(SYNC.page==="book:vocab") renderBook("vocab", true);
    else if(SYNC.page==="report") renderReport();
    else if(SYNC.page==="mine"){ if(!$("offsheet")) renderMine(); }
    else if(SYNC.page==="official"){ if(!$("offsheet")) renderOfficial(); }
    else if(SYNC.page==="officialTracker"){if(!$("offsheet")) renderOfficialTracker();}
    else if(SYNC.page==="supplement") renderSupplement();
    else if(SYNC.page.startsWith("ets:")) renderOfficialContents(SYNC.page.slice(4));
  }, 300);
}
async function initSync(){
  if(!(window.claude && typeof window.claude.use==="function")){ setSync("local"); return; }
  setSync("connecting");
  const [db, user] = await Promise.all([window.claude.use("db").catch(()=>null), window.claude.use("user").catch(()=>null)]);
  let uid = null;
  if(user){ try{ uid = await user.id(); }catch(e){} }
  if(!db || !uid){ setSync("local"); return; }
  SYNC.db = db; SYNC.col = db.collection("data/users/" + uid);
  setTimeout(()=>{ if(SYNC.state==="connecting") setSync("offline"); }, 10000);
  SECS_SYNC.forEach(sec=>{
    SYNC.col.doc(sec).onSnapshot(snap=>onRemote(sec, snap), err=>{ setSync(err && err.code==="revoked" ? "local" : "offline"); });
  });
}

if(location.hash==="#official") renderOfficial(); else renderHome();
initSync();
