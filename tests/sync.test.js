const {JSDOM} = require("jsdom");
const html = require("fs").readFileSync("../dist/toefl-passport.html","utf8");
const sleep = ms => new Promise(r=>setTimeout(r,ms));
const store = {}; const subs = {}; let writes = 0;
function makeDb(){
  return { collection(p){ return { doc(id){ const path=p+"/"+id; return {
    async set(d){ writes++; store[path]=JSON.parse(JSON.stringify(d)); (subs[path]||[]).forEach(f=>setTimeout(()=>f(snap(path)),5)); },
    onSnapshot(next){ (subs[path]=subs[path]||[]).push(next); setTimeout(()=>next(snap(path)),5); return ()=>{}; } }; } }; } };
}
function snap(path){ const d=store[path]; return {exists:!!d, data:()=>d && Object.freeze(JSON.parse(JSON.stringify(d))), metadata:{fromCache:false,hasPendingWrites:false}}; }
function device(name, seed){
  const errors=[];
  const dom = new JSDOM(html, {runScripts:"dangerously", pretendToBeVisual:true, url:"https://"+name+".test/",
    beforeParse(w){
      w.matchMedia=()=>({matches:false}); w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:()=>()=>{}});
      w.SpeechSynthesisUtterance=class{}; w.speechSynthesis={getVoices:()=>[],cancel(){},speak(u){setTimeout(()=>u.onend&&u.onend(),5);}};
      w.scrollTo=()=>{}; w.addEventListener("error", e=>errors.push(e.message));
      if(seed) w.localStorage.setItem("toefl-passport-v2", JSON.stringify(seed));
      w.claude = { use: async n => n==="db" ? makeDb() : n==="user" ? {id: async()=>"u1"} : null };
    }});
  return {w:dom.window, errors};
}
(async()=>{
  const A = device("phone", {xp:500, streak:3, last:"2026-11-04", best:{"rdl:n":80}, stars:{"rdl:n":2}, wrong:{"bas:n:2":{k:"bas:n:2",m:"bas",d:"n",ref:{m:"bas",d:"n",gi:2},n:1,last:1000,sum:"Why were you late?",right:"x",yours:"y"}}, vocab:{thick:{w:"thick",zh:"adj. 厚的",t:1000,u:1000,n:1,ok:0}}});
  await sleep(2500);
  console.log("A sync state:", A.w.eval("SYNC.state"), "writes", writes, "docs", Object.keys(store));
  const B = device("pc", null);
  await sleep(2500);
  console.log("B got xp", B.w.eval("S.xp"), "wrong", Object.keys(B.w.eval("S.wrong")), "vocab", Object.keys(B.w.eval("S.vocab")), "state", B.w.eval("SYNC.state"));
  // B adds a word and deletes the wrong item
  B.w.eval('addVocab("cacti","Some cacti store water.","test"); delete S.wrong["bas:n:2"]; S.del.wrong["bas:n:2"]=Date.now(); S.xp+=40; save();');
  await sleep(2500);
  console.log("A after B edits: xp", A.w.eval("S.xp"), "vocab", Object.keys(A.w.eval("S.vocab")), "wrong", Object.keys(A.w.eval("S.wrong")));
  const w0 = writes; await sleep(4000);
  console.log("writes settled? extra writes in 4s:", writes-w0, "home chip:", A.w.document.getElementById("syncchip").textContent);
  console.log("errors", A.errors, B.errors);
  process.exit(0);
})();
