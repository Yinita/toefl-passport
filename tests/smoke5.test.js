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
console.log("intro shown:", !!$("#intro"), $("#intro h3").textContent);
click($("[data-act=introNext]")); click($("[data-act=introNext]")); click($("[data-act=introNext]"));
console.log("intro closed:", !$("#intro"), "S.intro", w.eval("S.intro"));
click($("[data-act=report]")); console.log("report empty:", $(".card.empty") ? "yes" : "no");
w.eval(`for(let i=0;i<12;i++){ S.hist.push({t:Date.now()-i*864e5/2, d:dayStr(new Date(Date.now()-i*864e5/2)), m:["rep","rdl","ctw","lcr"][i%4], df:"n", p:40+i*5, x:30+i}); }`);
click($("[data-act=home]")); click($("[data-act=report]"));
console.log("rows:", d.querySelectorAll(".mrow").length, "bars:", d.querySelectorAll(".chart rect").length, "cal:", d.querySelectorAll(".cal i").length, "suggest:", $(".buddy .bub p") && $(".buddy .bub p").textContent);
// SRS
w.eval(`addVocab("thick","x","t"); addVocab("cacti","x","t"); addVocab("crops","x","t"); addVocab("hive","x","t");`);
console.log("vocDue", w.eval("vocDue()"));
const v=w.eval('S.vocab.thick'); w.eval('srsResult(S.vocab.thick,true)'); console.log("after correct: lvl", w.eval('S.vocab.thick.lvl'), "when", w.eval('whenText(S.vocab.thick.due)'), "due now?", w.eval('isDue(S.vocab.thick)'));
click($("[data-act=home]")); console.log("books:", d.querySelector(".books").textContent.replace(/\s+/g," "));
console.log("errors", errors); process.exit(0);
})();
