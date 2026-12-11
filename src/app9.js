/* ================= calibration against the ETS test overview (formats only, no ETS content) =================
   Conversation: 2 questions. Academic talk: 4 questions. Academic passage: 5 questions.
   Listen and Repeat: 7 sentences, 8 to 12 seconds to respond, scored 0 to 5 per sentence. */
DATA.lat.n[0].qs.push({q:"What point does the professor make at the end of the talk?", o:["Camouflage involves more than color","Camouflage works best for large animals","Camouflage was first studied in octopuses","Camouflage is useful only in forests"], a:0, x:"结尾 camouflage isn’t just about color. It’s about shape, pattern, and sometimes speed。"});
DATA.lat.n[1].qs.push({q:"How did coffeehouses help spread news?", o:["Customers could read newspapers there and discuss them","They printed their own newspapers","Merchants shouted the news outside","Government officials read the news aloud"], a:0, x:"Newspapers were left on the tables, and people discussed politics openly。"});
DATA.lat.h[0].qs.push({q:"Why does the professor describe two students preparing for a test?", o:["To introduce the spacing effect with a concrete example","To show that vocabulary tests are difficult","To compare two textbooks","To argue that students study too little"], a:0, x:"用两个总时间相同、安排不同的学生引出间隔效应。"});
DATA.lat.h[1].qs.push({q:"According to the professor, why are most planets around other stars not photographed directly?", o:["They are too dim","They move too fast","Other planets hide them","Telescopes are not pointed at them"], a:0, x:"far too dim to photograph directly。"});
DATA.lat.x[1].qs.push({q:"What evidence does the professor give against the strong version of the hypothesis?", o:["People can think about ideas their language has no word for","Russian speakers see fewer colors","English has more color words than Russian","Children learn colors before words"], a:0, x:"people can think about concepts for which their language has no word。"});
const QCAP = {lcv:2, rap:5, lat:4};

/* official Listen and Repeat scale */
const FUNC = new Set("a an the of to in on at for by with from and or but is are was were be been being it its this that these those there will would can could may might must should shall do does did have has had not as if so than then up out about into our your their his her my me you we they he she i us them all any each every some more most just only also very who which what when where how why".split(" "));
function repBand(target, missedWords){
  const tt = norm(target), miss = norm(missedWords.join(" "));
  if(!miss.length) return 5;
  const ratio = 1 - miss.length/tt.length;
  const content = miss.filter(w=>!FUNC.has(w)).length, func = miss.length - content;
  if((content===0 && func<=2) || (tt.length>=12 && content<=1 && func<=1)) return 4;
  if(ratio>=0.7) return 3;
  if(ratio>=0.4) return 2;
  if(ratio>0) return 1;
  return 0;
}
const BAND_TXT = {5:"和原句完全一致", 4:"意思完整，只差一两个虚词、词尾或时态标记", 3:"大意还在，但漏了或改了实词", 2:"缺了一大块，意思不完整", 1:"只复述出几个词", 0:"没有有效作答"};

/* ================= official practice tests: tracker and mistake log ================= */
const OFF_SETS = [
  {id:"s1", name:"学生版 1", file:"学生版1/toefl-ibt-full-length-practice-test-1.pdf", p:[2,15,27,33]},
  {id:"s2", name:"学生版 2", file:"学生版2/toefl-ibt-full-length-practice-test-2.pdf", p:[2,15,28,34]},
  {id:"t1", name:"教师版 1", file:"教师版1/toefl-ibt-teachers-resources-practice-test-1.pdf", p:[2,14,26,32]},
  {id:"t2", name:"教师版 2", file:"教师版2/toefl-ibt-teachers-resources-practice-test-2.pdf", p:[2,15,28,34]},
  {id:"t3", name:"教师版 3", file:"教师版3/toefl-ibt-teachers-resources-practice-test-3.pdf", p:[2,15,31,37]},
  {id:"t4", name:"教师版 4", file:"教师版4/toefl-ibt-teachers-resources-practice-test-4.pdf", p:[2,15,31,37]},
  {id:"t5", name:"教师版 5", file:"教师版5/toefl-ibt-teachers-resources-practice-test-5.pdf", p:[2,15,30,36]}
];
const OFF_SECS = ["阅读","听力","写作","口语"];
const offKey = (s, sec) => s + ":" + sec;
const offScore = r => r ? (r.n ? Math.round(r.c/r.n*100) : Math.round((r.b||0)/5*100)) : null;
function renderOfficialTracker(){
  stopAll(); G = null; hideDock(); closeSheet(); closeOff();
  SYNC.page = "officialTracker";
  S.off = S.off || {};
  const done = Object.keys(S.off).length;
  app.innerHTML = backbar("官方套题", `${done} / ${OFF_SETS.length*4} 部分`) + `
    <section class="buddy" style="margin-top:4px">${MASCOT("think", 84)}<div class="bub"><p>这里收录 7 套适配 2026 新版的 ETS 官方公开练习链接与配套音频。它们不是已证实的历年实考题。点击各套的 PDF 和音频链接在原站做题，再回来登记成绩、记错题和生词。</p><button class="bubbtn" data-act="offMistake">记一道错题</button></div></section>
    ${OFF_SETS.map(s=>`<section class="sect"><div class="sect-h"><h2>${s.name}</h2><span>${OFF_SECS.filter(sec=>S.off[offKey(s.id,sec)]).length} / 4</span></div>
      <div class="card offset"><p class="hint" style="margin:0 0 10px">ETS 官方公开练习 · 2026 新版 · 链接核查 2026-11-09</p><div class="btns resource-links"><a href="${s.pdf}" target="_blank" rel="noopener">打开官方 PDF ↗</a><a href="${s.audio}" target="_blank" rel="noopener">配套音频 ZIP ↗</a></div><div class="offgrid">
      ${OFF_SECS.map((sec,i)=>{ const r = S.off[offKey(s.id,sec)], sc = offScore(r);
        return `<button class="offsec ${r ? "done" : ""}" data-act="offSec" data-s="${s.id}" data-sec="${sec}" style="--tc:${SECCOL[sec]}">${secIcon(sec)}<b>${sec}</b><span>${r ? (r.n ? `${r.c} / ${r.n}` : `${r.b} / 5`) : `登记成绩`}</span>${sc!=null ? `<i style="width:${sc}%"></i>` : ""}</button>`; }).join("")}
      </div></div></section>`).join("")}
    <p class="foot">听力和口语请使用对应套题的官方录音，下载 ZIP 后解压播放。阅读、听力答案见各 PDF 的答案页；写作和口语可到“新版补充题与资源”查看官方评分标准。PDF 是纸面练习，不能完整复现机考自适应流程。</p>`;
  window.scrollTo(0,0);
}
function closeOff(){ const o = $("offsheet"); if(o) o.remove(); }
function offOverlay(inner){
  closeOff();
  const el = document.createElement("div"); el.id = "offsheet"; el.className = "sheetwrap";
  el.innerHTML = `<div class="sheet-bg" data-act="offClose"></div><div class="sheet" role="dialog">${inner}</div>`;
  document.body.appendChild(el);
}
function offSecForm(sid, sec){
  const s = OFF_SETS.find(x=>x.id===sid), r = S.off[offKey(sid,sec)] || {}, mc = sec==="阅读" || sec==="听力";
  offOverlay(`<div class="sh-top"><b class="sh-w" style="font-family:var(--display);font-size:24px">${s.name}，${sec}</b><button class="iconbtn" data-act="offClose" aria-label="关闭">${ic("x",true)}</button></div>
    <p class="hint" style="margin-top:0">打开本套官方 PDF，定位到${sec}部分；阅读与听力答案在 PDF 答案页。下方 0–5 为任务级自评记录，不能直接换算正式 1–6 分。</p>
    ${mc ? `<label class="fld">答对题数<input class="sinput" id="offC" type="number" inputmode="numeric" min="0" value="${r.c ?? ""}"></label><label class="fld">总题数<input class="sinput" id="offN" type="number" inputmode="numeric" min="1" value="${r.n ?? ""}"></label>`
         : `<label class="fld">自评分（0 到 5，对照官方评分标准）<select class="sinput" id="offB">${[0,0.5,1,1.5,2,2.5,3,3.5,4,4.5,5].map(v=>`<option ${r.b===v ? "selected" : ""}>${v}</option>`).join("")}</select></label>`}
    <label class="fld">用时（分钟，可不填）<input class="sinput" id="offM" type="number" inputmode="numeric" min="0" value="${r.min ?? ""}"></label>
    <label class="fld">备注<textarea class="sinput" id="offNote" rows="2">${esc(r.note||"")}</textarea></label>
    <div class="btns" style="margin-top:12px"><button class="main" data-act="offSave" data-s="${sid}" data-sec="${sec}">保存</button>${S.off[offKey(sid,sec)] ? `<button class="ghost" data-act="offDel" data-s="${sid}" data-sec="${sec}">清除</button>` : ""}</div>
    <button class="linkbtn" data-act="offMistake" data-s="${sid}" data-sec="${sec}" style="margin-top:8px">记这一部分的错题</button>`);
}
function offSave(sid, sec){
  const key = offKey(sid, sec), first = !S.off[key], mc = sec==="阅读" || sec==="听力";
  const r = {t:Date.now(), note:($("offNote").value||"").trim()};
  const mins = parseFloat($("offM").value); if(mins>0) r.min = mins;
  if(mc){
    const c = parseInt($("offC").value,10), n = parseInt($("offN").value,10);
    if(!(n>0) || !(c>=0) || c>n){ toast("请填写答对题数和总题数"); return; }
    r.c = c; r.n = n;
  } else r.b = parseFloat($("offB").value);
  S.off[key] = r;
  const pct = offScore(r);
  if(first){
    const gain = Math.round(30 + pct*0.5);
    S.xp += gain; logRound({id:"off"}, pct, gain);
    const q = questDay(); q.xp += gain; q.rounds++;
    S.st.rounds = (S.st.rounds||0) + 1;
    toast(`${ic("check",true)}已登记，+${gain} XP`); SFX.ok(3); confetti();
  } else toast(`${ic("check",true)}已更新`);
  save(); closeOff(); renderOfficialTracker();
}
function offMistakeForm(sid, sec){
  sid = sid || OFF_SETS[0].id; sec = sec || "阅读";
  const types = MODES.filter(m=>!m.extra && m.sec===sec);
  offOverlay(`<div class="sh-top"><b class="sh-w" style="font-family:var(--display);font-size:24px">记一道官方题错题</b><button class="iconbtn" data-act="offClose" aria-label="关闭">${ic("x",true)}</button></div>
    <div class="fgrid"><label class="fld">套题<select class="sinput" id="omS">${OFF_SETS.map(s=>`<option value="${s.id}" ${s.id===sid?"selected":""}>${s.name}</option>`).join("")}</select></label>
    <label class="fld">科目<select class="sinput" id="omSec" data-act-change="1">${OFF_SECS.map(x=>`<option ${x===sec?"selected":""}>${x}</option>`).join("")}</select></label></div>
    <div class="fgrid"><label class="fld">题号<input class="sinput" id="omQ" placeholder="如 12"></label>
    <label class="fld">题型<select class="sinput" id="omT">${types.map(m=>`<option>${m.name}</option>`).join("")}</select></label></div>
    <label class="fld">错因<select class="sinput" id="omR">${["生词不认识","没听清或没跟上","理解偏差","被干扰选项误导","语法或词形","时间不够","表达不出来","其他"].map(x=>`<option>${x}</option>`).join("")}</select></label>
    <label class="fld">我的答案<input class="sinput" id="omY"></label>
    <label class="fld">正确答案<input class="sinput" id="omA"></label>
    <label class="fld">一句话总结（自己的话）<input class="sinput" id="omN" placeholder="比如：把 postpone 理解成了取消"></label>
    <label class="fld">这题里的生词（空格分隔，会加入生词本）<input class="sinput" id="omW" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="postpone eligible"></label>
    <button class="main" style="width:100%;margin-top:12px" data-act="offMSave">保存到错题本</button>`);
}
function offMistakeSave(){
  const sid = $("omS").value, sec = $("omSec").value, q = ($("omQ").value||"").trim() || "?";
  const s = OFF_SETS.find(x=>x.id===sid), type = $("omT").value, reason = $("omR").value, note = ($("omN").value||"").trim();
  const k = `off:${sid}:${sec}:${q}`;
  const e = S.wrong[k] || {k, m:"off", d:"n", ref:null, n:0, t:Date.now()};
  e.n++; e.last = Date.now(); e.due = Date.now() + DAY;
  Object.assign(e, {sum:`${s.name}，${sec}第 ${q} 题（${type}）${note ? "：" + note : ""}`, right:($("omA").value||"").trim() || "（未填）", yours:($("omY").value||"").trim() || "（未填）", x:`错因：${reason}`, reason, type});
  S.wrong[k] = e;
  const ws = ($("omW").value||"").toLowerCase().split(/[^a-z’'-]+/).filter(w=>w.length>1);
  ws.forEach(w=>addVocab(w, note, `${s.name} ${sec}`));
  save(); closeOff();
  toast(`${ic("check",true)}已记入错题本${ws.length ? `，${ws.length} 个生词进了生词本` : ""}`);
  if(SYNC.page==="officialTracker") renderOfficialTracker();
}
