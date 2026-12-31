const root=document.documentElement,$=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,down=matchMedia('(max-width:899px),(orientation:portrait)');
const journey=$('.journey'),track=$('.track',journey),items=$$('.pop,.block',journey);
let span=0,x=0,geo=[],vw=0,live=true;
function measure(){
  live=!!journey.getClientRects().length; if(!live)return;
  vw=innerWidth; track.style.transform='none';
  span=down.matches?0:track.scrollWidth-vw; journey.style.height=down.matches?'':span+innerHeight+'px';
  track.style.setProperty('--bx',span+'px');track.style.setProperty('--by',-span+'px'); // paper lines up with the page below
  geo=items.map(el=>{const r=el.getBoundingClientRect(),t=track.getBoundingClientRect().left;return{el,l:r.left-t,w:r.width,depth:+el.dataset.depth||0,ppl:$('.ppl',el)}});
  x=target(); draw();
}
const target=()=>Math.min(span,Math.max(0,scrollY-journey.offsetTop));
function draw(){
  if(down.matches||!live)return;
  track.style.transform=`translate3d(${-x}px,0,0)`;
  for(const g of geo){
    const c=(g.l+g.w/2-x-vw/2)/vw; // -1..1 across the screen
    if(Math.abs(c)>1.4)continue;
    if(g.ppl)g.ppl.style.setProperty('--px',(still?0:c*-1.6).toFixed(3)+'%');
    else g.el.style.translate=still?'':`${(c*g.depth*vw).toFixed(1)}px 0`;
  }
}
// the page stays under the finger: only the last few pixels are eased
(function tick(){const t=target();if(live&&Math.abs(t-x)>.3){x=still?t:x+(t-x)*.18;draw()}requestAnimationFrame(tick)})();
// ordinary-scroll layouts: colour blocks drift a little as they pass, nothing is ever pinned
const drift=$$('.wide-only .block').filter(b=>+b.dataset.depth&&!b.closest('.strip'));
if(!still&&drift.length){let q=0;const go=()=>{q=0;for(const b of drift){const r=b.parentElement.getBoundingClientRect();if(r.bottom<-200||r.top>innerHeight+200)continue;const c=(r.top+b.offsetTop+b.offsetHeight/2-innerHeight/2)/innerHeight;b.style.translate=`0 ${(c*b.dataset.depth*innerHeight*1.2).toFixed(1)}px`}};addEventListener('scroll',()=>q||(q=requestAnimationFrame(go)),{passive:true})}
// a photo rises once it has actually arrived (3 s at most), so the reveal is never spent on an empty frame
const ready=el=>Promise.race([Promise.all($$('img',el).map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,3000))]);
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){seen.unobserve(e.target);ready(e.target).then(()=>e.target.classList.add('in'))}}),{rootMargin:'0px -6% -6% 0px',threshold:.12});
$$('.pop,.block').forEach(e=>seen.observe(e));
addEventListener('resize',measure);down.addEventListener('change',measure);document.fonts.ready.then(measure);measure();
// keyboard: bring a focused link in the collage into view
track.addEventListener('focusin',e=>{if(live&&!down.matches&&e.target.matches(':focus-visible')){$('.stage').scrollLeft=0;const r=e.target.getBoundingClientRect();if(r.left<0||r.right>vw)scrollTo(0,journey.offsetTop+x+r.left-vw/3)}});

const wall=$('.wall'),faces=$$('button',wall),who=$('.who');let at=19,hold=false,visible=false;
function show(i){at=i;faces.forEach((f,k)=>f.classList.toggle('on',k===i));$('b',who).textContent=faces[i].dataset.name;$('span',who).textContent=faces[i].dataset.role}
faces.forEach((f,i)=>{f.addEventListener('pointerenter',()=>{hold=true;show(i)});f.addEventListener('focus',()=>{hold=true;show(i)});f.addEventListener('click',()=>{hold=true;show(i)})});
wall.addEventListener('pointerleave',()=>hold=false);
new IntersectionObserver(e=>visible=e[0].isIntersecting).observe(wall);
show(at);if(!still)setInterval(()=>{if(visible&&!hold)show((at+7)%faces.length)},2600);

// Mesa: pointing at a group keeps it in colour and tells its moment
const mesa=$('.scene.mesa');
if(mesa){const spots=$$('.spot',mesa),notes=$$('.note',mesa);let pinned=null;
  const pick=k=>{mesa.classList.toggle('has',!!k);spots.forEach(s=>s.classList.toggle('on',s.dataset.k===k));notes.forEach(n=>n.classList.toggle('on',k?n.dataset.k===k:n.classList.contains('home')))};
  spots.forEach(s=>{s.addEventListener('mouseover',()=>pick(s.dataset.k));s.addEventListener('mouseleave',()=>pick(pinned));s.addEventListener('focus',()=>s.matches(':focus-visible')&&pick(s.dataset.k));s.addEventListener('click',()=>{pinned=pinned===s.dataset.k?null:s.dataset.k;pick(pinned)})});
  addEventListener('keydown',e=>{if(e.key==='Escape')pick(pinned=null)})}
// Tira: the reader pulls the collage sideways; the page itself scrolls normally
const strip=$('.strip');
if(strip){const sc=$$('.scene',strip),tabs=$$('.tabs button');let d=null;
  const mark=()=>{const m=strip.scrollLeft+strip.clientWidth*.4;let k=0;sc.forEach((s,i)=>{if(s.offsetLeft<=m)k=i});tabs.forEach((t,i)=>t.classList.toggle('on',i===k))};
  tabs.forEach((t,i)=>t.addEventListener('click',()=>strip.scrollTo({left:i?sc[i].offsetLeft-strip.clientWidth*.04:0,behavior:still?'auto':'smooth'})));
  strip.addEventListener('scroll',mark,{passive:true});mark();
  strip.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!e.button){d={x:e.clientX,l:strip.scrollLeft};strip.setPointerCapture(e.pointerId);strip.classList.add('drag')}});
  strip.addEventListener('pointermove',e=>{if(d)strip.scrollLeft=d.l-(e.clientX-d.x)});
  for(const v of ['pointerup','pointercancel'])strip.addEventListener(v,()=>{d=null;strip.classList.remove('drag')})}
