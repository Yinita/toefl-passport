const {JSDOM} = require("jsdom");
const html = require("fs").readFileSync("../dist/toefl-passport.html","utf8");
const sleep = ms => new Promise(r=>setTimeout(r,ms));
(async()=>{
const errors=[];
const dom = new JSDOM(html, {runScripts:"dangerously", pretendToBeVisual:true, url:"https://x.test/",
  beforeParse(w){
    w.matchMedia = ()=>({matches:false});
    w.HTMLCanvasElement.prototype.getContext = ()=>new Proxy({}, {get:()=>()=>{}});
    w.SpeechSynthesisUtterance = class{ constructor(t){this.text=t;} };
    w.speechSynthesis = { getVoices:()=>[], cancel(){}, speak(u){ setTimeout(()=>u.onend&&u.onend(), 5); } };
    w.addEventListener("error", e=>errors.push(e.message+" "+(e.error&&e.error.stack)));
    w.scrollTo=()=>{}; w.Element.prototype.scrollIntoView=()=>{};
  }});
const w = dom.window, d = w.document;
const $ = s=>d.querySelector(s), click = el=>{ if(!el) throw new Error("missing element"); el.dispatchEvent(new w.MouseEvent("click",{bubbles:true})); };
const main = ()=>click(d.getElementById("mainBtn"));
await sleep(50);
async function playWrong(id){
  click($(`[data-act=start][data-id=${id}]`)); await sleep(10);
  let g=0;
  while(!$(".result") && g++<40){
    const G=w.eval("G"), k=G.m.kind;
    if(k==="ctw"){ d.querySelectorAll(".blank input").forEach(i=>{ i.value="zzzzzzzzzz".slice(0,+i.maxLength); i.dispatchEvent(new w.Event("input",{bubbles:true})); }); main(); await sleep(5);
      if(!$("#ana")) throw new Error("no analysis card"); 
      click($("[data-act=explain]")); await sleep(50); if(!$("#explain")) throw new Error("no explain box"); main(); }
    else if(k==="mcq"){ const pb=$("#playBtn"); if(pb && $("#qa").hidden){ click(pb); await sleep(80);} const correct=G.order.findIndex(o=>o.k===G.items[G.i].a); click(d.querySelectorAll(".opt")[(correct+1)%G.order.length]); main(); await sleep(5); main(); }
    else if(k==="bas"){ const pb=$("#playBtn"); if(pb&&!pb.disabled){click(pb); await sleep(30);} const order=G.chips.map((c,i)=>[c.k,i]).filter(x=>x[0]>=0).sort((a,b)=>b[0]-a[0]); for(const [,i] of order) click($(`#bank [data-i="${i}"]`)); main(); await sleep(5); main(); }
    else if(k==="rep"){ click($("#playBtn")); await sleep(400); const ta=$("#dict"); if(ta) ta.value="welcome"; main(); await sleep(30); main(); }
    else if(k==="voc"){ const correct=G.order.findIndex(o=>o.k===0); click(d.querySelectorAll(".opt")[G.i%2?correct:(correct+1)%4]); main(); await sleep(5); main(); }
    await sleep(5);
  }
  console.log(id, $(".result .rsub").textContent, "| round wrongs:", d.querySelectorAll(".result .wrow").length);
  click($("[data-act=analyze]")); await sleep(50);
  click($("[data-act=home]")); await sleep(5);
}
for(const id of ["ctw","rdl","lcv","bas","rep","lrb"]) await playWrong(id);
console.log("wrong book:", Object.keys(w.eval("S.wrong")).length, "vocab:", Object.keys(w.eval("S.vocab")).length);
console.log(d.querySelector(".books").textContent.replace(/\s+/g," "));
click($("[data-act=book][data-v=wrong]")); await sleep(5);
console.log("book sections:", d.querySelectorAll("#app .sect").length, "rows:", d.querySelectorAll(".wrow").length);
click($(".wsum")); click($("[data-act=analyze]")); await sleep(50);
// review round for bas, answer correctly -> fixed
click($("[data-act=review][data-id=bas]")); await sleep(10);
let g=0; while(!$(".result") && g++<20){ const G=w.eval("G"); const order=G.chips.map((c,i)=>[c.k,i]).filter(x=>x[0]>=0).sort((a,b)=>a[0]-b[0]); for(const [,i] of order) click($(`#bank [data-i="${i}"]`)); main(); await sleep(5); main(); await sleep(5); }
console.log("after review: bas wrong left", Object.values(w.eval("S.wrong")).filter(e=>e.m==="bas").length, "fixed", w.eval("S.st.fixed"));
click($("[data-act=home]")); await sleep(5);
// open a word sheet and vocab book
w.eval('openWord("thick","Some cacti store large amounts of water in their thick stems.","test")'); await sleep(50);
console.log("sheet:", $("#sheet") ? $("#dictBox").textContent.slice(0,60) : "none");
click($("[data-act=closeSheet]"));
click($("[data-act=book][data-v=vocab]")); await sleep(5);
console.log("vocab rows:", d.querySelectorAll(".vrow").length, "start btn disabled:", $("[data-id=voc]").disabled);
click($("[data-act=start][data-id=voc]")); await sleep(10);
g=0; while(!$(".result") && g++<20){ const G=w.eval("G"); const c=G.order.findIndex(o=>o.k===0); click(d.querySelectorAll(".opt")[G.i%2?c:(c+1)%4]); main(); await sleep(5); main(); await sleep(5);} console.log("voc:", $(".result .rsub").textContent, "mastered progress", JSON.stringify(Object.values(w.eval("S.vocab")).map(v=>v.ok).slice(0,8)));
console.log("errors:", errors);
process.exit(0);
})();
