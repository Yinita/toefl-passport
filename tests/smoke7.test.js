const {JSDOM} = require("jsdom");
const html = require("fs").readFileSync("../dist/toefl-passport.html","utf8");
const sleep = ms => new Promise(r=>setTimeout(r,ms));
(async()=>{
const errors=[];
const dom = new JSDOM(html, {runScripts:"dangerously", pretendToBeVisual:true, url:"https://x.test/",
  beforeParse(w){ w.matchMedia=()=>({matches:false}); w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:()=>()=>{}});
    w.SpeechSynthesisUtterance=class{}; w.speechSynthesis={getVoices:()=>[],cancel(){},speak(u){setTimeout(()=>u.onend&&u.onend(),5);}};
    w.scrollTo=()=>{}; w.addEventListener("error", e=>errors.push(e.message)); }});
const w=dom.window, d=w.document, $=s=>d.querySelector(s), click=el=>el.dispatchEvent(new w.MouseEvent("click",{bubbles:true}));
const main=()=>click($("#mainBtn"));
await sleep(50); if($("#intro")) click($("[data-act=introNext][data-i='99']"));
click($("[data-act=mine]"));
const add=(k, fill)=>{ click($(`[data-act=myAdd][data-k=${k}]`)); fill(); click($(`[data-act=mySave]`)); };
add("ctw", ()=>{ $("#myText").value="Rivers shape the land in many ways. Over long periods, flowing water cuts deep valleys and carries soil toward the sea. Where rivers slow down, they drop this material and build wide plains that are often good for farming. Many early towns grew near such plains."; });
add("rep", ()=>{ $("#myText").value="Welcome to the gallery.\nPlease leave your bags at the desk.\nThe tour begins in ten minutes near the main stairs."; });
add("listen", ()=>{ $("#myTitle").value="Library chat"; $("#myText").value="Woman: Is the library open late tonight?\nMan: Only until eight, because of the holiday.\nWoman: Then I will study at home."; $("#myQs").value="1. Why does the library close early?\nA. Repairs\nB. A holiday *\nC. An exam\nD. A storm\n解析：because of the holiday\n2. What will the woman do?\nA. Study at home\nB. Go to a café\nC. Wait outside\nD. Ask for help\n答案：A"; });
add("read", ()=>{ $("#myText").value="Short notice. The gym will close on Monday for cleaning and open again on Tuesday."; $("#myQs").value="1. When will the gym reopen?\nA) Monday\nB) Tuesday *\nC) Wednesday"; });
add("bas", ()=>{ $("#myText").value="A: Where is the meeting?\nB: It will be held in room ten\nWhere did you park?\nI parked behind the library."; });
console.log("mine:", Object.values(w.eval("S.mine")).map(x=>x.kind+(x.qs?":"+x.qs.length:"")).join(","), "page rows:", d.querySelectorAll(".mrow").length);
console.log("listen lines:", JSON.stringify(w.eval('speakLines(Object.values(S.mine).find(x=>x.kind==="listen").text)')));
for(const mode of ["myctw","mylisten","myread","mybas","myrep"]){
  click($(`[data-act=start][data-id=${mode}]`)); await sleep(20);
  let g=0; while(!$(".result") && g++<20){ const G=w.eval("G"); const k=G.m.kind;
    if(k==="ctw"){ d.querySelectorAll(".blank input").forEach(i=>{ i.value="x".repeat(+i.maxLength); i.dispatchEvent(new w.Event("input",{bubbles:true})); }); main(); await sleep(5); main(); }
    else if(k==="mcq"){ const pb=$("#playBtn"); if(pb && $("#qa").hidden){ click(pb); await sleep(1500);} click(d.querySelectorAll(".opt")[0]); main(); await sleep(5); main(); }
    else if(k==="bas"){ const order=G.chips.map((c,i)=>[c.k,i]).sort((a,b)=>a[0]-b[0]); for(const [,i] of order) click($(`#bank [data-i="${i}"]`)); main(); await sleep(5); main(); }
    else if(k==="rep"){ click($("#playBtn")); await sleep(900); const ta=$("#dict"); if(ta) ta.value=G.items[G.i]; main(); await sleep(30); main(); }
    await sleep(10); }
  console.log(mode, $(".result") ? $(".result .rsub").textContent : "NO RESULT", "items", w.eval("G&&G.items.length"));
  click($("[data-act=home]")); click($("[data-act=mine]"));
}
console.log("wrong from mine:", Object.keys(w.eval("S.wrong")).filter(k=>k.startsWith("my")).length);
click($("[data-act=home]")); click($("[data-act=book][data-v=wrong]")); const rv=$("[data-act=review][data-id=myctw]"); if(rv){ click(rv); await sleep(10); console.log("review myctw items", w.eval("G.items.length")); }
console.log("errors", errors); process.exit(0);
})();
