/* ================= offline dictionary =================
   Data: ECDICT by Linwei (skywind3000), MIT License, Copyright (c) 2025 Linwei.
   Trimmed to the words this game uses and stored as a JSON asset of this artifact. */
const DICT_ID = "a2e1d77bd0e38c0e13b748b7dc93f6e6";
let DICT = null, dictP = null, dictFail = false;
function loadDict(){
  if(DICT) return Promise.resolve(DICT);
  if(dictP) return dictP;
  if(DICT_ID.startsWith("__") || typeof fetch!=="function"){ dictFail = true; return Promise.resolve(null); }
  dictP = (async()=>{
    try{
      let j = await IDB.get("dict:" + DICT_ID);
      if(!j){ j = await fetchFirst((window.claude ? ["toefl-dict.json", "/_blob/" + DICT_ID] : ["toefl-dict.json"]), r=>r.json()); IDB.set("dict:" + DICT_ID, j); }
      DICT = j; dictFail = false; onDictReady(); return j;
    }catch(e){ dictP = null; dictFail = true; onDictReady(); return null; }
  })();
  return dictP;
}
function onDictReady(){ const s = $("sheet"), b = $("dictBox"); if(s && b) b.innerHTML = dictHTML(s.dataset.w); }
function dictGet(w){
  if(!DICT || !w) return null;
  const k = w.toLowerCase();
  if(DICT[k]) return {w:k, e:DICT[k]};
  const tries = [k.replace(/ies$/,"y"), k.replace(/es$/,""), k.replace(/s$/,""), k.replace(/ied$/,"y"), k.replace(/ed$/,""), k.replace(/d$/,""), k.replace(/ing$/,""), k.replace(/ing$/,"e"), k.replace(/([a-z])\1ing$/,"$1"), k.replace(/([a-z])\1ed$/,"$1"), k.replace(/ly$/,""), k.replace(/ily$/,"y")];
  for(const t of tries) if(t && t!==k && DICT[t]) return {w:t, e:DICT[t], from:k};
  return null;
}
function dictZh(w){ const r = dictGet(w); return r ? String(r.e[1]||"").split("\n")[0] : ""; }
const TAGN = {toefl:"托福", ielts:"雅思", gre:"GRE", cet6:"六级", cet4:"四级", ky:"考研"};
const EXN = {p:"过去式", d:"过去分词", i:"现在分词", "3":"三单", s:"复数", r:"比较级", t:"最高级"};
function dictHTML(w){
  if(!DICT){
    return dictFail
      ? `<p class="hint" style="margin:0">离线词典没有加载成功，可以点下面的官网链接，或者直接问 Claude。</p><button class="linkbtn" data-act="dictRetry">重新加载词典</button>`
      : `<div class="ai-load"><span class="spin"></span><span>正在加载离线词典，第一次需要几秒…</span></div>`;
  }
  const r = dictGet(w);
  if(!r) return `<p class="hint" style="margin:0">离线词典没有收录这个词，可以点下面的官网链接，或者问 Claude。</p>`;
  const [ph, tr, df, ex, tags, col, ox] = r.e;
  const lemma = ((ex||"").match(/0:([a-z]+)/)||[])[1];
  const forms = (ex||"").split("/").map(x=>x.split(":")).filter(([k,v])=>EXN[k] && v).map(([k,v])=>`${EXN[k]} <b>${esc(v)}</b>`).join("，");
  const tagList = String(tags||"").split(" ").filter(t=>TAGN[t]);
  return `${r.from ? `<p class="hint" style="margin:0 0 8px">${esc(r.from)} 是 ${esc(r.w)} 的变形，下面是 ${esc(r.w)} 的释义</p>` : ""}
    <div class="dhead">${ph ? `<span class="ipa">/${esc(ph)}/</span>` : ""}${col ? `<span class="dstar" title="常用度">${"★".repeat(col)}<i>${"★".repeat(5-col)}</i></span>` : ""}${ox ? `<span class="dtag">牛津 3000</span>` : ""}${tagList.map(t=>`<span class="dtag">${TAGN[t]}</span>`).join("")}</div>
    <div class="dzh">${String(tr||"").split("\n").map(l=>`<p>${esc(l)}</p>`).join("")}</div>
    ${df ? `<div class="den lk">${String(df).split("\n").map(l=>`<p>${esc(l)}</p>`).join("")}</div>` : ""}
    ${forms ? `<p class="dforms">${forms}</p>` : ""}
    ${lemma && lemma!==r.w ? lemmaHTML(lemma) : ""}`;
}
function lemmaHTML(lemma){
  const L = DICT[lemma];
  return `<div class="dlemma"><p class="dforms" style="margin:0 0 4px">原形 <button class="linkbtn inl" data-act="lk" data-full="1" data-noadd="1" data-w="${esc(lemma)}">${esc(lemma)}</button></p>${L ? String(L[1]||"").split("\n").slice(0,2).map(l=>`<p>${esc(l)}</p>`).join("") : ""}</div>`;
}
function extLinks(w){
  const e = encodeURIComponent(w.toLowerCase());
  return `<div class="extl"><span>官方词典：</span><a href="https://www.collinsdictionary.com/dictionary/english/${e}" target="_blank" rel="noopener">柯林斯</a><a href="https://dictionary.cambridge.org/dictionary/english-chinese-simplified/${e}" target="_blank" rel="noopener">剑桥英汉</a><a href="https://www.oxfordlearnersdictionaries.com/search/english/?q=${e}" target="_blank" rel="noopener">牛津学习词典</a></div>`;
}
function askHTML(w, ctx){
  const qs = [ctx ? "它在这句话里是什么意思？" : null, "给我 3 个托福风格的例句", "它和近义词有什么区别？", "有什么好记的方法？"].filter(Boolean);
  return `<div class="ask"><h5>问 Claude</h5><div class="chipsw">${qs.map(q=>`<button class="chipw" data-act="askq" data-q="${q}">${q}</button>`).join("")}<button class="chipw" data-act="fullDict" data-w="${esc(w)}">AI 详细词典页</button></div>
    <div class="srow" style="margin-top:8px"><input class="sinput" id="askIn" placeholder="想问什么都行，比如它和 contain 的区别" enterkeyhint="send" autocomplete="off" aria-label="问 Claude"><button class="sadd" data-act="askq">问</button></div>
    <div id="askOut"></div></div>`;
}
async function askWord(q){
  const s = $("sheet"); if(!s) return;
  const w = s.dataset.w, ctx = s.dataset.ctx;
  if(!q){ const i = $("askIn"); q = i ? i.value.trim() : ""; if(!q) return; i.value = ""; }
  const box = document.createElement("div"); box.className = "qa";
  box.innerHTML = `<p class="qq">${esc(q)}</p><div class="qa-a"><div class="ai-load"><span class="spin"></span><span>Claude 正在回答…</span></div></div>`;
  $("askOut").prepend(box);
  const a = box.querySelector(".qa-a"), r = dictGet(w);
  const prompt = `You are a friendly English tutor for a Chinese-speaking student preparing for the TOEFL.
Word: "${w}"${ctx ? `\nIt appears in this sentence: "${ctx}"` : ""}${r ? `\nDictionary gloss: ${String(r.e[1]).replace(/\n/g,"; ")}` : ""}
The student asks: ${q}

用简体中文回答，英文单词和例句保留英文。简洁清楚，控制在 200 字以内，不要用 Markdown 标题、表格或项目符号。`;
  try{
    const res = await askText(prompt, ({text})=>{ a.innerHTML = `<div class="extext lk">${fmtText(text)}</div>`; });
    a.innerHTML = `<div class="extext lk">${fmtText(res.text)}</div>`;
  }catch(e){ a.innerHTML = `<p class="hint" style="margin:0">${explainErr(e)}</p>`; }
}
