/* Word games load toefl-words.txt (SCOWL american-english-small, Copyright 2000-2011 by Kevin Atkinson, used under its permissive license; frequency order from google-10000-english). The full notice is in that file. */
/* ================= local cache for big data files (IndexedDB) ================= */
/* try the artifact asset first, then a file next to the page (for running it outside Claude) */
async function fetchFirst(urls, read){
  for(const u of urls){ try{ const r = await fetch(u); if(r.ok) return await read(r); }catch(e){} }
  throw new Error("not found");
}
const IDB = {
  p:null,
  open(){
    if(this.p) return this.p;
    this.p = new Promise(res=>{
      try{
        if(typeof indexedDB==="undefined") return res(null);
        const r = indexedDB.open("toefl-passport", 1);
        r.onupgradeneeded = ()=>r.result.createObjectStore("kv");
        r.onsuccess = ()=>res(r.result); r.onerror = ()=>res(null); r.onblocked = ()=>res(null);
      }catch(e){ res(null); }
    });
    return this.p;
  },
  async get(k){ const db = await this.open(); if(!db) return null; return new Promise(res=>{ try{ const q = db.transaction("kv").objectStore("kv").get(k); q.onsuccess = ()=>res(q.result==null ? null : q.result); q.onerror = ()=>res(null); }catch(e){ res(null); } }); },
  async set(k, v){ const db = await this.open(); if(!db) return; try{ db.transaction("kv","readwrite").objectStore("kv").put(v, k); }catch(e){} }
};

/* word list for the word games, loaded on demand */
const WL_ID = "d5fd5794ec68ab2a26485ed3b2bec60f";
let wordsP = null;
function loadWords(){
  if(WORDS) return Promise.resolve(WORDS);
  if(wordsP) return wordsP;
  wordsP = (async()=>{
    try{
      let t = await IDB.get("wl:" + WL_ID);
      if(!t){
        if(typeof fetch!=="function") throw 0;
        t = await fetchFirst((window.claude ? ["toefl-words.txt", "/_blob/" + WL_ID] : ["toefl-words.txt"]), r=>r.text()); IDB.set("wl:" + WL_ID, t);
      }
      WL_TEXT = t.split("\n").filter(l=>l && !l.startsWith("#")).join("");
      return words();
    }catch(e){ wordsP = null; return null; }
  })();
  return wordsP;
}

/* ================= spaced repetition ================= */
const DAY = 864e5, SRS_DAYS = [0, 1, 3, 7, 14];
const isDue = x => (x.due||0) <= Date.now();
const vocDue = () => Object.values(S.vocab).filter(v=>!v.done && isDue(v)).length;
const wrongDue = () => Object.values(S.wrong).filter(isDue).length;
function whenText(t){
  if(!t || t<=Date.now()) return "现在";
  const d = Math.round((new Date(new Date(t).toDateString()) - new Date(new Date().toDateString()))/DAY);
  return d<=0 ? "今天晚些" : d===1 ? "明天" : `${d} 天后`;
}
function srsResult(v, ok){
  const now = Date.now();
  if(ok){ v.lvl = Math.min((v.lvl||0) + 1, 4); v.due = now + SRS_DAYS[v.lvl]*DAY; if(v.lvl>=4) v.done = true; }
  else { v.lvl = 0; v.due = now; v.done = false; }
  v.ok = v.lvl; v.u = now;
}

/* ================= learning report ================= */
function logRound(m, pct, xp){
  S.hist = S.hist || [];
  S.hist.push({t:Date.now(), d:today(), m:m.id, df:S.diff, p:pct, x:xp});
  if(S.hist.length>400) S.hist = S.hist.slice(-400);
}
function renderReport(){
  stopAll(); G = null; hideDock(); closeSheet();
  SYNC.page = "report";
  const H = S.hist || [], days = [];
  for(let i=13;i>=0;i--){ const dt = new Date(); dt.setDate(dt.getDate()-i); days.push(dayStr(dt)); }
  const xpBy = {}; H.forEach(h=>{ xpBy[h.d] = (xpBy[h.d]||0) + (h.x||0); });
  const max = Math.max(30, ...days.map(d=>xpBy[d]||0));
  const W = 320, BH = 120, bw = W/14;
  const bars = days.map((d,i)=>{ const v = xpBy[d]||0, h = Math.round(v/max*(BH-18)); return `<rect x="${i*bw+3}" y="${BH-h}" width="${bw-6}" height="${Math.max(h,2)}" rx="3" fill="${d===today() ? "var(--gold)" : "var(--accent)"}" opacity="${v ? 1 : .25}"/>${v ? `<text x="${i*bw+bw/2}" y="${BH-h-4}" text-anchor="middle" font-size="9" fill="var(--muted)">${v}</text>` : ""}<text x="${i*bw+bw/2}" y="${BH+13}" text-anchor="middle" font-size="9" fill="var(--muted)">${+d.slice(8)}</text>`; }).join("");
  const cal = [];
  for(let i=34;i>=0;i--){ const dt = new Date(); dt.setDate(dt.getDate()-i); const d = dayStr(dt), v = xpBy[d]||0; cal.push(`<i title="${d}：${v} XP" style="opacity:${v ? Math.min(1, .3 + v/150) : 1}" class="${v ? "on" : ""}"></i>`); }
  const byMode = {};
  H.forEach(h=>{ (byMode[h.m] = byMode[h.m] || []).push(h); });
  const rows = MODES.filter(m=>byMode[m.id] && m.id!=="voc").map(m=>{
    const L = byMode[m.id], last = L.slice(-10), avg = Math.round(last.reduce((a,h)=>a+h.p,0)/last.length);
    const r3 = L.slice(-3), p3 = L.slice(-6,-3);
    const trend = p3.length ? Math.round(r3.reduce((a,h)=>a+h.p,0)/r3.length - p3.reduce((a,h)=>a+h.p,0)/p3.length) : null;
    return {m, n:L.length, avg, trend};
  }).sort((a,b)=>a.avg-b.avg);
  const secAvg = SECS.map(sec=>{ const L = H.filter(h=>{ const m = MODES.find(x=>x.id===h.m); return m && m.sec===sec; }).slice(-20); return {sec, n:L.length, avg:L.length ? Math.round(L.reduce((a,h)=>a+h.p,0)/L.length) : null}; });
  const weak = rows.filter(r=>r.n>=1).slice(0,2);
  app.innerHTML = backbar("学习报告", `${H.length} 轮记录`) + `
    <div class="tiles">
      <div class="card"><b>${S.st.rounds||0}</b><span>完成轮数</span></div>
      <div class="card"><b>${S.xp}</b><span>累计 XP</span></div>
      <div class="card"><b>${Object.values(S.vocab).filter(v=>v.done).length}</b><span>掌握的生词</span></div>
      <div class="card"><b>${S.st.fixed||0}</b><span>订正的错题</span></div>
    </div>
    <section class="sect"><div class="sect-h"><h2>近 14 天 XP</h2><span>今天 ${xpBy[today()]||0}</span></div>
      <div class="card"><svg viewBox="0 0 ${W} ${BH+18}" class="chart" role="img" aria-label="近 14 天每天获得的 XP">${bars}</svg></div></section>
    <section class="sect"><div class="sect-h"><h2>打卡日历</h2><span>近 5 周，颜色越深练得越多</span></div><div class="card"><div class="cal">${cal.join("")}</div></div></section>
    <section class="sect"><div class="sect-h"><h2>四项能力</h2><span>每项最近 20 轮的平均正确率</span></div>
      <div class="card">${secAvg.map(s=>`<div class="srow2"><span class="sl">${secIcon(s.sec)}${s.sec}</span><span class="sbar"><i style="width:${s.avg||0}%;background:${SECCOL[s.sec]}"></i></span><b>${s.avg==null ? "未练" : s.avg+"%"}</b></div>`).join("")}</div></section>
    <section class="sect"><div class="sect-h"><h2>各题型</h2><span>从最弱到最强</span></div>
      ${rows.length ? `<div class="panel">${rows.map(r=>`<div class="mrow"><span class="mt"><b>${r.m.name}</b><small>练了 ${r.n} 轮${r.trend!=null ? `，最近${r.trend>=0 ? "上升" : "下降"} ${Math.abs(r.trend)}%` : ""}</small></span><span class="sbar sm"><i style="width:${r.avg}%;background:${SECCOL[r.m.sec]||"var(--accent)"}"></i></span><b>${r.avg}%</b><button class="pill" data-act="start" data-id="${r.m.id}">练</button></div>`).join("")}</div>` : `<div class="card empty">${MASCOT("sleep", 90)}<p style="margin:0">还没有记录，先完成一轮练习吧。</p></div>`}
    </section>
    ${weak.length ? `<section class="buddy">${MASCOT("think", 86)}<div class="bub"><p>最近最需要加强的是${weak.map(r=>`“${r.m.name}”（${r.avg}%）`).join("和")}。每天先练一轮弱项，再做别的。</p><button class="bubbtn" data-act="start" data-id="${weak[0].m.id}">现在练${weak[0].m.name}</button></div></section>` : ""}
    <p class="foot">正确率只反映这个游戏里的练习表现，不能换算成托福官方分数。</p>`;
  window.scrollTo(0,0);
}

/* ================= first-run guide ================= */
const INTRO = [
  {mood:"wow", h:"你好，我是邮邮！", p:"这里按新版托福的 12 种题型出题：阅读、听力、写作、口语都有，还有一个词汇工坊。"},
  {mood:"think", h:"答错不怕", p:"答错的题自动进错题本，填错和查过的词进生词本，都会按遗忘规律提醒你复习。做完题后，点任何英文单词都能查词典。"},
  {mood:"cheer", h:"每天一点点", p:"先选难度，跟着首页的今日任务和我的推荐练。在 Claude 里打开时，进度会同步到手机和电脑。"}
];
function showIntro(i){
  i = i || 0;
  const x = INTRO[i], o = $("intro") || Object.assign(document.createElement("div"), {id:"intro", className:"overlay"});
  o.innerHTML = `<div class="intro" role="dialog" aria-label="新手引导">${MASCOT(x.mood, 120)}<h3>${x.h}</h3><p>${x.p}</p>
    <div class="dots">${INTRO.map((_,k)=>`<i class="${k===i?"on":""}"></i>`).join("")}</div>
    <button class="main" data-act="introNext" data-i="${i+1}">${i<INTRO.length-1 ? "下一步" : "开始练习"}</button>
    ${i<INTRO.length-1 ? `<button class="linkbtn" data-act="introNext" data-i="99">跳过</button>` : ""}</div>`;
  if(!o.parentNode) document.body.appendChild(o);
}
function introNext(i){
  if(i<INTRO.length) return showIntro(i);
  const o = $("intro"); if(o) o.remove();
  S.intro = true; save();
}
