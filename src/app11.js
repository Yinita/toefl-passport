/* ================= smart paste import ================= */
const ctwPlain = t => String(t||"").replace(/\{([^|{}]*)\|([^{}]*)\}/g, (a,p,s)=>p + s.replace(/\?/g,"_"));
function ctwExplicitHTML(text){
  return esc(text).replace(/\{([^|{}]*)\|([^{}]*)\}/g, (all, a, b)=>{
    if(/\?/.test(b) || !b) return `${a}${"_".repeat(b.length||1)}`;
    return `<span class="blank" data-ans="${b}" data-full="${a}${b}">${a}<span class="slots">${[...b].map(()=>'<span class="slot"></span>').join("")}<input maxlength="${b.length}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="${a}… 缺 ${b.length} 个字母"></span></span>`;
  });
}
const normSent = s => String(s||"").toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9' ]+/g," ").replace(/\s+/g," ").trim();

let PARSED = null;
function smartForm(){
  PARSED = null;
  offOverlay(`<div class="sh-top"><b class="sh-w" style="font-family:var(--display);font-size:24px">智能识别</b><button class="iconbtn" data-act="offClose" aria-label="关闭">${ic("x",true)}</button></div>
    <p class="hint" style="margin-top:0">在电脑上打开 PDF，全选复制一整个部分（或整套题，连答案页一起）粘贴到下面。系统会自动识别补全单词、阅读题、听音选回应、对话、讲座、连词成句和听后复述，并用答案页对上答案。</p>
    <label class="fld">标题前缀<input class="sinput" id="smTitle" placeholder="比如 学生版1"></label>
    <label class="fld">粘贴题目文字<textarea class="sinput" id="smText" rows="9" placeholder="Reading Section, Module 1 …"></textarea></label>
    <details class="up"><summary>答案页单独粘贴（可选）</summary><textarea class="sinput" id="smKey" rows="5" style="margin-top:8px" placeholder="Answer Key …"></textarea></details>
    <button class="main" style="width:100%;margin-top:12px" data-act="smParse">识别</button>
    <div id="smOut"></div>`);
}
function smartRun(){
  const r = smartParse(clean($("smText").value), clean($("smKey") ? $("smKey").value : ""));
  PARSED = r;
  const c = {ctw:0, read:0, listen:0, bas:0, rep:0}, lcr = r.items.filter(x=>x.kind==="listen" && x.qs.length===1 && !x.qs[0].q).length;
  r.items.forEach(x=>{ c[x.kind] += x.qs ? x.qs.length : x.kind==="ctw" ? (x.text.match(/\{/g)||[]).length : x.kind==="rep" ? x.lines.length : 1; });
  const miss = r.items.reduce((a,x)=>a+(x.missing||0),0);
  const names = {ctw:"补全单词（空）", read:"阅读题", listen:"听力题", bas:"连词成句", rep:"听后复述（句）"};
  $("smOut").innerHTML = r.items.length ? `<div class="card" style="margin-top:12px">
      <h4 class="ana-h">识别到 ${r.items.length} 组材料</h4>
      <div class="glist">${Object.entries(c).filter(([,v])=>v).map(([k,v])=>`<div class="gw"><b>${v}</b><span>${names[k]}${k==="listen" && lcr ? `，其中听音选回应 ${lcr}` : ""}</span></div>`).join("")}</div>
      <p class="hint" style="margin:10px 0 0">${r.keys ? `找到 ${r.keys} 份答案页。` : "没有找到答案页。"}${miss ? `还有 ${miss} 处没对上答案。` : "答案全部对上了。"}</p>
      ${r.warn.length ? `<details class="up"><summary>${r.warn.length} 条提示</summary><div>${r.warn.slice(0,12).map(esc).join("<br>")}</div></details>` : ""}
      <div class="btns" style="margin-top:12px"><button class="main" data-act="smImport">全部导入</button>${miss ? `<button class="ghost" data-act="smFill">让 Claude 补答案</button>` : ""}</div></div>`
    : `<div class="card" style="margin-top:12px"><p class="hint" style="margin:0">没有识别出题目。请确认粘贴的是题目正文：题号写成“11.”，选项写成“(A)”，补全单词的空格是下划线或短横线。也可以改用“添加”手动录入。</p></div>`;
  fitDock();
}
async function smartFill(btn){
  if(!PARSED) return;
  const need = [];
  PARSED.items.forEach((x,ix)=>{
    if(x.kind==="ctw" && /\?/.test(x.text)) need.push({ix, type:"ctw", text:x.text.replace(/\{([^|{}]*)\|(\?+)\}/g,(a,p,q)=>`${p}[${q.length}]`).replace(/\{([^|{}]*)\|([^{}]*)\}/g,"$1$2")});
    if((x.kind==="read" || x.kind==="listen") && x.qs.some(q=>q.a<0)) x.qs.forEach((q,qi)=>{ if(q.a<0) need.push({ix, qi, type:"mcq", text:x.text.slice(0,1500), q:q.q || "Choose the best response.", o:q.o}); });
    if(x.kind==="bas" && !x.a) need.push({ix, type:"bas", p:x.p, tmpl:x.tmpl, chunks:x.chunks});
  });
  if(!need.length) return;
  btn.disabled = true; btn.textContent = "Claude 正在补…";
  const prompt = `You are solving English practice items for a learner who owns these materials. For each item below, give the correct answer.
- type "ctw": a paragraph where word[n] means that word is missing its last n letters; return the missing letters for each gap in order, as an array of strings.
- type "mcq": return the letter of the best option.
- type "bas": return the full correct sentence built from the template (fixed words plus the chunks in the right order).
Items:
${need.slice(0,30).map((n,k)=>`#${k} type=${n.type}\n${n.type==="ctw" ? n.text : n.type==="mcq" ? `Text: ${n.text}\nQuestion: ${n.q}\n${n.o.map((o,j)=>"ABCD"[j]+". "+o).join("\n")}` : `Prompt: ${n.p}\nTemplate: ${n.tmpl}\nChunks: ${n.chunks.join(" / ")}`}`).join("\n\n")}

Reply with ONLY a JSON object: {"answers": [{"id": 0, "answer": "..."}]} where answer is an array of strings for ctw, a single letter for mcq, and a sentence for bas.`;
  try{
    const r = await askAI(prompt);
    let filled = 0;
    (r.answers||[]).forEach(a=>{
      const n = need[a.id]; if(!n) return;
      const x = PARSED.items[n.ix];
      if(n.type==="ctw" && Array.isArray(a.answer)){ let k = 0; x.text = x.text.replace(/\{([^|{}]*)\|(\?+)\}/g, (all, p, q)=>{ const s = String(a.answer[k++]||"").toLowerCase().replace(/[^a-z]/g,""); if(s.length===q.length){ filled++; return `{${p}|${s}}`; } return all; }); x.missing = (x.text.match(/\|\?+\}/g)||[]).length; }
      if(n.type==="mcq"){ const j = "ABCD".indexOf(String(a.answer).trim().toUpperCase()[0]); if(j>=0 && j<x.qs[n.qi].o.length){ x.qs[n.qi].a = j; x.qs[n.qi].ai = true; filled++; x.missing = Math.max(0, (x.missing||1)-1); } }
      if(n.type==="bas" && a.answer){ x.a = String(a.answer).trim(); x.ai = true; x.missing = 0; filled++; }
    });
    toast(`${ic("check",true)}Claude 补了 ${filled} 处答案，导入后可以在错题讲解里复核`);
    smartRunKeep();
  }catch(e){ toast(explainErr(e)); btn.disabled = false; btn.textContent = "让 Claude 补答案"; }
}
function smartRunKeep(){ const r = PARSED; smartRun(); PARSED.items = r.items; PARSED.warn = r.warn; PARSED.keys = r.keys; const m = r.items.reduce((a,x)=>a+(x.missing||0),0); const p = $("smOut").querySelector(".hint"); if(p) p.textContent = (r.keys ? `找到 ${r.keys} 份答案页。` : "") + (m ? `还有 ${m} 处没对上答案。` : "答案全部对上了。"); }
function smartImport(){
  if(!PARSED || !PARSED.items.length) return;
  const pre = clean($("smTitle").value).trim(), now = Date.now();
  S.mine = S.mine || {};
  let n = 0;
  PARSED.items.forEach((x,k)=>{
    const id = "my" + (now+k).toString(36) + Math.random().toString(36).slice(2,5);
    const title = (pre ? pre + " " : "") + (x.title||"");
    if(x.kind==="read" || x.kind==="listen"){ const qs = x.qs.filter(q=>q.a>=0).map(q=>({q:q.q, o:q.o, a:q.a, x:q.ai ? "答案由 Claude 推断，如有疑问以官方答案页为准。" : ""})); if(!qs.length) return; S.mine[id] = {id, kind:x.kind, t:now+k, u:now+k, title, text:x.text, qs}; }
    else if(x.kind==="ctw"){ if(!/\{[^|]*\|[a-z]+\}/.test(x.text)) return; S.mine[id] = {id, kind:"ctw", t:now+k, u:now+k, title, text:x.text}; }
    else if(x.kind==="bas"){ if(!x.a) return; S.mine[id] = {id, kind:"bas", t:now+k, u:now+k, title, p:x.p, a:x.a, chunks:x.chunks, tmpl:x.tmpl}; }
    else if(x.kind==="rep"){ S.mine[id] = {id, kind:"rep", t:now+k, u:now+k, title: title + (x.scene ? "" : ""), lines:x.lines}; }
    n++;
  });
  save(); closeOff(); PARSED = null;
  toast(`${ic("check",true)}已导入 ${n} 组材料`); SFX.ok(4); confetti();
  renderMine();
}

/* chunk-mode Build a Sentence (template with fixed words and slots) */
function renderBASChunks(it){
  G.chunkMode = true;
  G.full = it.a; G.end = (it.tmpl.match(/[?.!]\s*$/)||["."])[0].trim();
  G.tmplTok = it.tmpl.replace(/[?.!]\s*$/,"").trim().split(/\s+/);
  G.need = G.tmplTok.filter(t=>/^_{3,}$/.test(t)).length;
  G.chips = shuffle(it.chunks.map((w,k)=>({w, k})));
  G.chipShow = G.chips.map(c=>c.w);
  app.innerHTML = headHTML() + `<p class="kicker">${G.m.name}${G.review?"，错题重练":""}，第 ${G.i+1} / ${G.items.length} 题</p><h2 class="q-title">把词块填进空位，组成 B 的回答</h2>
    <div class="bubble lk"><span class="who">A</span>${esc(it.p)}</div><div class="bubble" id="qcard"><span class="who">B</span><div class="zone" id="zone"></div></div>${it.chunks.length>G.need ? `<p class="hint">有 ${it.chunks.length-G.need} 个词块用不上。</p>` : ""}<div class="bank" id="bank"></div>`;
  drawChunks();
  setDock("", "", "检查", false);
  startTimer(itemTime("bas"));
}
function chunkSentence(){
  let k = 0;
  return G.tmplTok.map(t=>/^_{3,}$/.test(t) ? (G.picked[k]!=null ? G.chips[G.picked[k++]].w : (k++, "___")) : t).join(" ") + G.end;
}
function drawChunks(){
  const zone = $("zone"), bank = $("bank"), used = new Set(G.picked);
  let k = 0;
  zone.innerHTML = G.tmplTok.map(t=>{
    if(!/^_{3,}$/.test(t)) return `<span class="fixw">${esc(t)}</span>`;
    const idx = G.picked[k++];
    return idx!=null ? `<button class="chip" data-act="unpick" data-i="${idx}" ${G.answered?"disabled":""}>${esc(G.chipShow[idx])}</button>` : `<span class="slotbox"></span>`;
  }).join("") + `<span class="end">${G.end}</span>`;
  bank.innerHTML = G.chips.map((c,idx)=>`<button class="chip ${used.has(idx)?"used":""}" data-act="pick" data-i="${idx}" ${used.has(idx)||G.answered?"disabled":""}>${esc(G.chipShow[idx])}</button>`).join("");
  if(!G.answered) mainBtn.disabled = G.picked.length!==G.need;
}
