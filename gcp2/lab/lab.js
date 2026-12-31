// Lab switcher only: not part of the page. H hides it, arrow keys change the paper, 0-5 change the layout. Opens on the pick (Tira + Nubes en trama).
(()=>{
const LAY=[['original','Original, hacia el lado'],['mural','Mural'],['franjas','Franjas'],['mosaico','Mosaico'],['mesa','Mesa'],['tira','Tira']];
const TEX=['Sin textura','Grano','Fibras','Mapa doblado','Nubes en trama','Curvas de nivel','Calles de las 4 ciudades','Acuarela','Sombra de hojas','Riso verde','Foto fantasma'];
const root=document.documentElement,q=new URLSearchParams(location.search),li=LAY.findIndex(l=>l[0]===root.dataset.layout);let t=Math.min(10,Math.max(0,q.has('t')?+q.get('t')||0:4));
const css=document.createElement('style');css.textContent=`.lab{position:fixed;left:50%;bottom:18px;translate:-50% 0;z-index:90;display:flex;gap:6px;background:#0a3d29;color:#fff;border-radius:14px;padding:7px;font:500 15px/1.2 "Hanken Grotesk",sans-serif;box-shadow:0 6px 24px #0a3d2940}
.lab div{display:flex;align-items:center}.lab button{all:unset;cursor:pointer;padding:9px 13px;border-radius:9px;font-size:17px}.lab button:hover{background:#ffffff22}.lab button:focus-visible{outline:2px solid #fff}
.lab select{appearance:none;background:none;border:0;color:#fff;font:inherit;text-align:center;text-align-last:center;width:212px;padding:9px 4px;cursor:pointer}.lab select option{color:#0a3d29;background:#fff}
@media (max-width:899px){.lab{gap:0;flex-direction:column}}`;document.head.append(css);
const el=document.createElement('div');el.className='lab';
el.innerHTML=[['Recorrido',LAY.map(l=>l[1]),li,'l'],['Textura',TEX,t,'t']].map(([n,o,v,k])=>`<div><button data-k="${k}" data-d="-1" aria-label="${n} anterior">‹</button><select data-k="${k}" aria-label="${n}">${o.map((x,i)=>`<option value="${i}"${i===v?' selected':''}>${i} ${x}</option>`).join('')}</select><button data-k="${k}" data-d="1" aria-label="${n} siguiente">›</button></div>`).join('');
document.body.append(el);
function tex(i){t=(i+11)%11;t?root.dataset.tex=t:delete root.dataset.tex;el.querySelector('select[data-k=t]').value=t;history.replaceState(0,'',location.pathname+'?t='+t+location.hash)}
const lay=i=>{const k=LAY[(i+6)%6][0];location.href=(k==='tira'?'./':k+'.html')+'?t='+t};
el.addEventListener('click',e=>{const b=e.target.closest('button');if(b)b.dataset.k==='t'?tex(t+ +b.dataset.d):lay(li+ +b.dataset.d)});
el.addEventListener('change',e=>e.target.dataset.k==='t'?tex(+e.target.value):lay(+e.target.value));
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches('select,.strip'))return;if(e.key==='ArrowRight')tex(t+1);else if(e.key==='ArrowLeft')tex(t-1);else if(/^[0-5]$/.test(e.key))lay(+e.key);else if(e.key==='h'||e.key==='H')el.hidden=!el.hidden,el.style.display=el.hidden?'none':''});
if(q.get('lab')==='0')el.style.display='none';tex(t);
})();
