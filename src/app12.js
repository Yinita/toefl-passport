/* Supplemental practice, provenance and offline reference answers. */
for (const set of OFF_SETS) Object.assign(set, SUPPLEMENT.official_sets.find(s=>s.id===set.id));
const supplementalCount = (mode, rows) => rows.reduce((n,r)=>n + (mode==='ctw' ? 10 : mode==='rep' ? r.lines.length : ['eml','acd','bas','lcr'].includes(mode) ? 1 : r.qs.length),0);
function currentSupplement(){
  if(!G) return null;
  const id = G.m.id==='lrb' ? 'rep' : G.m.id;
  if(!SUPPLEMENT.questions[id]) return null;
  if(id==='int') return G.set && G.set.source==='original-2026' ? G.set : null;
  if(id==='eml' || id==='acd') return G.items[0].source==='original-2026' ? G.items[0] : null;
  const ref = G.refs[G.i];
  if(!ref || !SUPPLEMENT_RANGES[id][ref.d]) return null;
  const range = SUPPLEMENT_RANGES[id][ref.d], gi = ref.gi ?? ref.si;
  return gi>=range.from && gi<range.to ? SUPPLEMENT.questions[id][ref.d][gi-range.from] : null;
}
function practiceSourceHTML(){
  const official=typeof officialSourceHTML==='function' && officialSourceHTML();
  if(official) return official;
  const row=currentSupplement();
  if(!row) return '';
  return `<p class="hint practice-source">原创仿真 · 2026 新版专项 · ${esc(row.id)}${G.m.audio || ['rep','int','lrb'].includes(G.m.id) ? '<br>浏览器合成语音训练；官方套题请使用 ETS 配套录音。' : ''}</p>`;
}
function referenceAnswerHTML(){
  if(!G) return '';
  const row=G.m.id==='int' ? G.set : G.items[0];
  if(!row || row.source!=='original-2026' || (!row.sample && !row.samples)) return '';
  return `<details class="card up" id="supp-reference"><summary>新增题参考答案与要点（非唯一答案）</summary>
    ${row.sample ? `<p class="reference-text">${esc(row.sample)}</p><ul>${row.checks.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>` : row.samples.map((s,i)=>`<p><b>Q${i+1} 思路：</b>${esc(row.outlines[i])}</p><p>${esc(s)}</p>`).join('')}
    <p class="hint">示例用于学习表达；未经过 ETS 评分，练习自评分不能换算正式考试的 1–6 分。</p></details>`;
}
function renderSupplement(){
  stopAll(); G=null; hideDock(); closeSheet(); closeOff(); SYNC.page='supplement';
  const total=Object.entries(SUPPLEMENT.questions).reduce((n,[k,v])=>n+Object.values(v).reduce((s,r)=>s+supplementalCount(k,r),0),0);
  app.innerHTML=backbar('新版补充题与资源', `${total} 个作答项`) + `
    <section class="card"><p>新增题已加入原题库，也可以在这里单独练习。覆盖 12 种新版任务、三个训练难度；难度为人工分级。当前难度：<b>${esc(DIFF[S.diff].name)}</b>（返回首页可切换）。</p>
    <p class="hint">官方资料核查日期：${SUPPLEMENT.checked_at}。ETS 公开练习不等同于已证实的历年实考题；本页内置题均为原创仿真题。专项训练不模拟正式考试的自适应分流。</p>
    <a href="supplement-reference.html" target="_blank" rel="noopener">打开完整新增题与参考答案（可打印）</a></section>
    <section class="sect"><div class="sect-h"><h2>只练新增题</h2><span>共 81 份材料或独立题</span></div><div class="panel">
    ${MODES.filter(m=>SUPPLEMENT.questions[m.id]).map(m=>{
      const rows=SUPPLEMENT.questions[m.id][S.diff];
      return `<button class="mode" data-act="suppStart" data-id="${m.id}"><span class="tile" style="--tc:${SECCOL[m.sec]}">${m.s}</span><span class="mt"><b>${m.name}</b><small>${rows.length} 份材料或题 · ${supplementalCount(m.id,rows)} 个作答项</small></span><span>练习 →</span></button>`;
    }).join('')}</div></section>
    <section class="card"><h2>ETS 官方公开练习</h2><p>7 套题已转换为站内答题，包含四科原题、答案与配套录音，手机可直接练习。</p><button class="main" data-act="official">打开官方套题</button></section>
    <section class="sect"><div class="sect-h"><h2>分题型资源与评分标准</h2><span>外部资源需联网</span></div>
    ${SUPPLEMENT.resources.map(r=>`<article class="card"><p class="kicker">${esc(r.kind)}</p><p><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.name)} ↗</a></p><p class="hint">${esc(r.note)}</p></article>`).join('')}</section>
    <p class="foot">第三方原题正文与音频未复制进内置题库；访问方式与可用内容以原站为准。</p>`;
  window.scrollTo(0,0);
}
