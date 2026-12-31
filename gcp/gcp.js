/* GCP shapes. One rule: strokes keep their weight, only the length stretches.
   <svg data-word="GCP" data-h="0.195"></svg>  stretched lettering, fills its box
   <h2 class="tab">                             heading that rises on a shoulder cut into the section above
   .stroke                                      a row that reads as one long stroke (styled in gcp.css) */
{
const H = 190;
function contour(pts) {                       // polygon with a radius on every corner
  const n = pts.length; let d = '';
  pts.forEach(([x, y, r], i) => {
    const p = pts[(i + n - 1) % n], q = pts[(i + 1) % n];
    const ax = p[0] - x, ay = p[1] - y, bx = q[0] - x, by = q[1] - y;
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    const th = Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / (la * lb))));
    const t = Math.min(r / Math.tan(th / 2), la / 2, lb / 2), rr = t * Math.tan(th / 2);
    d += `${i ? 'L' : 'M'}${x + ax / la * t} ${y + ay / la * t}A${rr} ${rr} 0 0 ${ax * by - ay * bx < 0 ? 1 : 0} ${x + bx / lb * t} ${y + by / lb * t}`;
  });
  return d + 'Z';
}
const GLYPH = [
  W => { const c = Math.max(104, W * .4), k = Math.min(56, W * .14);
    return contour([[0,0,60],[W,0,9],[W,50,3],[66,50,34],[66,140,34],[W-66,140,10],[W-66,120,10],[c,120,16],[c+k,70,30],[W,70,3],[W,190,9],[0,190,60]]); },
  W => { const e = Math.min(110, W * .24), k = Math.min(58, W * .14);
    return contour([[0,0,60],[W,0,9],[W,85,3],[W-e,85,34],[W-e-k,50,34],[66,50,34],[66,140,34],[W-e-k,140,34],[W-e,105,34],[W,105,3],[W,190,9],[0,190,60]]); },
  W => contour([[0,0,9],[W,0,60],[W,122,60],[Math.min(196, W*.64),122,44],[110,190,9],[0,190,9]])
     + contour([[76,50,11],[76,72,11],[W-70,72,11],[W-70,50,11]])
];

/* the figures follow the same construction: bar 50, slit 20, stem 66 */
const FIG = {
  G: GLYPH[0], C: GLYPH[1], P: GLYPH[2],
  2: W => contour([[0,0,9],[W,0,60],[W,120,60],[66,120,10],[66,140,10],[W,140,3],[W,190,9],[0,190,9],[0,70,60],[W-66,70,10],[W-66,50,10],[0,50,3]]),
  0: W => contour([[0,0,60],[W,0,60],[W,190,60],[0,190,60]]) + contour([[66,50,34],[66,140,34],[W-66,140,34],[W-66,50,34]]),
  7: W => { const a = Math.max(40, W * .3); return contour([[0,0,9],[W,0,60],[W,84,60],[a+112,190,9],[a,190,9],[Math.min(W-96,a+150),50,30],[0,50,3]]); }
};
const calm = matchMedia('(prefers-reduced-motion: reduce)'), words = [];
class Word {
  constructor(svg) {
    this.svg = svg; this.keys = [...svg.dataset.word]; this.grow = this.keys.map(() => 1); this.hot = -1; this.busy = false;
    svg.innerHTML = this.keys.map(() => '<path fill-rule="evenodd"/>').join(''); this.paths = [...svg.children];
    if (!('still' in svg.dataset)) {               // the whole strip reacts, slits and holes too; read from the parent so the globe behind still drags
      const set = i => { if (i !== this.hot) { this.hot = i; this.run(); } }, area = svg.parentElement;
      area.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' && !e.buttons) set(this.at(e.clientX, e.clientY)); });
      area.addEventListener('pointerleave', () => set(-1));
    }
    new ResizeObserver(() => this.draw()).observe(svg); this.draw();
  }
  goal(i) { return this.hot < 0 ? 1 : i === this.hot ? 1.7 : 1 - .6 / this.keys.length; }
  at(x, y) {                                       // which letter owns this point, by where the letters will settle and not by where they are mid-stretch
    const b = this.svg.getBoundingClientRect(); if (y < b.top || y > b.bottom || x < b.left || x > b.right) return -1;
    const to = this.keys.map((_, i) => this.goal(i)), sum = to.reduce((a, b) => a + b); let edge = b.left;
    return Math.max(0, to.findIndex(g => x <= (edge += b.width * g / sum) + .5));
  }
  draw() {
    const w = this.svg.clientWidth; if (!w) return;
    const n = this.keys.length, h = Math.max(+this.svg.dataset.min || 74, Math.min(innerHeight * (+this.svg.dataset.h || .195), w * .75 / n, +this.svg.dataset.max || 230)), s = h / H, gap = Math.max(5, 13 * s);
    this.svg.style.height = h + 'px'; const sum = this.grow.reduce((a, b) => a + b); let x = 0;
    this.paths.forEach((p, i) => { const pw = (w - (n - 1) * gap) * this.grow[i] / sum; p.setAttribute('d', FIG[this.keys[i]](pw / s)); p.setAttribute('transform', `translate(${x} 0) scale(${s})`); x += pw + gap; });
  }
  run() {
    if (this.busy) return; this.busy = true;
    const tick = () => {
      let moved = false;
      this.grow = this.grow.map((g, i) => { const to = this.goal(i), d = to - g; if (Math.abs(d) < .002) return to; moved = true; return calm.matches ? to : g + d * .11; });
      this.draw(); if (moved) requestAnimationFrame(tick); else this.busy = false;
    }; tick();
  }
}
document.querySelectorAll('svg[data-word]').forEach(s => words.push(new Word(s)));

/* the shoulder: a section starts as a tall block under its heading, then steps down along the diagonal */
document.querySelectorAll('.tab').forEach(h => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'edge'); svg.setAttribute('aria-hidden', 'true'); svg.innerHTML = '<path/>';
  const box = h.closest('.sec'); box.prepend(svg);
  const draw = () => {
    const W = box.clientWidth, e = parseFloat(getComputedStyle(svg).height); if (!W || !e) return;
    const range = document.createRange(); range.selectNodeContents(h);
    const t = Math.min(range.getBoundingClientRect().right - box.getBoundingClientRect().left + e * .55, W - e * 1.7);
    svg.firstChild.setAttribute('d', contour([[-60, 0, 0.01], [t, 0, e * .55], [t + e * 1.25, e, e * .55], [W + 60, e, .01], [W + 60, e + 2, .01], [-60, e + 2, .01]]));
  };
  new ResizeObserver(draw).observe(box); document.fonts?.ready.then(draw); draw();
});

/* long tab strip: the open one stretches */
document.querySelectorAll('[role=tablist]').forEach(list => {
  const tabs = [...list.querySelectorAll('[role=tab]')];
  const open = (t, focus) => { tabs.forEach(o => { const on = o === t; o.setAttribute('aria-selected', on); o.tabIndex = on ? 0 : -1; document.getElementById(o.getAttribute('aria-controls')).hidden = !on; }); if (focus) t.focus(); };
  tabs.forEach((t, i) => { t.onclick = () => open(t); t.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); open(tabs[(i + d + tabs.length) % tabs.length], true); } }; });
});
document.querySelectorAll('[data-more]').forEach(b => b.onclick = () => { document.getElementById(b.dataset.more).classList.add('all'); b.hidden = true; });
}
