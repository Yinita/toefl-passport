const {JSDOM} = require("jsdom"); const fs=require("fs");
const html = fs.readFileSync("../dist/toefl-passport.html","utf8");
const sleep = ms => new Promise(r=>setTimeout(r,ms));
(async()=>{
const errors=[];
const dom = new JSDOM(html, {runScripts:"dangerously", pretendToBeVisual:true, url:"https://x.test/",
  beforeParse(w){ w.matchMedia=()=>({matches:false}); w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:()=>()=>{}});
    w.SpeechSynthesisUtterance=class{}; w.speechSynthesis={getVoices:()=>[],cancel(){},speak(u){setTimeout(()=>u.onend&&u.onend(),5);}};
    w.scrollTo=()=>{}; w.addEventListener("error", e=>errors.push(e.message+" "+(e.error&&e.error.stack||"").slice(0,300))); }});
const w=dom.window, d=w.document, $=s=>d.querySelector(s), click=el=>el.dispatchEvent(new w.MouseEvent("click",{bubbles:true})), main=()=>click($("#mainBtn"));
await sleep(50); if($("#intro")) click($("[data-act=introNext][data-i='99']"));
click($("[data-act=mine]")); click($("[data-act=smart]"));
$("#smTitle").value="学生版1"; $("#smText").value=fs.readFileSync(process.argv[2],"utf8"); click($("[data-act=smParse]"));
console.log("preview:", $("#smOut").textContent.replace(/\s+/g," ").slice(0,200));
click($("[data-act=smImport]")); await sleep(10);
const kinds={}; Object.values(w.eval("S.mine")).forEach(x=>kinds[x.kind]=(kinds[x.kind]||0)+1); console.log("imported", JSON.stringify(kinds), "rows", d.querySelectorAll(".mrow").length);
for(const mode of ["myctw","myread","mylisten","mybas","myrep"]){
  click($(`[data-act=start][data-id=${mode}]`)); await sleep(20);
  let g=0; while(!$(".result") && g++<40){ const G=w.eval("G"); const k=G.m.kind;
    if(k==="ctw"){ d.querySelectorAll(".blank").forEach(b=>{ const i=b.querySelector("input"); i.value=b.dataset.ans; i.dispatchEvent(new w.Event("input",{bubbles:true})); }); main(); await sleep(5); main(); }
    else if(k==="mcq"){ const pb=$("#playBtn"); if(pb && $("#qa").hidden){ click(pb); await sleep(3000);} const c=G.order.findIndex(o=>o.k===G.items[G.i].a); click(d.querySelectorAll(".opt")[c]); main(); await sleep(5); main(); }
    else if(k==="bas"){ if(G.chunkMode){ const target=w.eval("normSent(G.full)"); // brute force: try picking chunks greedily matching target order
        const chips=G.chips.map((c,i)=>({w:c.w,i})); let rest=target; const fixed=G.tmplTok; let picks=[];
        // simple: try all permutations up to 7 chunks is heavy; instead order by position in target
        const pos=chips.map(c=>({i:c.i, p:target.indexOf(w.eval(`normSent(${JSON.stringify(c.w)})`))})).filter(x=>x.p>=0).sort((a,b)=>a.p-b.p).slice(0,G.need);
        for(const x of pos) click($(`#bank [data-i="${x.i}"]`)); }
      else { const order=G.chips.map((c,i)=>[c.k,i]).filter(x=>x[0]>=0).sort((a,b)=>a[0]-b[0]); for(const [,i] of order) click($(`#bank [data-i="${i}"]`)); }
      main(); await sleep(5); main(); }
    else if(k==="rep"){ click($("#playBtn")); await sleep(1500); const ta=$("#dict"); if(ta) ta.value=G.items[G.i]; main(); await sleep(30); main(); }
    await sleep(5); }
  console.log(mode, $(".result") ? $(".result .rsub").textContent : "NO RESULT");
  click($("[data-act=home]")); click($("[data-act=mine]"));
}
const sizes = ["mine","mine1","mine2","mine3"].map(s=>w.eval(`canon(sectionBody("${s}")).length`)); console.log("shard sizes", sizes.join(","));
console.log("errors", errors); process.exit(0);
})();
