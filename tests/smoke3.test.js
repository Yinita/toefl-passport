const {JSDOM} = require("jsdom");
const html = require("fs").readFileSync("../dist/toefl-passport.html","utf8");
const sleep = ms => new Promise(r=>setTimeout(r,ms));
(async()=>{
const errors=[];
const dom = new JSDOM(html, {runScripts:"dangerously", pretendToBeVisual:true, url:"https://x.test/",
  beforeParse(w){
    w.matchMedia=()=>({matches:false}); w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:()=>()=>{}});
    w.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}; w.speechSynthesis={getVoices:()=>[],cancel(){},speak(u){setTimeout(()=>u.onend&&u.onend(),5);}};
    w.scrollTo=()=>{}; w.Element.prototype.scrollIntoView=()=>{}; w.addEventListener("error", e=>errors.push(e.message));
    const sample = async()=>({text:"ok"}); sample.json = async(p)=> p.includes("learner's dictionary") ? {lemma:"contain",ipa:"/kənˈteɪn/",forms:"contains",senses:[{pos:"v.",def_en:"If something contains something else, it has it inside it.",zh:"包含",ex:["The box contains books."]}],collocations:["contain information"],family:["container (n.)"],synonyms:["hold"],tip_zh:"注意"} : {lemma:"x",pos:"adj.",zh:"测试",note_zh:"n",ex:"e"};
    const WT=require('fs').readFileSync('../dist/toefl-words.txt','utf8'); w.fetch=async(u)=>({ok:true,status:200,text:async()=>WT,json:async()=>({})}); w.claude={use: async n=> n==="sample" ? sample : null};
  }});
const w=dom.window, d=w.document, $=s=>d.querySelector(s);
const click=el=>{ if(!el) throw new Error("missing"); el.dispatchEvent(new w.MouseEvent("click",{bubbles:true})); };
const main=()=>click(d.getElementById("mainBtn"));
await sleep(50);
// storm
for(const id of ["pfx","ifx"]){
  click($(`[data-act=start][data-id=${id}]`)); await sleep(80);
  const G=w.eval("G"), p=G.storm.p; const cands=w.eval("words().ranked").filter(x=>w.eval("stormFits")(x,id,p)).slice(0,5);
  for(const c of cands){ const i=$("#sin"); i.value=c; i.dispatchEvent(new w.KeyboardEvent("keydown",{key:"Enter",bubbles:true})); await sleep(5); }
  const i=$("#sin"); i.value= id==="pfx"? p+"zzqq":"qqzz"; click($("[data-act=stormAdd]"));
  console.log(id, "prompt", p, "found", w.eval("G.storm.found.length"), "msg", $("#smsg").textContent);
  main(); await sleep(5);
  console.log(" reveal chips", d.querySelectorAll(".glist .gw").length);
  click(d.querySelector(".glist .gw")); await sleep(30); console.log(" sheet:", $("#dictBox").textContent.slice(0,70));
  click($("[data-act=closeSheet]")); main(); await sleep(10);
  console.log(" result:", $(".result .rsub").textContent); click($("[data-act=home]"));
}
// dic
click($("[data-act=start][data-id=dic]")); await sleep(10);
let g=0; while(!$(".result")&&g++<30){ click($("#playBtn")); await sleep(30); const G=w.eval("G"); const i=$("#din"); i.value = G.i%2? G.items[G.i].w : "wrong"; i.dispatchEvent(new w.Event("input",{bubbles:true})); main(); await sleep(5); main(); await sleep(5); }
console.log("dic:", $(".result .rsub").textContent); click($("[data-act=home]"));
// syn
for(const diff of ["n","x"]){ click($(`[data-act=diff][data-v=${diff}]`));
click($("[data-act=start][data-id=syn]")); await sleep(10);
g=0; while(!$(".result")&&g++<10){ const G=w.eval("G"); const L=[...d.querySelectorAll('.mtile[data-side=L]')], R=[...d.querySelectorAll('.mtile[data-side=R]')];
  if(G.i===0){ click(L[0]); click(R.find(r=>r.dataset.k!==L[0].dataset.k)); }
  for(const l of L){ if(G.answered) break; click(l); click(R.find(r=>r.dataset.k===l.dataset.k)); }
  await sleep(5); main(); await sleep(5); }
console.log("syn", diff, $(".result .rsub").textContent); click($("[data-act=home]")); }
click($(`[data-act=diff][data-v=n]`));
// wfm
click($("[data-act=start][data-id=wfm]")); await sleep(10);
g=0; while(!$(".result")&&g++<20){ const G=w.eval("G"); const i=$("#fin"); i.value = G.i%3? G.items[G.i].a[0] : "nope"; i.dispatchEvent(new w.Event("input",{bubbles:true})); i.dispatchEvent(new w.KeyboardEvent("keydown",{key:"Enter",bubbles:true})); await sleep(5); main(); await sleep(5); }
console.log("wfm:", $(".result .rsub").textContent, "wrong book wfm:", Object.values(w.eval("S.wrong")).filter(e=>e.m==="wfm").length); click($("[data-act=home]"));
// review wfm
click($("[data-act=book][data-v=wrong]")); await sleep(5); click($("[data-act=review][data-id=wfm]")); await sleep(10); console.log("wfm review items", w.eval("G.items.length"));
click($("[data-act=quit]"));
// ctw hint
click($("[data-act=start][data-id=ctw]")); await sleep(10);
click($("#altBtn")); click($("#altBtn"));
console.log("hint: xp", w.eval("G.xp"), "hints", w.eval("G.hints"), "first input value", d.querySelector(".blank input").value, "/", d.querySelector(".blank").dataset.ans, "alt", $("#altBtn").textContent);
// context lookup then full
w.eval('openWord("contains","The box contains books.","t")'); await sleep(30); click($("[data-act=fullDict]")); await sleep(30); console.log("full:", $("#fullBox").textContent.slice(0,80));
console.log("errors", errors);
process.exit(0);
})();
