/* ================= cartoon mascot: 邮邮, an original postage-stamp buddy ================= */
function MASCOT(mood, size){
  mood = mood || "happy"; size = size || 96;
  const ink = 'stroke="#1C2547" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  const eyeDot = (x,y)=>`<ellipse cx="${x}" cy="${y}" rx="4.3" ry="5.6" fill="#1C2547"/><circle cx="${x+1.6}" cy="${y-2}" r="1.7" fill="#fff"/>`;
  let eyes, mouth, arms, extra = "";
  if(mood==="cheer" || mood==="fire"){
    eyes = `<path d="M33 52q6-7 12 0M55 52q6-7 12 0" fill="none" ${ink}/>`;
    mouth = `<path d="M40 60q10 14 20 0z" fill="#1C2547"/><path d="M45 65.5q5 3.5 10 0" fill="#FF7A7A"/>`;
    arms = `<path d="M13 58q-9-8-6-19M87 58q9-8 6-19" fill="none" ${ink}/><circle cx="7" cy="38" r="4" fill="#FFF4DC" ${ink}/><circle cx="93" cy="38" r="4" fill="#FFF4DC" ${ink}/>`;
    extra = mood==="fire"
      ? `<path d="M50 3c4 6 10 8 10 15a10 10 0 0 1-20 0c0-4 2-7 4-9 0 3 2 5 4 5-1-4 0-8 2-11z" fill="#FF8A3D" stroke="#1C2547" stroke-width="2.5" stroke-linejoin="round"/>`
      : `<path d="M8 20l2 5 5 1-4 3 1 5-4-3-5 3 1-5-4-3 5-1z" fill="#FFC24A" stroke="#1C2547" stroke-width="2"/><path d="M88 14l1.6 4 4 .8-3 2.4.8 4-3.4-2.2-3.4 2.2.8-4-3-2.4 4-.8z" fill="#FFC24A" stroke="#1C2547" stroke-width="2"/>`;
  } else {
    arms = `<path d="M13 62q-8 4-7 12M87 62q8 4 7 12" fill="none" ${ink}/>`;
    if(mood==="sad"){
      eyes = `${eyeDot(39,53)}${eyeDot(61,53)}<path d="M31 46l9-4M69 46l-9-4" fill="none" ${ink}/>`;
      mouth = `<path d="M43 68q7-7 14 0" fill="none" ${ink}/>`;
      extra = `<path d="M33 60q-3 5 0 7q3-2 0-7z" fill="#7FC4FF" stroke="#1C2547" stroke-width="1.8"/>`;
    } else if(mood==="think"){
      eyes = `<ellipse cx="41" cy="50" rx="4.3" ry="5.6" fill="#1C2547"/><ellipse cx="63" cy="50" rx="4.3" ry="5.6" fill="#1C2547"/><circle cx="42.5" cy="47" r="1.7" fill="#fff"/><circle cx="64.5" cy="47" r="1.7" fill="#fff"/>`;
      mouth = `<circle cx="53" cy="65" r="3.2" fill="#1C2547"/>`;
      extra = `<circle cx="88" cy="16" r="9" fill="#fff" stroke="#1C2547" stroke-width="2.5"/><path d="M85 13q3-4 6 0t-3 4v1.5" fill="none" stroke="#1C2547" stroke-width="2.2" stroke-linecap="round"/><circle cx="88" cy="21.5" r="1.2" fill="#1C2547"/>`;
    } else if(mood==="sleep"){
      eyes = `<path d="M33 53q6 5 12 0M55 53q6 5 12 0" fill="none" ${ink}/>`;
      mouth = `<path d="M46 66h8" fill="none" ${ink}/>`;
      extra = `<text x="80" y="22" font-family="system-ui,sans-serif" font-weight="800" font-size="14" fill="#2447D6">z</text><text x="89" y="12" font-family="system-ui,sans-serif" font-weight="800" font-size="10" fill="#2447D6">z</text>`;
    } else if(mood==="wow"){
      eyes = `<g class="blink">${eyeDot(39,51)}${eyeDot(61,51)}</g>`;
      mouth = `<ellipse cx="50" cy="66" rx="4.5" ry="5.5" fill="#1C2547"/>`;
      extra = `<path d="M10 30l2-6 2 6 6 2-6 2-2 6-2-6-6-2z" fill="#FFC24A"/><path d="M88 34l1.5-4.5 1.5 4.5 4.5 1.5-4.5 1.5-1.5 4.5-1.5-4.5-4.5-1.5z" fill="#FFC24A"/>`;
    } else {
      eyes = `<g class="blink">${eyeDot(39,51)}${eyeDot(61,51)}</g>`;
      mouth = `<path d="M42 62q8 8 16 0" fill="none" ${ink}/>`;
    }
  }
  return `<svg class="masc m-${mood}" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
    <g class="mbody">
      <ellipse cx="50" cy="97" rx="26" ry="3" fill="#000" opacity=".12"/>
      ${arms}
      <path d="M36 90v5M64 90v5" ${ink}/><ellipse cx="34" cy="95" rx="6" ry="3.2" fill="#2447D6" ${ink}/><ellipse cx="66" cy="95" rx="6" ry="3.2" fill="#2447D6" ${ink}/>
      <rect x="14" y="24" width="72" height="68" rx="8" fill="#FFF4DC" stroke="#1C2547" stroke-width="3"/>
      <rect x="9.5" y="19.5" width="81" height="77" rx="11" fill="none" stroke="#1C2547" stroke-width="2.6" stroke-dasharray="0.1 6.2" stroke-linecap="round"/>
      <rect x="20" y="78" width="60" height="8" rx="3" fill="#E0393E"/><path d="M26 78l-6 8M38 78l-6 8M50 78l-6 8M62 78l-6 8M74 78l-6 8" stroke="#FFF4DC" stroke-width="3"/><path d="M32 78l-6 8M56 78l-6 8M80 78l-6 8" stroke="#2447D6" stroke-width="3"/>
      <circle cx="30" cy="62" r="5" fill="#FF9A9A" opacity=".55"/><circle cx="70" cy="62" r="5" fill="#FF9A9A" opacity=".55"/>
      ${eyes}${mouth}
      <path d="M27 26q23-22 46 0z" fill="#2447D6" stroke="#1C2547" stroke-width="3" stroke-linejoin="round"/>
      <path d="M33 21q17-9 34 0" fill="none" stroke="#E0393E" stroke-width="3.5"/>
      <ellipse cx="50" cy="27" rx="27" ry="4" fill="#2447D6" stroke="#1C2547" stroke-width="3"/>
      <circle cx="50" cy="10.5" r="3.4" fill="#E0393E" stroke="#1C2547" stroke-width="2.4"/>
    </g>${extra}</svg>`;
}
const moodFor = state => state==="ok" ? (G && G.combo>=5 ? "fire" : "cheer") : state==="mid" ? "think" : state==="bad" ? "sad" : "happy";

/* section colors and cartoon icons */
const SECCOL = {"阅读":"#3D6BFF", "听力":"#14A79C", "写作":"#F0862E", "口语":"#E8487E", "词汇工坊":"#8A63F2"};
const SECICON = {
  "阅读":`<path d="M6 9q7-4 14 0v20q-7-4-14 0z" fill="#CFE0FF"/><path d="M20 9q7-4 14 0v20q-7-4-14 0z" fill="#E6EEFF"/><path d="M6 9q7-4 14 0v20q-7-4-14 0zM20 9q7-4 14 0v20q-7-4-14 0z" fill="none" stroke="#1C2547" stroke-width="2.4" stroke-linejoin="round"/>`,
  "听力":`<path d="M8 22v-3a12 12 0 0 1 24 0v3" fill="none" stroke="#1C2547" stroke-width="2.6"/><rect x="5" y="20" width="8" height="12" rx="3" fill="#8FE3D9" stroke="#1C2547" stroke-width="2.4"/><rect x="27" y="20" width="8" height="12" rx="3" fill="#8FE3D9" stroke="#1C2547" stroke-width="2.4"/>`,
  "写作":`<path d="M9 31l2-7 17-17 5 5-17 17z" fill="#FFC27A" stroke="#1C2547" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 11l5 5" stroke="#1C2547" stroke-width="2.4"/><path d="M9 31l2-7 5 5z" fill="#1C2547"/>`,
  "口语":`<rect x="14" y="5" width="12" height="19" rx="6" fill="#FFB3CC" stroke="#1C2547" stroke-width="2.4"/><path d="M9 18a11 11 0 0 0 22 0M20 29v5M14 34h12" fill="none" stroke="#1C2547" stroke-width="2.4" stroke-linecap="round"/>`,
  "词汇工坊":`<path d="M7 8h11v5a3 3 0 1 1 0 5v5H7zM18 8h11v15h-5a3 3 0 1 0-5 0h-1" fill="#D5C6FF" stroke="#1C2547" stroke-width="2.4" stroke-linejoin="round"/><path d="M7 23h11v10H7z" fill="#B9A3FF" stroke="#1C2547" stroke-width="2.4"/>`
};
const secIcon = sec => SECICON[sec] ? `<svg class="secico" viewBox="0 0 40 38" aria-hidden="true">${SECICON[sec]}</svg>` : "";

/* what the mascot suggests on the home screen */
function buddyTip(){
  const h = new Date().getHours(), q = questDay();
  const hello = h<5 ? "这么晚还在学" : h<11 ? "早上好" : h<14 ? "中午好" : h<18 ? "下午好" : h<23 ? "晚上好" : "夜深了";
  const st = liveStreak();
  const head = `${hello}！${st ? `已经连续 ${st} 天了，` : ""}`;
  const wrongN = Object.keys(S.wrong).length, vocN = Object.values(S.vocab).filter(v=>!v.done).length;
  const vd = vocDue();
  if(q.rep>=1 && vd>=4) return {mood:"wow", t:`${head}生词本里有 ${vd} 个词到了复习时间，趁现在记得最牢。`, act:"start", id:"voc", btn:"复习生词"};
  if(!(q.rep>=1)) return {mood: st ? "happy" : "wow", t:`${head}今天的弱项任务还没做，来一轮听后复述吧，我陪你练。`, act:"start", id:"rep", btn:"开始听后复述"};
  if(wrongN>=5) return {mood:"think", t:`${head}错题本里还有 ${wrongN} 道题，订正一道少一道。`, act:"book", id:"wrong", btn:"去订正"};
  if(vocN>=8) return {mood:"happy", t:`${head}生词本攒了 ${vocN} 个词，刷一轮闪卡巩固一下？`, act:"start", id:"voc", btn:"刷生词闪卡"};
  const weakest = MODES.filter(m=>!m.extra).sort((a,b)=>(S.stars[starKey(a.id)]||0)-(S.stars[starKey(b.id)]||0))[0];
  return {mood: h>=23 || h<5 ? "sleep" : "cheer", t:`${head}${weakest.name}在 ${DIFF[S.diff].name} 难度还没拿满星，去挑战一下？`, act:"start", id:weakest.id, btn:`练${weakest.name}`};
}
function buddyHTML(){
  const b = buddyTip();
  return `<section class="buddy">${MASCOT(b.mood, 92)}<div class="bub"><p>${b.t}</p><button class="bubbtn" data-act="${b.act}" ${b.act==="book" ? `data-v="${b.id}"` : `data-id="${b.id}"`}>${b.btn}</button></div></section>`;
}
