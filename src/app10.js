/* ================= my question bank: material the user pastes in themselves ================= */
const MY_TYPES = {
  ctw:{name:"补全单词", mode:"myctw", hint:"粘贴一段 70 到 100 词的英文段落，第一句保持完整，系统会自动从第二句起隔一个词挖空，最多 10 个空。"},
  rep:{name:"听后复述", mode:"myrep", hint:"每行一句，建议 7 句、由短到长。朗读用手机自带声音。"},
  read:{name:"阅读选择题", mode:"myread", hint:"上面贴文章，下面按格式写题目。"},
  listen:{name:"听力选择题", mode:"mylisten", hint:"上面贴听力原文（会用朗读声音播放，不显示文字），下面按格式写题目。"},
  bas:{name:"连词成句", mode:"mybas", hint:"每两行一组：第一行 A 说的话，第二行 B 的回答（会被打乱成词块）。"}
};
const QFORMAT = `1. What is the main purpose of the notice?
A. To announce a new rule
B. To warn about a closure *
C. To ask for volunteers
D. To explain a fee
解析：第二句说……（可不写）`;
/* "Woman: ..." / "M: ..." lines get different voices */
function speakLines(text){
  const out = [];
  String(text).split(/\r?\n/).map(l=>l.trim()).filter(Boolean).forEach(l=>{
    const m = l.match(/^(woman|female|w|man|male|m|professor|teacher|lecturer|student|narrator|女|男|教授|学生|旁白)\s*[:：]\s*(.+)$/i);
    if(m){ const k = m[1].toLowerCase(); out.push([/^(woman|female|w|女)$/.test(k) ? "W" : /^(man|male|m|男)$/.test(k) ? "M" : /^(professor|teacher|lecturer|教授)$/.test(k) ? "P" : "N", m[2]]); }
    else if(out.length && !/[.!?]["’”]?$/.test(out[out.length-1][1])) out[out.length-1][1] += " " + l;
    else out.push(["N", l]);
  });
  return out.length ? out : [["N", text]];
}
const clean = s => String(s||"").replace(/[<>]/g, "");
function myList(kind){ S.mine = S.mine || {}; return Object.values(S.mine).filter(x=>x.kind===kind).sort((a,b)=>b.t-a.t); }
function parseQs(src){
  const qs = []; let cur = null;
  const lines = String(src).split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
  for(const l of lines){
    let m;
    if((m = l.match(/^(?:\d+\s*[.、)）]|Q\s*\d*\s*[:：.]|问题\s*\d*\s*[:：])\s*(.+)$/i)) && !/^[A-Da-d]\s*[.、)）]/.test(l)){ cur = {q:m[1], o:[], a:-1, x:""}; qs.push(cur); continue; }
    if(!cur) continue;
    if((m = l.match(/^[(（]?([A-Da-d])[)）]?\s*[.、)）:：]?\s+(.+)$/)) || (m = l.match(/^([A-Da-d])[.、)）]\s*(.+)$/))){
      let t = m[2], ok = false;
      if(/\s*(\*|（正确）|\(correct\)|✓)\s*$/i.test(t)){ ok = true; t = t.replace(/\s*(\*|（正确）|\(correct\)|✓)\s*$/i, ""); }
      cur.o.push(t); if(ok) cur.a = cur.o.length-1; continue;
    }
    if((m = l.match(/^(?:答案|answer)\s*[:：]?\s*([A-Da-d])\b/i))){ cur.a = "abcd".indexOf(m[1].toLowerCase()); continue; }
    if((m = l.match(/^(?:解析|explanation|说明)\s*[:：]\s*(.*)$/i))){ cur.x = m[1]; continue; }
    if(cur.o.length===0) cur.q += " " + l;
  }
  return qs.filter(q=>q.o.length>=2 && q.a>=0 && q.a<q.o.length);
}
function myItems(m){
  const id = m.id, R = [], items = [];
  const kind = {myctw:"ctw", myrep:"rep", myread:"read", mylisten:"listen", mybas:"bas"}[id];
  let list = myList(kind);
  if(G.onlyId) list = list.filter(x=>x.id===G.onlyId);
  if(kind==="ctw") shuffle(list).slice(0,3).forEach(x=>{ items.push({text:x.text}); R.push({m:id, d:"my", gi:x.id}); });
  if(kind==="rep"){ const x = list[0] && (G.onlyId ? list[0] : pickOne(list)); if(x){ G.scene = {pic:"📝", place:x.title || "我的复述", who:"我的题库"}; x.lines.forEach((l,li)=>{ items.push(l); R.push({m:id, d:"my", gi:x.id, li}); }); } }
  if(kind==="read" || kind==="listen") (G.onlyId ? list : shuffle(list).slice(0,2)).forEach(x=>{ const doc = {h:x.title || "我的材料", t:x.text, title:x.title || "我的听力", lines:speakLines(x.text), qs:x.qs}; x.qs.forEach((q,qi)=>{ items.push({g:x.id, k:qi, total:x.qs.length, doc, q:q.q, o:q.o, a:q.a, x:q.x || "（自建题目没有写解析，可以点“让 Claude 讲讲为什么错”）"}); R.push({m:id, d:"my", gi:x.id, qi}); }); });
  if(kind==="bas") shuffle(list).slice(0,10).forEach(x=>{ items.push({p:x.p, a:x.a, chunks:x.chunks, tmpl:x.tmpl}); R.push({m:id, d:"my", gi:x.id}); });
  G.refs = R; return items;
}
function myFromRef(r){
  const x = (S.mine||{})[r.gi]; if(!x) return null;
  if(r.m==="myctw") return {text:x.text};
  if(r.m==="myrep") return x.lines[r.li] || null;
  if(r.m==="mybas") return {p:x.p, a:x.a, chunks:x.chunks, tmpl:x.tmpl};
  const q = x.qs && x.qs[r.qi]; if(!q) return null;
  return {g:"r"+refKey(r), k:0, total:1, doc:{h:x.title||"我的材料", t:x.text, title:x.title||"我的听力", lines:speakLines(x.text)}, q:q.q, o:q.o, a:q.a, x:q.x||""};
}
function renderMine(){
  stopAll(); G = null; hideDock(); closeSheet(); closeOff();
  SYNC.page = "mine";
  const total = Object.keys(S.mine||{}).length;
  app.innerHTML = backbar("我的题库", `${total} 份材料`) + `
    <section class="buddy" style="margin-top:4px">${MASCOT("wow", 84)}<div class="bub"><p>把你手头的练习材料粘贴进来，就能用游戏里的模式来练：自动挖空、朗读复述、选择题、连词成句都可以。</p><button class="bubbtn" data-act="smart">智能识别 PDF 文字</button> <button class="bubbtn alt" data-act="myAdd" data-k="ctw">手动添加</button></div></section>
    ${Object.entries(MY_TYPES).map(([k,t])=>{ const L = myList(k); return `<section class="sect"><div class="sect-h"><h2>${t.name}</h2><span>${L.length ? `<button class="pill" data-act="start" data-id="${t.mode}">练全部</button>` : ""} <button class="pill" data-act="myAdd" data-k="${k}">添加</button></span></div>
      ${L.length ? `<div class="panel">${L.map(x=>`<div class="mrow"><span class="mt"><b>${esc(x.title || (x.text||x.p||"").slice(0,40))}</b><small>${k==="rep" ? `${x.lines.length} 句` : (k==="read"||k==="listen") ? `${x.qs.length} 道题` : k==="ctw" ? `${wordCount(x.text)} 词` : esc(x.a)}</small></span><button class="pill" data-act="myPlay" data-id="${x.id}">练</button><button class="iconbtn" data-act="myDel" data-id="${x.id}" aria-label="删除">${ic("x",true)}</button></div>`).join("")}</div>`
        : `<div class="card"><p class="hint" style="margin:0">${t.hint}</p></div>`}</section>`; }).join("")}
    <p class="foot">这些内容只存在你自己的账号和设备里。</p>`;
  window.scrollTo(0,0);
}
function myAddForm(kind){
  const t = MY_TYPES[kind];
  offOverlay(`<div class="sh-top"><b class="sh-w" style="font-family:var(--display);font-size:24px">添加材料</b><button class="iconbtn" data-act="offClose" aria-label="关闭">${ic("x",true)}</button></div>
    <div class="seg" style="flex-wrap:wrap;border-radius:14px">${Object.entries(MY_TYPES).map(([k,x])=>`<button data-act="myAdd" data-k="${k}" class="${k===kind?"on":""}">${x.name}</button>`).join("")}</div>
    <p class="hint" style="margin:10px 0 0">${t.hint}</p>
    ${kind!=="bas" ? `<label class="fld">标题（可不填）<input class="sinput" id="myTitle"></label>` : ""}
    ${kind==="ctw" ? `<label class="fld">段落<textarea class="sinput" id="myText" rows="7" placeholder="Paste an English paragraph here."></textarea></label>` : ""}
    ${kind==="rep" ? `<label class="fld">句子（每行一句）<textarea class="sinput" id="myText" rows="8"></textarea></label>` : ""}
    ${kind==="read" || kind==="listen" ? `<label class="fld">${kind==="read" ? "文章" : "听力原文"}<textarea class="sinput" id="myText" rows="6"></textarea></label><label class="fld">题目（正确选项后面加 *，或者另起一行写“答案：B”）<textarea class="sinput" id="myQs" rows="8" placeholder="${esc(QFORMAT)}"></textarea></label>` : ""}
    ${kind==="bas" ? `<label class="fld">对话（每两行一组）<textarea class="sinput" id="myText" rows="8" placeholder="Did you finish the lab report?&#10;I still need to add the results section."></textarea></label>` : ""}
    <p class="hint" id="myMsg" style="margin:8px 0 0"></p>
    <button class="main" style="width:100%;margin-top:10px" data-act="mySave" data-k="${kind}">保存</button>`);
}
function mySave(kind){
  const txt = clean($("myText") ? $("myText").value : "").trim(), title = clean($("myTitle") ? $("myTitle").value : "").trim();
  const msg = t => { $("myMsg").textContent = t; $("myMsg").style.color = "var(--red)"; };
  S.mine = S.mine || {};
  const now = Date.now(), mk = (o)=>{ const id = "my" + now.toString(36) + Math.random().toString(36).slice(2,6); S.mine[id] = Object.assign({id, kind, t:now, u:now}, o); return id; };
  let added = 0;
  if(kind==="ctw"){
    const s = txt.replace(/\s+/g," ");
    if(wordCount(s)<30 || (s.match(/[.!?]/g)||[]).length<2){ return msg("段落太短：至少 30 个词、两句话。"); }
    mk({title, text:s}); added = 1;
  } else if(kind==="rep"){
    const lines = txt.split(/\r?\n/).map(l=>l.trim().replace(/\s+/g," ")).filter(l=>wordCount(l)>=2);
    if(lines.length<3) return msg("至少写 3 句，每行一句。");
    mk({title, lines:lines.slice(0,12)}); added = 1;
  } else if(kind==="read" || kind==="listen"){
    const qs = parseQs(clean($("myQs").value));
    if(wordCount(txt)<10) return msg(kind==="read" ? "请先粘贴文章。" : "请先粘贴听力原文。");
    if(!qs.length) return msg("没有识别出题目。每题以“1.”开头，选项用 A. B. C. D.，正确选项后面加 *。");
    mk({title, text:txt, qs}); added = qs.length;
  } else if(kind==="bas"){
    const lines = txt.split(/\r?\n/).map(l=>l.trim().replace(/^[AB]\s*[:：]\s*/i,"")).filter(Boolean);
    for(let i=0;i+1<lines.length;i+=2){
      let a = lines[i+1].replace(/\s+/g," ");
      if(!/[.!?]$/.test(a)) a += ".";
      if(wordCount(a)>=3) { mk({p:lines[i], a}); added++; }
    }
    if(!added) return msg("每两行一组：第一行 A 说的话，第二行 B 的回答。");
  }
  save(); closeOff(); toast(`${ic("check",true)}已添加${kind==="read"||kind==="listen" ? ` ${added} 道题` : kind==="bas" ? ` ${added} 组` : ""}`);
  renderMine();
}
