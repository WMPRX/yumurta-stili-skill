// yuz.js — the 2D face drawn onto the 3D head (Canvas 2D, 512 x 512). The reference never models a face:
// eyes, brows, mouth, blush, sweat and stress lines are flat drawings on a smooth, noseless head.
//
// Canvas space: the face is projected straight onto the head along its forward axis, so (256, 256) is the centre of the
// head seen from the front and 256 px = one head radius. Eyes sit a little BELOW the middle, wide apart; the mouth is small.
//
// state = { eyes, mouth, brows, lid, gx, gy, open (0..1 lip flap), blush, sweat, stress, sparkle, anger, tears, glow, squash }
//   eyes:  'dot' (tall dark oval + white glint)  'wide' (white disc, black rim, tiny pupil: panic)  'happy' (^ ^)
//          'closed' (- -)  'squint' (> <)  'half' (smug: a flat lid over a dark oval)  'star' (dark oval with a white 4-point star)
//          'glow' (flat glowing coloured slits, e.g. evil red)  'spiral' (dizzy)
//   mouth: 'none' 'line' 'smile' 'frown' 'wavy' (~~~) 'o' (small open) 'open' (D, dark red inside, pink tongue)
//          'grin' (wide open, a white band of top teeth) 'teeth' (gritted) 'cat' (ω)
//   brows: null | 'up' (worried) | 'angry' (V) | 'flat' | 'raised'
//   squash: a one-frame breakdown when the eyes open (the reference squashes an eye flat, then springs it tall)
import { star4 } from './boya.js';

const INK = '#170b19', MOUTH_IN = '#5a0f22', TONGUE = '#e0607a', BLUSH = 'rgba(236,120,170,', SWEAT = '#7fc8ff';

export function drawFace(g, s = {}, look = {}) {
  const S = 512; g.clearRect(0, 0, S, S);
  const ex = look.eyeX ?? 92, ey = look.eyeY ?? 290, eh = look.eyeH ?? 58, mouthY = look.mouthY ?? 380;
  const gx = (s.gx || 0) * 10, gy = (s.gy || 0) * 8, sq = s.squash || 0;
  g.lineCap = 'round'; g.lineJoin = 'round';
  // blush: soft pink ovals with three short hatch strokes
  if (s.blush) {
    for (const k of [-1, 1]) {
      const x = 256 + k * (ex + 34), y = ey + 58;
      const gr = g.createRadialGradient(x, y, 0, x, y, 46); gr.addColorStop(0, BLUSH + (.55 * s.blush) + ')'); gr.addColorStop(1, BLUSH + '0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 52, 30, 0, 0, 7); g.fill();
      g.strokeStyle = `rgba(200,60,110,${.7 * s.blush})`; g.lineWidth = 4;
      for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * 14 - 6, y + 8); g.lineTo(x + i * 14 + 6, y - 8); g.stroke(); }
    }
  }
  for (const k of [-1, 1]) eye(g, s, 256 + k * ex + gx, ey + gy, eh, k, sq, look);
  brows(g, s, ex, ey, eh);
  if (s.stress) for (const k of [-1, 1]) {            // stress lines under the eyes
    g.strokeStyle = INK; g.lineWidth = 3.5;
    for (let i = 0; i < 3; i++) { const x = 256 + k * ex, y = ey + eh * .75 + i * 10; g.beginPath(); g.moveTo(x - 22, y); g.quadraticCurveTo(x, y + 5 * (i % 2 ? -1 : 1), x + 22, y); g.stroke(); }
  }
  mouth(g, s, mouthY);
  if (look.glasses) {                                 // round spectacles drawn on the face (no 3D nose to hold them)
    g.strokeStyle = INK; g.lineWidth = 7;
    for (const k of [-1, 1]) { g.beginPath(); g.arc(256 + k * ex, ey, eh * .95, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(256 - ex + eh * .95, ey - 6); g.quadraticCurveTo(256, ey - 20, 256 + ex - eh * .95, ey - 6); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 5;
    for (const k of [-1, 1]) { g.beginPath(); g.arc(256 + k * ex, ey, eh * .7, 3.6, 4.4); g.stroke(); }
  }
  if (s.sweat) for (let i = 0; i < Math.ceil(s.sweat); i++) {   // sweat drops at the temple
    const x = 256 - ex - 40 + i * 26, y = ey - 70 + i * 34; g.fillStyle = SWEAT; g.strokeStyle = INK; g.lineWidth = 4;
    g.beginPath(); g.moveTo(x, y - 26); g.quadraticCurveTo(x + 17, y + 2, x, y + 12); g.quadraticCurveTo(x - 17, y + 2, x, y - 26); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 4, y + 1, 3, 6, 0, 0, 7); g.fill();
  }
  if (s.tears) for (const k of [-1, 1]) { g.fillStyle = 'rgba(140,210,255,.9)'; g.beginPath(); g.ellipse(256 + k * ex, ey + eh * .9, 10, 22, 0, 0, 7); g.fill(); }
  if (s.anger) {                                      // the cross-shaped vein, top corner
    const x = 256 + ex + 52, y = ey - 120; g.strokeStyle = '#d0203a'; g.lineWidth = 8;
    for (const a of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) { g.beginPath(); g.arc(x + Math.cos(a + .785) * 18, y + Math.sin(a + .785) * 18, 12, a + 1.2, a + 3.6); g.stroke(); }
  }
}

function eye(g, s, x, y, h, side, sq, look) {
  const w = h * .62 * (1 + sq * .9), hh = h * (1 - sq * .55), type = s.eyes || 'dot';
  const lid = Math.max(0, Math.min(1, s.lid || 0));
  g.strokeStyle = INK; g.fillStyle = INK;
  if (type === 'closed' || lid > .92) { g.lineWidth = 8; g.beginPath(); g.moveTo(x - w * .9, y + 2); g.quadraticCurveTo(x, y + 12, x + w * .9, y + 2); g.stroke(); return; }
  if (type === 'happy') { g.lineWidth = 9; g.beginPath(); g.moveTo(x - w, y + 12); g.quadraticCurveTo(x, y - 30, x + w, y + 12); g.stroke(); return; }
  if (type === 'squint') { g.lineWidth = 9; const d = side; g.beginPath(); g.moveTo(x - w * d, y - 18); g.lineTo(x + w * .9 * d, y); g.lineTo(x - w * d, y + 18); g.stroke(); return; }
  if (type === 'glow') {                              // flat glowing slit (evil red, magic), drawn as an arc; the colour may be HDR-bright on the shell
    g.strokeStyle = look.glowColor || '#ff2a3a'; g.lineWidth = 12; g.beginPath(); g.moveTo(x - w, y + 8 * side * 0); g.quadraticCurveTo(x, y + 22, x + w, y); g.stroke(); return;
  }
  if (type === 'spiral') { g.lineWidth = 5; g.beginPath(); for (let a = 0; a < 15; a += .25) g.lineTo(x + Math.cos(a * side) * a * 2.4, y + Math.sin(a * side) * a * 2.4); g.stroke(); return; }
  if (type === 'wide') {
    const r = h * .6;
    g.fillStyle = '#fbf8ff'; g.beginPath(); g.ellipse(x, y, r * (1 + sq * .5), r * (1 - sq * .4), 0, 0, 7); g.fill();
    g.lineWidth = 7; g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(x + (s.gx || 0) * r * .3, y + (s.gy || 0) * r * .3, r * .2, 0, 7); g.fill();
    return;
  }
  // dark oval eyes: 'dot', 'half', 'star'
  g.save();
  g.beginPath(); g.ellipse(x, y, w, hh, 0, 0, 7); g.clip();
  g.fillStyle = INK; g.fillRect(x - w, y - hh, 2 * w, 2 * hh);
  g.fillStyle = look.iris || '#3a2a6a'; g.beginPath(); g.ellipse(x, y + hh * .45, w * .8, hh * .45, 0, 0, 7); g.fill();   // a coloured lower half
  if (type === 'star') { star4(g, x + w * .12, y - hh * .12, h * .55, '#ffffff'); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - w * .45, y + hh * .45, 5, 0, 7); g.fill(); }
  else { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + w * .28 * -side * -1, y - hh * .38, w * .32, hh * .24, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x - w * .3, y + hh * .4, 4, 0, 7); g.fill(); }
  // a lid comes down from the top (blink, smug)
  const L = type === 'half' ? Math.max(lid, .5) : lid;
  if (L > 0) { g.fillStyle = look.skin || '#f1ebf8'; g.fillRect(x - w - 2, y - hh - 2, 2 * w + 4, (2 * hh + 4) * L); }
  g.restore();
  if (L > 0) { g.strokeStyle = INK; g.lineWidth = 8; const ly = y - hh + 2 * hh * L; g.beginPath(); g.moveTo(x - w * 1.15, ly + (type === 'half' ? 4 : 0)); g.lineTo(x + w * 1.15, ly); g.stroke(); }
  else { g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.ellipse(x, y - hh * .25, w * 1.12, hh * .92, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }   // the upper lash line
}

function brows(g, s, ex, ey, eh) {
  if (!s.brows) return;
  g.strokeStyle = INK; g.lineWidth = 7;
  for (const k of [-1, 1]) {
    const x = 256 + k * ex, y = ey - eh * 1.25;
    g.beginPath();
    if (s.brows === 'angry') { g.moveTo(x - k * 34, y - 16); g.lineTo(x + k * 30, y + 14); }
    else if (s.brows === 'up') { g.moveTo(x - k * 30, y + 6); g.quadraticCurveTo(x, y - 12, x + k * 32, y - 16); }
    else if (s.brows === 'raised') { g.moveTo(x - 30, y - 6); g.quadraticCurveTo(x, y - 26, x + 30, y - 6); }
    else { g.moveTo(x - 30, y); g.lineTo(x + 30, y); }
    g.stroke();
  }
}

function mouth(g, s, y) {
  const type = s.mouth || 'line', o = s.open ?? 0, x = 256;
  g.strokeStyle = INK; g.lineWidth = 6;
  const filled = (path) => { g.fillStyle = MOUTH_IN; path(); g.fill(); g.save(); path(); g.clip();
    g.fillStyle = TONGUE; g.beginPath(); g.ellipse(x, y + 30 + 14 * o, 26, 16, 0, 0, 7); g.fill(); g.restore(); path(); g.lineWidth = 6; g.stroke(); };
  switch (type) {
    case 'none': return;
    case 'line': g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 14, y); g.stroke(); return;
    case 'smile': g.beginPath(); g.moveTo(x - 20, y - 4); g.quadraticCurveTo(x, y + 14, x + 20, y - 4); g.stroke(); return;
    case 'frown': g.beginPath(); g.moveTo(x - 20, y + 8); g.quadraticCurveTo(x, y - 10, x + 20, y + 8); g.stroke(); return;
    case 'wavy': g.beginPath(); for (let i = 0; i <= 12; i++) g.lineTo(x - 30 + i * 5, y + Math.sin(i * 1.6) * 5); g.stroke(); return;
    case 'cat': g.beginPath(); g.moveTo(x - 24, y - 4); g.quadraticCurveTo(x - 12, y + 12, x, y - 2); g.quadraticCurveTo(x + 12, y + 12, x + 24, y - 4); g.stroke(); return;
    case 'o': { const r = 10 + 8 * o; filled(() => { g.beginPath(); g.ellipse(x, y + 4, r * .85, r, 0, 0, 7); }); return; }
    case 'open': { const h = 22 + 22 * o; filled(() => { g.beginPath(); g.moveTo(x - 30, y - 6); g.quadraticCurveTo(x, y + 2, x + 30, y - 6); g.quadraticCurveTo(x + 24, y + h, x, y + h); g.quadraticCurveTo(x - 24, y + h, x - 30, y - 6); g.closePath(); }); return; }
    case 'grin': { const h = 28 + 26 * o, P = () => { g.beginPath(); g.moveTo(x - 46, y - 10); g.quadraticCurveTo(x, y + 4, x + 46, y - 10); g.quadraticCurveTo(x + 34, y + h, x, y + h); g.quadraticCurveTo(x - 34, y + h, x - 46, y - 10); g.closePath(); };
      filled(P); g.save(); P(); g.clip(); g.fillStyle = '#fbf8ff'; g.fillRect(x - 50, y - 14, 100, 16); g.restore(); P(); g.lineWidth = 6; g.stroke(); return; }
    case 'teeth': { g.fillStyle = '#fbf8ff'; g.beginPath(); g.roundRect(x - 30, y - 10, 60, 22, 8); g.fill(); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.moveTo(x - 30, y + 1); g.lineTo(x + 30, y + 1); for (let i = -2; i <= 2; i++) { g.moveTo(x + i * 11, y - 10); g.lineTo(x + i * 11, y + 12); } g.stroke(); return; }
  }
}

// the parts of a face that glow (evil red eyes): drawn alone on a second canvas, shown additive and HDR-bright
export function drawGlow(g, s = {}, look = {}) {
  g.clearRect(0, 0, 512, 512);
  if (s.eyes !== 'glow') return false;
  const ex = look.eyeX ?? 92, ey = look.eyeY ?? 290, eh = look.eyeH ?? 58;
  for (const k of [-1, 1]) { const x = 256 + k * ex + (s.gx || 0) * 10, w = eh * .62;
    g.strokeStyle = '#ffffff'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - w, ey); g.quadraticCurveTo(x, ey + 22, x + w, ey); g.stroke(); }
  return true;
}

// blink: every 1.2-3.2 s, five frames (half, shut, shut, half, open) -> lid 0..1; and around every expression change
export function blinkAt(t, seed = 1, swaps = [], fps = 30) {
  const f = Math.round(t * fps), seq = [.55, 1, 1, .5];
  for (const sw of swaps) { const k = f - Math.round(sw * fps) + 2; if (k >= 0 && k < 4) return seq[k]; }
  let x = 0, i = 0; const h = n => { const v = Math.sin(n * 91.7 + seed * 12.9) * 43758.5453; return v - Math.floor(v); };
  while (x <= f + 4 && i < 400) { const st = Math.round(x); const k = f - st; if (k >= 0 && k < 4) return seq[k]; x += (1.2 + h(i) * 2) * fps; i++; }
  return 0;
}
// lip flap from a voice envelope (0..1 per frame), quantised into three openings like hand-timed mouth charts
export function flap(env, t, fps = 30) { const v = env?.[Math.round(t * fps)] ?? 0; return v < .12 ? 0 : v < .4 ? .35 : v < .7 ? .7 : 1; }
