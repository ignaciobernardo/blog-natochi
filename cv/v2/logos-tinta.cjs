// cv/v2/logos/* -> cv/tinta/*.png: each logo as a mask (alpha = ink). A tile keeps its
// shape and its mark is cut out; a logo with no tile is printed whole.
//   node cv/v2/logos-tinta.cjs
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, 'logos'), dst = path.join(__dirname, '../tinta');
const home = path.join(__dirname, '../../tree/posts/img');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage();
  for (const f of fs.readdirSync(src)) {
    const name = f.replace(/\.\w+$/, ''), out = path.join(dst, name + '.png');
    const own = path.join(home, `logo-${name}.png`);          // the home already has these four in ink
    if (fs.existsSync(own)) { fs.copyFileSync(own, out); continue; }
    const mime = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg' }[f.split('.').pop()];
    const url = `data:${mime};base64,` + fs.readFileSync(path.join(src, f)).toString('base64');
    const r = await p.evaluate(async (url) => {
      const i = new Image(); i.src = url; await i.decode();
      const N = 128, c = Object.assign(document.createElement('canvas'), { width: N, height: N }), x = c.getContext('2d');
      const w = i.naturalWidth || N, h = i.naturalHeight || N, k = N / Math.max(w, h);
      x.drawImage(i, (N - w * k) / 2, (N - h * k) / 2, w * k, h * k);
      const d = x.getImageData(0, 0, N, N), q = d.data, at = (X, Y) => [...q.slice((Y * N + X) * 4, (Y * N + X) * 4 + 4)];
      const e = [at(6, 64), at(121, 64), at(64, 6), at(64, 121)], tile = e.filter((v) => v[3] > 200).length >= 3;
      if (tile) {
        const m = [0, 1, 2].map((j) => e.map((v) => v[j]).sort((a, b) => a - b)[1]);
        const D = (o) => Math.hypot(q[o] - m[0], q[o + 1] - m[1], q[o + 2] - m[2]);
        let mx = 1; for (let o = 0; o < q.length; o += 4) if (q[o + 3] > 200) mx = Math.max(mx, D(o));
        for (let o = 0; o < q.length; o += 4) q[o + 3] *= 1 - Math.min(1, D(o) / mx * 1.4);
        x.putImageData(d, 0, 0);
        x.globalCompositeOperation = 'destination-in'; x.beginPath(); x.roundRect(0, 0, N, N, 24); x.fill();
      }
      return { t: tile, u: c.toDataURL() };
    }, url);
    fs.writeFileSync(out, Buffer.from(r.u.split(',')[1], 'base64')); console.log(name, r.t ? 'tile' : 'whole');
  }
  await b.close();
})();
