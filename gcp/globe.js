/* The GCP mark as one 3D object. globe([{el, ground, place(w, h) -> {x, y, r}}]) keeps a single canvas
   and hands it to whichever stage is on screen. Without WebGL the flat mark takes its place. */
const MARK = 'M16.9303 6.67269C16.9977 5.4178 16.5835 4.14763 16.0025 3.08171C13.7478 -0.875332 11.6307 1.99938 10.7187 5.00591C9.36761 9.52137 9.29406 14.5302 9.99279 19.1565C10.3566 21.2482 11.2256 25.2432 13.2913 26.0613C15.0208 26.5433 16.0364 24.4528 16.6831 22.7317C17.4729 20.6162 17.8989 17.3427 18.0002 14.7961C18.1145 13.2583 18.2729 11.29 19.9182 10.7666C21.1533 10.3514 22.5027 10.7446 23.6461 11.2719C24.4314 11.6334 25.2427 12.1058 25.7519 12.804C27.4645 15.3806 22.5757 16.8346 20.6922 17.2606C16.9909 18.0821 13.0039 18.1693 9.25672 17.724C6.89517 17.4106 2.62639 16.6298 1.34717 14.5585C-0.022013 11.6719 6.0895 10.2722 8.41824 9.93326C10.1942 9.64754 12.0647 9.57173 13.8293 9.50836C15.6681 9.43311 16.8653 8.60878 16.9298 6.6857Z';
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const flatMark = `<svg viewBox="0 0 27.2652 27.2654" fill="none" stroke="#089D5C" stroke-width="2.26311" aria-hidden="true"><circle cx="13.633" cy="13.633" r="12.5"/><path d="${MARK}"/></svg>`;

export async function globe(stages) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), gl = document.createElement('canvas'), g = { x: 0, y: 0, r: 1 };
  gl.className = 'globe'; gl.tabIndex = 0; gl.setAttribute('role', 'img');
  gl.setAttribute('aria-label', 'The Global Challenges Project globe in 3D. Drag it, or use the arrow keys, to turn it.');
  let stage = stages[0]; stage.el.prepend(gl);
  const place = () => Object.assign(g, stage.place(stage.el.clientWidth, stage.el.clientHeight));
  try {
  const T = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js');
  const TUBE = 2.26311 / 2 / 12.5, N = 1600, mark = document.createElementNS('http://www.w3.org/2000/svg', 'path'), len = (mark.setAttribute('d', MARK), mark.getTotalLength());
  const flat = Array.from({ length: N }, (_, i) => { const p = mark.getPointAtLength(len * i / N); return [(p.x - 13.633) / 12.5, (13.633 - p.y) / 12.5]; });
  const rad = flat.map(p => Math.hypot(...p));
  // The stroke touches the outline four times. There it passes over to the far side, as a real meridian does.
  const touch = [];
  for (let i = 0; i < N; i++) { let top = rad[i] > .93; for (let j = -90; j <= 90 && top; j++) { const o = rad[(i + j + N) % N]; if (o > rad[i] || (o === rad[i] && j < 0)) top = false; } if (top) touch.push(i); }
  const curve = side => {
    const z = new Float64Array(N), out = [];
    touch.forEach((a, k) => {
      const b = touch[(k + 1) % touch.length] + (k === touch.length - 1 ? N : 0);
      for (let i = a; i < b; i++) {
        const f = (i - a) / (b - a), fit = (1 - f) / rad[a] + f / rad[b % N], r = Math.min(1, rad[i % N] * fit);
        z[i % N] = Math.sqrt(1 - r * r) * (k % 2 ? -1 : 1) * side;
      }
    });
    for (let i = 0; i < N; i += 8) {
      let zz = 0; for (let j = -14; j <= 14; j++) zz += z[(i + j + N) % N] / 29;
      out.push(new T.Vector3(flat[i][0], flat[i][1], zz));
    }
    return new T.CatmullRomCurve3(out, true, 'centripetal');
  };

  const renderer = new T.WebGLRenderer({ canvas: gl, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene(), globe = new T.Group(), DIST = 11;
  const camera = new T.PerspectiveCamera(20, 1, 1, 40); camera.position.z = DIST; scene.add(globe);
  const u = { bg: { value: new T.Vector3(...rgb('#121816')) } };
  const vert = `varying vec3 n,p,o;void main(){vec4 m=modelViewMatrix*vec4(position,1.);p=m.xyz;n=normalMatrix*normal;o=mat3(modelViewMatrix)*position;gl_Position=projectionMatrix*m;}`;
  const noise = `float dither(){return (fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;}`;

  const band = new T.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: `
    uniform vec3 bg;varying vec3 n,p,o;${noise}
    void main(){
      vec3 N=normalize(n),R=normalize(o),V=normalize(-p);
      N=normalize(mix(N,R,.8*smoothstep(.0,.8,dot(N,R))));           // flattens the crown so crossings read as one piece
      vec3 G=vec3(.031,.616,.361),deep=vec3(.008,.235,.150),lit=vec3(.16,.80,.52);
      vec3 L=normalize(vec3(-.42,.80,.62));
      float d=dot(N,L);
      vec3 day=mix(deep,G,smoothstep(-.4,.42,d));
      day=mix(day,lit,.3*pow(max(dot(N,normalize(L+V)),0.),9.));
      day=mix(day,bg,.74*smoothstep(.12,-.75,o.z));                     // the far side sinks into the ground colour
      gl_FragColor=vec4(day+dither(),1.);
    }` });
  // Cast the strokes as one piece: near a joint each vertex moves out, and turns, to a smooth blend of the strokes around it.
  const curves = [curve(1), curve(-1)], S = 640, K = .014, lines = curves.map(c => c.getPoints(S).slice(0, S)), D = new Float64Array(S);
  const around = (q, line) => {                // vectors from every separate pass of the stroke that runs close to q
    const out = [];
    for (let i = 0; i < S; i++) { const a = line[i], x = q.x - a.x, y = q.y - a.y, z = q.z - a.z; D[i] = x * x + y * y + z * z; }
    for (let i = 0; i < S; i++) {
      const l = (i + S - 1) % S, r = (i + 1) % S; if (D[i] > .06 || D[l] <= D[i] || D[r] < D[i]) continue;
      const a = line[l], e = line[r].clone().sub(a), w = q.clone().sub(a); out.push(w.addScaledVector(e, -w.dot(e) / e.lengthSq()));
    }
    return out;
  };
  const cast = geo => {
    const P = geo.attributes.position, M = geo.attributes.normal, q = new T.Vector3(), sum = new T.Vector3();
    for (let i = 0; i < P.count; i++) {
      q.fromBufferAttribute(P, i);
      for (let pass = 0; pass < 5; pass++) {     // walk to the blended surface; in a narrow fork one step falls short
        let W = 0; sum.set(0, 0, 0); const h = Math.hypot(q.x, q.y) || 1;
        for (const a of [new T.Vector3(q.x - q.x / h, q.y - q.y / h, q.z), ...around(q, lines[0]), ...around(q, lines[1])]) {
          const d = a.length(), w = Math.exp((TUBE - d) / K); W += w; sum.addScaledVector(a, w / Math.max(d, 1e-4));
        }
        const slope = Math.max(.25, sum.length() / W), gap = K * Math.log(W); sum.normalize();
        if (Math.abs(gap) < .0006 || pass === 4) break;
        q.addScaledVector(sum, Math.max(-.03, Math.min(.03, gap / slope)));
      }
      if (q.length() > 1 + TUBE) q.setLength(1 + TUBE);  // the outline stays the logo's true circle
      P.setXYZ(i, q.x, q.y, q.z); M.setXYZ(i, sum.x, sum.y, sum.z);
    }
    return geo;
  };
  globe.add(new T.Mesh(cast(new T.TorusGeometry(1, TUBE, 28, 260)), band));
  for (const c of curves) globe.add(new T.Mesh(cast(new T.TubeGeometry(c, 640, TUBE, 28, true)), band));


  const size = new T.Vector2();
  const paint = () => {
    const W = stage.el.clientWidth, h = stage.el.clientHeight; if (!W || !h) return;
    if (renderer.getSize(size).x !== W || size.y !== h) renderer.setSize(W, h, false);
    // Lens shift, not a tilt: the globe can sit off-centre and still face the viewer square on.
    const unit = camera.near / (g.r * DIST);
    camera.projectionMatrix.makePerspective(-g.x * unit, (W - g.x) * unit, g.y * unit, (g.y - h) * unit, camera.near, camera.far);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    renderer.render(scene, camera);
  };
  /* drag, spin on, then settle back to the logo */
  const spin = new T.Quaternion(), home = new T.Quaternion(), step = new T.Quaternion(), sway = new T.Quaternion(), eul = new T.Euler();
  const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0);
  let held = null, vx = 0, vy = 0, last = -1e9, t0 = performance.now(), prev = t0, amt = 1;
  if (!calm.matches) spin.setFromAxisAngle(Y, -2.4);   // arrives turning, and settles on the logo
  const turn = (dx, dy) => { spin.premultiply(step.setFromAxisAngle(Y, dx)).premultiply(step.setFromAxisAngle(X, dy)).normalize(); };
  const on = e => { const b = gl.getBoundingClientRect(); return Math.hypot(e.clientX - b.left - g.x, e.clientY - b.top - g.y) < g.r * 1.09; };
  gl.onpointerdown = e => { if (!on(e)) return; held = [e.clientX, e.clientY]; vx = vy = 0; gl.setPointerCapture(e.pointerId); gl.classList.add('held'); };
  gl.onpointermove = e => {
    gl.classList.toggle('over', on(e)); if (!held) return;
    const dx = (e.clientX - held[0]) / g.r, dy = (e.clientY - held[1]) / g.r; held = [e.clientX, e.clientY];
    turn(dx, dy); vx = vx * .5 + dx * .5; vy = vy * .5 + dy * .5; last = performance.now();
  };
  gl.onpointerup = gl.onpointercancel = () => { if (!held) return; held = null; gl.classList.remove('held'); if (performance.now() - last > 80 || calm.matches) vx = vy = 0; last = performance.now(); };
  gl.onkeydown = e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (k) { e.preventDefault(); turn(...k); last = performance.now(); } };
  let shown = true;
  const fit = () => { place(); u.bg.value.set(...rgb(stage.ground)); paint(); };
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - prev) / 1000); prev = now; if (!shown) return;
    const f = dt * 60, resting = !held && now - last > 3500;
    if (!held && (vx || vy)) { turn(vx * f, vy * f); const k = Math.pow(.955, f); vx *= k; vy *= k; if (Math.abs(vx) + Math.abs(vy) < 1e-5) vx = vy = 0; }
    if (resting) spin.slerp(home, 1 - Math.pow(.975, f));
    amt += ((resting && !calm.matches ? 1 : 0) - amt) * .03 * f;
    const s = (now - t0) / 1000;
    sway.setFromEuler(eul.set(Math.sin(s * .37) * .05 * amt, Math.sin(s * .5) * .15 * amt, 0));
    globe.quaternion.copy(sway).multiply(spin); paint();
  }
  const seen = new Set(), io = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target));
    const next = seen.has(stage.el) ? stage : stages.find(s => seen.has(s.el)); shown = !!next;
    if (next && next !== stage) { stage = next; stage.el.prepend(gl); if (!calm.matches) { spin.setFromAxisAngle(Y, -2.4); last = -1e9; } fit(); }
  }, { rootMargin: '120px' });
  const ro = new ResizeObserver(fit); stages.forEach(s => { io.observe(s.el); ro.observe(s.el); });
  document.fonts?.ready.then(fit); fit(); requestAnimationFrame(frame);
  } catch (err) {
    console.warn(err); gl.remove();
    for (const s of stages) { const d = document.createElement('div'); d.className = 'globe flat'; d.innerHTML = flatMark; s.el.prepend(d); const svg = d.firstChild;
      new ResizeObserver(() => { const p = s.place(s.el.clientWidth, s.el.clientHeight), q = p.r * 1.0905; svg.style.cssText = `position:absolute;left:${p.x - q}px;top:${p.y - q}px;width:${q * 2}px`; }).observe(s.el); }
  }
}
