/* ================= word lab ================= */
let WORDS = null, WL_TEXT = null;
function words(){
  if(WORDS) return WORDS;
  if(!WL_TEXT) return {ranked:[], rank:new Map()};
  const [a, b] = WL_TEXT.split("|"), ranked = a.split(" "), rank = new Map();
  ranked.forEach((w,i)=>rank.set(w, i)); b.split(" ").forEach(w=>{ if(!rank.has(w)) rank.set(w, 20000); });
  return WORDS = {ranked, rank};
}
const isWord = w => words().rank.has(w);
const wordPts = w => { const r = words().rank.get(w); return r<3000 ? 1 : r<8000 ? 2 : 3; };
const glossShort = w => { const z = dictZh(w) || (S.dict[w] && S.dict[w].zh) || (GLOSS[w] ? stripPos(GLOSS[w]) : ""); return z.length>24 ? z.slice(0,23)+"…" : z; };

/* synonym pairs: [word, synonym, 中文] */
const SYN = {
n:[["abundant","plentiful","丰富的"],["accurate","precise","准确的"],["assist","help","帮助"],["brief","short","简短的"],["consume","use up","消耗"],["crucial","essential","至关重要的"],["decline","decrease","下降"],["demonstrate","show","证明；展示"],["enormous","huge","巨大的"],["evident","obvious","明显的"],["frequent","common","频繁的"],["gradual","slow","逐渐的"],["obtain","get","获得"],["rapid","fast","迅速的"],["reside","live","居住"],["select","choose","选择"],["sufficient","enough","足够的"],["vary","differ","变化；不同"],["vital","necessary","必不可少的"],["modify","change","修改"]],
h:[["ambiguous","unclear","模糊的"],["anticipate","expect","预期"],["comprehensive","thorough","全面的"],["constrain","limit","限制"],["contradict","oppose","与……矛盾"],["deteriorate","worsen","恶化"],["diminish","reduce","减少"],["distinct","separate","截然不同的"],["enhance","improve","提高"],["feasible","possible","可行的"],["inevitable","unavoidable","不可避免的"],["inherent","built-in","固有的"],["notion","idea","概念"],["prevalent","widespread","普遍的"],["prominent","noticeable","显著的"],["reinforce","strengthen","加强"],["scarce","rare","稀少的"],["subsequent","following","随后的"],["substantial","considerable","大量的"],["undermine","weaken","削弱"]],
x:[["ameliorate","improve","改善"],["arbitrary","random","任意的"],["conspicuous","noticeable","显眼的"],["corroborate","confirm","证实"],["disparate","different","迥异的"],["elusive","hard to catch","难以捉摸的"],["exacerbate","worsen","加剧"],["impede","hinder","阻碍"],["incessant","constant","不停的"],["meticulous","careful","一丝不苟的"],["negligible","tiny","可忽略的"],["obsolete","outdated","过时的"],["paradigm","model","范式"],["pervasive","widespread","遍布的"],["plausible","believable","看似合理的"],["proliferate","multiply","激增"],["robust","strong","强健的"],["tenuous","weak","站不住脚的"],["ubiquitous","everywhere","无处不在的"],["viable","workable","可行的"]]
};

/* word forms: s = sentence with ___, b = base word, a = accepted answers */
DATA.wfm = {
n:[
 {s:"The ___ of the bridge took three years.", b:"construct", a:["construction"], x:"the 之后、of 之前要用名词。"},
 {s:"She spoke ___ about her research.", b:"confident", a:["confidently"], x:"修饰动词 spoke 要用副词。"},
 {s:"Many students find statistics ___.", b:"challenge", a:["challenging"], x:"find + 宾语 + 形容词，表示“觉得……很难”。"},
 {s:"The museum has ___ its opening hours.", b:"extend", a:["extended"], x:"has 后面接过去分词，构成现在完成时。"},
 {s:"Regular exercise ___ the risk of heart disease.", b:"reduce", a:["reduces"], x:"主语是单数，一般现在时动词加 -s。"},
 {s:"His ___ to help others impressed everyone.", b:"willing", a:["willingness"], x:"所有格 His 后面要用名词。"},
 {s:"The results were ___ different from what we expected.", b:"complete", a:["completely"], x:"修饰形容词 different 要用副词。"},
 {s:"Several ___ were interviewed for the study.", b:"participate", a:["participants"], x:"Several 后面接可数名词复数，指“参与者”。"},
 {s:"The weather was ___ for a picnic.", b:"perfection", a:["perfect"], x:"be 动词后用形容词作表语。"},
 {s:"We need to ___ the main ideas before the exam.", b:"summary", a:["summarize","summarise"], x:"to 后面用动词原形。"}
],
h:[
 {s:"The committee reached a ___ after hours of discussion.", b:"decide", a:["decision"], x:"冠词 a 后面要名词，reach a decision 是固定搭配。"},
 {s:"These findings are ___ significant.", b:"statistics", a:["statistically"], x:"修饰形容词 significant 用副词，statistically significant 统计学上显著。"},
 {s:"Water ___ the soil, making it easier to dig.", b:"soft", a:["softens"], x:"这里需要谓语动词“使变软”，主语单数加 -s。"},
 {s:"The ___ of the experiment depends on careful planning.", b:"succeed", a:["success"], x:"the 之后要名词。"},
 {s:"The professor emphasized the ___ of citing sources.", b:"important", a:["importance"], x:"the ___ of 结构里要名词。"},
 {s:"Researchers have ___ several factors that affect sleep.", b:"identity", a:["identified"], x:"have 后接过去分词，identity 是名词，动词是 identify。"},
 {s:"The new policy had ___ consequences that nobody predicted.", b:"intend", a:["unintended"], x:"前缀 un- 表示否定，“没有预料到的”后果。"},
 {s:"Prices rose ___ during the war.", b:"dramatic", a:["dramatically"], x:"修饰动词 rose 要用副词。"},
 {s:"The ___ of rainfall varies from region to region.", b:"distribute", a:["distribution"], x:"the 之后要名词。"},
 {s:"Her argument was ___ supported by evidence.", b:"strong", a:["strongly"], x:"修饰过去分词 supported 要用副词。"}
],
x:[
 {s:"The ___ of ancient texts requires specialized training.", b:"interpret", a:["interpretation"], x:"the 之后要名词。"},
 {s:"Critics questioned the ___ of the survey’s methods.", b:"valid", a:["validity"], x:"形容词 valid 的名词形式是 validity。"},
 {s:"The two theories are ___ incompatible.", b:"fundamental", a:["fundamentally"], x:"修饰形容词 incompatible 用副词。"},
 {s:"Rising sea levels pose a ___ threat to coastal cities.", b:"grow", a:["growing"], x:"现在分词作定语，表示“日益严重的”。"},
 {s:"The data were ___ by an independent team.", b:"analysis", a:["analyzed","analysed"], x:"被动语态 were + 过去分词，名词 analysis 对应动词 analyze。"},
 {s:"Her ___ of the problem was remarkably clear.", b:"analyze", a:["analysis"], x:"所有格 Her 后要名词。"},
 {s:"The economy showed signs of ___ after the recession.", b:"recover", a:["recovery"], x:"介词 of 后面要名词。"},
 {s:"The team worked to ___ the impact of the flood.", b:"minimum", a:["minimize","minimise"], x:"to 后面要动词原形，minimum 的动词是 minimize。"},
 {s:"This approach is ___ more efficient than the old one.", b:"consider", a:["considerably"], x:"修饰比较级 more efficient 用副词 considerably。"},
 {s:"The study revealed a ___ between diet and memory.", b:"correlate", a:["correlation"], x:"冠词 a 后要名词，a correlation between A and B。"},
 {s:"Early humans proved remarkably ___ to new environments.", b:"adapt", a:["adaptable","adaptive","adapted"], x:"proved 后接形容词，表示“适应力强的”。"}
]};

/* ---------- Complete the Words hint ---------- */
const hintCost = () => Math.round(5*DIFF[S.diff].mult);
function ctwHint(){
  if(!G || G.answered) return;
  if(S.diff==="x" && (G.hints||0)>=3){ toast("Extreme 每段最多 3 次提示"); return; }
  const ins = [...app.querySelectorAll(".blank input")];
  const wrong = i => i.value.toLowerCase()!==i.closest(".blank").dataset.ans.toLowerCase();
  const inp = (G.focusInp && ins.includes(G.focusInp) && wrong(G.focusInp)) ? G.focusInp : ins.find(wrong);
  if(!inp) return;
  const ans = inp.closest(".blank").dataset.ans, v = inp.value.toLowerCase();
  let j = 0; while(j<v.length && v[j]===ans[j].toLowerCase()) j++;
  inp.value = ans.slice(0, j+1); paint(inp);
  const c = hintCost();
  G.hints = (G.hints||0) + 1; G.hintSpent = (G.hintSpent||0) + c; G.xp -= c;
  popAt(altBtn, "−" + c); SFX.tap();
  mainBtn.disabled = !ctwReady();
  altBtn.textContent = S.diff==="x" ? `提示（还剩 ${3-G.hints} 次）` : `提示 −${c} XP`;
}

/* ---------- brainstorm: prefix or hidden letters ---------- */
function stormPrompt(mode){
  const top = words().ranked.slice(0, 9000), cnt = new Map();
  const [minN, maxN] = {n:[40,400], h:[20,60], x:[10,25]}[S.diff];
  if(mode==="pfx"){ const L = S.diff==="n" ? 2 : 3; top.forEach(w=>{ if(w.length>=L+2){ const p = w.slice(0,L); cnt.set(p, (cnt.get(p)||0)+1); } }); }
  else top.forEach(w=>{ const seen = new Set(); for(let i=1; i+3<=w.length-1; i++){ const f = w.slice(i,i+3); if(!seen.has(f)){ seen.add(f); cnt.set(f, (cnt.get(f)||0)+1); } } });
  const ok = [...cnt].filter(([,c])=>c>=minN && c<=maxN);
  return ok.length ? pickOne(ok)[0] : (mode==="pfx" ? "con" : "ati");
}
const stormFits = (w, mode, p) => mode==="pfx" ? (w.startsWith(p) && w.length>p.length) : w.slice(1).includes(p);
function renderStorm(){
  const mode = G.m.id;
  if(!G.storm) G.storm = {p:stormPrompt(mode), found:[], finished:false};
  const p = G.storm.p;
  app.innerHTML = headHTML() + `<p class="kicker">${G.m.name}，${DIFF[S.diff].name}</p>
    <div class="card storm"><p class="hint" style="margin:0">${mode==="pfx" ? "在时间内写出尽可能多以它开头的单词" : "写出尽可能多含有这组字母的单词，这组字母不能出现在词首"}</p>
    <div class="pat">${mode==="pfx" ? `${p}<i>…</i>` : `<i>…</i>${p}<i>…</i>`}</div>
    <div class="srow"><input class="sinput" id="sin" value="${mode==="pfx" ? p : ""}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="输入单词"><button class="sadd" data-act="stormAdd">添加</button></div>
    <p class="smsg" id="smsg">回车或点“添加”提交。越少见的词分越高。</p></div>
    <div class="lk" id="found"></div>`;
  setDock("", "", "结束本轮", true);
  startTimer({n:90, h:60, x:45}[S.diff]);
  setTimeout(()=>{ const i = $("sin"); if(i) i.focus(); }, 60);
}
function stormAdd(){
  const st = G.storm; if(!st || st.finished) return;
  const inp = $("sin"), msg = $("smsg"), mode = G.m.id, p = st.p;
  const w = inp.value.trim().toLowerCase().replace(/[^a-z]/g, "");
  if(!w || (mode==="pfx" && w===p)) return;
  let err = "";
  if(mode==="pfx" && !w.startsWith(p)) err = `要以 ${p} 开头`;
  else if(mode==="ifx" && !w.slice(1).includes(p)) err = w.startsWith(p) ? `${p} 不能放在词首` : `要包含 ${p}`;
  else if(st.found.some(f=>f.w===w)) err = "这个词已经写过了";
  else if(!isWord(w)) err = "词表里没有这个词，检查一下拼写";
  if(err){
    G.combo = 0; updateHead(); SFX.bad(); shake(inp.parentNode);
    msg.textContent = err; msg.className = "smsg bad";
    if(err==="这个词已经写过了"){ inp.value = mode==="pfx" ? p : ""; }
    inp.focus(); return;
  }
  const pts = wordPts(w);
  G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
  const base = Math.round(pts*4*DIFF[S.diff].mult), bonus = Math.round(base*(comboMult()-1)), gain = base + bonus;
  G.xp += gain; G.xpBase += base; G.xpBonus += bonus;
  st.found.push({w, pts});
  SFX.ok(G.combo); buzz(15); popAt(inp, "+" + gain); updateHead();
  msg.textContent = pts===3 ? `少见词！${w} +${gain}` : pts===2 ? `不错，${w} +${gain}` : `${w} +${gain}`; msg.className = "smsg ok";
  drawFound();
  inp.value = mode==="pfx" ? p : ""; inp.focus();
}
function drawFound(){
  const st = G.storm, el = $("found"); if(!el) return;
  el.innerHTML = st.found.length ? `<div class="sect-h" style="margin-top:4px"><h2>已写出 ${st.found.length} 个</h2><span>${st.found.reduce((a,f)=>a+f.pts,0)} 分</span></div>
    <div class="fchips">${st.found.slice().reverse().map(f=>`<span class="fchip p${f.pts}">${f.w}<b>+${f.pts}</b></span>`).join("")}</div>` : "";
}
function stormFinish(){
  const st = G.storm; if(!st || st.finished) return;
  st.finished = true; stopTimer(); G.answered = true;
  const inp = $("sin"); if(inp){ inp.disabled = true; inp.blur(); }
  const n = st.found.length, target = {n:12, h:8, x:6}[S.diff];
  G.units = target; G.right = Math.min(n, target);
  G.res[0] = n>=target ? "ok" : n>=target/2 ? "mid" : "bad";
  const mode = G.m.id, p = st.p, have = new Set(st.found.map(f=>f.w)), list = [];
  let total = 0;
  for(const w of words().ranked){
    if(!stormFits(w, mode, p)) continue;
    total++;
    if(list.length>=36 || have.has(w)) continue;
    const pool = list.concat([...have]);
    if(pool.some(b=>w===b+"s" || w===b+"es" || w===b+"ed" || w===b+"d" || w===b+"ing" || w===b.replace(/e$/,"")+"ing" || w===b+"ly")) continue;
    list.push(w);
  }
  $("found").insertAdjacentHTML("afterend", `<div class="card"><h4 class="ana-h">常用词里还有这些</h4><p class="hint" style="margin-top:0">按使用频率排序，常用词表里一共 ${total} 个符合的词。点任意一个看完整释义、例句和词族。</p>
    <div class="glist">${list.map(w=>`<button class="gw" data-act="lk" data-full="1" data-w="${w}"><b>${w}</b><span>${glossShort(w) || "点开看释义"}</span></button>`).join("")}</div></div>`);
  updateHead();
  const pts = st.found.reduce((a,f)=>a+f.pts,0);
  setDock(n>=target ? "ok" : n>=target/2 ? "mid" : "bad", `<h3>写出 ${n} 个词，${pts} 分</h3><p>${n>=target ? "很能想！" : `目标是 ${target} 个。`}往下看没想到的常用词，点开就是词典页。</p>`, "查看结果", true);
}

/* ---------- dictation ---------- */
function dicItems(){
  const [a, b, minL] = {n:[800,4500,5], h:[2500,8500,6], x:[6000,13304,7]}[S.diff];
  return shuffle(words().ranked.slice(a, b).filter(w=>w.length>=minL)).slice(0, 10).map(w=>({w}));
}
function renderDic(){
  const w = G.items[G.i].w;
  G.dicPlays = 0;
  app.innerHTML = headHTML() + `<p class="kicker">听音拼写，第 ${G.i+1} / ${G.items.length} 个</p>
    <div class="card"><div class="audio"><button class="playbtn" id="playBtn" data-act="play" aria-label="播放" ${canSpeak() ? "" : "disabled"}>${ic("play")}</button><div class="who"><b>听这个词，把它拼出来</b><span id="aud-sub">${canSpeak() ? (S.diff==="n" ? "可以多听几遍" : "最多播放 2 次") : "这台设备不支持朗读"}</span>${WAVE}</div></div></div>
    ${S.diff!=="x" ? `<p class="hint">共 ${w.length} 个字母</p>` : `<p class="hint">Extreme 不提示字母数</p>`}
    <input class="sinput big" id="din" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="在这里拼写" aria-label="拼写">
    <div id="spell"></div>`;
  setDock("", "", "检查", false);
}
function playDic(){
  const w = G.items[G.i].w, pb = $("playBtn");
  if(G.answered){ speakSeq([["W", w]]); return; }
  if(S.diff!=="n" && G.dicPlays>=2) return;
  G.dicPlays++;
  pb.disabled = true; $("wave").classList.add("on");
  const it = G.items[G.i];
  speakSeq([["W", w]], ()=>{
    if(!G || G.items[G.i]!==it) return;
    $("wave").classList.remove("on");
    const left = S.diff==="n" ? null : 2 - G.dicPlays;
    pb.disabled = left===0; pb.innerHTML = ic("replay", true);
    $("aud-sub").textContent = left==null ? "可以再听" : left ? `还能再听 ${left} 次` : "已用完播放次数";
    if(G.dicPlays===1 && !G.answered){ const t = {h:20, x:15}[S.diff]; if(t) startTimer(t); }
    const i = $("din"); if(i) i.focus();
  });
}
function checkDic(timeout){
  const w = G.items[G.i].w, inp = $("din"), typed = inp.value.trim().toLowerCase();
  inp.readOnly = true; inp.blur(); G.answered = true;
  const ok = typed===w;
  $("spell").innerHTML = `<div class="spell">${[...w].map((c,j)=>`<span class="${typed[j]===c ? "hit" : "miss"}">${c}</span>`).join("")}</div>`;
  if(!ok) addVocab(w, "", "听音拼写");
  const r = award({units:1, right:ok?1:0, ok, fail:!ok, el:inp});
  if(!ok) shake(inp);
  const pb = $("playBtn"); if(pb && canSpeak()) pb.disabled = false;
  dockAfter(ok?"ok":"bad", ok ? (G.combo>=3 ? `拼对了，${G.combo} 连击` : "拼对了") : (timeout && !typed ? "时间到" : "拼错了，已加入生词本"),
    r, `${ok ? "" : `你拼的：${esc(typed || "（空）")}<br>`}<button class="linkbtn" data-act="lk" data-full="1" data-w="${w}">看 ${w} 的释义和例句</button>`);
}

/* ---------- synonym match ---------- */
function renderMatch(){
  const board = G.items[G.i];
  G.mt = {sel:null, done:new Set(), miss:new Set()};
  const L = shuffle(board.map((p,k)=>({t:p[0], k}))), R = shuffle(board.map((p,k)=>({t:p[1], k})));
  app.innerHTML = headHTML() + `<p class="kicker">同义词配对，第 ${G.i+1} / ${G.items.length} 组</p><h2 class="q-title">把意思相近的词两两配对</h2>
    <div class="mgrid" id="mgrid"><div class="mcol">${L.map(x=>`<button class="mtile" data-act="mt" data-side="L" data-k="${x.k}">${x.t}</button>`).join("")}</div>
    <div class="mcol">${R.map(x=>`<button class="mtile" data-act="mt" data-side="R" data-k="${x.k}">${x.t}</button>`).join("")}</div></div><div id="mres"></div>`;
  setDock("", `<p>点一个词，再点另一列里和它意思最接近的词。${DIFF[S.diff].hearts ? "配错会扣命。" : ""}</p>`, "下一组", false);
  const t = {h:45, x:30}[S.diff]; if(t) startTimer(t);
}
function matchTap(b){
  const M = G.mt; if(!M || G.answered || b.classList.contains("gone")) return;
  if(!M.sel || M.sel.dataset.side===b.dataset.side){ if(M.sel) M.sel.classList.remove("sel"); M.sel = b; b.classList.add("sel"); SFX.tap(); return; }
  const a = M.sel; M.sel = null; a.classList.remove("sel");
  const k = +b.dataset.k;
  if(+a.dataset.k===k){
    a.classList.add("gone"); b.classList.add("gone"); M.done.add(k);
    const first = !M.miss.has(k);
    award({units:1, right:first?1:0, ok:first, fail:false, el:b});
    if(M.done.size===G.items[G.i].length) matchDone();
  } else {
    [a,b].forEach(x=>{ x.classList.add("wrongt"); setTimeout(()=>x.classList.remove("wrongt"), 450); });
    M.miss.add(+a.dataset.k); M.miss.add(k);
    award({units:0, right:0, ok:false, fail:true, el:b});
    shake($("mgrid"));
    if(G.crashed) matchDone();
  }
}
function matchDone(){
  if(G.answered) return;
  stopTimer(); G.answered = true;
  const board = G.items[G.i], M = G.mt;
  board.forEach((_,k)=>{ if(!M.done.has(k)){ G.units++; M.miss.add(k); } });
  G.res[G.i] = M.miss.size===0 ? "ok" : M.miss.size<=2 ? "mid" : "bad"; updateHead();
  document.querySelectorAll(".mtile").forEach(t=>t.disabled = true);
  $("mres").innerHTML = `<div class="card"><h4 class="ana-h">这一组的答案</h4><div class="glist">${board.map((p,k)=>`<button class="gw ${M.miss.has(k)?"bad":""}" data-act="lk" data-full="1" data-w="${p[0]}"><b>${p[0]} ≈ ${p[1]}</b><span>${p[2]}</span></button>`).join("")}</div><p class="hint" style="margin:10px 0 0">点词看完整释义。</p></div>`;
  const last = G.i===G.items.length-1 || G.crashed;
  setDock(M.miss.size===0 ? "ok" : M.miss.size<=2 ? "mid" : "bad", `<h3>${M.miss.size===0 ? "全部一次配对" : `${board.length - M.miss.size} / ${board.length} 一次配对`}</h3><p>标红的是配错过或没配上的。${G.crashed ? "<br><b>3 条命用完了，本轮结束。</b>" : ""}</p>`, last ? "查看结果" : "下一组", true);
}

/* ---------- word forms ---------- */
function renderForm(){
  const it = G.items[G.i];
  app.innerHTML = headHTML() + `<p class="kicker">词形变换${G.review ? "，错题重练" : ""}，第 ${G.i+1} / ${G.items.length} 题</p><h2 class="q-title">把括号里的词变成合适的形式</h2>
    <div class="card passage lk" id="qcard">${it.s.replace("___", `<span class="gap">（${it.b}）</span>`)}</div>
    <input class="sinput big" id="fin" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="填写 ${it.b} 的正确形式" aria-label="答案">`;
  setDock("", "", "检查", false);
  const t = {h:40, x:30}[S.diff]; if(t) startTimer(t);
}
function checkForm(timeout){
  const it = G.items[G.i], inp = $("fin"), typed = inp.value.trim().toLowerCase(), ref = G.refs[G.i];
  inp.readOnly = true; inp.blur(); G.answered = true;
  const ok = it.a.includes(typed), ans = it.a[0], filled = it.s.replace("___", ans);
  $("qcard").innerHTML = esc(it.s).replace("___", `<span class="gap ${ok?"ok":"bad"}">${ans}</span>`);
  if(!ok){ addVocab(ans, filled, "词形变换"); const w = {sum:it.s.replace("___", `(${it.b})`), right:ans, yours:typed || "（空）"}; addWrong(ref, w); G.wrongs.push(Object.assign({title:"词形变换", x:it.x}, w)); }
  else fixWrong(ref);
  const r = award({units:1, right:ok?1:0, ok, fail:!ok, el:inp});
  if(!ok) shake(inp);
  dockAfter(ok?"ok":"bad", ok ? (G.combo>=3 ? `答对了，${G.combo} 连击` : "答对了") : (timeout && !typed ? "时间到" : "不对"),
    r, `${ok ? "" : `你填的：${esc(typed || "（空）")}<br>`}正确：<span class="en lk">${ans}</span>${it.a.length>1 ? `（也可以写 ${it.a.slice(1).join("、")}）` : ""}<br>${it.x}`);
}

/* ---------- full dictionary entry in the word sheet ---------- */
function fullHTML(d){
  const senses = Array.isArray(d.senses) ? d.senses.slice(0,3) : [];
  const list = a => Array.isArray(a) ? a.slice(0,6) : [];
  const chips = a => list(a).map(x=>{ const w = String(x).split(/[\s(（]/)[0]; return `<button class="chipw" data-act="lk" data-full="1" data-noadd="1" data-w="${esc(w)}">${esc(x)}</button>`; }).join("");
  return `${d.ipa || d.forms ? `<p class="ipa">${esc(d.ipa||"")}${d.forms ? `<span>${esc(d.forms)}</span>` : ""}</p>` : ""}
    ${senses.map((s,j)=>`<div class="sense"><p class="def"><b>${j+1}</b><span class="pos">${esc(s.pos||"")}</span><span class="lk">${esc(s.def_en||"")}</span></p><p class="szh">${esc(s.zh||"")}</p>${list(s.ex).slice(0,2).map(e=>`<p class="sh-ex lk">${esc(e)}</p>`).join("")}</div>`).join("")}
    ${list(d.collocations).length ? `<h5>常见搭配</h5><p class="coll lk">${list(d.collocations).map(esc).join("；")}</p>` : ""}
    ${list(d.family).length ? `<h5>词族</h5><div class="chipsw">${chips(d.family)}</div>` : ""}
    ${list(d.synonyms).length ? `<h5>近义词</h5><div class="chipsw">${chips(d.synonyms)}</div>` : ""}
    ${d.tip_zh ? `<p class="sh-note" style="margin-top:10px">${esc(d.tip_zh)}</p>` : ""}
    <p class="hint" style="margin:10px 0 0">释义和例句由 Claude 编写，不是任何出版词典的原文，偶尔可能有误。</p>`;
}
function showFull(w){
  const out = $("askOut"); if(!out) return;
  let box = $("fullBox");
  if(!box){ box = document.createElement("div"); box.className = "qa"; box.id = "fullBox"; out.prepend(box); }
  const k = w.toLowerCase(), d = S.dict[k];
  if(d && d.full){ box.innerHTML = `<p class="qq">AI 详细词典页</p>${fullHTML(d.full)}`; return; }
  box.innerHTML = `<p class="qq">AI 详细词典页</p><div class="ai-load" id="fullLoad"><span class="spin"></span><span>Claude 正在编写词典页…</span></div>`;
  fetchFull(w);
}
async function fetchFull(w){
  const k = w.toLowerCase();
  const live = () => $("sheet") && $("sheet").dataset.k===k;
  try{
    const r = await askAI(`You are writing an entry for an original English learner's dictionary for a Chinese-speaking student preparing for the TOEFL. Write your own wording; do not copy any published dictionary.
Word: "${w}"
Reply with ONLY a JSON object:
{"lemma": "dictionary form", "ipa": "/American IPA/", "forms": "inflected forms such as 'contains, containing, contained', or empty", "senses": [{"pos": "n. / v. / adj. / adv. ...", "def_en": "a full-sentence definition in simple English, for example 'If something contains something else, it has it inside it.'", "zh": "中文释义", "ex": ["two natural example sentences, one academic if possible"]}], "collocations": ["common collocations"], "family": ["related forms with part of speech, e.g. 'containment (n.)'"], "synonyms": ["close synonyms"], "tip_zh": "一句中文学习提示：易混词、用法或记忆方法"}
Give 1 to 3 senses, most common first; up to 5 collocations, 5 family words and 4 synonyms.`);
    if(!r || !Array.isArray(r.senses)) throw {code:"empty"};
    const d = S.dict[k] || {};
    d.full = r; d.t = Date.now();
    if(!d.zh && r.senses[0]){ d.zh = r.senses[0].zh; d.pos = r.senses[0].pos; d.lemma = r.lemma; }
    S.dict[k] = d;
    if(S.vocab[k] && !S.vocab[k].zh) S.vocab[k].zh = `${d.pos||""} ${d.zh||""}`.trim();
    save();
    const fbx = $("fullBox"); if(live() && fbx) fbx.innerHTML = `<p class="qq">AI 详细词典页</p>${fullHTML(r)}`;
  }catch(e){
    const l = $("fullLoad");
    if(l && live()) l.outerHTML = `<p class="hint">${e && e.code==="not_granted" ? "需要允许页面调用 Claude 才能编写词典页。" : e && e.code==="unavailable" ? "这里用不了 Claude 查词。" : "没有取到词典页，稍后再试一次。"}</p>`;
  }
}
