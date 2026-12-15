const fs=require('node:fs');
const out='audit/shots/';
async function connect(){
 const targets=await(await fetch('http://127.0.0.1:19660/json')).json();
 const t=targets.find(a=>a.url==='https://appassets.androidplatform.net/assets/game/index.html' && !a.description?.includes('"visible":false'));
 if(!t)throw Error('Godfall inactive');
 const web=new WebSocket(t.webSocketDebuggerUrl);
 await new Promise(f=>web.onopen=f);
 let next=0;
 const send=(method,params={})=>new Promise((res,rej)=>{
 const id=++next;
 const time=setTimeout(()=>rej(Error('timeout '+method)),14000);
 web.onmessage=e=>{let m=JSON.parse(e.data);if(m.id===id) {clearTimeout(time);if(m.error)rej(Error(m.error.message));else res(m.result)}};
 web.send(JSON.stringify({id,method,params}));
 });
 const ev=async expression=>{let r=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.result.description);return r.result.value;};
 const wait=ms=>new Promise(f=>setTimeout(f,ms));
 const run=s=>ev("document.getElementById('qaGodfall').contentWindow.eval("+JSON.stringify(s)+")");
 const start=async (pos)=>{
 const html=fs.readFileSync('index.html','utf8').replace('<head>',`<head><base href="https://appassets.androidplatform.net/assets/game/"><script>
 const tmpStorage=new Map();
 Object.defineProperty(window,"localStorage",{value:{getItem:k=>tmpStorage.get(k)||null,setItem:(k,v)=>tmpStorage.set(k,String(v)),removeItem:k=>tmpStorage.delete(k)}});
 Object.defineProperty(window,"Chronicle",{value:{postMessage(s){if(JSON.parse(s).op==='load')setTimeout(()=>this.onmessage({data:'{}'}),0)}}});
 window.addEventListener("error",e=>(window.faults??=[]).push(e.message))
 </script>`);
 await ev(`(()=>{document.querySelector("#qaGodfall")?.remove();const f=document.createElement("iframe");f.id='qaGodfall';f.style.cssText="position:fixed;left:${pos}px;top:0;width:392.72px;height:823.63px;z-index:2147483645;border:none;background:#090e13";f.srcdoc=${JSON.stringify(html)};document.body.appendChild(f);setTimeout(()=>f.remove(),240000)})()`);
 for(let i=0;i<80;i++){await wait(100);if(await run('!!document.querySelector(".home")'))break}
 if(!await run('typeof tmpStorage !== "undefined" && !!document.querySelector(".home")')) throw Error("isolation failed: "+await run('JSON.stringify(window.faults)'));
 await run('muted=true;document.fonts.ready.then(()=>true)');
 };
 const end=async()=>await ev('document.querySelector("#qaGodfall")?.remove()');
 const snap=async (name,more={})=>{const r=await send('Page.captureScreenshot',{format:'jpeg',quality:80,...more});fs.writeFileSync(out+name+'.jpg',Buffer.from(r.data,'base64'))};
 return {send,ev,wait,run,start,end,snap,finish:()=>web.close()};
}
module.exports=connect;