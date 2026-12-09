// boya.js — hand-painted textures in Canvas 2D (no image files). The reference paints every surface:
// a flat base colour, soft brush blotches of a lighter and a darker tone, and a few THIN drawn lines
// (plank seams, fabric folds, stitches, hatching) in a dark tint of the surface, never pure black.
// Big shapes stay readable: a texture adds life, it never turns into noise.
import * as THREE from 'three';

export function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
export function tex(c, rep = [1, 1], srgb = true) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t;
}
// k < 1 darker, k > 1 lighter; hue shift dh (degrees) lets a shade go cooler (the reference's shadows lean violet)
export function shade(hex, k, dh = 0) {
  const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl);
  c.setHSL((hsl.h + dh / 360 + 1) % 1, hsl.s, Math.min(1, hsl.l * k)); return '#' + c.getHexString();
}
// HDR colour for anything that glows (only values above 1 bloom)
export const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

// soft brush blotches
export function dabs(g, w, h, base, { n = 300, r = 30, amt = .14, alpha = .3, seed = 1, dh = 0 } = {}) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const k = 1 + (R() - .5) * 2 * amt;
    g.fillStyle = shade(base, k, k < 1 ? dh : 0); g.globalAlpha = alpha * (.5 + R() * .7);
    g.beginPath(); g.ellipse(R() * w, R() * h, r * (.5 + R()), r * (.25 + R() * .5), R() * 3.14, 0, 6.29); g.fill();
  }
  g.globalAlpha = 1;
}
// a hand-drawn line: a polyline with a little wobble and a width that swells and thins
export function pen(g, pts, { w = 3, color = '#2a1a2c', alpha = .8, wob = 1.2, seed = 3 } = {}) {
  const R = rng(seed);
  g.strokeStyle = color; g.globalAlpha = alpha; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    g.lineWidth = w * (.6 + .8 * Math.sin(Math.PI * (i + .5) / (pts.length - 1)) * (.8 + R() * .4));
    g.beginPath(); g.moveTo(x0 + (R() - .5) * wob, y0 + (R() - .5) * wob); g.lineTo(x1 + (R() - .5) * wob, y1 + (R() - .5) * wob); g.stroke();
  }
  g.globalAlpha = 1;
}
const wavy = (x0, y0, x1, y1, n, amp, R) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [x0 + (x1 - x0) * u + (R() - .5) * amp, y0 + (y1 - y0) * u + (R() - .5) * amp]; });

// ---------------------------------------------------------------- world
// planks: warm boards, each its own tone, thin dark seams with a lit lip, soft grain, a nail pair at every butt joint
export function planks({ base = '#9a5a35', plank = 80, w = 1024, h = 1024, seed = 2, rep = [1, 1], vertical = false } = {}) {
  const [c, g] = canvas(w, h), R = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const seam = shade(base, .45, -6);
  for (let y = 0; y < h; y += plank) {
    g.fillStyle = shade(base, .88 + R() * .24); g.fillRect(0, y, w, plank);
    for (let k = 0; k < 9; k++) {                       // grain
      const gy = y + 6 + R() * (plank - 12);
      pen(g, wavy(R() * w * .3, gy, R() * w * .3 + w * (.3 + R() * .5), gy + (R() - .5) * 8, 6, 3, R), { w: 1.6, color: shade(base, .7), alpha: .35, seed: seed + k });
    }
    const bx = R() * w;                                  // butt joint
    g.fillStyle = seam; g.fillRect(bx, y, 3, plank);
    g.fillStyle = shade(base, .5); g.beginPath(); g.arc(bx - 10, y + plank * .3, 3, 0, 7); g.arc(bx - 10, y + plank * .7, 3, 0, 7); g.fill();
    g.fillStyle = shade(base, 1.22); g.globalAlpha = .45; g.fillRect(0, y + 3, w, 2); g.globalAlpha = 1;
    g.fillStyle = seam; g.fillRect(0, y, w, 3);
  }
  dabs(g, w, h, base, { n: 260, r: 50, amt: .1, alpha: .18, seed });
  const t = tex(c, rep); if (vertical) t.rotation = Math.PI / 2; return t;
}
// plaster: warm wall with broad soft blotches and a few hairline cracks
export function plaster({ base = '#9b5a3e', w = 1024, h = 1024, seed = 5, rep = [1, 1], cracks = 6 } = {}) {
  const [c, g] = canvas(w, h), R = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  dabs(g, w, h, base, { n: 420, r: 90, amt: .12, alpha: .22, seed, dh: -8 });
  dabs(g, w, h, base, { n: 500, r: 18, amt: .08, alpha: .2, seed: seed + 1 });
  for (let i = 0; i < cracks; i++) { let x = R() * w, y = R() * h; const pts = [[x, y]];
    for (let k = 0; k < 5; k++) { x += (R() - .5) * 60; y += 20 + R() * 30; pts.push([x, y]); }
    pen(g, pts, { w: 2, color: shade(base, .55, -10), alpha: .6, seed: seed + i }); }
  return tex(c, rep);
}
// stone blocks: dark violet-grey, flat blocks of slightly different tones, thin joints, a lit top lip
export function stones({ base = '#3c3550', bw = 170, bh = 96, w = 1024, h = 1024, seed = 7, rep = [1, 1] } = {}) {
  const [c, g] = canvas(w, h), R = rng(seed);
  g.fillStyle = shade(base, .55); g.fillRect(0, 0, w, h);
  for (let y = 0, row = 0; y < h; y += bh, row++) for (let x = (row % 2) * bw / 2 - bw; x < w; x += bw) {
    const k = .88 + R() * .25; g.fillStyle = shade(base, k);
    const r = 10; g.beginPath(); g.roundRect(x + 4, y + 4, bw - 8, bh - 8, r); g.fill();
    g.fillStyle = shade(base, k * 1.25); g.globalAlpha = .5; g.fillRect(x + 10, y + 6, bw - 20, 4); g.globalAlpha = 1;
  }
  dabs(g, w, h, base, { n: 300, r: 30, amt: .12, alpha: .15, seed });
  return tex(c, rep);
}
// fabric: base colour, brush blotches, drawn folds running down, a little hatching; options for a pattern and a trim
//   pattern: null | 'stars' | 'dots' | 'stripes' | 'checks' | 'swirls' ; patches: number of sewn patches ; trim: hex (a band at v = 0..trimH)
export function fabric({ base = '#5a3fa0', w = 1024, h = 1024, seed = 11, rep = [1, 1], folds = 14, pattern = null, accent = '#f2c25c',
  patches = 0, patchColor = '#d07a3a', trim = null, trimH = .06, hatch = .5 } = {}) {
  const [c, g] = canvas(w, h), R = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  dabs(g, w, h, base, { n: 260, r: 60, amt: .14, alpha: .25, seed, dh: -10 });
  if (pattern === 'stripes') for (let x = 0; x < w; x += 64) { g.fillStyle = shade(base, .8); g.fillRect(x, 0, 22, h); }
  if (pattern === 'checks') for (let y = 0; y < h; y += 96) for (let x = 0; x < w; x += 96) if (((x + y) / 96) % 2 === 0) { g.fillStyle = shade(base, .82); g.globalAlpha = .7; g.fillRect(x, y, 96, 96); g.globalAlpha = 1; }
  for (let i = 0; i < folds; i++) {                       // folds: long thin strokes, mostly downwards
    const x = R() * w, y0 = R() * h * .4, len = h * (.25 + R() * .5);
    pen(g, wavy(x, y0, x + (R() - .5) * 60, y0 + len, 7, 5, R), { w: 3 + R() * 2, color: shade(base, .5, -12), alpha: .55, seed: seed + i });
  }
  if (hatch) for (let i = 0; i < 40 * hatch; i++) {        // short hatch strokes in groups
    const x = R() * w, y = R() * h, n = 3 + (R() * 3 | 0);
    for (let k = 0; k < n; k++) pen(g, [[x + k * 9, y], [x + k * 9 + 14, y - 22]], { w: 2.2, color: shade(base, .55, -12), alpha: .45, seed: i * 7 + k });
  }
  if (pattern === 'stars') for (let i = 0; i < 26; i++) { const x = R() * w, y = R() * h, s = 10 + R() * 14; star4(g, x, y, s, accent); }
  if (pattern === 'dots') for (let i = 0; i < 60; i++) { g.fillStyle = accent; g.beginPath(); g.arc(R() * w, R() * h, 7 + R() * 5, 0, 7); g.fill(); }
  if (pattern === 'swirls') for (let i = 0; i < 14; i++) { const x = R() * w, y = R() * h; g.strokeStyle = accent; g.lineWidth = 5; g.beginPath();
    for (let a = 0; a < 12; a += .3) g.lineTo(x + Math.cos(a) * a * 3.2, y + Math.sin(a) * a * 3.2); g.stroke(); }
  for (let i = 0; i < patches; i++) {                     // sewn patches with stitches
    const x = 80 + R() * (w - 240), y = 80 + R() * (h - 240), pw = 90 + R() * 70, ph = 80 + R() * 60;
    g.fillStyle = patchColor; g.save(); g.translate(x, y); g.rotate((R() - .5) * .4); g.fillRect(0, 0, pw, ph);
    g.strokeStyle = shade(patchColor, .4); g.lineWidth = 4; g.strokeRect(0, 0, pw, ph);
    g.lineWidth = 3; for (let s = 10; s < pw; s += 18) { g.beginPath(); g.moveTo(s, -8); g.lineTo(s + 4, 8); g.stroke(); }
    g.restore();
  }
  if (trim) { g.fillStyle = trim; g.fillRect(0, h * (1 - trimH), w, h * trimH); g.fillStyle = shade(trim, .55); g.fillRect(0, h * (1 - trimH) - 4, w, 4); }
  return tex(c, rep);
}
export function star4(g, x, y, s, color = '#f2c25c') {
  g.fillStyle = color; g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? s * .28 : s; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  g.closePath(); g.fill();
}
// a plain painted surface (props, furniture): blotches and a few edge strokes
export function painted({ base = '#7a4a2a', w = 256, h = 256, seed = 13, rep = [1, 1], lines = 3 } = {}) {
  const [c, g] = canvas(w, h), R = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  dabs(g, w, h, base, { n: 80, r: 26, amt: .14, alpha: .3, seed, dh: -8 });
  for (let i = 0; i < lines; i++) { const y = R() * h; pen(g, wavy(0, y, w, y + (R() - .5) * 20, 5, 3, R), { w: 2, color: shade(base, .6), alpha: .4, seed: seed + i }); }
  return tex(c, rep);
}
// a paper poster: a light sheet with a drawn motif. motif: 'moon' | 'leaf' | 'flask' | 'eye' | 'sun'
export function poster({ paper = '#e8dcc0', ink = '#3a2a3a', motif = 'moon', w = 256, h = 340, seed = 17, accent = '#6a5aa8' } = {}) {
  const [c, g] = canvas(w, h), R = rng(seed);
  g.fillStyle = paper; g.fillRect(0, 0, w, h); dabs(g, w, h, paper, { n: 40, r: 30, amt: .08, alpha: .3, seed });
  g.strokeStyle = ink; g.fillStyle = accent; g.lineWidth = 6; g.lineCap = 'round';
  const cx = w / 2, cy = h / 2;
  if (motif === 'moon') { g.beginPath(); g.arc(cx, cy, 70, 0, 7); g.fill(); g.fillStyle = paper; g.beginPath(); g.arc(cx + 34, cy - 18, 62, 0, 7); g.fill(); }
  if (motif === 'sun') { g.beginPath(); g.arc(cx, cy, 44, 0, 7); g.fill(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58); g.lineTo(cx + Math.cos(a) * 86, cy + Math.sin(a) * 86); g.stroke(); } }
  if (motif === 'leaf') { for (let k = 0; k < 2; k++) { const x = cx + (k - .5) * 90; g.beginPath(); g.moveTo(x, cy + 110); g.lineTo(x, cy - 110); g.stroke();
    for (let i = 0; i < 5; i++) { const y = cy - 80 + i * 40; g.beginPath(); g.ellipse(x - 22, y, 24, 10, -.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 22, y, 24, 10, .5, 0, 7); g.fill(); } } }
  if (motif === 'flask') { g.beginPath(); g.moveTo(cx - 18, cy - 90); g.lineTo(cx - 18, cy - 20); g.lineTo(cx - 70, cy + 80); g.lineTo(cx + 70, cy + 80); g.lineTo(cx + 18, cy - 20); g.lineTo(cx + 18, cy - 90); g.closePath(); g.fill(); g.stroke(); }
  if (motif === 'eye') { g.beginPath(); g.ellipse(cx, cy, 90, 46, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, cy, 28, 0, 7); g.fill(); }
  g.strokeStyle = shade(paper, .6); g.lineWidth = 4; g.strokeRect(12, 12, w - 24, h - 24);
  return tex(c);
}
// night sky through a window: deep blue gradient with stars and a few soft clouds (unlit; colours given as DISPLAY values)
export function nightSky({ top = '#0d1b4a', bottom = '#2b4fa8', w = 1024, h = 512, seed = 19, stars = 160 } = {}) {
  const [c, g] = canvas(w, h), R = rng(seed);
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(160,180,255,.08)'; g.beginPath(); g.ellipse(R() * w, h * (.5 + R() * .5), 160 + R() * 120, 30 + R() * 20, 0, 0, 7); g.fill(); }
  for (let i = 0; i < stars; i++) { const s = R(); g.fillStyle = `rgba(255,250,230,${.4 + s * .6})`; const x = R() * w, y = R() * h * .9;
    if (s > .93) star4(g, x, y, 7, '#fff6da'); else { g.beginPath(); g.arc(x, y, 1 + s * 1.6, 0, 7); g.fill(); } }
  return tex(c);
}
// a dusk panorama (unlit): warm horizon, violet top, drawn silhouettes of far floating islands and towers
export function duskSky({ top = '#3a2a6a', mid = '#c86a8a', bottom = '#f6c27a', w = 2048, h = 1024, seed = 23 } = {}) {
  const [c, g] = canvas(w, h), R = rng(seed);
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(.55, mid); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(255,220,200,.10)'; g.beginPath(); g.ellipse(R() * w, h * (.35 + R() * .4), 240 + R() * 200, 26 + R() * 24, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 7; i++) {                       // far islands: a flat top, a pointed underside, a tower or two
    const x = (i + R() * .6) * w / 7, y = h * (.5 + R() * .14), s = 26 + R() * 34, col = `rgba(150,96,150,${.28 + R() * .16})`;
    g.fillStyle = col; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x + s, y); g.lineTo(x + s * .2, y + s * 1.1); g.lineTo(x - s * .3, y + s * .8); g.closePath(); g.fill();
    for (let k = 0; k < 1 + (R() * 3 | 0); k++) { const tx = x - s * .6 + R() * s * 1.2, th = s * (.6 + R() * .9), tw = s * .16;
      g.fillRect(tx - tw / 2, y - th, tw, th); g.beginPath(); g.moveTo(tx - tw * .8, y - th); g.lineTo(tx, y - th - tw * 2); g.lineTo(tx + tw * .8, y - th); g.fill(); }
  }
  return tex(c);
}
