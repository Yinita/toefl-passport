const {JSDOM} = require("jsdom"); const fs=require("fs");
let html = fs.readFileSync("../dist/toefl-passport.html","utf8").replace("a2e1d77bd0e38c0e13b748b7dc93f6e6","testid");
const dict = fs.readFileSync("../dist/toefl-dict.json","utf8");
const sleep = ms => new Promise(r=>setTimeout(r,ms));
(async()=>{
const errors=[];
const dom = new JSDOM(html, {runScripts:"dangerously", pretendToBeVisual:true, url:"https://x.test/",
  beforeParse(w){
    w.matchMedia=()=>({matches:false}); w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:()=>()=>{}});
    w.SpeechSynthesisUtterance=class{}; w.speechSynthesis={getVoices:()=>[],cancel(){},speak(u){setTimeout(()=>u.onend&&u.onend(),5);}};
    w.scrollTo=()=>{}; w.Element.prototype.scrollIntoView=()=>{}; w.addEventListener("error", e=>errors.push(e.message));
    w.fetch = async(u)=>({ok:u.startsWith("/_blob/"), status:200, json:async()=>JSON.parse(dict)});
    const sample = async(p,o)=>{ o.onText&&o.onText({text:"部分"}); return {text:"回答：contain 表示包含。"}; }; sample.json=async()=>({senses:[{pos:"v.",def_en:"x",zh:"包含",ex:["a"]}]});
    w.claude={use: async n=> n==="sample"? sample : null};
  }});
const w=dom.window, d=w.document, $=s=>d.querySelector(s), click=el=>el.dispatchEvent(new w.MouseEvent("click",{bubbles:true}));
await sleep(50);
w.eval('openWord("contained","The box contained old letters.","t")'); console.log("before load:", $("#dictBox").textContent.trim().slice(0,30));
await sleep(300);
console.log("after load:", $("#dictBox").textContent.replace(/\s+/g," ").slice(0,200));
console.log("links:", d.querySelectorAll(".extl a").length);
click(d.querySelector("[data-act=askq][data-q]")); await sleep(30); console.log("ask:", $("#askOut").textContent.replace(/\s+/g," ").slice(0,80));
$("#askIn").value="和 include 的区别？"; $("#askIn").dispatchEvent(new w.KeyboardEvent("keydown",{key:"Enter",bubbles:true})); await sleep(30); console.log("qa count:", d.querySelectorAll(".qa").length);
click($("[data-act=fullDict]")); await sleep(30); console.log("full:", $("#fullBox").textContent.slice(0,40));
w.eval('openWord("cacti","","t")'); await sleep(10); console.log("cacti:", $("#dictBox").textContent.replace(/\s+/g," ").slice(0,100));
w.eval('openWord("zzqx","","t",true)'); await sleep(10); console.log("unknown:", $("#dictBox").textContent.trim().slice(0,30));
console.log("vzh for thick:", w.eval('vzh({w:"thick"})'), "| glossShort ability:", w.eval('glossShort("ability")'));
console.log("errors", errors); process.exit(0);
})();
