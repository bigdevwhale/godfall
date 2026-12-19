"use strict";

const bookMotion = (() => {
  const reduced=()=>preferences.reduce || matchMedia("(prefers-reduced-motion: reduce)").matches;
  let beat,playing,step=0;
  const voices=new Set();
  function tone(hz,len,volume,delay=0){
    if(muted || document.hidden || !window.AudioContext)return;
    try{
      ctx??=new AudioContext();
      if(ctx.state==="suspended")ctx.resume();
      const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+delay;
      osc.type="triangle";osc.frequency.value=hz;
      gain.gain.setValueAtTime(.0001,t);
      gain.gain.linearRampToValueAtTime(volume*[.4,.7,1][preferences.volume],t+len*.14);
      gain.gain.exponentialRampToValueAtTime(.0001,t+len);
      osc.connect(gain).connect(ctx.destination);voices.add(osc);
      osc.onended=()=>voices.delete(osc);
      osc.start(t);osc.stop(t+len);
    }catch{}
  }
  function score(b){
    if(playing===b)return;
    clearTimeout(beat);
    for(const osc of voices)osc.stop();
    voices.clear();playing=b;step=0;
    if(!b)return;
    function pulse(){
      const danger=b.hp<=duels.maxHp(b)*.33;
      const base=[110,98,87.31,130.81,82.41][Math.floor(b.n/8)];
      const notes=danger?[0,1,7,0,1,8,7,1]:[0,7,12,15,7,10,5,3,0,12,7,3,5,10,12,7];
      tone(base*2**(notes[step%notes.length]/12),danger?.9:2,.036);
      if(step%4===0)tone(base/2,danger?1.8:3.3,.063);
      step++;beat=setTimeout(pulse,danger?470:920);
    }
    pulse();
  }
  function chime(suit,legend){
    const base=[196,293.66,164.81][suit];
    (legend?[1,1.5,2,2.52,3]:[1,[1.26,1.5,1.19][suit]]).forEach((ratio,i)=>tone(base*ratio,.62,.08,i*.105));
  }
  const rect=el=>el?.getBoundingClientRect();
  const center=(r,axis)=>axis==="x"?r.left+r.width/2:r.top+r.height/2;
  const delta=(a,b)=>"translate("+(center(a,"x")-center(b,"x"))+"px,"+(center(a,"y")-center(b,"y"))+"px)";
  const ease="cubic-bezier(.2,.8,.25,1)";
  function lift(face,from) {
    const ghost=document.createElement("div");
    ghost.className="card-flight";
    face.removeAttribute("data-a");
    ghost.inert=true;
    ghost.setAttribute("aria-hidden","true");
    ghost.append(face);
    Object.assign(ghost.style,{left:from.left+"px",top:from.top+"px",width:from.width+"px",height:from.height+"px"});
    document.body.append(ghost);
    return ghost;
  }
  function fly(face,from,to,delay=0) {
    if(!from || !to)return;
    const ghost=lift(face,from);
    const flight=ghost.animate([
      {transform:"none",opacity:1},
      {transform:"translateY(-8%) rotate(-7deg) scale(1.09)",offset:.23,opacity:1},
      {transform:delta(to,from)+" rotate(6deg) scale(.54)",opacity:.95,offset:.87},
      {transform:delta(to,from)+" scale(.21)",opacity:0}
    ],{duration:420,delay,easing:ease,fill:"both"});
    flight.onfinish=flight.oncancel=()=>ghost.remove();
  }
  function strike({face,from,to,opposed,survives,key}) {
    const ghost=lift(face,from);
    const dx=center(to,"x")-center(from,"x"), dy=center(to,"y")-center(from,"y");
    const distance=Math.max(1,Math.hypot(dx,dy));
    // Both attackers stop at the seam. In an open lane only one travels.
    const contact=opposed ? .5 : 1;
    const travel=Math.max(.12,contact-from.width*.36/distance);
    const push=t=>"translate("+dx*t+"px,"+dy*t+"px)";
    const current=root.querySelector('[data-a="'+key+'"]');
    if(survives && current?.classList.contains("occupied"))
      current.animate([{opacity:0},{opacity:0}],{duration:480});
    const motion=ghost.animate([
      {transform:"none"},
      {transform:push(-.07)+" scale(1.09)",offset:.22},
      {transform:push(travel)+" scale(1.05)",filter:"brightness(1.9)",offset:.46},
      {transform:push(travel*.74),filter:"brightness(1.12)",offset:.6},
      {transform:survives && current?delta(rect(current),from):"scale(.36) rotate(24deg)",opacity:survives?1:0}
    ],{duration:480,easing:"ease-in-out"});
    motion.onfinish=motion.oncancel=()=>ghost.remove();
    if(opposed && face.classList.contains("hostile"))return;
    const burst=document.createElement("i");
    burst.className="duel-impact";
    Object.assign(burst.style,{left:center(from,"x")+dx*contact+"px",top:center(from,"y")+dy*contact+"px",width:from.width+"px"});
    document.body.append(burst);
    const hit=burst.animate([{opacity:0,scale:.1},{opacity:1,scale:.8,offset:.21},{opacity:0,scale:1.55}],
      {delay:178,duration:265,fill:"both"});
    hit.onfinish=hit.oncancel=()=>burst.remove();
  }
  function flash(el,delay) {
    el?.animate([{filter:"brightness(2.4) drop-shadow(0 0 16px #fbb950)",scale:"1.18"},
      {filter:"brightness(1)",scale:1}],{duration:380,delay,easing:ease});
  }
  function arrival(i,delay) {
    const unit=root.querySelector('[data-a="ccg-foe-'+i+'"]');
    if(!unit)return;
    const origin=rect(root.querySelector(".enemy-face")), dest=rect(unit);
    unit.animate([
      {transform:delta(origin,dest)+" scale(.48) rotate(-12deg)",opacity:0},
      {transform:delta(origin,dest)+" scale(.65) rotate(-8deg)",opacity:1,offset:.12},
      {transform:"translateY(-15%) scale(1.34) rotate(4deg)",offset:.55},
      {transform:"scale(1.3)",offset:.78},
      {transform:"none"}
    ],{duration:760,delay,fill:"backwards",easing:"ease-out"});
    flash(unit,delay+670);
    root.querySelector(".meridian span").animate([{opacity:0},{opacity:1,color:"#fff2c2"}],{duration:320,delay,fill:"backwards"});
  }
  function capture(cmd,b,index,lane) {
    if(reduced() || !["select","play","swap","end","confirm","fight","retry","cast"].includes(cmd))return;
    const old=[...root.querySelectorAll(".in-hand")];
    if(cmd==="select") {
      const poses=old.map(el=>getComputedStyle(el).transform);
      return ()=>root.querySelectorAll(".in-hand").forEach((el,j)=>{
        const transform=getComputedStyle(el).transform;
        if(poses[j]!==transform)el.animate([{transform:poses[j]},{transform}],{duration:225,easing:ease});
      });
    }
    const boxes=old.map(rect);
    const played=cmd==="play" || cmd==="swap";
    const face=played && old[index]?.firstElementChild.cloneNode(true);
    const origin=boxes[index];
    if(played)boxes.splice(index,1);
    const hp=b?.hp, enemy=b?.enemy;
    const blows=[];
    if(cmd==="end" || cmd==="confirm") {
      const after=duels.outcome(b).field;
      for(const source of root.querySelectorAll(".piece.occupied")){
        const i=+source.dataset.a.split("-")[2], ours=source.classList.contains("friendly");
        const opposite=ours?"theirs":"ours";
        const unit=b.field[ours?"ours":"theirs"][i];
        if(!unit)continue;
        const other=root.querySelector('[data-a="ccg-'+(ours?"foe":"ally")+'-'+i+'"]');
        if(ours && i===b.guard)continue;
        const target=b.field[opposite][i]?other:root.querySelector(ours?".enemy-face":".hero-face");
        const face=source.cloneNode(true);
        face.classList.remove("projected","available");
        face.querySelector(".replace-mark")?.remove();
        face.querySelector(".mark-atk").textContent=unit.atk;
        face.querySelector(".mark-hp").textContent=unit.hp;
        blows.push({from:rect(source),to:rect(target),face,key:source.dataset.a,
          opposed:!!b.field[opposite][i],survives:!!after[ours?"ours":"theirs"][i]});
      }
    }
    return next=>{
      const stack=rect(root.querySelector(".draw-stack"));
      if(duels.live(next) && ["end","confirm","fight","retry"].includes(cmd))
        arrival(next.field.arrival,blows.length?480:0);
      if(face) {
        const to=root.querySelector(cmd==="swap"?".discard-stack":lane==null?".enemy-face":'[data-a="ccg-ally-'+lane+'"]');
        fly(face,origin,rect(to||root.querySelector(".nb-scene")));
        flash(to,290);
        if(face.classList.contains("nb-legend"))to?.animate([
          {boxShadow:"0 0 0 0 #fff0b0"},{boxShadow:"0 0 24px 12px #ecb45399"},{boxShadow:"0 0 0 36px #ecb45300"}
        ],{delay:270,duration:740});
        if(next?.chain?.length===3 && cmd==="play")flash(root.querySelector(".spell-chain"),360);
      }
      if(cmd==="cast")flash(root.querySelector(".hero-face"),0);
      if(stack)for(const blow of blows)strike(blow);
      if(next?.hp<hp)impact(".hero-face",hp-next.hp);
      if(next?.enemy<enemy)impact(".enemy-face",enemy-next.enemy);
      root.querySelectorAll(".in-hand").forEach((el,j)=>{
        const start=boxes[j]||stack, end=rect(el);
        const draw=!boxes[j], transform=getComputedStyle(el).transform;
        const transition=draw?[
          {transform:delta(start,end)+" rotateY(178deg) rotate(9deg) scale(.43)",opacity:0},
          {transform:delta(start,end)+" rotateY(158deg) rotate(10deg) scale(.5)",opacity:1,offset:.12},
          {transform:"translateY(-12%) rotateY(52deg) scale(.95)",opacity:1,offset:.72},
          {transform,opacity:1}
        ]:[{transform:delta(start,end)+" "+transform},{transform}];
        if(draw)el.classList.add("dealing");
        const motion=el.animate(transition,{duration:draw?520:260,easing:draw?"cubic-bezier(.36,.07,.21,.99)":ease,delay:draw?80*(j-boxes.length)+(blows.length?180:0):0,fill:"backwards"});
        if(draw)motion.onfinish=motion.oncancel=()=>el.classList.remove("dealing");
      });
    };
  }
  function impact(selector,amount) {
    const target=root.querySelector(selector);
    if(!target)return;
    const r=rect(target), label=document.createElement("span");
    label.className="blow-number";
    label.textContent="−"+amount;
    label.style.left=center(r,"x")+"px";
    label.style.top=center(r,"y")+"px";
    document.body.append(label);
    target.animate([{translate:"0"},{translate:"-6px",filter:"brightness(2)"},{translate:"5px"},{translate:"0"}],{delay:215,duration:235});
    const drift=label.animate([{opacity:0},{opacity:1,offset:.12,scale:1.26},{opacity:1,offset:.57},{opacity:0,translate:"0 -90%"}],
      {duration:840,delay:180,fill:"both"});
    drift.onfinish=drift.oncancel=()=>label.remove();
  }
  function bind(b,handle,forecast) {
    const table=root.querySelector(".table-game");
    const zone=table.querySelector(".field-felt");
    const places=[...zone.querySelectorAll(".friendly")];
    const edict=table.querySelector(".edict"), original=edict.innerHTML;
    const projected=places.findIndex(p=>p.classList.contains("projected"));
    const aim=(lane,id)=>{
      places.forEach((p,j)=>p.classList.toggle("projected",j===(lane<0?projected:lane)));
      edict.innerHTML=lane<0?original:forecast(id,lane);
    };
    if(projected>=0)places.forEach((p,j)=>{
      const index=[...table.querySelectorAll(".in-hand")].findIndex(el=>el.classList.contains("raised"));
      p.onmouseenter=()=>aim(j,b.hand[index]);
      p.onmouseleave=()=>aim(-1);
    });
    const landing=e=>{
      if(e.clientY<rect(zone).top || e.clientY>rect(zone).bottom)return -1;
      const dx=places.map(el=>Math.abs(center(rect(el),"x")-e.clientX));
      return Math.min(...dx)>rect(places[0]).width*.9?-1:dx.indexOf(Math.min(...dx));
    };
    table.querySelectorAll(".in-hand").forEach((el,i)=>{
      let drag;
      el.onpointerdown=e=>{
        if(e.button!==0 || !e.isPrimary || duels.price(b,b.hand[i])>b.mana)return;
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,lane:-1};
        el.setPointerCapture(e.pointerId);
      };
      el.onpointermove=e=>{
        if(!drag || e.pointerId!==drag.id)return;
        const x=e.clientX-drag.x, y=e.clientY-drag.y;
        if(!drag.moved && Math.hypot(x,y)<10)return;
        if(!drag.moved)el.getAnimations().forEach(m=>m.cancel());
        drag.moved=true;
        el.classList.add("dragging");
        el.style.transform="translate("+x+"px,"+y+"px) scale(1.08)";
        const lane=duels.creature(b,b.hand[i])?landing(e):-1;
        if(lane!==drag.lane)aim(drag.lane=lane,b.hand[i]);
      };
      el.onpointercancel=el.onlostpointercapture=el.onpointerup=e=>{
        if(!drag || e.pointerId!==drag.id)return;
        const {moved}=drag;
        drag=null;
        if(!moved)return;
        aim(-1);
        el.onclick=event=>{event.stopPropagation();el.onclick=null;};
        const lane=landing(e);
        if(e.type==="pointerup" && lane>=0)handle("drag",i,duels.creature(b,b.hand[i])?lane:undefined);
        el.classList.remove("dragging");
        el.style.transform="";
        setTimeout(()=>el.onclick=null,300);
      };
    });
  }
  return {capture,bind,score,chime};
})();
