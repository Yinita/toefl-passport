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
await sleep(50);
console.log("bands:", w.eval(`[repBand("The chemistry labs are upstairs.", []), repBand("The chemistry labs are upstairs.", ["The"]), repBand("Safety glasses must be worn in every lab.", ["glasses"]), repBand("Safety glasses must be worn in every lab.", ["Safety","glasses","must","be"]), repBand("Please sign in at the front desk first.", "Please sign in at the front desk first.".split(" "))]`));
console.log("limits:", w.eval(`["Welcome to the main library.", DATA.rep.x[0].lines[6]].map(repLimit)`));
w.eval('S.diff="h"'); w.eval('start("lcv")'); console.log("lcv items", w.eval("G.items.length"), "totals", w.eval("G.items.map(i=>i.total).join(',')"));
w.eval('start("lat")'); console.log("lat items", w.eval("G.items.length")); w.eval('start("rap")'); console.log("rap items", w.eval("G.items.length"));
w.eval('S.diff="x"; start("rap")'); console.log("rap x", w.eval("G.items.length"));
click($("[data-act=quit]"));
// rep self-mark path
w.eval('S.diff="n"; start("rep")'); await sleep(10); click($("#playBtn")); await sleep(900); $("#dict").value = w.eval("G.items[0]").replace(/^\w+ /,""); click($("#mainBtn")); await sleep(30);
console.log("rep dock:", $("#fb h3").textContent.trim(), "heard:", w.eval("G.lr.heard"), "target:", w.eval("G.items[0]"));
click($("[data-act=quit]"));
// official
if($("#intro")) click($("[data-act=introNext][data-i='99']"));
click($("[data-act=official]")); click($("[data-act=etsTracker]")); console.log("official sets:", d.querySelectorAll(".offset").length);
click($("[data-act=offSec][data-s=s1][data-sec=阅读]")); $("#offC").value="38"; $("#offN").value="50"; click($("[data-act=offSave]")); await sleep(10);
console.log("saved:", JSON.stringify(w.eval("S.off")), "xp", w.eval("S.xp"));
click($("[data-act=offSec][data-s=s1][data-sec=口语]")); $("#offB").value="3.5"; click($("[data-act=offSave]"));
click($("[data-act=offMistake]")); $("#omSec").value="听力"; $("#omSec").dispatchEvent(new w.Event("change",{bubbles:true})); console.log("types:", $("#omT").textContent);
$("#omQ").value="12"; $("#omY").value="B"; $("#omA").value="C"; $("#omN").value="把 postpone 理解成取消"; $("#omW").value="postpone eligible"; click($("[data-act=offMSave]"));
console.log("wrong:", Object.values(w.eval("S.wrong")).map(e=>e.sum).join(" | "), "vocab:", Object.keys(w.eval("S.vocab")).join(","));
click($("[data-act=home]")); click($("[data-act=book][data-v=wrong]")); console.log("book groups:", [...d.querySelectorAll("#app .sect h2")].map(h=>h.textContent).join(","));
click($("[data-act=home]")); click($("[data-act=report]")); console.log("report rows:", [...d.querySelectorAll(".mrow b")].map(b=>b.textContent).join(","));
console.log("errors", errors); process.exit(0);
})();
