const fs=require('node:fs');
const cases=JSON.parse(fs.readFileSync('audit/cases.json','utf8'));
const measure="(()=>{\n const doc=document.documentElement;\n const node=enlarged?.open?enlarged:dialog.open?dialog:root;\n const rect=e=>{let b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(Math.round)};\n const label=e=>e.dataset.a||e.className||e.tagName;\n const fields=Array.from(node.querySelectorAll(\"button,.hint,.pools,.stats,.vital,.actions,.log,.folio,.intents,.offers,.hand,.card>.effect,.card>b,.summary,.verse p,.choice span,.key,.world aside,.right,.left,.center,.board,.arena,.location,.combathead,.passive,.readout,.resources,.finish,.skill-info,.verse,.item,.chapter-link\")).filter(e=>e.offsetWidth&&e.offsetHeight).map(e=>{\n let b=rect(e),sty=getComputedStyle(e);\n const x=b[0]+b[2]/2,y=b[1]+b[3]/2;\n const top=document.elementFromPoint(x,y);\n return [label(e),...b,+parseFloat(sty.fontSize).toFixed(1),e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight, top && !e.contains(top) ? label(top):''];\n });\n return {screen,mode:R?.mode,stage:screen==='story'?nextPage()?.id:undefined,w:innerWidth,h:innerHeight,x:scrollX,y:scrollY,sw:doc.scrollWidth,sh:doc.scrollHeight,dialog:dialog.open?dialog.querySelector('h2')?.textContent:'',fault:window.faults||[],fields}\n})()";
require('./phone.cjs')().then(async({send,ev,wait,run,start,end,snap,finish})=>{
 const results=[];
 let failed=false;
 try{
 const before=await ev('JSON.stringify([screen,save?.seed,save?.h,save?.mode,save?.wins,save?.b?.turn])');
 console.log('Before',before);
 for(let o of ['p','l']){
  if(process.argv[2] && process.argv[2]!==o)continue;
  await start(450);
  const w=o==='l'?823:392,h=o==='l'?392:823;
  await ev(`(()=>{const f=document.querySelector('#qaGodfall');f.style.width='${w+(o==='l'?.63:.72)}px';f.style.height='${h+(o==='l'?.72:.63)}px';})()`);
  await wait(400);
  const all=[];
  for(let j=0;j<cases.length;j++){
    const [label,cmd]=cases[j],id=o+String(j+1).padStart(2,'0');
    try{
      await run('(()=>{'+cmd+';})()');
      if(o==='p' && (j<11||j>55||!await run('!!document.querySelector(".arena canvas")')))continue;
      if(j+1>Number(process.argv[4]||100))break;
      await run("document.fonts.ready.then(()=>true)");
      await wait(j===11?630:235);
      const metrics=await run(measure);
      if(await run("(async()=>{const c=document.querySelector('.arena canvas');if(!c)return false; c.parentNode.querySelector('#copy')?.remove();const im=new Image();im.src=c.toDataURL();await im.decode();im.id='copy';im.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;'; c.before(im);c.style.opacity=0;return im.naturalWidth})()"))await wait(100);
      if (metrics.fault.length) throw Error(JSON.stringify(metrics.fault));
      await snap(id,{clip:{x:450,y:0,width:w,height:h,scale:o==='l'?0.465:0.6},captureBeyondViewport:true});
      if(j%8===0)console.log(id,label,metrics.screen,metrics.w,metrics.h,metrics.sh,metrics.dialog);
      all.push({id,label,...metrics});
      fs.writeFileSync('audit/shots/'+id+'.json',JSON.stringify(all.at(-1)))
    }catch(e){failed=true;console.log(id,label,e.message);break}
  }
  await end();
 }
 console.log('Original session unchanged:',before===await ev('JSON.stringify([screen,save?.seed,save?.h,save?.mode,save?.wins,save?.b?.turn])'),'failures:',failed);
 }finally{await end();finish()}
}).catch(console.error)