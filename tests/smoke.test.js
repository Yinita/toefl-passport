const {JSDOM} = require("jsdom");
const html = require("fs").readFileSync("../dist/toefl-passport.html","utf8");
const sleep = ms => new Promise(r=>setTimeout(r,ms));
(async()=>{
const errors=[];
const dom = new JSDOM(html, {runScripts:"dangerously", pretendToBeVisual:true, url:"https://x.test/",
  beforeParse(w){
    w.matchMedia = ()=>({matches:false});
    w.HTMLCanvasElement.prototype.getContext = ()=>new Proxy({}, {get:()=>()=>{}});
    class U{ constructor(t){ this.text=t; } }
    w.SpeechSynthesisUtterance = U;
    w.speechSynthesis = { getVoices:()=>[], cancel(){}, speak(u){ setTimeout(()=>u.onend&&u.onend(), 5); } };
    w.addEventListener("error", e=>errors.push(e.message));
    w.scrollTo=()=>{};
  }});
const w = dom.window, d = w.document;
const $ = s=>d.querySelector(s), click = el=>{ if(!el) throw new Error("missing element"); el.dispatchEvent(new w.MouseEvent("click",{bubbles:true})); };
const main = ()=>click(d.getElementById("mainBtn"));
await sleep(50);
for(const diff of ["n","h","x"]){
  click($(`[data-act=diff][data-v=${diff}]`)); await sleep(5);
  for(const m of w.eval("MODES").filter(m=>m.sec!=="复盘" && !["pfx","ifx","dic","syn","wfm"].includes(m.id))){
    click($(`[data-act=start][data-id=${m.id}]`)); await sleep(10);
    let guard=0;
    while(!$(".result") && guard++<60){
      const G = w.eval("G");
      const k = m.kind;
      if(k==="ctw"){ d.querySelectorAll(".blank").forEach(b=>{ const i=b.querySelector("input"); i.value=b.dataset.ans; i.dispatchEvent(new w.Event("input",{bubbles:true})); }); main(); await sleep(5); main(); }
      else if(k==="mcq"){ const pb=$("#playBtn"); if(pb && d.getElementById("qa").hidden){ click(pb); await sleep(80); } click(d.querySelectorAll(".opt")[0]); main(); await sleep(5); main(); }
      else if(k==="bas"){ const pb=$("#playBtn"); if(pb && !pb.disabled){ click(pb); await sleep(30);} const order=G.chips.map((c,i)=>[c.k,i]).filter(x=>x[0]>=0).sort((a,b)=>a[0]-b[0]); for(const [,i] of order){ click($(`#bank [data-i="${i}"]`)); } main(); await sleep(5); main(); }
      else if(k==="rep"){ click($("#playBtn")); await sleep(400); const ta=$("#dict"); if(ta) ta.value = G.items[G.i]; main(); await sleep(30); main(); }
      else if(k==="int"){ if(G.selfMode||G.scored){ main(); await sleep(20); continue; } if(d.querySelector("#ai")){ await sleep(200); continue; } click($("#playBtn")); await sleep(400); const ta=$("#dict"); if(ta) ta.value="I usually spend my weekends studying and meeting friends because it helps me relax."; main(); await sleep(30); main(); await sleep(30); }
      else if(k==="write"){ if(G.selfMode||G.scored){ main(); await sleep(20); continue; } if(G.answered){ await sleep(200); continue; } const e=$("#essay"); e.value="Dear friend, I am writing to explain what happened with the book and to apologize sincerely for the trouble it caused you today."; e.dispatchEvent(new w.Event("input",{bubbles:true})); main(); await sleep(50); }
      await sleep(10);
    }
    const r=$(".result"); console.log(diff, m.id, r? r.querySelector(".rsub").textContent : "NO RESULT", G_items=w.eval("G && G.items.length"));
    click($("[data-act=home]")); await sleep(5);
  }
}
console.log("XP", w.eval("S.xp"), "level", w.eval("levelInfo(S.xp).l"), "ach", Object.keys(w.eval("S.ach")).join(","));
console.log("errors:", errors);
process.exit(0);
})();
