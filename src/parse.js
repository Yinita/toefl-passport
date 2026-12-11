/* ================= smart paste: turn pasted practice-test text into playable items ================= */
const SPK_RE = /^(woman|man|narrator|professor|teacher|student|speaker|female|male|w|m)\s*\d*\s*[:：]\s*(.+)$/i;
function smartParse(raw, keyRaw){
  const warn = [];
  let lines = String(raw||"").replace(/\r/g,"").replace(/\u00a0/g," ").split("\n").map(l=>l.replace(/\s+$/,""));
  /* ---- answer keys ---- */
  const keys = [];
  const takeKey = (arr, label)=>{
    const nums = [], ans = [], pairs = {};
    arr.forEach(l=>{
      const t = l.trim(); if(!t || /^(question\s*number|answer|answers|question|number)$/i.test(t) || /^TOEFL iBT/i.test(t)) return;
      let m;
      if((m = t.match(/^(\d{1,2})\s*[.)、:]?\s+(\S.*)$/))) pairs[+m[1]] = m[2].trim();
      else if(/^\d{1,2}$/.test(t)) nums.push(+t);
      else ans.push(t);
    });
    let run = [], best = [];
    nums.forEach((n,idx)=>{ if(n===1){ run = [idx]; } else if(run.length && n===nums[run[run.length-1]]+1) run.push(idx); else run = []; if(run.length>best.length) best = run.slice(); });
    if(best.length && best.length!==nums.length){ const keep = new Set(best); nums.splice(0, nums.length, ...nums.filter((_,idx)=>keep.has(idx))); }
    const map = Object.assign({}, pairs);
    if(nums.length && nums.length===ans.length) nums.forEach((n,i)=>{ map[n] = ans[i]; });
    else if(nums.length && ans.length && !Object.keys(pairs).length) warn.push(`答案页“${label||"未命名"}”的题号和答案数量对不上（${nums.length} 和 ${ans.length}）`);
    if(Object.keys(map).length) keys.push({label:normLabel(label), map});
  };
  const out = [];
  for(let i=0;i<lines.length;i++){
    if(/^\s*answer\s*key\s*$/i.test(lines[i]) || /answer\s*key\s*$/i.test(lines[i].trim())){
      let label = /answer\s*key/i.test(lines[i]) && lines[i].trim().replace(/answer\s*key/i,"").trim() || "";
      if(!label){ for(let b=out.length-1; b>=0 && b>=out.length-3; b--){ if(/section|module/i.test(out[b])){ label = out[b]; out.length = b; break; } } }
      const block = [];
      let j = i+1;
      for(; j<lines.length; j++){
        const t = lines[j].trim();
        if(/(section|module)\b/i.test(t) && !/^\d/.test(t) && block.length>3) break;
        if(/^(TOEFL iBT|In the \w+ section|Type of Task)/i.test(t) && block.length>3) break;
        block.push(lines[j]);
      }
      takeKey(block, label);
      i = j-1; continue;
    }
    out.push(lines[i]);
  }
  lines = out;
  if(keyRaw && keyRaw.trim()){ const kl = String(keyRaw).replace(/\r/g,"").split("\n"); let cur = [], label = ""; kl.forEach(l=>{ if(/answer\s*key/i.test(l)){ if(cur.length) takeKey(cur, label); cur = []; label = l.replace(/answer\s*key/i,"").trim(); } else if(/(section|module)\b/i.test(l) && !cur.length) label = l; else cur.push(l); }); if(cur.length) takeKey(cur, label); }

  /* ---- clean page furniture ---- */
  lines = lines.filter(l=>{ const t = l.trim(); return !(/^TOEFL iBT.*(Practice|Test)/i.test(t) || /^\d{1,3}$/.test(t) || /^\f/.test(l) && !t.replace(/\f/g,"")); }).map(l=>l.replace(/\f/g,""));

  /* ---- split into modules ---- */
  const segs = []; let seg = {label:"", sec:"", lines:[]};
  lines.forEach(l=>{
    const t = l.trim(), m = t.match(/^(reading|listening|writing|speaking)\s+section(?:\s*[,，]?\s*module\s*(\d))?/i);
    if(m && t.length<60){
      const label = normLabel(t);
      if(label!==seg.label){ if(seg.lines.length) segs.push(seg); seg = {label, sec:m[1].toLowerCase(), lines:[]}; }
      return;
    }
    seg.lines.push(l);
  });
  if(seg.lines.length) segs.push(seg);

  const items = [];
  let usedKeys = new Set();
  segs.forEach((sg, si)=>{
    let key = keys.find(k=>k.label && k.label===sg.label);
    if(!key && keys.length===1) key = keys[0];
    if(!key){ const same = keys.filter(k=>!usedKeys.has(k) && (!k.label || k.label.split(" ")[0]===sg.label.split(" ")[0])); key = same[0]; }
    if(key) usedKeys.add(key);
    parseSegment(sg, key ? key.map : {}, items, warn);
  });
  return {items, warn, keys:keys.length};
}
function normLabel(s){
  s = String(s||"").toLowerCase();
  const sec = (s.match(/reading|listening|writing|speaking/)||[""])[0], mod = (s.match(/module\s*(\d)/)||[])[1];
  return (sec + (mod ? " m" + mod : "")).trim();
}
function parseSegment(sg, key, items, warn){
  const L0 = sg.lines.map(l=>l.trim()).filter(Boolean), L = [];
  for(let k=0;k<L0.length;k++){ if(/^\d{1,2}\.$/.test(L0[k]) && L0[k+1]){ L.push(L0[k] + " " + L0[k+1]); k++; } else L.push(L0[k]); }
  const secName = {reading:"阅读", listening:"听力", writing:"写作", speaking:"口语"}[sg.sec] || "";
  const title0 = (secName ? secName : "材料") + (sg.label.match(/m(\d)/) ? ` 模块${sg.label.match(/m(\d)/)[1]}` : "");
  let i = 0, ctwNo = 0, buf = [], groupDoc = null, group = null;
  const isQ = t => /^(\d{1,2})\.\s+\S/.test(t);
  const isOpt = t => /^\(?([A-D])\)\s*\S/.test(t);
  const flushGroup = ()=>{ if(group && group.qs.length){ items.push(group); } group = null; };
  const blankRe = /([A-Za-z’']*)((?:\s?_)+|-+(?=[\s.,;:!?)"’”]|$))/g;
  while(i<L.length){
    const t = L[i];
    /* complete the words paragraph */
    if(blankCount(t)>=2){
      let k = buf.length; while(k>0 && buf[k-1] && !/^\(?questions?\b|^fill in/i.test(buf[k-1]) && !isInstruction(buf[k-1]) && k>buf.length-4) k--;
      const para = buf.slice(k).filter(Boolean);
      while(i<L.length && L[i] && !isQ(L[i]) && !isOpt(L[i]) && !(isInstruction(L[i]) && blankCount(L[i])===0)){ para.push(L[i]); i++; }
      let text = para.join(" ").replace(/\s+/g," "), missing = 0;
      text = text.replace(blankRe, (all, pre, us)=>{
        const n = (us.match(/[_-]/g)||[]).length; ctwNo++;
        let ans = key[ctwNo] ? String(key[ctwNo]).replace(/[^A-Za-z]/g,"").toLowerCase() : "";
        if(ans.length!==n){ if(ans) warn.push(`补全单词第 ${ctwNo} 空：答案“${ans}”和空格数 ${n} 不一致`); ans = "?".repeat(n); missing++; }
        return `{${pre}|${ans}}`;
      });
      text = text.replace(/\s+([.,;:!?])/g, "$1");
      items.push({kind:"ctw", title:`${title0} 补全单词`, text, missing});
      buf = [];
      continue;
    }
    /* build a sentence: question line, template with _____, then chunks separated by / */
    if(isQ(t) && L[i+1] && /_{3,}/.test(L[i+1]) && L[i+2] && /\s\/\s/.test(L[i+2])){
      const n = +t.match(/^(\d{1,2})/)[1], p = t.replace(/^\d{1,2}\.\s+/,"");
      const tmpl = L[i+1], chunks = L[i+2].split(/\s+\/\s+/).map(x=>x.trim()).filter(Boolean);
      const fixed = tmpl.replace(/_{3,}/g," ").replace(/[?.!]/g," ").split(/\s+/).filter(Boolean);
      const end = (tmpl.match(/[?.!]\s*$/)||["."])[0].trim();
      let a = key[n] ? String(key[n]).trim() : "";
      items.push({kind:"bas", p, a, chunks, fixed, end, tmpl, missing: a ? 0 : 1, title:`${title0} 连词成句`});
      i += 3; continue;
    }
    /* multiple choice */
    if(isQ(t)){
      const n = +t.match(/^(\d{1,2})/)[1];
      let q = t.replace(/^\d{1,2}\.\s+/,""); i++;
      while(i<L.length && L[i] && !isOpt(L[i]) && !isQ(L[i])){ q += " " + L[i]; i++; }
      const o = [];
      while(i<L.length && (isOpt(L[i]) || (o.length && o.length<4 && L[i] && !isQ(L[i]) && /^[a-z(“"'’,;]/.test(L[i]) && !looksLikeNewBlock(L, i)) || (o.length===4 && L[i] && /^[a-z,;]/.test(L[i]) && L[i].length<70))){
        const parts = L[i].split(/\s(?=\(?[B-D]\)\s)/);
        parts.forEach(p=>{ const m = p.match(/^\(?([A-D])\)\s*(.*)$/); if(m) o.push(m[2]); else if(o.length) o[o.length-1] += " " + p; });
        i++;
      }
      if(o.length<2){ buf.push(t); continue; }
      const kv = key[n] ? String(key[n]).trim().toUpperCase().replace(/[^A-D]/g,"") : "";
      const a = kv ? "ABCD".indexOf(kv[0]) : -1;
      const sp = q.match(SPK_RE);
      if(sp && (sg.sec==="listening" || !sg.sec)){
        flushGroup();
        items.push({kind:"listen", title:`${title0} 听音选回应`, text:`${sp[1]}: ${sp[2]}`, qs:[{q:"", o, a, n}], missing: a<0 ? 1 : 0});
        buf = []; continue;
      }
      const passage = buf.filter(x=>x && !isInstruction(x));
      if(!group || passage.join(" ").split(/\s+/).length>12){
        flushGroup();
        const listen = sg.sec==="listening" || passage.some(x=>SPK_RE.test(x)) && sg.sec!=="reading";
        const text = passage.join("\n");
        group = {kind: listen ? "listen" : "read", title:`${title0} ${listen ? "听力" : "阅读"}`, text: text || (listen ? "（请播放资料包里的官方音频作答）" : ""), qs:[], missing:0};
      }
      group.qs.push({q, o, a, n}); if(a<0) group.missing++;
      buf = []; continue;
    }
    /* listen and repeat: several "Label: sentence" lines in the speaking section */
    const lr = t.match(/^([A-Z][A-Za-z ]{1,24}):\s+(.+)$/);
    if(lr && (sg.sec==="speaking" || !/^(woman|man|narrator|professor)$/i.test(lr[1]))){
      const sents = [], label = lr[1];
      while(i<L.length){ const m = L[i].match(/^([A-Z][A-Za-z ]{1,24}):\s+(.+)$/); if(!m || m[1]!==label) break; sents.push(m[2]); i++; }
      if(sents.length>=3 && sg.sec!=="listening"){ flushGroup(); const intro = buf.filter(x=>x && !isInstruction(x)).slice(-1)[0] || ""; items.push({kind:"rep", title:`${title0} 听后复述`, scene:intro, lines:sents, missing:0}); buf = []; continue; }
      sents.forEach(s=>buf.push(`${label}: ${s}`)); continue;
    }
    buf.push(t); i++;
  }
  flushGroup();
}
function blankCount(t){ return (t.match(/[A-Za-z]\s?_/g)||[]).length + (t.match(/[A-Za-z]-+(?=[\s.,;:!?)]|$)/g)||[]).length; }
function isInstruction(t){ return /^(read|listen|choose|answer|select|fill in|move the|you will|you can|in an actual|directions|next|no time)/i.test(t) && t.split(/\s+/).length<25; }
function looksLikeNewBlock(L, i){ const t = L[i]; return !t || /^(read|listen|choose)\b/i.test(t) || SPK_RE.test(t) || /_{3,}/.test(t); }
