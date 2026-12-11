"use strict";
const $ = id => document.getElementById(id);
const app = $("app"), dock = $("dock"), fb = $("fb"), mainBtn = $("mainBtn"), altBtn = $("altBtn");
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function shuffle(a){ a = a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
const dayStr = d => d.toLocaleDateString("en-CA");
const today = () => dayStr(new Date());
function yesterday(){ const d = new Date(); d.setDate(d.getDate()-1); return dayStr(d); }
const wordCount = t => (String(t).trim().match(/[A-Za-z0-9’'-]+/g) || []).length;
const paras = t => t.split(/\n\n/).map(p=>`<p>${p.replace(/\n/g,"<br>")}</p>`).join("");

/* ---------- icons ---------- */
const P = {
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  play:'<path d="M8 5.5v13l11-6.5z"/>',
  replay:'<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>',
  heart:'<path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/>',
  flame:'<path d="M12 2c1 3.5 5 5.5 5 10.5a5 5 0 0 1-10 .1c0-2 1-3.6 2.3-4.6.1 1.6.9 2.7 2 3.2C11.6 8.4 11 5.5 12 2z"/>',
  star:'<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.5L12 17.3l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8z"/>',
  clock:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2.5h6"/>',
  bolt:'<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>',
  soundOn:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
  soundOff:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>',
  cloud:'<path d="M7 18.5h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 10 4.25 4.25 0 0 0 7 18.5z"/>',
  trophy:'<path d="M8 4h8v4a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 12v4M8.5 20h7M10 16h4v4h-4z"/>'
};
const ic = (name, stroke) => stroke
  ? `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`
  : `<svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${P[name]}</svg>`;
const starsHTML = (n, cls) => `<span class="${cls||"stars"}" aria-label="${n} 星">${[0,1,2].map(k=>`<svg viewBox="0 0 24 24" fill="currentColor" class="${k<n?"on":""}">${P.star}</svg>`).join("")}</span>`;

/* ---------- modes and difficulty ---------- */
const MODES = [
  {id:"ctw", sec:"阅读", s:"补", name:"补全单词", en:"Complete the Words", n:2, kind:"ctw"},
  {id:"rdl", sec:"阅读", s:"日", name:"日常阅读", en:"Read in Daily Life", n:2, kind:"mcq"},
  {id:"rap", sec:"阅读", s:"学", name:"学术阅读", en:"Read an Academic Passage", n:1, kind:"mcq"},
  {id:"lcr", sec:"听力", s:"应", name:"听音选回应", en:"Listen and Choose a Response", n:6, kind:"mcq", audio:true},
  {id:"lcv", sec:"听力", s:"对", name:"校园对话", en:"Listen to a Conversation", n:2, kind:"mcq", audio:true},
  {id:"lan", sec:"听力", s:"告", name:"通知广播", en:"Listen to an Announcement", n:2, kind:"mcq", audio:true},
  {id:"lat", sec:"听力", s:"讲", name:"学术讲座", en:"Listen to an Academic Talk", n:1, kind:"mcq", audio:true},
  {id:"bas", sec:"写作", s:"句", name:"连词成句", en:"Build a Sentence", n:6, kind:"bas"},
  {id:"eml", sec:"写作", s:"信", name:"写邮件", en:"Write an Email", n:1, kind:"write", ai:true},
  {id:"acd", sec:"写作", s:"论", name:"学术讨论", en:"Write for an Academic Discussion", n:1, kind:"write", ai:true},
  {id:"rep", sec:"口语", s:"复", name:"听后复述", en:"Listen and Repeat", n:1, kind:"rep", weak:true},
  {id:"int", sec:"口语", s:"访", name:"模拟面试", en:"Take an Interview", n:1, kind:"int", ai:true},
  {id:"lrb", sec:"口语", s:"拼", name:"复述热身", en:"Listen and Repeat 热身", n:5, kind:"bas", extra:true},
  {id:"pfx", sec:"词汇工坊", s:"头", name:"开头联想", en:"给几个开头字母，限时写出尽可能多的词", n:1, kind:"storm", extra:true},
  {id:"ifx", sec:"词汇工坊", s:"藏", name:"藏字联想", en:"给一组藏在词中间的字母，限时联想", n:1, kind:"storm", extra:true},
  {id:"dic", sec:"词汇工坊", s:"写", name:"听音拼写", en:"听一个词，把它拼出来", n:10, kind:"dic", extra:true},
  {id:"syn", sec:"词汇工坊", s:"配", name:"同义词配对", en:"像连连看一样配对意思相近的词", n:3, kind:"match", extra:true},
  {id:"wfm", sec:"词汇工坊", s:"变", name:"词形变换", en:"把括号里的词变成句子需要的形式", n:8, kind:"form", extra:true},
  {id:"myctw", sec:"复盘", s:"补", name:"自建补全单词", en:"", n:3, kind:"ctw", extra:true},
  {id:"myrep", sec:"复盘", s:"复", name:"自建听后复述", en:"", n:1, kind:"rep", extra:true},
  {id:"myread", sec:"复盘", s:"读", name:"自建阅读题", en:"", n:2, kind:"mcq", extra:true},
  {id:"mylisten", sec:"复盘", s:"听", name:"自建听力题", en:"", n:2, kind:"mcq", audio:true, extra:true},
  {id:"mybas", sec:"复盘", s:"句", name:"自建连词成句", en:"", n:10, kind:"bas", extra:true},
  {id:"off", sec:"复盘", s:"官", name:"官方套题错题", en:"", n:0, kind:"none", extra:true},
  {id:"voc", sec:"复盘", s:"词", name:"生词闪卡", en:"Vocabulary review", n:8, kind:"voc", extra:true}
];
const SECS = ["阅读","听力","写作","口语","词汇工坊"];
const DIFF = {
  n:{name:"普通", mult:1, t:null, hearts:0, desc:"不限时，可选练习模式"},
  h:{name:"High", mult:1.5, t:1, hearts:0, desc:"每题限时，快答加分"},
  x:{name:"Extreme", mult:2, t:0.75, hearts:3, desc:"更紧的限时，只有 3 条命"}
};
const BASE_T = {ctw:150, rdl:50, rap:80, lcr:25, lcv:35, lan:35, lat:40, bas:60, lrb:50, eml:420, acd:600};
function itemTime(id){
  if(G && G.motivation) return null;
  const d = DIFF[S.diff]; if(!d.t || !BASE_T[id]) return null;
  const f = (id==="eml"||id==="acd") ? (S.diff==="x" ? 0.85 : 1) : d.t;
  return Math.round(BASE_T[id]*f);
}
const examOn = () => G && (G.official || G.motivation || (G.refs && G.refs[G.i] && G.refs[G.i].sid)) ? false : S.diff!=="n" || S.exam;

/* ---------- saved state ---------- */
const KEY = "toefl-passport-v2";
let S = {xp:0, streak:0, last:"", best:{}, stars:{}, rate:0.95, exam:true, diff:"n", sound:true, q:{}, ach:{}, wrong:{}, vocab:{}, dict:{}, del:{wrong:{}, vocab:{}, mine:{}}, setU:0, mine:{}, hist:[], intro:false, off:{}, st:{rounds:0, perfect:0, writes:0, fixed:0, played:{}}};
try{
  const raw = localStorage.getItem(KEY) || localStorage.getItem("toefl-passport-v1");
  if(raw){ const o = JSON.parse(raw); S = Object.assign(S, o); S.st = Object.assign({rounds:0, perfect:0, writes:0, fixed:0, played:{}}, o.st||{}); S.stars = S.stars||{}; S.ach = S.ach||{}; S.wrong = S.wrong||{}; S.vocab = S.vocab||{}; S.dict = S.dict||{}; S.del = Object.assign({wrong:{}, vocab:{}, mine:{}}, S.del||{}); S.mine = S.mine||{}; }
}catch(e){}
function saveLocal(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
function save(){ saveLocal(); try{ schedulePush(); }catch(e){} }
function questDay(){ if(!S.q || S.q.day!==today()) S.q = {day:today(), rounds:0, xp:0, combo:0, rep:0, write:0, hard:0, perfect:0, review:0, done:{}}; return S.q; }
const liveStreak = () => (S.last===today() || S.last===yesterday()) ? S.streak : 0;

/* ---------- levels, quests, achievements ---------- */
const needFor = l => 100 + (l-1)*40;
function levelInfo(xp){ let l=1, rem=xp; while(rem>=needFor(l)){ rem-=needFor(l); l++; } return {l, rem, need:needFor(l)}; }
const RANKS = [[1,"新生"],[3,"预科生"],[6,"交换生"],[10,"研究助理"],[15,"访问学者"],[21,"托福大师"]];
const rankOf = l => RANKS.filter(r=>l>=r[0]).pop()[1];

const QPOOL = [
  {id:"r3", t:"完成 3 轮练习", key:"rounds", goal:3, xp:30},
  {id:"x150", t:"今天拿到 150 XP", key:"xp", goal:150, xp:40},
  {id:"c5", t:"一轮里打出 5 连击", key:"combo", goal:5, xp:25},
  {id:"w1", t:"完成 1 篇写作", key:"write", goal:1, xp:40},
  {id:"h1", t:"在 High 或 Extreme 拿到星", key:"hard", goal:1, xp:40},
  {id:"p1", t:"打出一轮满分", key:"perfect", goal:1, xp:50},
  {id:"rv1", t:"重练一轮错题或生词", key:"review", goal:1, xp:35}
];
function todayQuests(){
  const seed = [...today()].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0, 7);
  const a = QPOOL[seed % QPOOL.length], b = QPOOL[(seed>>>3) % QPOOL.length];
  const list = [{id:"rep1", t:"完成 1 轮听后复述", key:"rep", goal:1, xp:35}, a];
  list.push(b.id===a.id ? QPOOL[(QPOOL.indexOf(a)+1)%QPOOL.length] : b);
  return list;
}
const ACH = [
  {id:"first", g:"飞", name:"首次起飞", test:c=>S.st.rounds>=1},
  {id:"c10", g:"连", name:"十连击", test:c=>c.maxCombo>=10},
  {id:"perfect", g:"满", name:"一轮满分", test:c=>c.pct===100},
  {id:"xclear", g:"极", name:"极限生还", test:c=>c.diff==="x" && !c.crashed && c.pct>=60},
  {id:"all", g:"全", name:"十二题型", test:c=>MODES.filter(m=>!m.extra).every(m=>S.st.played[m.id])},
  {id:"s3", g:"3", name:"连续 3 天", test:c=>S.streak>=3},
  {id:"s7", g:"7", name:"连续 7 天", test:c=>S.streak>=7},
  {id:"writer", g:"笔", name:"写满 3 篇", test:c=>S.st.writes>=3},
  {id:"echo", g:"复", name:"复述 90%", test:c=>c.mode==="rep" && c.pct>=90},
  {id:"lv10", g:"10", name:"达到 Lv 10", test:c=>levelInfo(S.xp).l>=10},
  {id:"k1", g:"千", name:"累计 1000 XP", test:c=>S.xp>=1000},
  {id:"fix10", g:"订", name:"订正 10 道错题", test:c=>S.st.fixed>=10}
];

/* ---------- sound and haptics ---------- */
let AC = null;
function ac(){
  if(!S.sound) return null;
  if(!AC){ try{ AC = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return null; } }
  if(AC.state==="suspended") AC.resume();
  return AC;
}
function tone(f, t0, dur, type, vol){
  const a = ac(); if(!a) return;
  const o = a.createOscillator(), g = a.createGain(), st = a.currentTime + t0;
  o.type = type||"triangle"; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(vol||0.12, st+0.012); g.gain.exponentialRampToValueAtTime(0.0001, st+dur);
  o.connect(g); g.connect(a.destination); o.start(st); o.stop(st+dur+0.03);
}
const SFX = {
  ok(c){ const b = 587*Math.pow(2, Math.min(c||0,12)/12); tone(b,0,.12); tone(b*1.5,.08,.2); },
  bad(){ tone(196,0,.18,"square",.05); tone(147,.12,.26,"square",.05); },
  tick(){ tone(1500,0,.04,"square",.025); },
  star(i){ tone(784*Math.pow(1.26,i),0,.3,"triangle",.11); },
  level(){ [523,659,784,1046,1318].forEach((f,i)=>tone(f,i*.08,.32,"triangle",.1)); },
  heart(){ tone(330,0,.15,"sawtooth",.045); tone(208,.12,.32,"sawtooth",.045); },
  tap(){ tone(1000,0,.03,"sine",.035); }
};
const buzz = p => { try{ if(navigator.vibrate) navigator.vibrate(p); }catch(e){} };

/* ---------- text to speech ---------- */
const canSpeak = () => "speechSynthesis" in window;
const VOICE = {A:null, B:null};
function pickVoices(){
  if(!canSpeak()) return;
  const vs = speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));
  const us = vs.filter(v=>/en[-_]US/i.test(v.lang)); const pool = us.length ? us : vs;
  const fem = /Samantha|Ava|Allison|Susan|Zoe|Karen|Moira|Tessa|Victoria|Jenny|Aria|Zira|Female|Google US English/i;
  const mal = /Daniel|Alex\b|Fred|Tom\b|Aaron|Arthur|Guy|David|Mark|Evan|Nathan|Rishi|\bMale/i;
  VOICE.A = pool.find(v=>fem.test(v.name)) || pool[0] || null;
  VOICE.B = pool.find(v=>mal.test(v.name) && v!==VOICE.A) || vs.find(v=>mal.test(v.name) && v!==VOICE.A) || null;
}
if(canSpeak()){ pickVoices(); speechSynthesis.onvoiceschanged = pickVoices; }
let speechToken = 0;
function stopSpeech(){ speechToken++; if("speechSynthesis" in window) speechSynthesis.cancel(); if(typeof stopOfficialAudio==="function") stopOfficialAudio(); }
function chunks(t){ return (t.match(/[^.!?]+[.!?]+["’”)]*\s*|[^.!?]+$/g) || [t]).map(s=>s.trim()).filter(Boolean); }
function speakSeq(lines, onend){
  const officialSrc=typeof officialAudioForLines==="function" && officialAudioForLines(lines);
  if(officialSrc) return playOfficialAudio(officialSrc,onend);
  stopSpeech();
  const token = speechToken;
  const parts = [];
  lines.forEach(([sp,t], li)=>chunks(t).forEach((c,ci,arr)=>parts.push({sp, t:c, gap: ci===arr.length-1 ? 450 : 120})));
  let i = 0;
  const step = ()=>{
    if(token!==speechToken) return;
    if(i>=parts.length){ if(onend) onend(); return; }
    const p = parts[i++];
    if(!canSpeak()){ setTimeout(step, 200); return; }
    const u = new SpeechSynthesisUtterance(p.t);
    u.lang = "en-US"; u.rate = S.rate;
    let v = VOICE.A, pitch = 1;
    if(p.sp==="M" || p.sp==="P"){ if(VOICE.B) v = VOICE.B; else pitch = 0.78; }
    if(p.sp==="W" && !VOICE.A) pitch = 1.15;
    if(v) u.voice = v; u.pitch = pitch;
    let done = false;
    const fin = ()=>{ if(done) return; done = true; clearTimeout(guard); if(token===speechToken) setTimeout(step, p.gap); };
    const guard = setTimeout(fin, (p.t.split(" ").length*0.5/S.rate + 3)*1000);
    u.onend = fin; u.onerror = fin;
    speechSynthesis.speak(u);
  };
  step();
}

/* ---------- repeat scoring ---------- */
const ONES = ["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"];
const TENS = ["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"];
function n2w(n){
  if(n<20) return ONES[n];
  if(n<100) return TENS[Math.floor(n/10)] + (n%10 ? " "+ONES[n%10] : "");
  if(n<1000) return ONES[Math.floor(n/100)] + " hundred" + (n%100 ? " "+n2w(n%100) : "");
  if((n>=1100 && n<2000) || (n>=2010 && n<2100)){ const r = n%100; return n2w(Math.floor(n/100)) + " " + (r===0 ? "hundred" : r<10 ? "oh "+ONES[r] : n2w(r)); }
  if(n<10000) return n2w(Math.floor(n/1000)) + " thousand" + (n%1000 ? " "+n2w(n%1000) : "");
  return String(n);
}
const ORD = {"1st":"first","2nd":"second","3rd":"third","4th":"fourth","5th":"fifth","6th":"sixth","7th":"seventh","8th":"eighth","9th":"ninth","10th":"tenth"};
const CONTR = {"don't":"do not","can't":"cannot","i'm":"i am","there's":"there is","let's":"let us","it's":"it is","you're":"you are","we're":"we are","won't":"will not","isn't":"is not","that's":"that is","i'll":"i will","you'll":"you will","we'll":"we will","aren't":"are not","doesn't":"does not","didn't":"did not","here's":"here is","what's":"what is","we've":"we have","i've":"i have"};
function norm(s){
  s = s.toLowerCase().replace(/[’‘]/g,"'").replace(/(\d+):00/g,"$1").replace(/%/g," percent").replace(/(\d),(\d)/g,"$1$2");
  const out = [];
  s.replace(/[^a-z0-9' ]+/g," ").split(/\s+/).filter(Boolean).forEach(t=>{
    t = t.replace(/^'+|'+$/g,""); if(!t) return;
    if(ORD[t]) out.push(ORD[t]);
    else if(/^\d+$/.test(t)) out.push(...n2w(parseInt(t,10)).split(" "));
    else if(CONTR[t]) out.push(...CONTR[t].split(" "));
    else out.push(t.replace(/'s$/,"").replace(/'/g,""));
  });
  const m = [];
  out.forEach(t=>{ if(t==="not" && m[m.length-1]==="can") m[m.length-1] = "cannot"; else m.push(t); });
  return m;
}
function diffScore(target, heard){
  const disp = target.split(" "), tt = [], owner = [];
  disp.forEach((w,k)=>norm(w).forEach(t=>{ tt.push(t); owner.push(k); }));
  const hh = norm(heard), n = tt.length, m = hh.length;
  const dp = Array.from({length:n+1},()=>new Array(m+1).fill(0));
  for(let a=n-1;a>=0;a--) for(let b=m-1;b>=0;b--) dp[a][b] = tt[a]===hh[b] ? dp[a+1][b+1]+1 : Math.max(dp[a+1][b], dp[a][b+1]);
  const hit = new Array(n).fill(false);
  let a=0, b=0;
  while(a<n && b<m){ if(tt[a]===hh[b]){ hit[a]=true; a++; b++; } else if(dp[a+1][b] >= dp[a][b+1]) a++; else b++; }
  const ok = disp.map(()=>true);
  owner.forEach((k,j)=>{ if(!hit[j]) ok[k] = false; });
  return {disp, ok, score: n ? hit.filter(Boolean).length/n : 0};
}

/* ---------- AI scoring through Claude ---------- */
const samplePromise = (window.claude && typeof window.claude.use==="function") ? window.claude.use("sample").catch(()=>null) : Promise.resolve(null);
async function askAI(prompt, signal, tier){
  const s = await samplePromise;
  if(!s) throw {code:"unavailable"};
  return await s.json(prompt, {signal, modelTier:tier||"default"});
}
async function askText(prompt, onText, signal){
  const s = await samplePromise;
  if(!s) throw {code:"unavailable"};
  return await s(prompt, {signal, onText, modelTier:"default"});
}
function aiErrorText(e){
  const c = e && e.code;
  if(c==="cancelled") return "已停止 AI 评分，改为自评。";
  if(c==="not_granted") return "没有允许页面调用 Claude，已改为自评。";
  if(c==="rate_limited" || c==="queue_overflow") return "调用太频繁或已到用量上限，这次改为自评。";
  if(c==="unavailable" || c==="sampling_disabled" || c==="capability_disabled") return "这里用不了 AI 评分，已改为自评。";
  return "AI 评分没有成功，这次改为自评。";
}
const clamp5 = v => { v = Number(v); if(!isFinite(v)) return 0; return Math.max(0, Math.min(5, Math.round(v*2)/2)); };

/* ---------- motion helpers ---------- */
function toast(html){ const d = document.createElement("div"); d.className = "toast"; d.innerHTML = html; document.body.appendChild(d); setTimeout(()=>d.remove(), 2700); }
function popAt(el, text){
  const r = (el || mainBtn).getBoundingClientRect();
  const d = document.createElement("div"); d.className = "pop"; d.textContent = text;
  d.style.left = (r.left + r.width/2) + "px"; d.style.top = (r.top - 10) + "px";
  document.body.appendChild(d); setTimeout(()=>d.remove(), 1100);
}
function flash(){ document.body.classList.remove("flash"); void document.body.offsetWidth; document.body.classList.add("flash"); setTimeout(()=>document.body.classList.remove("flash"), 600); }
function shake(el){ if(!el) return; el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
function confetti(){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = $("fx"), x = c.getContext("2d"), dpr = window.devicePixelRatio || 1;
  c.width = innerWidth*dpr; c.height = innerHeight*dpr; x.setTransform(dpr,0,0,dpr,0,0);
  const cols = ["#E0393E","#2447D6","#FFC24A","#46D497","#FF8A3D","#7F98FF"];
  const ps = Array.from({length:150},()=>({x:innerWidth/2+(Math.random()-.5)*60, y:innerHeight*.32, vx:(Math.random()-.5)*13, vy:-Math.random()*14-4, s:Math.random()*7+5, r:Math.random()*6, vr:(Math.random()-.5)*.35, c:cols[Math.random()*cols.length|0]}));
  let t = 0;
  (function f(){
    x.clearRect(0,0,innerWidth,innerHeight);
    ps.forEach(p=>{ p.vy += .36; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x,p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s/2,-p.s/4,p.s,p.s/2); x.restore(); });
    if(++t < 160) requestAnimationFrame(f); else x.clearRect(0,0,innerWidth,innerHeight);
  })();
}

/* ---------- home ---------- */
function starKey(id, d){ return id+":"+(d||S.diff); }
function totalStars(){ return Object.values(S.stars).reduce((a,b)=>a+b,0); }
function renderHome(keep){
  stopAll();
  SYNC.page = "home";
  G = null; dock.hidden = true; fitDock();
  document.body.dataset.diff = S.diff;
  const L = levelInfo(S.xp), q = questDay(), quests = todayQuests();
  app.innerHTML = `
  <div class="topbar">
    <div class="brand"><i aria-hidden="true"></i>托福护照</div>
    <div class="tb-r"><span class="sync ${SYNC.state}" id="syncchip" role="status">${ic("cloud",true)}<span>${SYNC_LABEL[SYNC.state]}</span></span>
    <button class="iconbtn" data-act="sound" aria-label="${S.sound?"关闭音效":"打开音效"}">${ic(S.sound?"soundOn":"soundOff", true)}</button></div>
  </div>
  ${motivationHTML()}
  <details class="home-fold"><summary>我的学习护照与进阶挑战 · Lv ${L.l}</summary>
  <section class="pass" aria-label="我的进度">
    <div class="pass-main">
      <div><small>当前身份</small><div class="rank">${rankOf(L.l)}</div></div>
      <div class="lvnum"><span>Lv</span>${L.l}</div>
      <div class="xpbar"><i style="width:${Math.round(L.rem/L.need*100)}%"></i></div>
      <div class="xpline"><span>${L.rem} / ${L.need} XP</span><span>累计 ${S.xp} XP</span></div>
    </div>
    <div class="perf" aria-hidden="true"></div>
    <div class="pass-stats">
      <div><b><span class="flame">${ic("flame")}</span> ${liveStreak()}</b><span>连续天数</span></div>
      <div><b>${totalStars()}</b><span>星星</span></div>
      <div><b>${q.xp}</b><span>今日 XP</span></div>
    </div>
  </section>

  ${buddyHTML()}

  <section class="sect">
    <div class="sect-h"><h2>难度</h2><span>奖励 ×${DIFF[S.diff].mult}</span></div>
    <div class="diffs" role="radiogroup" aria-label="难度">
      ${Object.entries(DIFF).map(([k,d])=>`<button class="diff ${S.diff===k?"on":""}" data-act="diff" data-v="${k}" role="radio" aria-checked="${S.diff===k}"><b>${d.name}</b><em>×${d.mult}</em><small>${d.desc}</small></button>`).join("")}
    </div>
  </section>

  <section class="sect">
    <div class="sect-h"><h2>今日任务</h2><span>${quests.filter(x=>q.done[x.id]).length} / ${quests.length}</span></div>
    <div class="quests">${quests.map(x=>{ const v = Math.min(q[x.key]||0, x.goal), done = !!q.done[x.id];
      return `<div class="quest ${done?"done":""}"><span class="chk">${done?ic("check",true):""}</span><span class="qt">${x.t}</span><span class="rw">+${x.xp}</span><span class="qbar"><i style="width:${v/x.goal*100}%"></i></span></div>`; }).join("")}</div>
  </section>

  </details>
  <section class="sect">
    <div class="sect-h"><h2>题库与复习</h2><span>答错的题和不认识的词会自动收进来</span></div>
    <div class="books">
      <button class="book" data-act="book" data-v="wrong"><b>${Object.keys(S.wrong).length}</b><span>错题本</span><small>${wrongDue() ? `${wrongDue()} 道到了复习时间` : "看解析，重练到会为止"}</small></button>
      <button class="book" data-act="book" data-v="vocab"><b>${Object.values(S.vocab).filter(v=>!v.done).length}</b><span>生词本</span><small>${vocDue() ? `${vocDue()} 个词该复习了` : "按遗忘规律提醒复习"}</small></button>
    </div>
    <button class="book wide" data-act="mine"><span>我的题库</span><small>粘贴自己的材料，用游戏模式来练</small></button>
    <button class="book wide" data-act="official"><span>官方整套 · 直接做题</span><small>7 套四科已导入，含原题、答案和官方录音</small></button>
    <button class="book wide" data-act="supplement"><span>新版补充题与资源</span><small>228 个作答项 · 只练新增题 · 来源与参考答案</small></button>
    <button class="book wide" data-act="report"><span>学习报告</span><small>每天的 XP、打卡日历、各题型的强弱</small></button>
  </section>

  <details class="home-fold"><summary>按题型练习 · 全部题库</summary>
  ${SECS.map(sec=>{ const ms = MODES.filter(m=>m.sec===sec); const got = ms.reduce((a,m)=>a+(S.stars[starKey(m.id)]||0),0);
    return `<section class="sect"><div class="sect-h"><h2>${secIcon(sec)}${sec}</h2><span>${DIFF[S.diff].name} 星星 ${got} / ${ms.length*3}</span></div><div class="panel">
    ${ms.map(m=>{ const st = S.stars[starKey(m.id)]||0, b = S.best[starKey(m.id)];
      return `<button class="mode" data-act="start" data-id="${m.id}"><span class="tile" style="--tc:${SECCOL[sec]}">${m.s}</span><span class="mt"><b>${m.name}${m.weak?'<span class="tag">弱项</span>':""}${m.ai?'<span class="tag ai">AI 评分</span>':""}</b><small>${m.en}${b!=null?`，最佳 ${b}%`:""}</small></span>${starsHTML(st)}</button>`; }).join("")}
    </div></section>`; }).join("")}

  </details>
  <details class="home-fold"><summary>已获得的徽章 · ${ACH.filter(a=>S.ach[a.id]).length} 枚</summary>
  <section class="sect">
    <div class="sect-h"><h2>徽章</h2><span>${ACH.filter(a=>S.ach[a.id]).length} / ${ACH.length}</span></div>
    <div class="badges">${ACH.map(a=>`<div class="badge ${S.ach[a.id]?"on":""}"><div class="seal" style="font-family:var(--display);font-weight:800;font-size:22px">${a.g}</div><span>${a.name}</span></div>`).join("")}</div>
  </section>

  </details>
  <section class="sect">
    <div class="sect-h"><h2>设置</h2></div>
    <div class="settings">
      <div class="set"><span>音频播放<small>${S.diff==="n" ? (S.exam?"考试：只播一次":"练习：可以重听") : "High 和 Extreme 固定为只播一次"}</small></span>
        <div class="seg"><button data-act="exam" data-v="1" class="${examOn()?"on":""}" ${S.diff!=="n"?"disabled":""}>考试</button><button data-act="exam" data-v="0" class="${!examOn()?"on":""}" ${S.diff!=="n"?"disabled":""}>练习</button></div></div>
      <div class="set"><span>多设备同步<small>${SYNC.col ? "手机、电脑用同一个 Claude 账号打开这个页面，进度、错题本和生词本会自动合并" : "在 Claude 网页版或 App 里打开这个页面才能同步，现在只存在这台设备上"}</small></span><span class="sync ${SYNC.state}">${SYNC_LABEL[SYNC.state]}</span></div>
      <div class="set progress-transfer-set"><span>备份与换网址<small>导出进度文件，换手机或网址时再导入合并；录音回放仅在本轮保留。</small></span><div class="progress-transfer-actions"><button class="ghost" data-act="progressExport">导出进度</button><button class="ghost" data-act="progressImport">导入进度</button><button class="linkbtn" data-act="progressRestore">撤销上次导入</button></div></div>
      <div class="set"><span>朗读语速</span>
        <div class="seg"><button data-act="rate" data-v="0.8" class="${S.rate<0.9?"on":""}">慢</button><button data-act="rate" data-v="0.95" class="${S.rate>=0.9?"on":""}">正常</button></div></div>
    </div>
  </section>
  <p class="foot">每道题做完后，点英文单词可查释义并加入生词本，答错的题会收进错题本。官方整套使用原声录音，原创练习使用设备朗读。口语支持点击开始／停止，或按住说话、松开结束；首次使用请允许麦克风。写作与面试可对照清单自评。学习进度保存在当前浏览器，换网址或设备前可先导出；不会自动同步到 GitHub。</p>`;
  if(!keep) window.scrollTo(0,0);

}
