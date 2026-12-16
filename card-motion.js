"use strict";

// Visual snapshots only. No timing or card identity is written into a saved game.
const cardMotion = (() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const enabled = () => !preferences.reduce && !reduced.matches && !document.hidden && !!Element.prototype.animate;
  const ease = "cubic-bezier(.2,.72,.26,1)";
  const active = new Set();
  let battle = null, drawn = 0, removed = null, returning = null, lastPlayed = null, reward = null;

  function animate(node, frames, duration, delay=0, easing="linear", temporary=false) {
    const animation = node.animate(frames,{duration,delay,easing,fill:"backwards"});
    active.add(animation);
    animation.onfinish = animation.oncancel = () => {
      active.delete(animation);
      if (temporary) node.remove();
    };
    return animation;
  }
  function clear() {
    for (const a of active) a.cancel();
    active.clear();
    document.querySelectorAll(".card-flight,.card-flash,.pile-note").forEach(n=>n.remove());
  }
  reduced.addEventListener("change",clear);
  window.addEventListener("resize",clear);
  document.addEventListener("visibilitychange",clear);

  function box(node) {
    const r = node.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};
  }
  function pile(discard=false) {
    const label = root.querySelector(discard?".discard-pile":".draw-pile");
    return label?.offsetWidth ? label : root.querySelector(".library");
  }
  function pulse(node,delay=0) {
    if (!node) return;
    animate(node,[{scale:"1"},{scale:"1.13",color:"#fff0ad",offset:.32},{scale:"1"}],260,delay);
  }
  function noteAt(p, message, delay=0) {
    const tag=document.createElement("div");
    tag.className="pile-note";
    tag.textContent=message;
    tag.style.left=Math.max(82,Math.min(innerWidth-82,p.x))+"px";
    tag.style.top=(p.y<innerHeight/2?p.y+32:p.y-42)+"px";
    document.body.append(tag);
    animate(tag,[{opacity:0,translate:"-50% 6px"},{opacity:1,translate:"-50% 0",offset:.18},
      {opacity:1,translate:"-50% 0",offset:.7},{opacity:0,translate:"-50% -6px"}],740,delay,"linear",true);
  }
  function flash(at, size, delay, color) {
    const ring = document.createElement("div");
    ring.className = "card-flash";
    ring.style.cssText = `left:${at.x}px;top:${at.y}px;width:${size}px;height:${size}px;color:${color}`;
    document.body.append(ring);
    animate(ring,[{transform:"scale(.25)",opacity:0},{transform:"scale(.62)",opacity:1,offset:.21},
      {transform:"scale(1.16)",opacity:0}],300,delay,"ease-out",true);
  }

  // An inert copy can turn independently of the real button, which stays tappable.
  function flight(kind, size, face) {
    const node=document.createElement("div");
    node.className="card-flight "+kind;
    node.inert=true;
    node.setAttribute("aria-hidden","true");
    node.style.width=size.w+"px";
    node.style.height=size.h+"px";
    node.innerHTML='<div class="turn-card"><div class="card-back"><i></i></div></div>';
    if (face) {
      const front=face.cloneNode(true);
      front.removeAttribute("data-a");
      front.removeAttribute("style");
      front.classList.remove("picked","lesson-target");
      front.querySelector(".enlarged")?.remove();
      front.tabIndex=-1;
      node.firstChild.append(front);
    }
    document.body.append(node);
    return node;
  }
  function pose(p,scale,angle,offset,opacity=1,tilt=0) {
    return {transform:`translate3d(${p.x}px,${p.y}px,0) translate(-50%,-50%) rotate(${angle}deg) rotateX(${tilt}deg) scale(${scale})`,offset,opacity};
  }
  function arc(a,b,t,h) {
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t-h};
  }
  function fly(node,frames,duration,delay=0,flip) {
    if (flip) animate(node.firstChild,flip.map(deg=>({transform:"rotateY("+deg+"deg)"})),duration,delay,"ease-in-out");
    animate(node,frames,duration,delay,"cubic-bezier(.27,.12,.58,1)",true);
  }
  function deal(el,to,from,delay,reverse) {
    const side=to.x<from.x?-1:1;
    const lift=Math.min(68,to.h*.5);
    const duration=reverse?325:390;
    const node=flight(reverse?"returning":"dealing",to,el);
    fly(node,[
      pose(from,.14,side*27,0,0),
      pose(arc(from,to,.15,9),.43,side*22,.14,1,-18),
      pose(arc(from,to,.64,lift),.92,side*9,.47,1,-9),
      pose(arc(from,to,.94,lift*.48),1.035,-side*3,.74),
      pose(to,1,0,1)
    ],duration,delay,[180,155,8,0]);
    const glint=document.createElement("i");
    glint.className="card-glint";
    node.querySelector(".card").append(glint);
    animate(glint,[{backgroundPosition:"100% 0"},{backgroundPosition:"0% 0"}],
      duration*.42,delay+duration*.54);
    animate(el,[{opacity:0},{opacity:0,offset:.96},{opacity:1}],duration,delay);
    animate(el,[{boxShadow:"0 0 16px #f4cd8180"},{boxShadow:"0 7px 14px #0009"}],240,delay+duration);
    noise(3600,790,.105,.18,.009,(delay+duration*.52)/1000);
  }
  function shuffle(from,to,delay) {
    const size={w:58,h:78};
    for (let i=-1;i<=1;i++) {
      const card=flight("shuffling",size);
      const mid=arc(from,to,.5,from.y<100?-62:64);
      mid.x+=i*20;
      fly(card,[pose(from,.24,0,0,0),pose(mid,.85,i*18,.46),pose(to,.27,0,1,0)],
        285,delay+(i+1)*36,[180,180]);
    }
    noise(4100,850,.32,.38,.07,delay/1000);
    noteAt(to,"Перетасовка",delay);
  }
  function cast(el,from,target,end) {
    const duration=Math.max(120,arena.contactDelay);
    const side=target.x<from.x?-1:1;
    const card=flight("casting",from,el);
    const hue=el.classList.contains("c2")?"#9fefb4":el.classList.contains("c3")?"#c3abff":"#ffdc84";
    card.style.color=hue;
    fly(card,[
      pose(from,1,0,0),
      pose(arc(from,target,.17,18),1.09,side*5,.3,1,-7),
      pose(arc(from,target,.63,26),.73,side*11,.76,.95,-23),
      pose(target,.12,side*19,1,0,-36)
    ],duration);
    flash(target,Math.min(104,Math.max(46,target.w*1.35)),duration-50,hue);
    // Let the spell land before the spent card folds into the discard pile.
    const spent=flight("spent",from);
    fly(spent,[pose(target,.09,0,0,0),pose(arc(target,end,.35,18),.32,15,.36,.78),
      pose(end,.1,33,1,0)],275,duration,[180,180]);
    pulse(root.querySelector(".pools > span"),55);
    pulse(pile(true),duration+230);
  }
  function exchange(el,from,end) {
    fly(flight("exchanging",from,el),[
      pose(from,1,0,0),pose(arc(from,end,.18,29),.98,9,.28),
      pose(arc(from,end,.69,49),.57,19,.68),pose(end,.12,26,1,0)
    ],330,0,[0,45,165,180]);
    pulse(pile(true),275);
    noise(2400,370,.23,.35);
  }
  function take(slot,cell) {
    removed={slot,cell};
    lastPlayed=cell==null?null:slot;
    if (!enabled()) return;
    // A winning play holds the old board until the final impact.
    if (R.mode!=="battle" && cell!=null) {
      clear();
      const el=root.querySelector('[data-a="card-'+slot+'"]');
      const target=root.querySelector('[data-a="cell-'+cell+'"]');
      if (!el || !target) return;
      cast(el,box(el),box(target),box(pile(true)));
      el.style.visibility="hidden";
    }
  }
  function undoPlay() {
    battle=undo.b;
    if (undo.b.hand.length>B.hand.length) {
      const different=B.hand.findIndex((id,i)=>undo.b.hand[i]!==id);
      returning=lastPlayed ?? (different<0 ? B.hand.length : different);
    }
    lastPlayed=null;
  }
  function choose(action,fn) {
    const old=R.deck.slice();
    fn();
    if (old.length===R.deck.length || !enabled()) return;
    const adding=R.deck.length>old.length;
    const diff=R.deck.findIndex((id,i)=>old[i]!==id);
    const id=adding?R.deck.at(-1):old[diff<0?old.length-1:diff];
    const source=root.querySelector('[data-a="'+action+'"]');
    if (source) reward={adding,id,from:box(source.querySelector(".miniature")||source)};
  }
  function collect({adding,id,from}) {
    const deck=root.querySelector(".library");
    const end=deck?box(deck):{x:innerWidth*.82,y:24};
    const w=Math.min(164,innerWidth*.34), size={w,h:w*.92};
    const face=document.createElement("div");
    face.className="prize-face";
    face.innerHTML=miniature(id)+"<b>"+cards[id][0]+"</b>";
    const node=flight(adding?"collecting":"forgetting",size,face);
    const mid={x:Math.max(w*.6,Math.min(innerWidth-w*.6,from.x)),y:Math.min(innerHeight-size.h*.6,Math.max(size.h*.7,from.y-56))};
    fly(node,[pose(from,.66,-4,0,.4),pose(mid,1.05,2,.22),pose(mid,1,0,.51),
      pose(adding?arc(mid,end,.57,18):arc(mid,mid,0,30),.67,-9,.8,.86),
      pose(adding?end:arc(mid,mid,0,66),.12,-17,1,0)],670,0,adding?[0,0,0,148,180]:null);
    if (adding) pulse(deck,585);
    noteAt(end,adding?"+1 в колоду":"Карта удалена",410);
    noise(adding?800:2600,adding?3400:150,.42,.3,.04);
  }

  // Indices, rather than artwork, distinguish two copies of the same card.
  function beforeRender() {
    const out=removed, back=returning, prize=reward, oldDraw=drawn;
    removed=returning=reward=null;
    const sameBattle=battle===B;
    battle=screen==="battle"?B:null;
    if (!sameBattle) lastPlayed=null;
    drawn=battle?battle.draw.length:0;
    clear();
    if (!enabled()) return;
    if (!battle) return prize ? ()=>collect(prize) : null;
    const old=sameBattle && root.querySelector(".hand");
    const previous=old?Array.from(old.querySelectorAll(".card")):[];
    const received=B.hand.length-previous.length+Number(out!=null);
    const wasPicked=previous.findIndex(el=>el.classList.contains("picked"));
    if (old && out==null && !received && wasPicked===(selection.card??-1)) return;
    const slots=previous.map(el=>({el,rect:box(el)}));
    const gone=out?slots.splice(out.slot,1)[0]:null;
    const target=out?.cell!=null ? box(root.querySelector('[data-a="cell-'+out.cell+'"]')) : null;
    if (back!=null) slots.splice(back,0,null);
    return () => {
      const next=Array.from(root.querySelectorAll(".hand .card"));
      const boxes=next.map(box);
      const draw=pile(), discard=pile(true);
      const start=box(draw),end=box(discard);
      const reshuffle=old && back==null && received>oldDraw;
      if (gone) {
        if (target) cast(gone.el,gone.rect,target,end);
        else exchange(gone.el,gone.rect,end);
      }
      if (prize) collect(prize);
      const delay=prize?520:gone?145:0;
      if (reshuffle) shuffle(end,start,delay+oldDraw*78);
      if (received>0) pulse(back!=null?discard:draw,delay);
      let dealt=0;
      next.forEach((el,i)=>{
        const to=boxes[i], from=slots[i]?.rect;
        if (!from) {
          deal(el,to,back!=null?end:start,delay+dealt*78+(reshuffle&&dealt>=oldDraw?310:0),back!=null);
          dealt++;
          return;
        }
        const dx=from.x-to.x+(to.w-from.w)/2,dy=from.y-to.y+(to.h-from.h)/2;
        if (out!=null || received || Math.abs(dx)+Math.abs(dy)>.5)
          animate(el,[{translate:dx+"px "+dy+"px",scale:from.w/to.w+" "+from.h/to.h},
            {translate:"0 0",scale:"1"}],out!=null||received?265:155,0,ease);
        if (selection.card===i && i!==wasPicked) {
          animate(el,[{boxShadow:"0 0 3px #ffe0aa"},{boxShadow:"0 0 22px #ffcf74",offset:.4},
            {boxShadow:"0 0 13px #f6ba62a6"}],290);
          noise(3100,960,.095,.15);
        }
      });
    };
  }
  return {clear, beforeRender, choose, undoPlay, take};
})();
