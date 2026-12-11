/* ================= review: mistakes, vocabulary, explanations ================= */
P.back = '<path d="M15 5l-7 7 7 7"/>';
const EXPLAIN_BTN = `<br><button class="linkbtn" data-act="explain">让 Claude 讲讲为什么错</button>`;
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const stripPos = z => String(z||"").replace(/^(?:[a-z]+\.\/?)+\s*/i, "");
function firstSentence(t){ const m = t.match(/^[^.!?]+[.!?]/); return (m ? m[0] : t).trim(); }
function sentenceOf(text, w){
  const ss = String(text).replace(/\s+/g," ").match(/[^.!?]+[.!?]+["’”)]*/g) || [text];
  const re = new RegExp("(^|[^A-Za-z])" + escRe(w) + "([^A-Za-z]|$)", "i");
  return (ss.find(s=>re.test(s)) || ss[0] || "").trim();
}
function ctxFor(w){
  const el = [...document.querySelectorAll(".lk")].find(e=>new RegExp("(^|[^A-Za-z])"+escRe(w)+"([^A-Za-z]|$)","i").test(e.textContent));
  return el ? sentenceOf(el.textContent, w) : "";
}
function hl(ctx, w){ return esc(ctx).replace(new RegExp("(^|[^A-Za-z])(" + escRe(esc(w)) + ")(?=[^A-Za-z]|$)", "i"), "$1<mark>$2</mark>"); }
const fmtText = t => esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/^#+\s*/gm,"").replace(/\n/g,"<br>");

/* mistake book */
function addWrong(ref, info){
  if(!ref) return;
  const k = refKey(ref);
  const e = S.wrong[k] || {k, m:ref.m, d:ref.d, ref, n:0, t:Date.now()};
  e.n++; e.last = Date.now(); e.due = Date.now() + DAY; Object.assign(e, info);
  S.wrong[k] = e; save();
}
function fixWrong(ref){
  if(!ref) return;
  const k = refKey(ref);
  if(S.wrong[k]){ delete S.wrong[k]; S.del.wrong[k] = Date.now(); S.st.fixed = (S.st.fixed||0) + 1; save(); toast(`${ic("check",true)}错题已订正，移出错题本`); }
}
function bookWrongList(){
  return Object.values(S.wrong).sort((a,b)=>b.last-a.last).slice(0,25).map(e=>({title:(MODES.find(m=>m.id===e.m)||{}).name, sum:e.sum, right:e.right, yours:e.yours, n:e.n}));
}
function wrongRow(w, delKey){
  return `<div class="wrow"><button class="wsum" data-act="togWrong"><span class="wt">${esc(w.title||"")}${w.n>1 ? `，错 ${w.n} 次` : ""}</span><span class="wq">${esc(w.sum||"")}</span></button>
    <div class="wdet lk"><p><b>正确：</b><span class="en">${esc(w.right||"")}</span></p><p><b>你的：</b><span class="en">${esc(w.yours||"")}</span></p>${w.x ? `<p class="hint">${w.x}</p>` : ""}${delKey ? `<button class="linkbtn" data-act="delWrong" data-k="${esc(delKey)}">移出错题本</button>` : ""}</div></div>`;
}
function roundWrongsHTML(){
  if(!G.wrongs.length) return "";
  return `<div class="sect-h" style="margin-top:6px"><h2>本轮错题</h2><span>${G.wrongs.length} 道${G.m.id==="voc" ? "" : "，已收进错题本"}</span></div>
    <div class="panel" style="text-align:left;margin-bottom:12px">${G.wrongs.map(w=>wrongRow(w)).join("")}</div>
    <div class="card anabox" style="text-align:left"><button class="ghost wide" data-act="analyze" data-src="round">让 Claude 分析这轮错在哪</button><div class="anaout"></div></div>`;
}

/* vocabulary book */
function vzh(v){ if(!v) return ""; const k = v.w.toLowerCase(); return v.zh || (S.dict[k] && S.dict[k].zh) || dictZh(k) || GLOSS[k] || ""; }
function addVocab(w, ctx, src){
  const k = w.toLowerCase();
  const fresh = !S.vocab[k];
  const v = S.vocab[k] || {w, t:Date.now(), n:0, ok:0, lvl:0, due:Date.now()};
  v.n++; v.t = v.u = Date.now(); if(ctx) v.ctx = ctx; if(src) v.src = src;
  if(!fresh){ v.lvl = Math.max(0, (v.lvl||0) - 1); v.ok = v.lvl; v.due = Date.now(); }
  if(v.done){ v.done = false; v.lvl = 0; v.ok = 0; }
  if(!v.zh) v.zh = (S.dict[k] && S.dict[k].zh) ? `${S.dict[k].pos||""} ${S.dict[k].zh}`.trim() : (dictZh(k) || GLOSS[k] || "");
  S.vocab[k] = v; save();
}
function toggleVocab(w, btn){
  const k = w.toLowerCase();
  if(S.vocab[k]){ delete S.vocab[k]; S.del.vocab[k] = Date.now(); btn.textContent = "加入生词本"; }
  else { addVocab(w, $("sheet") ? $("sheet").dataset.ctx : "", G ? G.m.name : "复盘"); btn.textContent = "已在生词本，点击移出"; }
  save();
}

/* tap a word to look it up */
function lookupClick(e){
  const zone = e.target.closest(".lk"); if(!zone) return;
  if(G && !G.answered && !zone.closest("[data-lkfree]") && zone.closest("#app")) return;
  const bl = e.target.closest(".blank");
  if(bl && G && G.answered && G.m.kind==="ctw"){ const w = bl.dataset.full; openWord(w, sentenceOf(ctwPlain(G.items[G.i].text), w), "补全单词"); return; }
  const w = wordAt(e.clientX, e.clientY); if(!w) return;
  const ctx = (G && G.m.kind==="ctw" && zone.id==="qcard") ? sentenceOf(ctwPlain(G.items[G.i].text), w) : sentenceOf(zone.textContent, w);
  openWord(w, ctx, G ? G.m.name : "复盘");
}
function wordAt(x, y){
  let node, off;
  if(document.caretRangeFromPoint){ const r = document.caretRangeFromPoint(x, y); if(!r) return null; node = r.startContainer; off = r.startOffset; }
  else if(document.caretPositionFromPoint){ const p = document.caretPositionFromPoint(x, y); if(!p) return null; node = p.offsetNode; off = p.offset; }
  if(!node || node.nodeType!==3) return null;
  const t = node.textContent, isW = c => /[A-Za-z’'\-]/.test(c||"");
  let a = off, b = off;
  if(!isW(t[a]) && isW(t[a-1])){ a = off-1; b = off-1; }
  while(a>0 && isW(t[a-1])) a--;
  while(b<t.length && isW(t[b])) b++;
  const w = t.slice(a, b).replace(/^['’\-]+|['’\-]+$/g,"").replace(/[’']s$/,"");
  return /[A-Za-z]{2,}/.test(w) ? w : null;
}
function closeSheet(){ const s = $("sheet"); if(s) s.remove(); }
function wordBody(k){
  const d = S.dict[k], g = GLOSS[k];
  if(d) return `<p class="sh-zh">${d.pos ? `<span class="pos">${esc(d.pos)}</span>` : ""}${esc(d.zh||"")}</p>${d.lemma && d.lemma.toLowerCase()!==k ? `<p class="hint" style="margin:0 0 6px">原形：${esc(d.lemma)}</p>` : ""}${d.note_zh ? `<p class="sh-note">${esc(d.note_zh)}</p>` : ""}${d.ex ? `<p class="sh-ex">${esc(d.ex)}</p>` : ""}`;
  return (g ? `<p class="sh-zh">${esc(g)}</p>` : "") + `<div class="ai-load" id="shLoad"><span class="spin"></span><span>Claude 正在解释它在这句话里的意思…</span></div>`;
}
function openWord(w, ctx, src, noAdd, full){
  if(!w) return;
  w = w.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "");
  const k = w.toLowerCase();
  if(!noAdd) addVocab(w, ctx, src);
  closeSheet();
  const el = document.createElement("div");
  el.id = "sheet"; el.className = "sheetwrap"; el.dataset.k = k; el.dataset.w = w; el.dataset.ctx = ctx || "";
  el.innerHTML = `<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-label="单词释义">
    <div class="sh-top"><b class="sh-w">${esc(w)}</b><button class="iconbtn" data-act="say" data-w="${esc(w)}" aria-label="朗读">${ic("soundOn",true)}</button><button class="iconbtn" data-act="closeSheet" aria-label="关闭">${ic("x",true)}</button></div>
    ${ctx ? `<p class="sh-ctx">${hl(ctx, w)}</p>` : ""}
    <div id="dictBox">${dictHTML(w)}</div>
    ${extLinks(w)}
    ${askHTML(w, ctx)}
    <button class="ghost wide" data-act="vocabToggle" data-w="${esc(w)}" style="margin-top:14px">${S.vocab[k] ? "已在生词本，点击移出" : "加入生词本"}</button></div>`;
  document.body.appendChild(el);
  if(!DICT) loadDict();
}
async function fetchWord(w, ctx){
  const k = w.toLowerCase();
  const live = () => $("sheet") && $("sheet").dataset.k===k;
  try{
    const r = await askAI(`You are helping a Chinese-speaking student preparing for the TOEFL. Explain the English word "${w}" as it is used in this sentence.
Sentence: "${ctx || w}"
Reply with ONLY a JSON object: {"lemma": "dictionary form", "pos": "part of speech such as n. v. adj. adv. prep. conj.", "zh": "这个语境下的中文意思，简短", "note_zh": "一句中文说明：常见搭配、词形变化或容易混淆的地方", "ex": "one short, natural English example sentence using the word"}`, undefined, "quick");
    if(!r || !r.zh) throw {code:"empty"};
    S.dict[k] = Object.assign(S.dict[k]||{}, {lemma:r.lemma, pos:r.pos, zh:r.zh, note_zh:r.note_zh, ex:r.ex, t:Date.now()});
    if(S.vocab[k]) S.vocab[k].zh = `${r.pos||""} ${r.zh}`.trim();
    save();
    if(live()) $("shBody").innerHTML = wordBody(k);
  }catch(e){
    const l = $("shLoad");
    if(l && live()) l.outerHTML = `<p class="hint">${e && e.code==="not_granted" ? "需要允许页面调用 Claude 才能解释这个词。" : e && e.code==="unavailable" ? "这里用不了 Claude 查词。" : "Claude 查词没有成功，稍后再点一次试试。"}</p>`;
  }
}

/* Claude explains the current mistake */
function explainErr(e){
  const c = e && e.code;
  if(c==="not_granted") return "需要允许页面调用 Claude 才能讲解。";
  if(c==="rate_limited" || c==="queue_overflow") return "调用太频繁或已到用量上限，稍后再试。";
  if(c==="unavailable") return "这里用不了 Claude 讲解。";
  return "讲解没有成功，可以再试一次。";
}
async function explainItem(btn){
  if(!G) return;
  const it = G.items[G.i], k = G.m.kind;
  let body = "";
  if(k==="mcq"){
    const src = G.m.audio ? "Audio transcript:\n" + it.doc.lines.map(([sp,t])=>`${({W:"Woman",M:"Man",N:"Narrator",P:"Professor"})[sp]}: ${t}`).join("\n") : `Passage (${it.doc.h}):\n${it.doc.t}`;
    body = `${src}\n\nQuestion: ${it.q || "Choose the best response."}\nOptions:\n${G.order.map((o,j)=>"ABCD"[j]+". "+o.t).join("\n")}\nCorrect answer: ${"ABCD"[G.order.findIndex(o=>o.k===it.a)]}\nThe learner chose: ${G.sel!=null ? "ABCD"[G.sel] : "nothing (time ran out)"}`;
  } else if(k==="ctw"){
    const bad = [...app.querySelectorAll(".gw.bad")].map(b=>`${b.querySelector("b").textContent} (typed: ${b.querySelector("em").textContent.replace("你填的：","")})`);
    body = `Complete-the-Words passage (the second half of every other word was removed):\n${ctwPlain(it.text)}\n\nWords the learner got wrong: ${bad.join("; ")}`;
  } else if(k==="bas"){
    body = `Build-a-sentence task.${it.p ? `\nPrompt: "${it.p}"` : ""}\nCorrect sentence: "${G.full}"\nLearner's word order: "${G.picked.map(i=>G.chips[i].w).join(" ")}${G.end}"`;
  } else if(k==="rep"){
    const L = G.lr;
    body = `Listen-and-repeat task. Target sentence: "${it}"\nLearner's attempt: ${L.phase==="self" ? "self-marked missed words: " + it.split(" ").filter((_,j)=>L.marks[j]).join(" ") : `"${L.heard || ""}"`}`;
  } else return;
  const prompt = `You are a patient TOEFL tutor for a Chinese-speaking learner.\n\n${body}\n\n用简体中文讲解，适合手机阅读，控制在 250 字以内，不要用 Markdown 标题、表格或项目符号，可以用 1）2）3）分段：1）正确答案的依据，引用原文关键词句；2）${k==="rep" ? "哪些部分容易漏、为什么，以及怎么按意群记住并复述" : "学习者为什么会错，属于哪类陷阱或语法点"}；3）列出 3 到 5 个关键生词，格式“英文：中文”。`;
  btn.disabled = true; btn.textContent = "Claude 正在讲解，看页面下方";
  let box = $("explain");
  if(!box){ app.insertAdjacentHTML("beforeend", `<div class="card explain" id="explain"></div>`); box = $("explain"); }
  const head = `<h4 class="ana-h">Claude 的讲解</h4>`;
  box.innerHTML = head + `<div class="ai-load"><span class="spin"></span><span>正在思考，通常十几秒…</span></div>`;
  box.scrollIntoView({behavior:"smooth", block:"start"});
  try{
    const res = await askText(prompt, ({text})=>{ box.innerHTML = head + `<div class="extext lk">${fmtText(text)}</div>`; });
    box.innerHTML = head + `<div class="extext lk">${fmtText(res.text)}</div><p class="hint" style="margin:10px 0 0">讲解里的英文单词也可以点开查。</p>`;
    btn.textContent = "讲解在页面下方";
  }catch(e){
    box.innerHTML = head + `<p class="hint" style="margin:0">${explainErr(e)}</p>`;
    btn.disabled = false; btn.textContent = "再试一次";
  }
}

/* Claude finds patterns in a list of mistakes */
async function analyzeList(list, btn){
  if(!list || !list.length) return;
  const out = btn.closest(".anabox").querySelector(".anaout");
  btn.disabled = true;
  out.innerHTML = `<div class="ai-load" style="margin-top:12px"><span class="spin"></span><span>Claude 正在分析，通常半分钟左右…</span></div>`;
  const prompt = `You are an expert TOEFL coach for a Chinese-speaking learner. Below are the learner's recent mistakes: task type, item, correct answer, learner's answer.

${list.map((w,j)=>`${j+1}. [${w.title}] ${w.sum}\n   Correct: ${w.right}\n   Learner: ${w.yours}${w.n>1 ? ` (missed ${w.n} times)` : ""}`).join("\n")}

Find the patterns behind these mistakes. Reply with ONLY a JSON object:
{"summary_zh": "一两句中文总结主要问题", "patterns": [{"title_zh": "问题类型，例如：被重复词陷阱误导", "detail_zh": "中文说明，点出是哪几题"}], "words": [{"w": "an English word from these items worth learning", "zh": "中文意思"}], "next_zh": ["接下来具体怎么练，中文，可以结合听后复述、补全单词等题型"]}
Give 2 to 4 patterns, up to 8 words, and 3 next steps.`;
  try{
    const r = await askAI(prompt);
    const pats = Array.isArray(r.patterns) ? r.patterns.slice(0,4) : [], ws = Array.isArray(r.words) ? r.words.slice(0,8) : [], nx = Array.isArray(r.next_zh) ? r.next_zh.slice(0,3) : [];
    out.innerHTML = `<div class="fbk" style="margin-top:12px"><p style="margin:0 0 8px;font-weight:600">${esc(r.summary_zh||"")}</p>
      ${pats.map(p=>`<div class="fixrow"><b>${esc(p.title_zh||"")}</b><br>${esc(p.detail_zh||"")}</div>`).join("")}
      ${ws.length ? `<h4>值得记住的词</h4><div class="glist">${ws.map(x=>`<button class="gw" data-act="lk" data-w="${esc(x.w)}"><b>${esc(x.w)}</b><span>${esc(x.zh||"")}</span></button>`).join("")}</div>` : ""}
      ${nx.length ? `<h4>接下来这样练</h4><ul>${nx.map(s=>`<li>${esc(s)}</li>`).join("")}</ul>` : ""}</div>`;
    btn.textContent = "分析完成";
  }catch(e){
    out.innerHTML = `<p class="hint" style="margin:10px 0 0">${explainErr(e)}</p>`;
    btn.disabled = false;
  }
}

/* book pages */
function backbar(t, sub){ return `<div class="topbar"><button class="iconbtn" data-act="home" aria-label="返回">${ic("back",true)}</button><div class="brand" style="font-size:20px;margin-right:auto;margin-left:12px">${t}</div><span class="muted">${sub}</span></div>`; }
function vocabRow(v){
  const k = v.w.toLowerCase(), zh = vzh(v) || "点开查看释义";
  return `<div class="vrow ${v.done?"done":""}"><button class="vmain" data-act="lk" data-noadd="1" data-w="${esc(v.w)}" data-ctx="${esc(v.ctx||"")}" data-src="${esc(v.src||"")}"><b>${esc(v.w)}</b><span class="vzh">${esc(zh)}</span>${v.ctx ? `<span class="vctx">${hl(v.ctx, v.w)}</span>` : ""}<span class="vmeta">${esc(v.src||"")}${v.done ? "，已掌握" : `，熟练度 ${"●".repeat(v.lvl||0)}${"○".repeat(4-(v.lvl||0))}，${isDue(v) ? "现在该复习" : whenText(v.due) + "复习"}`}</span></button>
    <div class="vact"><button class="iconbtn" data-act="say" data-w="${esc(v.w)}" aria-label="朗读">${ic("soundOn",true)}</button><button class="iconbtn" data-act="delVocab" data-k="${esc(k)}" aria-label="删除">${ic("x",true)}</button></div></div>`;
}
function renderBook(kind, keep){
  stopAll(); G = null; hideDock(); closeSheet();
  SYNC.page = "book:" + kind; loadDict();
  const y = keep ? window.scrollY : 0;
  if(kind==="wrong"){
    const all = Object.values(S.wrong).sort((a,b)=>(a.due||0)-(b.due||0));
    const ms = MODES.filter(m=>all.some(e=>e.m===m.id));
    app.innerHTML = backbar("错题本", `${all.length} 道`) + (all.length
      ? `<div class="card anabox"><p class="hint" style="margin-top:0">答错的题自动收进来，之后再答对一次就会移出。可以按题型重练，也可以让 Claude 找出你常犯的错误类型。</p><button class="ghost wide" data-act="analyze" data-src="book">让 Claude 诊断我的弱项</button><div class="anaout"></div></div>`
      : `<div class="card empty">${MASCOT("sleep", 96)}<p style="margin:0">还没有错题。答错的题会自动收进来，答对后自动移出。</p></div>`) +
      ms.map(m=>{ const es = all.filter(e=>e.m===m.id); return `<section class="sect"><div class="sect-h"><h2>${m.name}</h2>${m.id==="off" ? `<button class="pill" data-act="official">去登记</button>` : `<button class="pill" data-act="review" data-id="${m.id}">重练 ${Math.min(es.length, m.id==="ctw" ? 3 : 10)} 道</button>`}</div><div class="panel">${es.slice(0,30).map(e=>wrongRow(Object.assign({}, e, {title:DIFF[e.d] ? DIFF[e.d].name : ""}), e.k)).join("")}</div></section>`; }).join("");
  } else {
    const all = Object.values(S.vocab).sort((a,b)=>(a.done?1:0)-(b.done?1:0) || (b.n-a.n) || (b.t-a.t));
    const active = all.filter(v=>!v.done && vzh(v)).length;
    app.innerHTML = backbar("生词本", `${all.filter(v=>!v.done).length} 个待掌握`) +
      `<div class="card"><p class="hint" style="margin-top:0">查过的词和补全单词里填错的词都会收进来。闪卡里连续答对 3 次算掌握。</p><button class="bigmain" data-act="start" data-id="voc" ${active>=4 ? "" : "disabled"}>${active>=4 ? "开始生词闪卡" : "至少 4 个有释义的生词才能开始闪卡"}</button></div>` +
      (all.length ? `<div class="panel">${all.map(vocabRow).join("")}</div>` : `<div class="card empty">${MASCOT("sleep", 96)}<p style="margin:0">生词本是空的。做完一道题后，点任意英文单词就能查释义并收进来。</p></div>`);
  }
  window.scrollTo(0, y);
}

/* vocabulary flashcards */
function vocItems(){
  const act = Object.values(S.vocab).filter(v=>!v.done && vzh(v));
  if(act.length<4) return [];
  const due = act.filter(isDue).sort((a,b)=>(a.due||0)-(b.due||0)), later = act.filter(v=>!isDue(v)).sort((a,b)=>(a.due||0)-(b.due||0));
  return shuffle(due.concat(later).slice(0,8)).map(v=>({w:v.w}));
}
function renderVoc(){
  const it = G.items[G.i], v = S.vocab[it.w.toLowerCase()];
  const right = stripPos(vzh(v));
  const pool = [...new Set(Object.values(S.vocab).filter(x=>x!==v).map(x=>stripPos(vzh(x))).concat(shuffle(Object.values(GLOSS)).slice(0,30).map(stripPos)))].filter(z=>z && z!==right);
  G.order = shuffle([{t:right, k:0}, ...shuffle(pool).slice(0,3).map(t=>({t, k:1}))]);
  G.vocRight = right;
  app.innerHTML = headHTML() + `<p class="kicker">生词闪卡，第 ${G.i+1} / ${G.items.length} 个</p>
    <div class="card"><div class="audio"><button class="playbtn" data-act="say" data-w="${esc(v.w)}" aria-label="朗读">${ic("soundOn",true)}</button><div class="who"><b style="font-family:var(--serif);font-size:30px;line-height:1.2">${esc(v.w)}</b><span>${esc(v.src||"")}${v.ok ? `，已连对 ${v.ok} 次` : ""}</span></div></div>${v.ctx ? `<p class="sh-ctx" style="margin:12px 0 0">${hl(v.ctx, v.w)}</p>` : ""}</div>
    <p class="question">它在这句话里是什么意思？</p>
    <div class="opts" id="opts">${G.order.map((o,k)=>`<button class="opt" data-act="opt" data-k="${k}"><span class="k">${"ABCD"[k]}</span><span>${esc(o.t)}</span></button>`).join("")}</div>`;
  setDock("", "", "检查", false);
  if(DIFF[S.diff].t) startTimer(Math.round(20*DIFF[S.diff].t));
}
function checkVoc(timeout){
  const it = G.items[G.i], v = S.vocab[it.w.toLowerCase()];
  const correct = G.order.findIndex(o=>o.k===0), btns = [...document.querySelectorAll(".opt")];
  btns.forEach((b,k)=>{ b.classList.add("done"); if(k===correct) b.classList.add("ok"); else if(k===G.sel) b.classList.add("bad"); });
  G.answered = true;
  const ok = G.sel===correct;
  if(v){ srsResult(v, ok); if(!ok) v.n = (v.n||0)+1; save(); }
  const r = award({units:1, right:ok?1:0, ok, fail:!ok, el:btns[correct]});
  if(!ok){ shake($("opts")); G.wrongs.push({title:"生词闪卡", sum:it.w, right:G.vocRight, yours:G.sel!=null ? G.order[G.sel].t : "没有作答", x:""}); }
  const title = ok ? (v && v.done ? "答对了，这个词已掌握" : `答对了，${whenText(v && v.due)}再复习`) : (timeout && G.sel==null ? "时间到" : "没答对，熟练度清零，稍后再考你");
  dockAfter(ok?"ok":"bad", title, r, `<span class="en">${esc(it.w)}</span>：${esc(G.vocRight)}`);
}

