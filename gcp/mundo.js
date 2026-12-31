/* The world, printed. world([{ el, ground, place(w, h) -> {x, y, r}, home: [lon, lat], inks? }], { map, cities })
   One canvas moves to whichever stage is on screen. Two inks on the page's own ground: the sea is ink one in dots that
   swell and join, the land goes on from solid ink one to ink two. The screen stays still, like paper; the world turns under it. */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), RAD = Math.PI / 180;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D map;uniform vec3 g,c1,c2,m;uniform vec2 at;uniform vec4 lens;uniform float pitch,show,sink,south;out vec4 o;
void main(){
  vec2 f=vec2(gl_FragCoord.x,-gl_FragCoord.y)+vec2(0.,lens.w),p=(f-m.xy)/m.z*vec2(1.,-1.);
  vec2 u=(f-m.xy)/pitch*6.2831853;
  float w=.52+.245*(cos(u.x)+cos(u.y)),e=max(1.54/pitch*(abs(sin(u.x))+abs(sin(u.y))),.02)*.75,d=length(p);if(d>1.){o=vec4(0.);return;}
  vec3 n=vec3(p,sqrt(max(0.,1.-d*d)));
  float s=sin(at.y),c=cos(at.y),la=asin(clamp(n.y*c+n.z*s,-1.,1.)),lo=at.x+atan(n.x,n.z*c-n.y*s);
  vec3 t=textureLod(map,vec2(lo/6.2831853+.5,.5-la/3.14159265),0.).rgb;
  t.r*=mix(1.,smoothstep(-1.02,-1.08,la),south);                   // south: Antarctica is the only land, lit from below
  float L=smoothstep(-.55,.95,dot(n,normalize(vec3(-.42,.72-1.44*south,.56)))),k=t.g-.5;
  float sea=.10+.50*L+k*.46+.16*t.b,land=1.10+.62*L+k*.72;
  float v=mix(min(sea,.93),max(land,1.03),smoothstep(.32,.68,t.r));
  float q=length(f-lens.xy)/m.z;v+=lens.z*.55*exp(-q*q*42.);
  v*=(1.-smoothstep(.955,1.,d))*show;
  if(sink>0.)v*=1.-smoothstep(sink-pitch*4.,sink,f.y);              // the dots shrink to nothing as the globe goes down behind the strip
  float a=smoothstep(w-e,w+e,v)*step(.02,v),b=smoothstep(w-e,w+e,v-1.);
  o=vec4(mix(mix(g,c1,a),c2,b),1.);
}`;
export async function world(stages, { map = 'world.webp', cities = [] } = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), cv = document.createElement('canvas'), m = { x: 0, y: 0, r: 1 };
  cv.className = 'globe'; cv.tabIndex = 0; cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', 'A world map printed in dots on a globe. Drag it, or use the arrow keys, to turn it.');
  const gl = cv.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  const U = new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(pr, k) });
  const im = new Image(); im.src = map; await im.decode();
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  let stage = stages[0], lon = 0, lat = 0, to = [0, 0], held = null, vx = 0, vy = 0, last = -1e9, shown = true, show = 0, W = 0, h = 0, dpr = 1, amt = 1;
  const lens = { x: 0, y: 0, z: 0, on: 0 }, t0 = performance.now(); let prev = t0;
  const pins = document.createElement('div'); pins.className = 'pins';
  const marks = cities.map(c => { const a = document.createElement('a'); a.className = 'pin ' + (c.side || ''); a.href = c.href || '#places'; a.innerHTML = `<i></i><span class="tag"><b>${c.name}</b><span><em>${c.when}</em></span></span>`; pins.append(a); return { ...c, a, tag: a.lastChild }; });
  let pull = [0, 0]; const give = (v, m) => m * v / (Math.abs(v) + m), back = (o, m) => { o = Math.max(-m * .9, Math.min(m * .9, o)); return o * m / (m - Math.abs(o)); };   // a locked globe yields less the further it is pulled
  const wrap = a => a - 360 * Math.round(a / 360);

  const paint = now => {
    if (!W || !h) return;
    const s = (now - t0) / 1000, sw = calm.matches ? 0 : amt, L = lon + Math.sin(s * .32) * (stage.lock ? 2 : 7) * sw, A = Math.max(-88, Math.min(88, lat + Math.sin(s * .23) * (stage.lock ? .6 : 2) * sw));
    const pitch = Math.max(8.5, Math.min(15, m.r * .027));
    gl.uniform3f(U.m, m.x * dpr, m.y * dpr, m.r * dpr); gl.uniform2f(U.at, L * RAD, A * RAD); gl.uniform1f(U.pitch, pitch * dpr); gl.uniform1f(U.show, show); gl.uniform1f(U.sink, stage.sink ? stage.cut() * dpr : 0); gl.uniform1f(U.south, stage.south ? 1 : 0);
    gl.uniform4f(U.lens, lens.x * dpr, lens.y * dpr, lens.z, h * dpr); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (stage.pins === false) return;
    const sa = Math.sin(A * RAD), ca = Math.cos(A * RAD);
    const cut = stage.cut?.() ?? h, tight = W <= 760;
    for (const c of marks) {
      const p = c.at[1] * RAD, d = (c.at[0] - L) * RAD, z = sa * Math.sin(p) + ca * Math.cos(p) * Math.cos(d);
      const x = m.x + m.r * Math.cos(p) * Math.sin(d), y = m.y - m.r * (ca * Math.sin(p) - sa * Math.cos(p) * Math.cos(d));
      const vis = z > .16 && show > .7 && y < cut - 14 && x > 12 && x < W - 12; c.a.classList.toggle('off', !vis); if (!vis) continue;
      c.a.style.transform = `translate(${x}px,${y}px)`;
      if (!tight && !c.side) { const n = c.f || c.tag.firstChild.offsetWidth; if (!c.f && n) c.f = 48 + n + c.tag.querySelector('em').scrollWidth; c.a.classList.toggle('brief', x + c.f > W - 8); }   // no room for the date: the name alone
      if (tight) { const w = c.w ||= c.tag.offsetWidth; c.tag.style.left = Math.max(10, Math.min(W - 10 - w, x - w / 2)) - x + 'px'; }   // keep the label on screen
    }
  };
  const fit = () => {
    marks.forEach(c => { c.w = c.f = 0; c.a.classList.remove('brief'); c.tag.style.left = ''; }); W = stage.el.clientWidth; h = stage.el.clientHeight; if (!W || !h) return; dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(W * dpr), k = Math.round(h * dpr); if (cv.width !== w || cv.height !== k) { cv.width = w; cv.height = k; } gl.viewport(0, 0, w, k);
    Object.assign(m, stage.place(W, h)); const [a, b] = stage.inks || ['#089D5C', '#E3EDB6'];
    gl.uniform3f(U.g, ...rgb(stage.ground)); gl.uniform3f(U.c1, ...rgb(a)); gl.uniform3f(U.c2, ...rgb(b)); paint(performance.now());
  };
  const enter = s => { stage = s; stage.el.prepend(cv); cv.after(pins); pins.hidden = s.pins === false; pins.classList.toggle('pick', !!s.pick); to = [...s.home]; lat = to[1]; lon = calm.matches ? to[0] : to[0] - 75; show = calm.matches ? 1 : 0; last = -1e9; vx = vy = 0; fit(); };

  const spot = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * h / b.height]; };
  const on = e => { const [x, y] = spot(e); return Math.hypot(x - m.x, y - m.y) < m.r; };
  const turn = (x, y) => { if (stage.lock) { pull[0] -= x / RAD; pull[1] += y / RAD; lon = to[0] + give(pull[0], stage.lock[0]); lat = to[1] + give(pull[1], stage.lock[1]); return; } lon -= x / RAD; lat = Math.max(-85, Math.min(85, lat + y / RAD)); };
  cv.onpointerdown = e => { if (!on(e)) return; held = [e.clientX, e.clientY]; vx = vy = 0; if (stage.lock) pull = [back(wrap(lon - to[0]), stage.lock[0]), back(lat - to[1], stage.lock[1])]; cv.setPointerCapture(e.pointerId); cv.classList.add('held'); };
  cv.onpointermove = e => {
    const o = on(e); cv.classList.toggle('over', o); if (e.pointerType !== 'touch') { [lens.x, lens.y] = spot(e); lens.on = o ? 1 : 0; } if (!held) return;
    const x = (e.clientX - held[0]) / m.r, y = (e.clientY - held[1]) / m.r; held = [e.clientX, e.clientY]; turn(x, y); vx = vx * .5 + x * .5; vy = vy * .5 + y * .5; last = performance.now();
  };
  cv.onpointerleave = () => { lens.on = 0; };
  cv.onpointerup = cv.onpointercancel = () => { if (!held) return; held = null; cv.classList.remove('held'); if (performance.now() - last > 80 || calm.matches) vx = vy = 0; last = performance.now(); if (stage.lock) { vx = vy = 0; last = -1e9; } };
  cv.onkeydown = e => { const k = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (k) { e.preventDefault(); if (stage.lock) pull = [0, 0]; turn(...k); last = performance.now() - (stage.lock ? 3500 : 0); } };

  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.12, (now - prev) / 1000), f = dt * 60; prev = now; if (!shown) return;
    const rest = !held && now - last > 4000;
    if (!held && (vx || vy)) { turn(vx * f, vy * f); const k = .95 ** f; vx *= k; vy *= k; if (Math.abs(vx) + Math.abs(vy) < 1e-5) vx = vy = 0; }
    if (rest) { const k = calm.matches ? 1 : 1 - .955 ** f; lon += wrap(to[0] - lon) * k; lat += (to[1] - lat) * k; }
    amt += ((rest && !stage.still ? 1 : 0) - amt) * .03 * f; show += (1 - show) * .05 * f; lens.z += (lens.on - lens.z) * .12 * f; paint(now);
  }
  const seen = new Set(), io = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target));
    const next = seen.has(stage.el) ? stage : stages.find(s => seen.has(s.el)); shown = !!next; if (next && next !== stage) enter(next);
  }, { rootMargin: '80px' }), ro = new ResizeObserver(fit);
  enter(stage); stages.forEach(s => { io.observe(s.el); ro.observe(s.el); }); document.fonts?.ready.then(fit); requestAnimationFrame(frame);
  return {
    look(el, [a, b], name) { const s = stages.find(s => s.el === el); s.home = [a, b]; if (stage === s) { to = [a, b]; last = -1e9; vx = vy = 0; } marks.forEach(c => c.a.classList.toggle('on', c.name === name)); },
  };
}
