/* ================= game engine ================= */
let G = null;

function stopAll(keepVoiceClips){
  stopSpeech(); closeSheet(); closeOff();
  if(!G) return;
  if(!keepVoiceClips) voiceReleaseAttempt(G);
  stopTimer();
  if(G.lr) clearInterval(G.lr.timer);
  if(G.iv) clearInterval(G.iv.timer);
  capAbort(G.cap);
  if(G.aiCtl){ try{ G.aiCtl.abort(); }catch(e){} }
}

/* dock */
function setDock(state, html, label, enabled, alt){
  dock.hidden = false;
  dock.className = "dock" + (state ? " "+state : "");
  if(state && html && html.startsWith("<h3>")) html = html.replace("<h3>", `<h3><span class="dmasc">${MASCOT(moodFor(state), 46)}</span>`);
  fb.innerHTML = html || "";
  mainBtn.textContent = label; mainBtn.disabled = !enabled;
  altBtn.hidden = !alt; if(alt) altBtn.textContent = alt;
  fitDock();
}
function hideDock(){ dock.hidden = true; fitDock(); }
function fitDock(){ app.style.paddingBottom = dock.hidden ? "" : (dock.offsetHeight + 24) + "px"; }
if("ResizeObserver" in window) new ResizeObserver(fitDock).observe(dock);

/* items: every item keeps a reference back to the bank so mistakes can be saved and replayed */
const pickOne = a => a[Math.floor(Math.random()*a.length)];
const refKey = r => [r.m,r.d,r.gi,r.qi,r.si,r.li].filter(v=>v!==undefined).join(":");
function itemFromRef(r){
  if(r && r.sid) return officialItemFromRef(r);
  if(String(r.m).startsWith("my")) return myFromRef(r);
  const bank = DATA[r.m==="lrb" ? "rep" : r.m] && DATA[r.m==="lrb" ? "rep" : r.m][r.d];
  if(!bank) return null;
  if(r.m==="ctw") return bank[r.gi]!=null ? {text:bank[r.gi]} : null;
  if(r.m==="lcr"){ const it = bank[r.gi]; return it ? {g:"r"+refKey(r), k:0, total:1, doc:{title:"一句话", lines:[["W", it.s]]}, q:null, o:it.o, a:it.a, x:it.x} : null; }
  if(["rdl","rap","lcv","lan","lat"].includes(r.m)){ const doc = bank[r.gi], q = doc && doc.qs[r.qi]; return q ? {g:"r"+refKey(r), k:0, total:1, doc, q:q.q, o:q.o, a:q.a, x:q.x} : null; }
  if(r.m==="bas" || r.m==="wfm") return bank[r.gi] || null;
  if(r.m==="lrb"){ const l = bank[r.si] && bank[r.si].lines[r.li]; return l ? {a:l} : null; }
  if(r.m==="rep") return (bank[r.si] && bank[r.si].lines[r.li]) || null;
  return null;
}
function buildItems(m, review){
  const items = [], R = [];
  if(m.id==="voc"){ G.refs = []; return vocItems(); }
  if(m.id.startsWith("my") && !review) return myItems(m);
  if(m.kind==="storm" && !review){ G.storm = null; G.refs = [null]; return [{}]; }
  if(m.id==="dic"){ G.refs = []; return dicItems(); }
  if(m.id==="syn"){ G.refs = []; const ps = shuffle(SYN[S.diff]).slice(0,15); return [ps.slice(0,5), ps.slice(5,10), ps.slice(10,15)]; }
  if(review){
    Object.values(S.wrong).filter(e=>e.m===m.id).sort((a,b)=>(a.due||0)-(b.due||0)).slice(0, m.id==="ctw" ? 3 : 10).forEach(e=>{ const it = itemFromRef(e.ref); if(it){ items.push(it); R.push(e.ref); } });
    if(m.id==="rep") G.scene = {pic:"📝", place:"错题重练", who:"之前没复述完整的句子"};
    G.refs = R; return items;
  }
  const d = S.diff, bank = DATA[m.id==="lrb" ? "rep" : m.id][d];
  const range = G.suppOnly && SUPPLEMENT_RANGES[m.id] && SUPPLEMENT_RANGES[m.id][d];
  const idx = n => shuffle(bank.map((_,i)=>i).filter(i=>!range || (i>=range.from && i<range.to))).slice(0, n);
  switch(m.id){
    case "ctw": idx(m.n).forEach(gi=>{ items.push({text:bank[gi]}); R.push({m:"ctw", d, gi}); }); break;
    case "rdl": case "rap": case "lcv": case "lan": case "lat":
      idx(m.n).forEach(gi=>{ const doc = bank[gi]; const qs = doc.qs.slice(0, QCAP[m.id]||99); qs.forEach((q,qi)=>{ items.push({g:gi, k:qi, total:qs.length, doc, q:q.q, o:q.o, a:q.a, x:q.x}); R.push({m:m.id, d, gi, qi}); }); }); break;
    case "lcr": idx(m.n).forEach((gi,j)=>{ const it = bank[gi]; items.push({g:gi, k:0, total:1, doc:{title:"一句话", lines:[[j%2?"M":"W", it.s]]}, q:null, o:it.o, a:it.a, x:it.x}); R.push({m:"lcr", d, gi}); }); break;
    case "bas": case "wfm": idx(m.n).forEach(gi=>{ items.push(bank[gi]); R.push({m:m.id, d, gi}); }); break;
    case "lrb": { const pool = []; bank.forEach((sc,si)=>sc.lines.forEach((l,li)=>{ if(li>=3) pool.push({si, li, l}); })); shuffle(pool).slice(0, m.n).forEach(p=>{ items.push({a:p.l}); R.push({m:"lrb", d, si:p.si, li:p.li}); }); break; }
    case "eml": case "acd": items.push(bank[idx(1)[0]]); R.push(null); break;
    case "rep": { const si = idx(1)[0]; G.scene = bank[si]; bank[si].lines.forEach((l,li)=>{ items.push(l); R.push({m:"rep", d, si, li}); }); break; }
    case "int": G.set = bank[idx(1)[0]]; G.set.qs.forEach(q=>{ items.push(q); R.push(null); }); break;
  }
  G.refs = R;
  return items;
}
function start(id, review, only, suppOnly){
  const mm = MODES.find(x=>x.id===id);
  if(mm && (mm.kind==="storm" || mm.id==="dic") && !WORDS){ toast("正在加载词表…"); loadWords().then(w=>{ if(w) start(id, review); else toast("词表加载失败，稍后再试"); }); return; }
  if(id==="voc" && !DICT && !dictFail){ toast("正在加载词典…"); loadDict().then(()=>start(id, review)); return; }
  stopAll(); loadDict();
  const m = MODES.find(x=>x.id===id);
  G = {m, i:0, units:0, right:0, combo:0, maxCombo:0, xp:0, xpBase:0, xpBonus:0, res:[], log:[], ans:[], wrongs:[], hearts:DIFF[S.diff].hearts, crashed:false, review:!!review, onlyId:only||null};
  G.suppOnly = !!suppOnly;
  G.items = buildItems(m, review);
  if(!G.items.length){ toast(m.id==="voc" ? "生词本里至少要有 4 个带释义、还没掌握的词" : m.id.startsWith("my") && !review ? "这一类还没有材料，先去我的题库添加" : "这个题型没有错题了"); G = null; return; }
  if(!review && m.id!=="voc") S.st.played[m.id] = true;
  renderQ();
}

/* header, timer, hearts */
const comboMult = () => 1 + Math.min(G.combo, 10)*0.05;
const fmt = s => { s = Math.ceil(s); return s>=60 ? `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}` : `${s}`; };
function progHTML(){ return G.items.map((_,k)=>`<i class="${G.res[k] || (k===G.i ? "now" : "")}"></i>`).join(""); }
function heartsHTML(){ if(G && (G.official || G.motivation)) return ""; const h = DIFF[S.diff].hearts; return h ? Array.from({length:h},(_,k)=>`<svg viewBox="0 0 24 24" fill="currentColor" class="${k>=G.hearts?"lost":""}">${P.heart}</svg>`).join("") : ""; }
function chipsHTML(){
  const m = DIFF[S.diff].mult*comboMult();
  const low = G.tm && (G.tm.left<=10 || G.tm.left/G.tm.total<=0.2);
  return `${G.combo>=2 ? `<span class="combo ${G.combo>=5?"hot":""}">${ic("flame")} ${G.combo} 连击</span>` : ""}${m>1.001 ? `<span class="mult">×${(Math.round(m*100)/100)}</span>` : ""}<span class="timer ${low?"low":""}" id="timer" ${G.tm?"":"hidden"}>${ic("clock",true)}<span id="tsec">${G.tm?fmt(G.tm.left):""}</span></span>`;
}
function headHTML(){
  return `<div class="ghead"><div class="grow"><button class="x" data-act="quit" aria-label="退出本轮">${ic("x",true)}</button><div class="prog" id="prog">${progHTML()}</div><span class="hearts" id="hearts">${heartsHTML()}</span></div>
  <div class="chips" id="chips">${chipsHTML()}</div><div class="tline" id="tline" ${G.tm?"":"hidden"}><i style="width:100%"></i></div></div>${practiceSourceHTML()}`;
}
function updateHead(){ const p=$("prog"), h=$("hearts"), c=$("chips"); if(p) p.innerHTML = progHTML(); if(h) h.innerHTML = heartsHTML(); if(c) c.innerHTML = chipsHTML(); }
function startTimer(sec){
  stopTimer(); if(!sec || !G) return;
  G.tm = {total:sec, left:sec, last:Date.now(), tick:null};
  const tl = $("tline"); if(tl) tl.hidden = false;
  updateHead(); showTimer();
  G.tmI = setInterval(()=>{
    if(!G || !G.tm) return;
    const now = Date.now(); G.tm.left = Math.max(0, G.tm.left - (now-G.tm.last)/1000); G.tm.last = now;
    showTimer();
    const s = Math.ceil(G.tm.left);
    if(G.tm.left<=5 && s!==G.tm.tick && s>0){ G.tm.tick = s; SFX.tick(); }
    if(G.tm.left<=0){ stopTimer(); onTimeout(); }
  }, 200);
}
function stopTimer(){ if(G && G.tmI){ clearInterval(G.tmI); G.tmI = null; } }
function showTimer(){
  if(!G || !G.tm) return;
  const f = G.tm.left/G.tm.total, low = G.tm.left<=10 || f<=0.2;
  const t = $("timer"), ts = $("tsec"), tl = $("tline");
  if(t){ t.hidden = false; t.classList.toggle("low", low); }
  if(ts) ts.textContent = fmt(G.tm.left);
  if(tl){ tl.classList.toggle("low", low); tl.firstChild.style.width = (f*100)+"%"; }
}
const timeFrac = () => G.tm ? G.tm.left/G.tm.total : 0;
function onTimeout(){
  if(!G || G.answered) return;
  const k = G.m.kind;
  if(k==="ctw" || k==="mcq" || k==="bas" || k==="voc" || k==="dic" || k==="form") check(true);
  else if(k==="storm") stormFinish();
  else if(k==="match") matchDone();
  else if(k==="write") submitWrite(true);
}

/* scoring and rewards */
function award(o){
  const d = DIFF[S.diff];
  G.units += o.units; G.right += o.right;
  if(o.ok){ G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); } else G.combo = 0;
  const base = Math.round((o.unitXP||10) * o.right * d.mult);
  const bonus = Math.round(base * (comboMult()-1));
  const speed = (o.ok && G.tm && d.t && timeFrac()>0.5) ? Math.ceil(3*d.mult) : 0;
  const gain = base + bonus + speed;
  G.xp += gain; G.xpBase += base; G.xpBonus += bonus + speed;
  G.res[G.i] = o.ok ? "ok" : (o.fail ? "bad" : "mid");
  let lost = false;
  if(o.fail && d.hearts && !G.official && !G.motivation){ G.hearts = Math.max(0, G.hearts-1); lost = true; if(G.hearts===0) G.crashed = true; }
  if(!o.silent){
    if(o.ok){ SFX.ok(G.combo); buzz(20); flash(); }
    else if(o.fail && !G.motivation) SFX.bad(); else SFX.tap();
  }
  if(lost){ setTimeout(SFX.heart, 180); buzz([50,40,70]); }
  updateHead();
  if(lost){ const hs = $("hearts") ? $("hearts").querySelectorAll("svg") : []; if(hs[G.hearts]) hs[G.hearts].classList.add("breaking"); }
  if(gain>0) popAt(o.el, "+"+gain);
  motivationRecordAnswer({game:G,index:G.i,attemptedUnits:actualAttemptUnits()});
  return {gain, speed};
}
/* Count attempts rather than correctness; empty timeouts never count as study. */
function actualAttemptUnits(){
  const k=G.m.kind;
  if(k==="mcq" || k==="voc") return G.sel!=null ? 1 : 0;
  if(k==="bas") return G.picked && G.picked.length ? 1 : 0;
  if(k==="ctw") return [...app.querySelectorAll(".blank input")].filter(i=>i.value.trim()).length;
  if(k==="write") return $("essay") && $("essay").value.trim() ? 1 : 0;
  if(k==="int") return 0; // Each interview answer is recorded as soon as it is kept.
  if(k==="rep") return G.cap && (G.cap.hasAudio || G.cap.transcript.trim()) || G.lr && (G.lr.heard || G.lr.phase==="self") ? 1 : 0;
  if(k==="dic" || k==="form") { const input=$(k==="dic"?"din":"fin"); return input && input.value.trim() ? 1 : 0; }
  return 0;
}
function dockAfter(state, title, r, detail){
  if(G && G.official) officialCheckpoint(G.i+1);
  const last = G.i===G.items.length-1 || G.crashed;
  const gain = r.gain ? `<span class="gain">+${r.gain} XP</span>` : "";
  const extra = (r.speed ? `<br>快答加分 +${r.speed}` : "") + (G.crashed ? `<br><b>3 条命用完了，本轮结束。</b>` : "");
  setDock(state, `<h3>${title}${gain}</h3><p>${detail}${extra}</p>`, last ? "查看结果" : "继续", true);
}
function next(){
  if(G && G.official) officialCheckpoint(G.i+1);
  stopSpeech(); stopTimer(); capAbort(G.cap);
  if(G.lr) clearInterval(G.lr.timer);
  if(G.iv) clearInterval(G.iv.timer);
  G.i++;
  if(G.crashed || G.i>=G.items.length) return renderResult();
  renderQ();
}

function renderQ(retry){
  stopSpeech(); stopTimer(); capAbort(G.cap); G.cap=null;
  G.tm = null; G.answered = false; G.sel = null; G.picked = [];
  const k = G.m.kind;
  if(k==="ctw") renderCTW();
  else if(k==="mcq") renderMCQ();
  else if(k==="bas") renderBAS();
  else if(k==="rep") renderRep(retry);
  else if(k==="int") renderInt();
  else if(k==="write") renderWrite();
  else if(k==="voc") renderVoc();
  else if(k==="storm") renderStorm();
  else if(k==="dic") renderDic();
  else if(k==="match") renderMatch();
  else if(k==="form") renderForm();
  window.scrollTo(0,0);
}
function check(timeout){
  const k = G.m.kind;
  stopTimer();
  if(k==="ctw") checkCTW(timeout);
  else if(k==="mcq") checkMCQ(timeout);
  else if(k==="bas") checkBAS(timeout);
  else if(k==="voc") checkVoc(timeout);
  else if(k==="dic") checkDic(timeout);
  else if(k==="form") checkForm(timeout);
}

/* ---------- Complete the Words ---------- */
function ctwHTML(text){
  if(/\{[^|{}]*\|[^{}]*\}/.test(text)) return ctwExplicitHTML(text);
  const toks = text.split(" "), firstEnd = toks.findIndex(t=>/[.!?]$/.test(t));
  let blanks = 0, flip = false; const out = [];
  toks.forEach((tok,idx)=>{
    if(idx<=firstEnd || blanks>=10){ out.push(tok); return; }
    const m = tok.match(/^([A-Za-z]{2,})([.,;:!?]?)$/);
    if(flip && m){
      const w = m[1], keep = Math.max(1, Math.floor(w.length/(S.diff==="x" ? 3 : 2))), a = w.slice(0,keep), b = w.slice(keep);
      out.push(`<span class="blank" data-ans="${b}" data-full="${w}">${a}<span class="slots">${[...b].map(()=>'<span class="slot"></span>').join("")}<input maxlength="${b.length}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="${a}… 缺 ${b.length} 个字母"></span></span>${m[2]}`);
      blanks++;
    } else out.push(tok);
    flip = !flip;
  });
  return out.join(" ");
}
function renderCTW(){
  app.innerHTML = headHTML() + `<p class="kicker">补全单词${G.review?"，错题重练":""}，第 ${G.i+1} / ${G.items.length} 段${/\{[^|{}]*\|[^{}]*\}/.test(G.items[G.i].text)?"，固定缺词训练":(S.diff==="x"?"，Extreme 只给三分之一字母":"")}</p><h2 class="q-title">补全段落中缺失的字母</h2><div class="card passage lk" id="qcard">${ctwHTML(G.items[G.i].text)}</div>`;
  setDock("", "", "检查", false, S.diff==="x" ? "提示（还剩 3 次）" : `提示 −${hintCost()} XP`);
  G.hints = 0;
  startTimer(itemTime("ctw"));
}
const ctwReady = () => [...app.querySelectorAll(".blank input")].every(i=>i.value.length===+i.maxLength);
function checkCTW(timeout){
  const groups = [...app.querySelectorAll(".blank")];
  let right = 0; const rows = [];
  groups.forEach(g=>{
    const ans = g.dataset.ans.toLowerCase(), full = g.dataset.full, inp = g.querySelector("input");
    inp.readOnly = true; inp.blur();
    const v = inp.value.toLowerCase(); let ok = true;
    g.querySelectorAll(".slot").forEach((s,j)=>{ const good = v[j]===ans[j]; if(!good) ok = false; s.classList.add(good?"ok":"bad"); });
    if(ok) right++; else g.querySelector(".slots").insertAdjacentHTML("afterend", `<span class="fix">${g.dataset.ans}</span>`);
    rows.push({w:full, ok, typed: inp.value ? full.slice(0, full.length-ans.length) + inp.value : "（空）"});
  });
  G.answered = true;
  const text = ctwPlain(G.items[G.i].text), ref = G.refs[G.i], bad = rows.filter(r=>!r.ok);
  bad.forEach(r=>addVocab(r.w, sentenceOf(text, r.w), "补全单词"));
  const units = groups.length, ratio = right/units;
  const r = award({units, right, ok:ratio>=0.9, fail:ratio<0.7, unitXP:3});
  if(ratio<0.7) shake($("qcard"));
  if(bad.length){
    const w = {sum:firstSentence(text), right:bad.map(x=>x.w).join(", "), yours:bad.map(x=>x.typed).join(", ")};
    addWrong(ref, w); G.wrongs.push(Object.assign({title:"补全单词", x:"错词已加入生词本，点词可看释义。"}, w));
  } else fixWrong(ref);
  const zh = ref ? (DATA.ctwZh[ref.d]||[])[ref.gi] : "";
  $("qcard").insertAdjacentHTML("afterend", `<div class="card" id="ana"><h4 class="ana-h">本段 ${units} 个词${bad.length ? `，错的 ${bad.length} 个已加入生词本` : ""}</h4>
    <div class="glist">${rows.map(x=>`<button class="gw ${x.ok?"":"bad"}" data-act="lk" data-w="${x.w}" data-ctx="${esc(sentenceOf(text, x.w))}" data-src="补全单词"><b>${x.w}</b><span>${GLOSS[x.w.toLowerCase()] || glossShort(x.w.toLowerCase()) || "点开查看释义"}</span>${x.ok ? "" : `<em>你填的：${esc(x.typed)}</em>`}</button>`).join("")}</div>
    ${zh ? `<details class="up"><summary>看全文翻译</summary><div>${zh}</div></details>` : ""}
    <p class="hint" style="margin:10px 0 0">段落里任何英文单词都可以点开查释义。</p></div>`);
  const title = ratio===1 ? "全部补对" : timeout && right===0 ? "时间到" : `补对 ${right} / ${units}`;
  const detail = ratio===1 ? "10 个空全对。往下看每个词的意思，巩固一下。" : `错词在下方用红色标出，带中文释义和你填的内容。${EXPLAIN_BTN}`;
  dockAfter(ratio>=0.9?"ok":ratio>=0.7?"mid":"bad", title, r, detail);
}

/* ---------- multiple choice: reading and listening ---------- */
const SPK = {W:"女", M:"男", N:"广播", P:"教授"};
function renderMCQ(){
  const it = G.items[G.i], m = G.m;
  G.order = G.refs[G.i] && G.refs[G.i].sid ? it.o.map((t,k)=>({t,k})) : shuffle(it.o.map((t,k)=>({t,k})));
  let top = "", hide = false;
  if(!m.audio){
    const long = m.id==="rap" || (m.id==="myread" && wordCount(it.doc.t)>150);
    top = `<p class="kicker">${m.name}，本篇第 ${it.k+1} / ${it.total} 题</p><div class="card passage lk ${long?"long":""}"><div class="head">${it.doc.h}</div>${long ? paras(it.doc.t) : it.doc.t.replace(/\n/g,"<br>")}</div>`;
  } else {
    const first = it.k===0;
    hide = first && canPlayPrompt();
    const sub = first ? (examOn() ? "只能播放一次，点按钮开始" : "点按钮开始播放") : (examOn() ? "音频已播放，直接作答" : "可以再听一遍");
    top = `<p class="kicker">${m.name}，第 ${G.i+1} / ${G.items.length} 题</p>
      <div class="card" id="audcard"><div class="audio"><button class="playbtn" id="playBtn" data-act="play" aria-label="播放" ${(!first && examOn()) || !canPlayPrompt() ? "disabled" : ""}>${ic(first?"play":"replay", !first)}</button>
      <div class="who"><b>${esc(it.doc.title)}</b><span id="aud-sub">${canPlayPrompt() ? sub : "这台设备不支持朗读，请看原文"}</span><div class="wave" id="wave">${"<i></i>".repeat(20)}</div></div></div></div>
      ${!canPlayPrompt() ? scriptHTML(it.doc) : ""}`;
  }
  app.innerHTML = headHTML() + top + `<div id="qa" ${hide?"hidden":""}><p class="question">${it.q || "选出最恰当的回应"}</p><div class="opts lk" id="opts">${G.order.map((o,k)=>`<button class="opt" data-act="opt" data-k="${k}"><span class="k">${"ABCD"[k]}</span><span>${o.t}</span></button>`).join("")}</div></div>`;
  setDock("", hide ? `<p>先听音频，题目会在播放结束后出现。</p>` : "", "检查", false);
  if(!hide) startTimer(itemTime(m.id));
}
function scriptHTML(doc){ return `<div class="script lk" id="script">${doc.lines.map(([sp,t])=>`<p><b>${SPK[sp]||""}</b>${t}</p>`).join("")}</div>`; }
function playMCQ(){
  const it = G.items[G.i], pb = $("playBtn");
  if(examOn() && !G.answered && (it.k>0 || G.playedG===it.g)) return;
  G.playedG = it.g;
  pb.disabled = true; $("wave").classList.add("on"); $("aud-sub").textContent = "正在播放…";
  speakSeq(it.doc.lines, ()=>{
    if(!G || G.items[G.i]!==it) return;
    $("wave").classList.remove("on");
    const qa = $("qa"), wasHidden = qa.hidden; qa.hidden = false;
    pb.innerHTML = ic("replay", true);
    pb.disabled = examOn() && !G.answered;
    $("aud-sub").textContent = pb.disabled ? "音频已播放" : "可以再听一遍";
    if(wasHidden && !G.answered){ setDock("", "", "检查", G.sel!=null); startTimer(itemTime(G.m.id)); }
  });
}
function checkMCQ(timeout){
  const it = G.items[G.i], ref = G.refs[G.i], correct = G.order.findIndex(o=>o.k===it.a);
  const btns = [...document.querySelectorAll(".opt")];
  btns.forEach((b,k)=>{ b.classList.add("done"); if(k===correct) b.classList.add("ok"); else if(k===G.sel) b.classList.add("bad"); });
  G.answered = true;
  const ok = G.sel===correct;
  const r = award({units:1, right:ok?1:0, ok, fail:!ok, el:btns[correct]});
  if(!ok) shake($("opts"));
  const rightTxt = G.order[correct].t, yours = G.sel!=null ? G.order[G.sel].t : "没有作答";
  let detail = "";
  if(!ok){
    const w = {sum: it.q || ("听到：" + it.doc.lines[0][1]), right:rightTxt, yours};
    addWrong(ref, w); G.wrongs.push(Object.assign({title:G.m.name, x:it.x}, w));
    detail = `你选的：<span class="en lk">${esc(yours)}</span><br>正确答案：<span class="en lk">${esc(rightTxt)}</span><br>`;
  } else fixWrong(ref);
  detail += it.x + (ok ? "" : EXPLAIN_BTN);
  if(G.m.audio){
    const pb = $("playBtn"); if(pb && canPlayPrompt()){ pb.disabled = false; $("aud-sub").textContent = "可以再听一遍"; }
    if(!$("script")) detail += `<br><button class="linkbtn" data-act="script">看听力原文</button>`;
  }
  const title = ok ? (G.combo>=3 ? `答对了，${G.combo} 连击` : "答对了") : (timeout && G.sel==null ? "时间到" : "没答对，已收进错题本");
  dockAfter(ok?"ok":"bad", title, r, detail);
}

/* ---------- Build a Sentence and repeat warm-up ---------- */
function renderBAS(){
  const it = G.items[G.i], lrb = G.m.id==="lrb";
  G.chunkMode = false;
  if(it.chunks && it.tmpl) return renderBASChunks(it);
  const sentence = it.a, words = sentence.slice(0,-1).split(" ");
  G.target = words.join(" "); G.end = sentence.slice(-1); G.full = sentence; G.need = words.length;
  const all = words.map((w,k)=>({w,k})); if(it.d) all.push({w:it.d, k:-1});
  G.chips = shuffle(all);
  G.chipShow = G.chips.map(c=>(c.k===0 && !/^I($|’)/.test(c.w)) ? c.w.charAt(0).toLowerCase()+c.w.slice(1) : c.w);
  const extra = it.d ? `<p class="hint">有一个词是多余的，用不上。</p>` : "";
  if(!lrb){
    app.innerHTML = headHTML() + `<p class="kicker">连词成句，第 ${G.i+1} / ${G.items.length} 题</p><h2 class="q-title">把词块排成 B 的回答</h2>
      <div class="bubble lk"><span class="who">A</span>${it.p}</div><div class="bubble" id="qcard"><span class="who">B</span><div class="zone" id="zone"></div></div>${extra}<div class="bank" id="bank"></div>`;
    startTimer(itemTime("bas"));
  } else {
    app.innerHTML = headHTML() + `<p class="kicker">复述热身，第 ${G.i+1} / ${G.items.length} 句</p><h2 class="q-title">听一句话，按原来的顺序拼回来</h2>
      <div class="card"><div class="audio"><button class="playbtn" id="playBtn" data-act="play" aria-label="播放" ${canPlayPrompt()?"":"disabled"}>${ic("play")}</button><div class="who"><b>校园导览中的一句话</b><span id="aud-sub">${canPlayPrompt() ? (examOn()?"只播一次":"可以重听") : esc(sentence)}</span><div class="wave" id="wave">${"<i></i>".repeat(20)}</div></div></div></div>
      <div class="zone" id="zone"></div><div class="bank" id="bank"></div>`;
    G.lrbPlayed = false;
    if(!canPlayPrompt()) startTimer(itemTime("lrb"));
  }
  drawChips();
  setDock("", "", "检查", false);
}
function playLRB(){
  const pb = $("playBtn");
  if(examOn() && !G.answered && G.lrbPlayed) return;
  const firstTime = !G.lrbPlayed; G.lrbPlayed = true;
  pb.disabled = true; $("wave").classList.add("on");
  const it = G.items[G.i];
  speakSeq([["W", G.full]], ()=>{
    if(!G || G.items[G.i]!==it) return;
    $("wave").classList.remove("on");
    pb.innerHTML = ic("replay", true);
    pb.disabled = examOn() && !G.answered;
    $("aud-sub").textContent = pb.disabled ? "已播放" : "可以再听一遍";
    if(firstTime && !G.answered) startTimer(itemTime("lrb"));
  });
}
function drawChips(){
  if(G.chunkMode) return drawChunks();
  const zone = $("zone"), bank = $("bank"), used = new Set(G.picked);
  zone.innerHTML = G.picked.map(idx=>`<button class="chip" data-act="unpick" data-i="${idx}" ${G.answered?"disabled":""}>${G.chipShow[idx]}</button>`).join("") + (G.picked.length===G.need ? `<span class="end">${G.end}</span>` : "");
  bank.innerHTML = G.chips.map((c,idx)=>`<button class="chip ${used.has(idx)?"used":""} ${G.answered && c.k===-1 ? "extra" : ""}" data-act="pick" data-i="${idx}" ${used.has(idx)||G.answered?"disabled":""}>${G.chipShow[idx]}</button>`).join("");
  if(!G.answered) mainBtn.disabled = G.picked.length!==G.need;
}
function checkBAS(timeout){
  const got = G.chunkMode ? chunkSentence().replace(/[?.!]$/,"") : G.picked.map(i=>G.chips[i].w).join(" ");
  const ok = G.chunkMode ? normSent(got)===normSent(G.full) : got===G.target;
  G.answered = true;
  drawChips();
  $("zone").classList.add(ok?"ok":"bad");
  const r = award({units:1, right:ok?1:0, ok, fail:!ok});
  if(!ok) shake($("zone"));
  const pb = $("playBtn"); if(pb && canPlayPrompt()) pb.disabled = false;
  const ref = G.refs[G.i];
  if(!ok){ const w = {sum: G.m.id==="lrb" ? G.full : G.items[G.i].p, right:G.full, yours:got + G.end}; addWrong(ref, w); G.wrongs.push(Object.assign({title:G.m.name, x:""}, w)); } else fixWrong(ref);
  const detail = (ok ? "" : `你的顺序：<span class="en">${esc(got)}${G.end}</span><br>正确顺序：<br>`) + `<span class="en lk">${G.full}</span>` + (G.items[G.i].x ? `<br>${esc(G.items[G.i].x)}` : "") + (G.m.id==="lrb" ? "<br>拼完后把整句大声说一遍。" : "") + (ok ? "" : EXPLAIN_BTN);
  dockAfter(ok?"ok":"bad", ok ? (G.combo>=3 ? `答对了，${G.combo} 连击` : "答对了") : (timeout ? "时间到" : "顺序不对"), r, detail);
}

/* ---------- Listen and Repeat ---------- */
const WAVE = `<div class="wave" id="wave">${"<i></i>".repeat(20)}</div>`;
function repLimit(s){ const n = s.split(" ").length, base = Math.min(12, Math.max(8, 8 + (n-6)*0.25)); return Math.round(base*({n:1.4, h:1, x:0.9}[S.diff])); }
function renderRep(retry){
  if(!retry) G.lrFirst = null;
  G.lr = {phase:"ready", played:false}; G.cap = null;
  const sc = G.scene;
  app.innerHTML = headHTML() + `<p class="kicker">听后复述，第 ${G.i+1} / ${G.items.length} 句${retry?"，加练":""}</p>
    <div class="card"><div class="scene"><span class="pic" aria-hidden="true">${sc.pic}</span><span><b>${sc.place}</b><span>${sc.who}</span></span></div></div>
    <h2 class="q-title">听这句话，然后一字不差地说出来</h2>
    <div class="card"><div class="audio"><button class="playbtn" id="playBtn" data-act="play" aria-label="播放" ${canPlayPrompt()?"":"disabled"}>${ic("play")}</button><div class="who"><b>第 ${G.i+1} 句，共 ${G.items.length} 句</b><span id="aud-sub">${canPlayPrompt() ? (examOn()?"只播一次":"可以重听") : "这台设备不支持朗读"}</span>${WAVE}</div></div></div>
    <div id="stage"></div>`;
  hideDock(); drawStage();
  if(!canPlayPrompt()){ G.lr.phase = "ready2"; drawStage(); }
}
function drawStage(){
  const L=G.lr,el=$("stage");if(!el)return;
  const s=G.items[G.i],C=G.cap;
  if(L.phase==="ready")el.innerHTML=`<p class="hint">先播放原句，听完后点击录音或按住说话。</p>`;
  else if(L.phase==="playing")el.innerHTML=`<p class="hint">认真听，抓住每一个词，包括冠词和词尾。</p>`;
  else if(L.phase==="ready2")el.innerHTML=`${!canPlayPrompt()?`<div class="card diffline">${esc(s)}</div>`:""}${L.recordError?`<p class="hint" role="status">${esc(L.recordError)}</p>`:""}`;
  else if(L.phase==="speaking")el.innerHTML=`<div class="card"><div class="rec"><span class="dot ${C.status==='recording'?"live":""}"></span><span>${speechCaptureLabel(C)}</span><b id="secs">${Math.ceil(L.left)}</b></div><div class="cd"><i id="cdbar" style="width:${L.left/L.limit*100}%"></i></div>${capHTML(C)}</div>`;
  else if(L.phase==="stopping")el.innerHTML=`<div class="ai-load"><span class="spin"></span>正在保存录音…</div>`;
  else if(L.phase==="review")el.innerHTML=`<div class="card">${capReplayHTML(C)}<div class="diffline lk">${L.res.disp.map((w,k)=>`<span class="${L.res.ok[k]?"hit":"miss"}">${esc(w)}</span>`).join(" ")}</div><p class="heard">${C.mode==='text'?"文字回答":"识别到"}：${L.heard?"“"+esc(L.heard)+"”":"没有转写文字"}</p><button class="linkbtn" data-act="toSelf">改为自己核对</button></div>`;
  else if(L.phase==="self")el.innerHTML=`<div class="card">${capReplayHTML(C)}<p class="hint">${L.audioOnly?"本次已录下声音，浏览器未提供完整转写。请回听后核对：":""}点一下漏说或说错的词，再点一下取消。</p><div class="diffline self">${s.split(" ").map((w,k)=>`<button data-act="mark" data-k="${k}" class="${L.marks[k]?"miss":""}">${esc(w)}</button>`).join(" ")}</div></div>`;
  voiceControlsUpdate();
}
function playRep(){
  const L = G.lr, pb = $("playBtn"), s = G.items[G.i];
  if(L.phase==="review" || L.phase==="self"){ speakSeq([["W", s]]); return; }
  if(L.phase!=="ready" && L.phase!=="ready2") return;
  if(examOn() && L.played) return;
  L.played = true; L.phase = "playing";
  pb.disabled = true; $("wave").classList.add("on"); $("aud-sub").textContent = "正在播放…";
  drawStage();
  speakSeq([["W", s]], ()=>{
    if(!G || G.lr!==L || L.phase!=="playing") return;
    $("wave").classList.remove("on");
    if(examOn()){ $("aud-sub").textContent = "已播放"; setTimeout(()=>{ if(G && G.lr===L && L.phase==="playing") lrBegin(false); }, 250); }
    else { L.phase = "ready2"; pb.disabled = false; pb.innerHTML = ic("replay", true); $("aud-sub").textContent = "可以再听一遍"; drawStage(); }
  });
}
function lrBegin(gesture,textMode){
  stopOfficialAudio();const L=G.lr;clearInterval(L.timer);capAbort(G.cap);
  L.phase="speaking";L.recordError="";L.captureStarted=false;G.answered=false;
  G.cap=capNew();if(textMode)G.cap.mode='text';
  L.limit=repLimit(G.items[G.i])+(textMode?6:0);L.left=L.limit;
  const pb=$("playBtn");if(pb)pb.disabled=true;
  drawStage();setDock("","",textMode?"提交回答":"结束录音",true);
  capStart(G.cap,gesture,speechCaptureUpdate);
  let lastTick=null;
  L.timer=setInterval(()=>{
    if(!G||G.lr!==L){clearInterval(L.timer);return;}
    if(G.cap.status!=='recording'&&G.cap.mode!=='text')return;
    L.left=Math.max(0,L.left-0.1);const sec=Math.ceil(L.left),ts=$("secs"),bar=$("cdbar");
    if(ts)ts.textContent=sec;if(bar)bar.style.width=(L.left/L.limit*100)+"%";
    if(L.left<=3&&sec!==lastTick&&sec>0){lastTick=sec;SFX.tick();}
    if(L.left<=0)lrStop();
  },100);
}
function lrStop(){
  const L = G.lr; if(L.phase!=="speaking") return;
  voiceResetHold();clearInterval(L.timer); L.phase = "stopping";
  capStop(G.cap, lrEvaluate);
  if(G && G.lr===L && L.phase==="stopping"){ drawStage(); mainBtn.disabled = true; }
}
function lrEvaluate(){
  if(!G || !G.lr || G.lr.phase!=="stopping") return;
  const L = G.lr, C = G.cap;
  if(!C.hasAudio&&!C.transcript.trim()){
    L.phase='ready2';L.recordError=C.error?C.error.message:'本次尚未录到声音，请重新点击或按住录音。';G.answered=false;hideDock();drawStage();return;
  }
  if((C.mode==='audio'||!C.transcript.trim())&&C.hasAudio){L.audioOnly=true;return lrSelf();}
  L.heard = C.transcript;
  L.res = diffScore(G.items[G.i], L.heard);
  L.band = repBand(G.items[G.i], L.res.disp.filter((_,k)=>!L.res.ok[k]));
  L.pending = L.band/5; L.phase = "review";
  lrAfter();
}
function lrSelf(){
  const L = G.lr;
  clearInterval(L.timer);
  if(!G.cap) G.cap = capNew();
  L.phase = "self"; L.selfTouched=false; L.marks = G.items[G.i].split(" ").map(()=>false); L.pending = 1;
  lrAfter(true);
}
function lrAfter(quiet){
  const L = G.lr;
  G.answered = true;
  drawStage();
  const pb = $("playBtn");
  if(pb && canPlayPrompt()){ pb.disabled = false; pb.innerHTML = ic("replay", true); $("aud-sub").textContent = "听原句"; }
  if(!quiet && G.lrFirst==null){ if(L.band>=5) SFX.ok(G.combo+1); else if(L.band>=3) SFX.tap(); else SFX.bad(); }
  lrDock();
}
function lrDock(){
  const L = G.lr;
  if(L.phase==="self"){ L.band = repBand(G.items[G.i], G.items[G.i].split(" ").filter((_,k)=>L.marks[k])); L.pending = L.band/5; }
  const pct = L.band>=5 ? 100 : L.band*20;
  const state = L.band>=5 ? "ok" : L.band>=3 ? "mid" : "bad";
  const title = L.phase==="self" ? (L.selfTouched ? `自评 ${L.band} / 5 分` : "请回听并核对原句") : `${L.band} / 5 分，${BAND_TXT[L.band]}`;
  let tip = pct>=95 ? "这句很稳。下一句会更长，继续先听完整句、再一口气说出来。"
    : "红色是漏掉或说错的词。长句先抓骨架（谁、做什么），再挂上时间、地点、条件；冠词、介词和词尾 -s、-ed 都算分。";
  if(L.phase==="self") tip = "按你标出的词计分。" + (pct<95 ? " 先抓句子骨架，再补修饰成分。" : "");
  if(pct<95) tip += " 点上面的单词可以查释义。" + EXPLAIN_BTN;
  if(G.lrFirst!=null) tip += " 这是加练，本句计分以第一次为准。";
  if(!G.official && DIFF[S.diff].hearts && L.band<=2 && G.lrFirst==null) tip += " 2 分及以下会扣一条命。";
  tip = "按官方 0 到 5 分档计分。" + tip;
  const last = G.i===G.items.length-1;
  setDock(state, `<h3>${title}</h3><p>${tip}</p>`, L.phase==="self" ? (last ? "确认自评，查看结果" : "确认自评，下一句") : (last ? "查看结果" : "下一句"), true, "再练一次");
}
function lrCommit(){
  const s = G.lrFirst!=null ? G.lrFirst : G.lr.pending, L = G.lr, sent = G.items[G.i], ref = G.refs[G.i];
  G.log.push({t:sent, s});
  if(s<0.99){
    const missed = L.phase==="self" ? sent.split(" ").filter((_,k)=>L.marks[k]) : (L.res ? L.res.disp.filter((_,k)=>!L.res.ok[k]) : []);
    const w = {sum:sent, right:sent, yours:`完整度 ${Math.round(s*100)}%${missed.length ? "，漏说或说错：" + missed.join(" ") : ""}`};
    addWrong(ref, w); G.wrongs.push(Object.assign({title:"听后复述", x:""}, w));
  } else fixWrong(ref);
  award({units:1, right:s, ok:s>=0.99, fail:s<=0.4, unitXP:12, silent:true});
  next();
}

/* ---------- Take an Interview ---------- */
function intLimit(){ return {n:60, h:45, x:45}[S.diff]; }
function renderInt(){
  G.iv = {phase:"ready", played:false}; G.cap = null;
  app.innerHTML = headHTML() + `<p class="kicker">模拟面试，第 ${G.i+1} / ${G.items.length} 题</p>
    <div class="card"><div class="scene"><span class="pic" aria-hidden="true">🎙️</span><span><b>面试主题：${G.set.topic}</b><span>4 个问题，一题比一题开放，每题约 ${intLimit()} 秒作答</span></span></div></div>
    <div class="card"><div class="audio"><button class="playbtn" id="playBtn" data-act="play" aria-label="播放问题" ${canPlayPrompt()?"":"disabled"}>${ic("play")}</button><div class="who"><b>面试官提问</b><span id="aud-sub">${canPlayPrompt() ? (examOn()?"只播一次，听完马上回答":"可以重听") : "这台设备不支持朗读，请看题目"}</span>${WAVE}</div></div><div id="qtext"></div></div>
    <div id="stage"></div>`;
  hideDock();
  if(!canPlayPrompt()){ $("qtext").innerHTML = `<p class="prof lk" data-lkfree style="margin:12px 0 0">${G.items[G.i]}</p>`; G.iv.phase = "ready2"; }
  drawIv();
}
function drawIv(){
  const V=G.iv,el=$("stage");if(!el)return;const C=G.cap;
  if(V.phase==="ready")el.innerHTML=`<p class="hint">先听面试官提问，听完后点击录音或按住说话。</p>`;
  else if(V.phase==="playing")el.innerHTML=`<p class="hint">听清问题，想好第一句怎么说。</p>`;
  else if(V.phase==="ready2")el.innerHTML=V.recordError?`<p class="hint" role="status">${esc(V.recordError)}</p>`:'';
  else if(V.phase==="speaking")el.innerHTML=`<div class="card"><div class="rec"><span class="dot ${C.status==='recording'?"live":""}"></span><span>${speechCaptureLabel(C)}</span><b id="secs">${Math.ceil(V.left)}</b></div><div class="cd"><i id="cdbar" style="width:${V.left/V.limit*100}%"></i></div>${capHTML(C)}</div>`;
  else if(V.phase==="stopping")el.innerHTML=`<div class="ai-load"><span class="spin"></span>正在保存本次回答…</div>`;
  else if(V.phase==="review")el.innerHTML=`<div class="card">${capReplayHTML(C)}${V.text?`<p class="hint">回答文字可直接修改：</p><textarea class="dict" id="ansEdit" rows="5">${esc(V.text)}</textarea>`:`<p class="hint">录音已记录，可以回听后继续。浏览器未提供自动转写，本轮将使用任务自评。</p><details class="up"><summary>补充文字（可选）</summary><textarea class="dict" id="ansEdit" rows="4" placeholder="可选：补充回答文字"></textarea></details>`}</div>`;
  voiceControlsUpdate();
}
function playInt(){
  const V = G.iv, pb = $("playBtn"), q = G.items[G.i];
  if(V.phase==="review"){ speakSeq([["M", q]]); return; }
  if(V.phase!=="ready" && V.phase!=="ready2") return;
  if(examOn() && V.played) return;
  V.played = true; V.phase = "playing";
  pb.disabled = true; $("wave").classList.add("on"); $("aud-sub").textContent = "面试官正在提问…";
  drawIv();
  speakSeq([["M", q]], ()=>{
    if(!G || G.iv!==V || V.phase!=="playing") return;
    $("wave").classList.remove("on");
    if(S.diff==="n") $("qtext").innerHTML = `<p class="prof lk" data-lkfree style="margin:12px 0 0">${q}</p>`;
    if(examOn()){ $("aud-sub").textContent = "已播放"; setTimeout(()=>{ if(G && G.iv===V && V.phase==="playing") ivBegin(false); }, 250); }
    else { V.phase = "ready2"; pb.disabled = false; pb.innerHTML = ic("replay", true); $("aud-sub").textContent = "可以再听一遍"; drawIv(); }
  });
}
function ivBegin(gesture,textMode){
  stopOfficialAudio();const V=G.iv;clearInterval(V.timer);capAbort(G.cap);
  V.phase='speaking';V.recordError='';V.captureStarted=false;G.answered=false;
  G.cap=capNew();if(textMode)G.cap.mode='text';
  V.limit=intLimit()+(textMode?10:0);V.left=V.limit;
  const pb=$("playBtn");if(pb)pb.disabled=true;
  drawIv();setDock('','',textMode?'提交回答':'结束录音',true);
  capStart(G.cap,gesture,speechCaptureUpdate);
  let lastTick=null;
  V.timer=setInterval(()=>{
    if(!G||G.iv!==V){clearInterval(V.timer);return;}
    if(G.cap.status!=='recording'&&G.cap.mode!=='text')return;
    V.left=Math.max(0,V.left-0.1);const sec=Math.ceil(V.left),ts=$("secs"),bar=$("cdbar");
    if(ts)ts.textContent=sec;if(bar)bar.style.width=(V.left/V.limit*100)+'%';
    if(V.left<=5&&sec!==lastTick&&sec>0){lastTick=sec;SFX.tick();}
    if(V.left<=0)ivStop();
  },100);
}
function ivStop(){
  const V = G.iv; if(V.phase!=="speaking") return;
  voiceResetHold();clearInterval(V.timer); V.phase = "stopping";
  capStop(G.cap, ivReview);
  if(G && G.iv===V && V.phase==="stopping"){ drawIv(); mainBtn.disabled = true; }
}
function ivReview(){
  if(!G || !G.iv || G.iv.phase!=="stopping") return;
  const V = G.iv;
  if(!G.cap.hasAudio&&!G.cap.transcript.trim()){
    V.phase='ready2';V.recordError=G.cap.error?G.cap.error.message:'本次尚未录到声音，请重新开始录音。';hideDock();drawIv();return;
  }
  V.text = G.cap.transcript; V.phase = "review";
  drawIv();
  const pb = $("playBtn"); if(pb && canPlayPrompt()){ pb.disabled = false; pb.innerHTML = ic("replay", true); $("aud-sub").textContent = "再听一遍问题"; }
  if(!$("qtext").innerHTML) $("qtext").innerHTML = `<p class="prof lk" data-lkfree style="margin:12px 0 0">${G.items[G.i]}</p>`;
  SFX.tap();
  const last = G.i===G.items.length-1;
  setDock("", `<p>${wordCount(V.text)>=40 ? "回答已记录。" : "这题说得偏少，正式考试里尽量把时间用满。"}</p>`, last ? "提交评分" : "下一题", true, "重答");
}
function ivNext(){
  const ta = $("ansEdit");
  voiceKeepAnswer(G.cap);
  G.ans[G.i] = {q:G.items[G.i], a:(ta ? ta.value : G.iv.text).trim(),recorded:!!(G.cap&&G.cap.hasAudio),needsSelf:!!(G.cap&&G.cap.mode==='audio')};
  motivationRecordAnswer({game:G,index:G.i,attemptedUnits:G.ans[G.i].recorded || G.ans[G.i].a ? 1 : 0});
  if(G.official) officialCheckpoint(G.i+1);
  G.res[G.i] = "mid";
  if(G.i===G.items.length-1) return scoreInterview();
  G.i++; renderQ();
}
function intPrompt(){
  return `You are a fair rater for the TOEFL iBT Speaking task "Take an Interview" (2026 format). The candidate answered four interview questions on the topic below. Answers were captured with speech-to-text, so ignore spelling and punctuation and do not judge pronunciation; judge relevance, development with reasons or examples, coherence, and language use (grammar range and accuracy, vocabulary). Each answer was given about ${intLimit()} seconds; a well-developed answer is usually 70–110 words.

Game difficulty chosen by the learner: ${DIFF[S.diff].name}. Apply the official standard regardless.

${G.ans.map((x,k)=>`Q${k+1}: ${x.q}\nA${k+1}: "${x.a || "(no answer)"}"`).join("\n\n")}

Reply with ONLY a JSON object of this shape:
{"score": 3.5, "summary_zh": "用中文写一到两句总评", "items": [{"score": 3, "comment_zh": "这一题的中文点评，一两句", "better": "one stronger English sentence the candidate could have opened this answer with"}], "tips_zh": ["中文改进建议，最多 3 条"]}
"score" is the overall 0–5 score in steps of 0.5; "items" must have exactly four entries in order.
Level guide (paraphrased): 5 fully addresses the question with good elaboration and clear, natural language; 4 addresses the question with adequate elaboration and mostly clear language, minor lapses; 3 partly addresses it, limited elaboration or noticeable language problems; 2 minimal relevant content, frequent problems; 1 very little relevant or comprehensible content; 0 no answer or unrelated.`;
}
async function scoreInterview(){
  stopAll(true);
  G.res = G.items.map(()=>"mid");
  app.innerHTML = headHTML() + `<p class="kicker">模拟面试，${G.set.topic}</p><h2 class="q-title">面试结束，正在评分</h2><div id="ai"></div>`;
  if(G.ans.some(a=>a.recorded&&(a.needsSelf||!a.a.trim())))return selfCheck("int","本轮包含录音回答，浏览器未提供完整转写。请回听录音并按任务要点自评。");
  runAI(intPrompt(), "int");
}

/* ---------- writing ---------- */
const SELF = {
  eml:["三个要点都写到了","语气和收信人身份相符","有称呼和结尾署名","句子通顺，语法错误很少","有具体细节，不是空话"],
  acd:["清楚表明了自己的立场","至少给出一个具体理由或例子","回应或延伸了其他同学的观点","100 词以上，结构清楚","语法错误很少，用词多样"],
  int:["每题都直接回答了问题","给出了理由或例子","前后连贯，用了衔接词","每题都说满了大部分时间","表达比较流畅，很少卡住"]
};
function renderWrite(){
  const it = G.items[0], m = G.m;
  let prompt;
  if(m.id==="eml"){
    prompt = `<div class="card task lk" data-lkfree><p class="kicker" style="margin-top:0">写一封邮件，官方建议 7 分钟</p><p class="prof" style="margin:0">${it.sit}</p><p style="margin:10px 0 0;font-weight:600">In your email, do the following:</p><ul class="prof">${it.tasks.map(t=>`<li>${t}</li>`).join("")}</ul><p class="hint" style="margin:10px 0 0">收件人：${it.to}</p></div>`;
  } else {
    prompt = `<div class="card lk" data-lkfree><p class="kicker" style="margin-top:0">学术讨论，官方建议 10 分钟、100 词以上。课程：${it.course}</p>
      <div class="post"><span class="av">教</span><p><b>Professor</b>${it.prof}</p></div>
      <div class="post"><span class="av">${it.s1[0][0]}</span><p><b>${it.s1[0]}</b>${it.s1[1]}</p></div>
      <div class="post"><span class="av">${it.s2[0][0]}</span><p><b>${it.s2[0]}</b>${it.s2[1]}</p></div></div>`;
  }
  app.innerHTML = headHTML() + `<p class="kicker">${m.name}，${DIFF[S.diff].name}</p>` + prompt +
    `<textarea class="essay" id="essay" placeholder="${m.id==="eml" ? `Dear ${it.to},` : "Write your response here."}" autocapitalize="sentences" spellcheck="false" aria-label="作答区"></textarea>
     <div class="wc"><span>建议 ${m.id==="eml" ? "80–150" : "100–180"} 词</span><span><b id="wcn">0</b> 词</span></div><div id="ai"></div>`;
  setDock("", "", "提交评分", false);
  startTimer(itemTime(m.id));
}
function writePrompt(text){
  const it = G.items[0], m = G.m;
  const task = m.id==="eml"
    ? `Task type: Write an Email (about 7 minutes).\nSituation: ${it.sit}\nThe writer must: ${it.tasks.join("; ")}.\nRecipient: ${it.to}`
    : `Task type: Write for an Academic Discussion (about 10 minutes). The student posts a response that contributes to an online class discussion.\nCourse: ${it.course}\nProfessor: ${it.prof}\n${it.s1[0]}: ${it.s1[1]}\n${it.s2[0]}: ${it.s2[1]}`;
  return `You are an experienced, fair rater for the TOEFL iBT Writing section (2026 format). Rate the candidate response below.

${task}

Game difficulty chosen by the learner: ${DIFF[S.diff].name}. Apply the same official standard regardless of difficulty.

Candidate response (${wordCount(text)} words):
"""
${text}
"""

Score it on a 0 to 5 scale in steps of 0.5, following these level descriptions (paraphrased from the published TOEFL scoring guides):
5 fully successful: clear, effective, well-elaborated; varied sentence structures and precise, idiomatic word choice; appropriate register and conventions; almost no errors beyond typical timed-writing slips.
4 generally successful: easily understood, adequate elaboration, some variety and appropriate word choice, mostly appropriate conventions, few errors.
3 partially successful: generally accomplishes the task but some parts are unclear or underdeveloped; moderate range; noticeable errors in structure, word forms or idiom.
2 mostly unsuccessful: an attempt with limited or irrelevant elaboration, limited range, an accumulation of errors.
1 unsuccessful: very little elaboration, telegraphic or disconnected language, serious frequent errors, mostly borrowed from the prompt.
0: blank, off-topic, not English, copied from the prompt, or random keystrokes.

Reply with ONLY a JSON object of this shape:
{"score": 3.5, "cefr": "B2", "summary_zh": "用中文写一到两句总评", "strengths_zh": ["中文写的优点，最多 3 条"], "fixes": [{"original": "an exact short phrase copied from the response", "better": "an improved English version", "why_zh": "简短中文说明"}], "upgrade": "a revised version of the whole response in English, about one score point higher, similar length"}
Include at most 4 fixes, focused on the most important problems.`;
}
function submitWrite(timeout){
  if(G.answered) return;
  G.answered = true; stopTimer();
  const ta = $("essay"), text = ta.value.trim();
  ta.readOnly = true;
  if(wordCount(text)<5){ $("ai").innerHTML = `<div class="card"><p class="hint" style="margin:0">${timeout ? "时间到了，" : ""}这次几乎没有写内容，按 0 分计。</p></div>`; return finishScored(0); }
  runAI(writePrompt(text), G.m.id);
}
async function runAI(prompt, kind){
  const box = $("ai");
  box.innerHTML = `<div class="card"><div class="ai-load">${MASCOT("think", 52)}<span>Claude 正在阅卷，通常需要半分钟左右…</span></div><p class="hint" style="margin:10px 0 0">第一次使用会询问是否允许这个页面调用 Claude。</p></div>`;
  G.aiCtl = new AbortController();
  setDock("", "", "阅卷中…", false, "停止，改为自评");
  G.aiKind = kind;
  try{
    const r = await askAI(prompt, G.aiCtl.signal);
    if(!G || $("ai")!==box) return;
    r.score = clamp5(r.score);
    box.innerHTML = kind==="int" ? intFeedbackHTML(r) : writeFeedbackHTML(r);
    finishScored(r.score);
  }catch(e){
    if(!G || $("ai")!==box) return;
    selfCheck(kind, aiErrorText(e));
  }finally{ if(G) G.aiCtl = null; }
}
function writeFeedbackHTML(r){
  const st = Array.isArray(r.strengths_zh) ? r.strengths_zh.slice(0,3) : [], fx = Array.isArray(r.fixes) ? r.fixes.slice(0,4) : [];
  return `<div class="card fbk"><div class="score"><div class="num">${r.score}<small>/5</small></div><p>${esc(r.summary_zh||"")}${r.cefr ? `<br><span class="hint">大约 ${esc(r.cefr)} 水平</span>` : ""}</p></div>
    ${st.length ? `<h4>做得好的地方</h4><ul>${st.map(s=>`<li>${esc(s)}</li>`).join("")}</ul>` : ""}
    ${fx.length ? `<h4>重点修改</h4>${fx.map(f=>`<div class="fixrow"><span class="o">${esc(f.original)}</span><span class="n">${esc(f.better)}</span>${esc(f.why_zh||"")}</div>`).join("")}` : ""}
    ${r.upgrade ? `<details class="up"><summary>看升级版范文</summary><div>${esc(r.upgrade)}</div></details>` : ""}</div>`;
}
function intFeedbackHTML(r){
  const items = Array.isArray(r.items) ? r.items : [], tips = Array.isArray(r.tips_zh) ? r.tips_zh.slice(0,3) : [];
  return `<div class="card fbk"><div class="score"><div class="num">${r.score}<small>/5</small></div><p>${esc(r.summary_zh||"")}</p></div>
    ${G.ans.map((x,k)=>{ const it = items[k]||{}; return `<div class="fixrow"><b>Q${k+1}${it.score!=null ? `，${clamp5(it.score)} 分` : ""}</b><span class="hint" style="display:block;margin:2px 0 4px">${esc(x.q)}</span>${esc(it.comment_zh||"")}${it.better ? `<span class="n">${esc(it.better)}</span>` : ""}</div>`; }).join("")}
    ${tips.length ? `<h4>下次可以这样改</h4><ul>${tips.map(s=>`<li>${esc(s)}</li>`).join("")}</ul>` : ""}
    <p class="hint" style="margin:10px 0 0">评分基于识别出的文字，无法评价发音。</p></div>`;
}
function selfCheck(kind, msg){
  G.checks = [false,false,false,false,false]; G.selfKind = kind;
  $("ai").innerHTML = `<div class="card"><p class="hint" style="margin-top:0">${msg}</p><p class="question">对照下面几条，做到的点一下：</p><div class="checks">${SELF[kind].map((t,k)=>`<button data-act="chk" data-k="${k}"><i></i>${t}</button>`).join("")}</div></div>${referenceAnswerHTML()}${kind==="int"?voiceInterviewHTML():""}`;
  setDock("", "", "确认自评", true);
  G.selfMode = true;
}
function finishScored(score){
  G.selfMode = false; G.scored = true; G.answered = true;
  if($("ai") && !$("supp-reference")) $("ai").insertAdjacentHTML("beforeend", referenceAnswerHTML());
  if(G.m.kind==="write") G.res[0] = score>=4 ? "ok" : score>=2.5 ? "mid" : "bad";
  const r = award({units:1, right:score/5, ok:score>=4, fail:false, unitXP:20, el:mainBtn});
  if(G.official) officialCheckpoint(G.items.length);
  if(G.m.kind==="int") G.res = G.items.map(()=>score>=4 ? "ok" : score>=2.5 ? "mid" : "bad"), updateHead();
  setDock(score>=4 ? "ok" : score>=2.5 ? "mid" : "bad", `<h3>${score} / 5${r.gain ? `<span class="gain">+${r.gain} XP</span>` : ""}</h3>`, "查看结果", true);
}

/* ---------- results ---------- */
function renderResult(){
  if(G && (G.official || G.motivation) && G.resultCommitted) return;
  if(G && (G.official || G.motivation)) G.resultCommitted=true;
  stopAll();
  const m = G.m, d = DIFF[S.diff];
  const pct = G.units ? Math.round(G.right/G.units*100) : 0;
  const stars = G.crashed ? 0 : pct>=95 ? 3 : pct>=80 ? 2 : pct>=60 ? 1 : 0;
  const key = starKey(m.id), prevStars = S.stars[key]||0, prevBest = S.best[key], counts = !G.review && m.id!=="voc" && !G.motivation;
  if(counts && !G.crashed && (prevBest==null || pct>prevBest)) S.best[key] = pct;
  if(counts && stars>prevStars) S.stars[key] = stars;
  const before = levelInfo(S.xp).l;
  const t = today(); if(S.last!==t){ S.streak = S.last===yesterday() ? S.streak+1 : 1; S.last = t; }
  const q = questDay();
  q.rounds++; q.xp += G.xp; q.combo = Math.max(q.combo, G.maxCombo);
  if(m.id==="rep") q.rep++; if(m.kind==="write") q.write++; if(S.diff!=="n" && stars>0) q.hard++; if(pct===100 && !G.crashed) q.perfect++; if(G.review || m.id==="voc") q.review++;
  let questXP = 0; const qDone = [];
  todayQuests().forEach(x=>{ if(!q.done[x.id] && (q[x.key]||0)>=x.goal){ q.done[x.id] = true; questXP += x.xp; qDone.push(x); } });
  q.xp += questXP;
  S.st.rounds++; if(pct===100 && !G.crashed) S.st.perfect++; if(m.kind==="write") S.st.writes++;
  const total = Math.max(0, G.xp) + questXP;
  S.xp += total;
  logRound(m, pct, total);
  const ctx = {pct, mode:m.id, diff:S.diff, maxCombo:G.maxCombo, crashed:G.crashed};
  const newA = ACH.filter(a=>!S.ach[a.id] && a.test(ctx)); newA.forEach(a=>S.ach[a.id] = true);
  save();
  if(G.motivation){
    hideDock();
    app.innerHTML = `<div class="result small-result">${motivationResultHTML(G)}<details class="home-fold mini-review"><summary>看看本轮答题与解析</summary><p class="hint">本轮答对 ${G.right} / ${G.units} 题，获得 ${total} XP。</p>${roundWrongsHTML()}</details></div>`;
    window.scrollTo(0,0);
    return;
  }
  const after = levelInfo(S.xp).l;
  const pass = pct>=80 && !G.crashed;
  const scored = m.kind==="write" || m.kind==="int";
  const title = G.crashed ? "命用完了" : pct===100 ? "完美通关" : pct>=95 ? "几乎完美" : pct>=80 ? "顺利通关" : pct>=60 ? "拿到一颗星" : "再来一轮试试";
  const sub = m.kind==="storm" ? `写出 ${G.storm.found.length} 个词，${G.storm.found.reduce((a,f)=>a+f.pts,0)} 分，${d.name} 难度` : scored ? `得分 ${Math.round(G.right*5*2)/2} / 5，${d.name} 难度` : `正确率 ${pct}%，最长 ${G.maxCombo} 连击，${d.name} 难度`;
  const list = m.id==="rep" ? `<div class="rlist">${G.log.map(r=>{ const p = Math.round(r.s*5); return `<div><b class="${p>=5?"ok":p>=3?"mid":"bad"}">${p}/5</b><span>${esc(r.t)}</span></div>`; }).join("")}</div>` : "";
  const unlocked = newA.length || qDone.length ? `<div class="newb">${qDone.map(x=>`<div>${ic("check",true)}<span>完成任务：${x.t}，+${x.xp} XP</span></div>`).join("")}${newA.map(a=>`<div>${ic("trophy",true)}<span>获得徽章：${a.name}</span></div>`).join("")}</div>` : "";
  hideDock();
  app.innerHTML = `<div class="result">
    <p class="kicker">${m.name}${G.review ? "，错题重练" : ""}${m.id==="rep" ? "，"+G.scene.place : ""}${m.id==="int" ? "，"+G.set.topic : ""}</p>
    <div class="rhero"><span class="rmasc">${MASCOT(G.crashed ? "sad" : pass ? (pct===100 ? "fire" : "cheer") : pct>=60 ? "happy" : "think", 120)}</span><div class="stamp ${pass?"hit":"miss"}"><div>${G.crashed ? "坠机" : pass ? "通过" : "再练"}<small>${pct}%</small></div></div></div>
    <div class="bigstars" id="bigstars">${[0,1,2].map(()=>`<svg viewBox="0 0 24 24" fill="currentColor">${P.star}</svg>`).join("")}</div>
    <h2 class="rtitle">${title}</h2><p class="rsub">${sub}</p>
    <div class="breakdown"><div><span>答题</span><b>+${G.xpBase}</b></div><div><span>连击、快答加成</span><b>+${G.xpBonus}</b></div>${G.hintSpent ? `<div><span>使用提示</span><b>−${G.hintSpent}</b></div>` : ""}${questXP ? `<div><span>任务奖励</span><b>+${questXP}</b></div>` : ""}<div class="tot"><span>本轮合计</span><b id="xpcount">+0</b></div></div>
    ${unlocked}${list}${roundWrongsHTML()}
    <div class="rbtns"><button class="main" data-act="${G.review ? "review" : "start"}" data-id="${m.id}">${G.review ? "继续重练错题" : "再来一轮"}</button><button class="ghost" data-act="home">回到护照</button></div>
  </div>`;
  if(G.official) officialAfterResult();
  window.scrollTo(0,0);
  const svgs = $("bigstars").querySelectorAll("svg");
  for(let k=0;k<stars;k++) setTimeout(()=>{ svgs[k].classList.add("on"); SFX.star(k); buzz(15); }, 350 + k*320);
  const el = $("xpcount"), t0 = performance.now();
  (function count(now){ const f = Math.min(1, (now-t0)/900); if(el) el.textContent = "+" + Math.round(total*f); if(f<1) requestAnimationFrame(count); })(t0);
  if(pass) setTimeout(confetti, 300);
  if(after>before) setTimeout(()=>levelUp(after), 1300);
  else if(newA.length) setTimeout(()=>toast(`${ic("trophy",true)}获得徽章：${newA[0].name}`), 1300);
}
function levelUp(l){
  SFX.level(); confetti(); buzz([30,50,30]);
  const o = document.createElement("div"); o.className = "overlay";
  o.innerHTML = `<div class="lvup" role="dialog" aria-label="升级">${MASCOT("cheer", 110)}<small>升级了</small><div class="big">Lv ${l}</div><h3>${rankOf(l)}</h3><button class="main" data-act="closeOverlay">继续</button></div>`;
  document.body.appendChild(o);
}

/* ================= events ================= */
document.addEventListener("pointerdown", ()=>{ ac(); }, {once:true});
document.addEventListener("click", e=>{
  const b = e.target.closest("[data-act]");
  if(!b || (b.dataset.act==="opt" && G && G.answered)){ lookupClick(e); return; }
  const act = b.dataset.act;
  switch(act){
    case "start": start(b.dataset.id); break;
    case "home": case "quit": renderHome(); break;
    case "sound": S.sound = !S.sound; S.setU = Date.now(); save(); renderHome(); if(S.sound) SFX.tap(); break;
    case "diff": S.diff = b.dataset.v; S.setU = Date.now(); save(); SFX.tap(); renderHome(); break;
    case "exam": if(S.diff==="n"){ S.exam = b.dataset.v==="1"; S.setU = Date.now(); save(); renderHome(); } break;
    case "rate": S.rate = parseFloat(b.dataset.v); S.setU = Date.now(); save(); renderHome(); break;
    case "closeOverlay": b.closest(".overlay").remove(); break;
    case "play":
      if(G.m.kind==="mcq") playMCQ();
      else if(G.m.kind==="dic") playDic();
      else if(G.m.id==="lrb") playLRB();
      else if(G.m.kind==="rep") playRep();
      else if(G.m.kind==="int") playInt();
      break;
    case "script": { const it = G.items[G.i]; b.remove(); $("audcard").insertAdjacentHTML("afterend", scriptHTML(it.doc)); fitDock(); break; }
    case "opt":
      if(G.answered) break;
      G.sel = +b.dataset.k; SFX.tap();
      app.querySelectorAll(".opt").forEach((x,k)=>x.classList.toggle("sel", k===G.sel));
      mainBtn.disabled = false; break;
    case "pick": if(!G.answered && G.picked.length<G.need){ G.picked.push(+b.dataset.i); SFX.tap(); drawChips(); } break;
    case "unpick": if(!G.answered){ G.picked = G.picked.filter(i=>i!==+b.dataset.i); drawChips(); } break;
    case "recBegin": speechToggle(); break;
    case "recStop": speechStopCurrent(); break;
    case "capText": speechUseText(); break;
    case "capTap": speechStartCurrent(); break;
    case "toSelf": lrSelf(); break;
    case "mark": { const L = G.lr, k = +b.dataset.k; L.marks[k] = !L.marks[k]; L.selfTouched=true; b.classList.toggle("miss", L.marks[k]); lrDock(); break; }
    case "chk": { const k = +b.dataset.k; G.checks[k] = !G.checks[k]; b.classList.toggle("on", G.checks[k]); SFX.tap(); break; }
    case "alt":
      if(G.aiCtl){ G.aiCtl.abort(); break; }
      if(G.m.kind==="ctw" && !G.answered){ ctwHint(); break; }
      if(G.m.kind==="rep"){ if(G.lrFirst==null) G.lrFirst = G.lr.pending; renderQ(true); }
      else if(G.m.kind==="int" && G.iv && G.iv.phase==="review") renderQ();
      break;
    case "main": onMain(); break;
    case "lk": openWord(b.dataset.w, b.dataset.full ? "" : (b.dataset.ctx || ctxFor(b.dataset.w)), b.dataset.src || (G ? G.m.name : "复盘"), b.dataset.noadd, !!b.dataset.full); break;
    case "closeSheet": closeSheet(); break;
    case "say": speakSeq([["W", b.dataset.w]]); break;
    case "vocabToggle": toggleVocab(b.dataset.w, b); break;
    case "book": renderBook(b.dataset.v); break;
    case "review": start(b.dataset.id, true); break;
    case "delWrong": delete S.wrong[b.dataset.k]; S.del.wrong[b.dataset.k] = Date.now(); save(); renderBook("wrong", true); break;
    case "delVocab": delete S.vocab[b.dataset.k]; S.del.vocab[b.dataset.k] = Date.now(); save(); renderBook("vocab", true); break;
    case "explain": explainItem(b); break;
    case "analyze": analyzeList(b.dataset.src==="round" ? G.wrongs : bookWrongList(), b); break;
    case "fullDict": showFull(b.dataset.w); break;
    case "askq": askWord(b.dataset.q); break;
    case "dictRetry": dictFail = false; $("dictBox").innerHTML = dictHTML($("sheet").dataset.w); loadDict(); break;
    case "stormAdd": stormAdd(); break;
    case "mt": matchTap(b); break;
    case "report": renderReport(); break;
    case "introNext": introNext(+b.dataset.i); break;
    case "official": renderOfficial(); break;
    case "supplement": renderSupplement(); break;
    case "suppStart": start(b.dataset.id, false, null, true); break;
    case "offSec": offSecForm(b.dataset.s, b.dataset.sec); break;
    case "offSave": offSave(b.dataset.s, b.dataset.sec); break;
    case "offDel": delete S.off[offKey(b.dataset.s, b.dataset.sec)]; save(); closeOff(); renderOfficialTracker(); break;
    case "offMistake": offMistakeForm(b.dataset.s, b.dataset.sec); break;
    case "offMSave": offMistakeSave(); break;
    case "offClose": closeOff(); break;
    case "mine": renderMine(); break;
    case "myAdd": myAddForm(b.dataset.k); break;
    case "mySave": mySave(b.dataset.k); break;
    case "myPlay": { const x = S.mine[b.dataset.id]; if(x) start(MY_TYPES[x.kind].mode, false, x.id); break; }
    case "myDel": delete S.mine[b.dataset.id]; S.del.mine[b.dataset.id] = Date.now(); save(); renderMine(); break;
    case "smart": smartForm(); break;
    case "smParse": smartRun(); break;
    case "smImport": smartImport(); break;
    case "smFill": smartFill(b); break;
    case "togWrong": b.closest(".wrow").classList.toggle("open"); break;
  }
});
function onMain(){
  if(!G) return;
  const k = G.m.kind;
  if(k==="rep"){ const L = G.lr; if(L.phase==="speaking") lrStop(); else if(L.phase==="review" || L.phase==="self") lrCommit(); return; }
  if(k==="int"){
    if(G.selfMode) return finishScored(G.checks.filter(Boolean).length);
    if(G.scored) return renderResult();
    const V = G.iv; if(V.phase==="speaking") ivStop(); else if(V.phase==="review") ivNext();
    return;
  }
  if(k==="write"){
    if(G.selfMode) return finishScored(G.checks.filter(Boolean).length);
    if(G.scored) return renderResult();
    if(!G.answered) submitWrite(false);
    return;
  }
  if(k==="storm"){ if(!G.storm.finished) stormFinish(); else renderResult(); return; }
  if(k==="match"){ if(G.answered) next(); return; }
  if(!G.answered) check(false); else next();
}

/* typing: Complete the Words and writing */
function paint(inp){
  const v = inp.value, slots = inp.parentNode.querySelectorAll(".slot");
  slots.forEach((s,j)=>{ s.textContent = v[j] || ""; s.classList.toggle("cur", j===Math.min(v.length, slots.length-1)); });
}
function onType(inp){
  if(!G || G.answered) return;
  const clean = inp.value.replace(/[^a-zA-Z]/g,"").slice(0, +inp.maxLength);
  if(clean!==inp.value) inp.value = clean;
  paint(inp);
  mainBtn.disabled = !ctwReady();
  if(clean.length===+inp.maxLength){
    setTimeout(()=>{
      if(document.activeElement!==inp) return;
      const ins = [...app.querySelectorAll(".blank input")], nx = ins[ins.indexOf(inp)+1];
      if(nx && !nx.value) nx.focus();
    }, 80);
  }
}
document.addEventListener("input", e=>{
  const t = e.target;
  if(t.matches(".blank input") && !e.isComposing) onType(t);
  else if((t.id==="din" || t.id==="fin") && G && !G.answered) mainBtn.disabled = !t.value.trim();
  else if(t.id==="essay"){ const n = wordCount(t.value); $("wcn").textContent = n; if(G && !G.answered) mainBtn.disabled = n<15; }
});
document.addEventListener("compositionend", e=>{ if(e.target.matches && e.target.matches(".blank input")) onType(e.target); });
document.addEventListener("focusin", e=>{ if(e.target.matches && e.target.matches(".blank input")){ e.target.parentNode.classList.add("focus"); paint(e.target); if(G) G.focusInp = e.target; } });
document.addEventListener("focusout", e=>{ if(e.target.matches && e.target.matches(".blank input")) e.target.parentNode.classList.remove("focus"); });
document.addEventListener("keydown", e=>{
  if(e.key==="Enter" && e.target.id==="sin"){ e.preventDefault(); stormAdd(); return; }
  if(e.key==="Enter" && e.target.id==="askIn"){ e.preventDefault(); askWord(); return; }
  if(e.key==="Enter" && (e.target.id==="din" || e.target.id==="fin")){ e.preventDefault(); if(!mainBtn.disabled) onMain(); return; }
  if(!(e.target.matches && e.target.matches(".blank input")) || !G || G.answered) return;
  if(e.key==="Backspace" && !e.target.value){
    const ins = [...app.querySelectorAll(".blank input")], pv = ins[ins.indexOf(e.target)-1];
    if(pv){ e.preventDefault(); pv.focus(); pv.value = pv.value.slice(0,-1); paint(pv); mainBtn.disabled = true; }
  } else if(e.key==="Enter" && !mainBtn.disabled){ e.preventDefault(); mainBtn.click(); }
});


document.addEventListener("change", e=>{
  if(e.target.id==="omSec"){ const sec = e.target.value, t = $("omT"); if(t) t.innerHTML = MODES.filter(m=>!m.extra && m.sec===sec).map(m=>`<option>${m.name}</option>`).join(""); }
});
