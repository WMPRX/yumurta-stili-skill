// Kazan — sample story of masal-stili. Wordless, 17.5 s, 16:9, nine shots joined by hard cuts (the reference's rhythm:
// 1.4 1.7 1.8 1.4 1.1 2.1 2.1 3.6 2.3 s). Our own story and cast:
//   Fındık, an apprentice in a floppy copper cap with goggles, secretly brews a potion at night;
//   Usta Bilge, an old wizard with a beard and round spectacles, reads in the corner.
//   The potion turns into a giant foam monster (Köpük); Bilge pops it with a bolt; the room fills with foam;
//   Bilge goes red with rage; at dusk, on the balcony, the two of them look out over the floating islands.
//
// Light (post.js shows the frame with an sRGB encode; textures are painted as display colours):
//   every set has visible sources (candles, the desk lamp, the cauldron, the window, the string lights, the sun)
//   warm sources against a cool blue-violet fill; shadows go violet, never grey or brown.
import * as THREE from 'three';
import { Chibi } from '../../engine/src/chibi.js';
import { planks, plaster, stones, fabric, painted, nightSky, duskSky, hdr, shade, canvas, rng } from '../../engine/src/boya.js';
import * as P from '../../engine/src/props.js';
import { Streaks, twinkles, Bursts, beam, Debris, glow, project, lightning, shockLines } from '../../engine/src/fx.js';
import { Shots } from '../../engine/src/kamera.js';
import { blinkAt } from '../../engine/src/yuz.js';

export const NAME = 'kazan', FPS = 30, DUR = 17.53, SIZE = [1920, 1080], WORDS = false;
// the cast (also read by stories/ifade-sayfasi: node render.mjs ifade-sayfasi --cast=kazan --stills=0)
export const CAST = {
  findik: { name: 'Fındık', hair: { color: '#8a3a2e', style: 'curly' }, iris: '#2f7a62',
    hat: { type: 'cap', color: '#c8692e', band: '#f0dcae', goggles: true, bend: [.22, -.06], patches: 1, patchColor: '#8a4a9a' },
    robe: { color: '#2f7f86', sleeve: '#2f7f86', apron: '#e2b25a', patches: 1, patchColor: '#c0563a', seed: 3 },
    scarf: '#c2453a', boots: '#7a4a2a', belt: '#5a3a24', bottles: ['#ff5aa0', '#5affc8', '#ffd25a'], rimColor: '#ffb36a' },
  bilge: { name: 'Usta Bilge', hair: { color: '#e6e2f2', style: 'bob' }, ears: 'elf', beard: '#f2eef8', glasses: true, iris: '#3a3a7a', eyeH: 52,
    hat: { type: 'witch', color: '#26367a', band: '#d8a640', bend: [-.14, -.1], tall: .52, pattern: 'stars', accent: '#e8c25a' },
    robe: { color: '#203f80', len: 'long', pattern: 'swirls', accent: '#e8c25a', trim: '#d8a640', seed: 7 }, rimColor: '#ffb36a' },
};
// cue sheet for audio/mix.py (the reference is silent; a score is optional)
export const CUES = [
  { t: .0, type: 'bubble', dur: 1.4 }, { t: 2.3, type: 'shimmer', dur: .6 }, { t: 2.37, type: 'whoosh' }, { t: 3.6, type: 'gasp' },
  { t: 4.93, type: 'rise', dur: 1.3 }, { t: 6.9, type: 'pop' }, { t: 7.9, type: 'zap' }, { t: 8.9, type: 'boom' },
  { t: 9.53, type: 'splat' }, { t: 10.0, type: 'twinkle', dur: 1.5 }, { t: 11.67, type: 'hit' }, { t: 11.7, type: 'rumble', dur: 3.4 },
  { t: 15.2, type: 'calm', dur: 2.3 },
];

// ---------------------------------------------------------------- shots (hard cuts)
const T = [0, 1.43, 3.13, 4.93, 6.30, 7.40, 9.53, 11.60, 15.20, 17.53];
const BX = 100;                                       // the balcony set lies far away in x
const cams = new Shots([
  // 1 hook: Fındık stirring, lit green from below, past the cauldron's rim; truck left + slow push
  { t: T[0], pos: [[.62, .74, .78], [.42, .76, .64]], look: [[.12, .84, -.62], [.13, .86, -.62]], fov: [36, 33], roll: [1.5, .5] },
  // 2 wide: the crystal drops in, a pillar of light; Dutch, slow pull
  { t: T[1], pos: [[2.2, 1.45, 2.9], [2.45, 1.55, 3.2]], look: [[-.1, .95, -.5], [-.1, 1.0, -.5]], fov: [40, 43], roll: [-4.5, -5] },
  // 3 Bilge looks up from his book, past a soft candle in front; push + truck right
  { t: T[2], pos: [[-.95, .98, .55], [-1.05, .96, .38]], look: [[-1.85, .98, -1.15], [-1.86, .97, -1.15]], fov: [30, 27] },
  // 4 scale jump: from behind them, the foam rises; pull back + tilt up
  { t: T[3], pos: [[.15, .62, 2.35], [.25, .66, 2.75]], look: [[0, 1.05, -.2], [0, 1.55, -.2]], fov: [52, 56], roll: [2, 3], ease: 'out' },
  // 5 Fındık: three faces in 1.1 s; push + slight pan
  { t: T[4], pos: [[.42, .9, .22], [.36, .9, .1]], look: [[.13, .87, -.62], [.1, .87, -.62]], fov: [30, 27] },
  // 6 Bilge's bolt: low angle, Dutch right, gradual push + tilt up, shake after the hit
  { t: T[5], pos: [[-1.95, .38, 1.75], [-1.7, .42, 1.45]], look: [[-.5, 1.15, -.2], [-.5, 1.35, -.2]], fov: [46, 41], roll: [6, 7], ease: 'in' },
  // 7 Fındık in the foam: high angle, Dutch, slow pull with a little roll
  { t: T[6], pos: [[.85, 1.75, 1.6], [1.0, 1.95, 1.85]], look: [[.05, .45, -.1], [.05, .45, -.1]], fov: [38, 40], roll: [7.5, 5.5] },
  // 8 red climax: an accelerating push from full figure to an extreme close-up of Bilge
  { t: T[7], pos: [[-.6, .7, 1.9], [-1.06, .9, -.35]], look: [[-1.05, .62, -.95], [-1.08, .9, -.95]], fov: [42, 30], roll: [-5, -1], ease: 'accel' },
  // 9 dusk balcony: behind them, pull back and crane up
  { t: T[8], pos: [[BX + .5, 1.2, 2.6], [BX + .7, 1.9, 3.6]], look: [[BX + .1, 1.1, -3], [BX + .1, 1.2, -3]], fov: [44, 46], end: DUR },
], { fps: FPS }).kick(8.9, 1.2, .6).kick(11.67, 1.4, .5).kick(9.53, .5, .25);

// ---------------------------------------------------------------- per-shot look (grade)
const NIGHT = { sat: 1.12, vignette: .62, lift: [.012, .004, .024], bloom: .8 };
const LOOKS = [
  { ...NIGHT, focus: .78, coc: 7, range: .5 },
  { ...NIGHT },
  { ...NIGHT, focus: 1.25, coc: 8, range: .6 },
  { ...NIGHT, focus: 2.4, coc: 6, range: 1.2, bloom: .95 },
  { ...NIGHT, focus: .8, coc: 7, range: .45 },
  { ...NIGHT, bloom: .95 },
  { ...NIGHT, vignette: .55 },
  { ...NIGHT, sat: 1.2, vignette: .72, vigColor: [.3, .04, .08], tint: [1.05, .55, .6], lift: [.03, .0, .01], focus: 2.2, coc: 5, range: 1.4 },
  { sat: 1.08, vignette: .45, vigColor: [.45, .3, .5], lift: [.02, .012, .03], bloom: .7, focus: 3, coc: 2.5, range: 6 },
];

let A, B, fin, bil, kop, cau, cry, spoonM, staffM, bookM, foam, debris, streaks, bursts, sparks, dust, dustB, pillar, lamps = [], candles = [], redLights = [], winLight, keyA, hemiA, keyB, fogB;

// ---------------------------------------------------------------- set A: the workshop (night)
function workshop(scene) {
  const g = new THREE.Group(); scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), new THREE.MeshLambertMaterial({ map: planks({ base: '#8a4c2e', rep: [3.5, 3] }) }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const wallM = new THREE.MeshLambertMaterial({ map: plaster({ base: '#a85d3e', rep: [2, 1] }) });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.4), wallM); back.position.set(0, 1.7, -2.6); back.receiveShadow = true; g.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.4), new THREE.MeshLambertMaterial({ map: plaster({ base: '#9a5238', seed: 9, rep: [2, 1] }) }));
  left.rotation.y = Math.PI / 2; left.position.set(-3, 1.7, 0); left.receiveShadow = true; g.add(left);
  // the right wall has a window: build it from four panels around the opening
  const rw = new THREE.MeshLambertMaterial({ map: plaster({ base: '#9a5238', seed: 12, rep: [1, 1] }) });
  const panel = (w, h, z, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), rw); m.rotation.y = -Math.PI / 2; m.position.set(3, y, z); m.receiveShadow = true; g.add(m); };
  panel(2.05, 3.4, -1.575, 1.7); panel(2.85, 3.4, 1.575, 1.7); panel(1.1, 1.1, -.0, .55 + .0); panel(1.1, 1.4, 0, 2.7);
  const win = P.windowSky({ w: 1.1, h: .9, sky: nightSky({ top: '#0c1a4e', bottom: '#2f5ab8' }) }); win.rotation.y = -Math.PI / 2; win.position.set(3.0, 1.55, 0); g.add(win);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), new THREE.MeshLambertMaterial({ map: planks({ base: '#5a3424', seed: 4, rep: [3, 3] }) }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.3; g.add(ceil);
  for (let i = -2; i <= 2; i++) { const beamB = new THREE.Mesh(new THREE.BoxGeometry(.16, .2, 6), new THREE.MeshLambertMaterial({ map: painted({ base: '#4a2a1c', seed: 30 + i }) })); beamB.position.set(i * 1.4, 3.2, 0); beamB.castShadow = true; g.add(beamB); }
  // furniture along the back wall
  const tb = P.table({ w: 1.3, d: .55, h: .62 }); tb.position.set(-1.7, 0, -2.2); g.add(tb);
  const lamp = P.deskLamp({ light: 1.1 }); lamp.position.set(-1.25, .645, -2.3); g.add(lamp); lamps.push(lamp.light);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(.3, .4), new THREE.MeshLambertMaterial({ map: fabric({ base: '#ece2cc', folds: 0, hatch: 0, seed: 3 }) })); paper.position.set(-1.85, .9, -2.4); paper.rotation.x = -.15; g.add(paper);
  const bk = P.books({ n: 4, seed: 2 }); bk.position.set(-2.15, .645, -2.15); g.add(bk);
  [[.4, 1.35], [.6, 1.9]].forEach(([x, y], i) => { const s = P.shelf({ w: 1.3, jars: 7, seed: 5 + i }); s.position.set(x + .6, y, -2.48); g.add(s); });
  const sh2 = P.shelf({ w: 1.0, jars: 0, seed: 8 }); sh2.position.set(-2.3, 1.6, -2.48); g.add(sh2);
  const bk2 = P.books({ n: 5, seed: 7 }); bk2.rotation.z = 0; bk2.position.set(-2.3, 1.62, -2.45); g.add(bk2);
  [['moon', -.9, 2.1, '#5a4aa8'], ['flask', -.3, 2.15, '#3a8a7a'], ['sun', 2.2, 2.1, '#c8783a']].forEach(([m, x, y, c], i) => { const p = P.wallPoster({ motif: m, accent: c, seed: 40 + i }); p.position.set(x, y, -2.57); g.add(p); });
  g.add(P.herbs([-2.8, 2.75, -2.45], [2.8, 2.75, -2.45], { n: 12 }));
  const pl1 = P.plant({ s: 1.4, seed: 2 }); pl1.position.set(-2.6, 0, -1.8); g.add(pl1);
  const pl2 = P.plant({ s: 1.1, seed: 4, flowers: 4 }); pl2.position.set(2.5, 0, -2.1); g.add(pl2);
  const pl3 = P.plant({ s: .9, seed: 6 }); pl3.position.set(2.75, .62, -.1); g.add(pl3);
  const bk3 = P.books({ n: 3, seed: 3 }); bk3.position.set(2.4, 0, -1.5); g.add(bk3);
  [[1.3, .95], [-1.3, .7], [.9, -1.4], [-.5, 1.5]].forEach(([x, z], i) => { const r = P.rock({ s: .09 + i * .015, seed: i + 3 }); r.position.set(x, .05, z); g.add(r); });
  // the brewing spot: a chalk circle, candles around it, the cauldron in the middle
  const circle = P.chalkCircle({ r: 1.25, glow: .15 }); g.add(circle); g.circle = circle;
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .3, c = P.candle({ h: .18 + (i % 3) * .07, light: i % 2 ? 0 : .7, seed: i, range: 2.2 });
    c.position.set(Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3); g.add(c); candles.push(c); }
  const c2 = P.candle({ h: .3, light: .8 }); c2.position.set(-1.45, .645, -2.05); g.add(c2); candles.push(c2);
  // foreground candle for shot 3 (sits between the camera and Bilge, the lens blurs it)
  const c3 = P.candle({ h: .36, r: .05, light: .4 }); c3.position.set(-.98, .42, -.12); g.add(c3); candles.push(c3); g.fgCandle = c3;
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, .42, 10), new THREE.MeshLambertMaterial({ map: painted({ base: '#5a3020' }) })); stand.position.set(-.98, .21, -.12); stand.castShadow = true; g.add(stand); g.stand = stand;
  cau = P.cauldron({ r: .34, color: '#7affb0', glow: 1.7 }); g.add(cau);
  // lights: cool blue-violet fill, a warm key from the lamp side, the window's cool moonlight
  hemiA = new THREE.HemisphereLight('#6f7cff', '#5a2a3a', .8); g.add(hemiA);
  keyA = new THREE.SpotLight('#ffc07a', 4.2, 0, .75, .7, 0); keyA.position.set(-2.2, 2.9, 1.6); keyA.target.position.set(-.2, .3, -.6); g.add(keyA, keyA.target);
  keyA.castShadow = true; keyA.shadow.mapSize.set(2048, 2048); keyA.shadow.bias = -.0004; keyA.shadow.normalBias = .02; keyA.shadow.camera.near = .5; keyA.shadow.camera.far = 12;
  winLight = new THREE.SpotLight('#7a9aff', 3, 0, .5, .8, 0); winLight.position.set(4.5, 2.4, 0); winLight.target.position.set(0, 0, 0); g.add(winLight, winLight.target);
  // the red alarm light of shot 8
  const red = new THREE.PointLight('#ff2a3a', 0, 8, 1); red.position.set(.5, 1.6, 1.2); g.add(red); redLights.push(red);
  const red2 = new THREE.PointLight('#ff5a3a', 0, 8, 1); red2.position.set(-2, .6, .5); g.add(red2); redLights.push(red2);
  return g;
}

// ---------------------------------------------------------------- set B: the balcony at dusk
function balcony(scene) {
  const g = new THREE.Group(); g.position.x = BX; scene.add(g);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(80, 48, 24), new THREE.MeshBasicMaterial({ map: duskSky({ top: '#54447e', mid: '#e3949a', bottom: '#ffd48c' }), side: THREE.BackSide, fog: false }));
  sky.userData.ink = 0; sky.rotation.y = Math.PI * .5; g.add(sky);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), new THREE.MeshLambertMaterial({ map: stones({ base: '#b87664', bw: 120, bh: 120, rep: [4, 2.5] }) }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = 1; floor.receiveShadow = true; g.add(floor);
  // parapet: brick wall with posts and little banners
  const brick = new THREE.MeshLambertMaterial({ map: stones({ base: '#9a5a52', bw: 90, bh: 44, rep: [6, 1] }) });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(8, .62, .22), brick); wall.position.set(0, .31, -1.4); wall.castShadow = wall.receiveShadow = true; g.add(wall);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(8.1, .06, .3), new THREE.MeshLambertMaterial({ color: '#c88a74' })); cap.position.set(0, .65, -1.4); cap.castShadow = true; g.add(cap);
  for (let i = -3; i <= 3; i += 2) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(.26, .95, .26), brick); post.position.set(i, .47, -1.4); post.castShadow = true; g.add(post);
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(.2, .32), new THREE.MeshLambertMaterial({ map: fabric({ base: '#9a2a4a', pattern: 'dots', accent: '#e8b84a', folds: 2, hatch: 0, seed: i + 9 }), side: THREE.DoubleSide }));
    ban.position.set(i, .62, -1.26); g.add(ban);
    const c = P.candle({ h: .12, r: .03 }); c.position.set(i, .95, -1.4); g.add(c); candles.push(c);
  }
  g.add(P.stringLights([-3.5, 1.7, -1.4], [3.5, 1.7, -1.4], { n: 22, sag: .35 }));
  const crate = P.books({ n: 2, seed: 11, colors: ['#8a5a3a', '#7a4a2a'] }); crate.scale.setScalar(1.6); crate.position.set(1.6, 0, -.9); g.add(crate);
  const pot = P.plant({ s: 1.2, seed: 13, flowers: 0, leaf: '#5a8a4a' }); pot.position.set(-1.7, 0, -1.0); g.add(pot);
  // floating islands with towers and pink trees, near to far
  [[-4.5, -1.2, -9, 2.2, 0], [4.8, -.6, -11, 2.6, 1], [-.5, -2.5, -17, 3, 2], [9, 1.5, -24, 3.4, 3], [-10, 2.2, -28, 3.6, 4]].forEach(([x, y, z, r, i]) => {
    const is = P.island({ r, depth: r * 1.3, seed: 50 + i }); is.position.set(x, y, z); g.add(is);
    const tw = P.tower({ r: .35 + r * .08, h: 1.6 + r * .4 }); tw.position.set(x - r * .3, y + .1, z); g.add(tw);
    if (i % 2 === 0) { const tr = P.tree({ s: 1 + r * .2, seed: 60 + i }); tr.position.set(x + r * .4, y + .1, z + .3); g.add(tr); }
  });
  keyB = new THREE.DirectionalLight('#ffcf8a', 2.4); keyB.position.set(BX - 3, 4, -8); keyB.target.position.set(BX, 0, 0); g.attach(keyB); scene.add(keyB.target);
  keyB.castShadow = true; keyB.shadow.mapSize.set(2048, 2048); Object.assign(keyB.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 }); keyB.shadow.bias = -.0005;
  const hb = new THREE.HemisphereLight('#c8a0e0', '#6a3a5a', 1.3); g.add(hb);
  fogB = new THREE.Fog('#f0b48e', 10, 60);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 16), new THREE.MeshBasicMaterial({ color: hdr('#ffd27a', 2.2), fog: false })); sun.position.set(BX - 6, 1.5, -55); sun.userData.ink = 0; g.attach(sun);
  return g;
}

// ---------------------------------------------------------------- the foam monster (the "boss": bigger, rougher, more drawn)
function foamMonster(scene) {
  const g = new THREE.Group(); scene.add(g); g.userData.ink = 1.9;
  const geo = new THREE.IcosahedronGeometry(1, 3), p = geo.attributes.position, R = rng(77);
  const base = Float32Array.from(p.array); g.base = base; g.geo = geo;
  const mat = new THREE.MeshLambertMaterial({ map: fabric({ base: '#9ae6b4', pattern: 'dots', accent: '#d8fbe0', folds: 6, hatch: .6, seed: 81 }), flatShading: true,
    emissive: new THREE.Color('#2a8a5a'), emissiveIntensity: .25 });
  const body = new THREE.Mesh(geo, mat); body.scale.set(.95, 1.15, .85); body.position.y = 1.15; body.castShadow = true; g.add(body); g.body = body;
  // arms: lumpy chains of balls
  g.arms = [-1, 1].map(k => { const a = new THREE.Group(); a.position.set(k * .75, 1.4, .1); g.add(a);
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.2 - i * .02, 1), mat); b.position.set(k * i * .22, -i * .05, 0); b.castShadow = true; a.add(b); }
    return a; });
  // drawn face: big angry eyes and a toothy grin, on a shell (layer 2) like the chibi faces
  const [c, fg] = canvas(512, 512), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const shell = new THREE.SphereGeometry(1.02, 40, 24, Math.PI / 2 - 1.1, 2.2, .5, Math.PI - 1.0); const sp = shell.attributes.position, uv = shell.attributes.uv;
  for (let i = 0; i < sp.count; i++) uv.setXY(i, .5 + sp.getX(i) / 2, .5 + sp.getY(i) / 2);
  const face = new THREE.Mesh(shell, new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); face.layers.set(2); body.add(face);
  g.drawFace = (mode = 0) => {
    fg.clearRect(0, 0, 512, 512); const INK = '#170b19';
    fg.lineJoin = 'round'; fg.lineCap = 'round';
    for (const k of [-1, 1]) {                       // angry eyes: white, a heavy V brow cutting them, tiny pupils
      fg.fillStyle = '#fffaf0'; fg.strokeStyle = INK; fg.lineWidth = 10; fg.beginPath(); fg.ellipse(256 + k * 92, 220, 56, 62, 0, 0, 7); fg.fill(); fg.stroke();
      fg.fillStyle = '#9ae6b4'; fg.beginPath(); fg.moveTo(256 + k * 20, 150); fg.lineTo(256 + k * 170, 130); fg.lineTo(256 + k * 170, 190); fg.lineTo(256 + k * 40, 215); fg.closePath(); fg.fill();
      fg.lineWidth = 14; fg.beginPath(); fg.moveTo(256 + k * 30, 212); fg.lineTo(256 + k * 160, 168); fg.stroke();
      fg.fillStyle = INK; fg.beginPath(); fg.arc(256 + k * 80, 250, 15, 0, 7); fg.fill();
    }
    const o = mode;                                   // mouth: a wide grin full of teeth, opening with mode
    fg.fillStyle = '#4a0a26'; fg.strokeStyle = INK; fg.lineWidth = 10;
    fg.beginPath(); fg.moveTo(110, 320); fg.quadraticCurveTo(256, 360 - 20 * o, 402, 320); fg.quadraticCurveTo(256, 470 + 30 * o, 110, 320); fg.closePath(); fg.fill(); fg.stroke();
    fg.fillStyle = '#fffaf0';
    for (let i = 0; i < 9; i++) { const x = 140 + i * 29; fg.beginPath(); fg.moveTo(x - 13, 330 - 4); fg.lineTo(x, 360); fg.lineTo(x + 13, 330 - 4); fg.closePath(); fg.fill(); fg.lineWidth = 4; fg.stroke(); }
    for (let i = 0; i < 6; i++) { const x = 175 + i * 32; fg.beginPath(); fg.moveTo(x - 12, 420 + 18 * o); fg.lineTo(x, 392 + 18 * o); fg.lineTo(x + 12, 420 + 18 * o); fg.closePath(); fg.fill(); fg.stroke(); }
    t.needsUpdate = true;
  };
  g.drawFace(0);
  g.wobble = (time, k = 1) => {                       // a slow lumpy boil of the body
    for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
      const n = 1 + k * (.06 * Math.sin(x * 5 + time * 3) + .05 * Math.sin(y * 7 - time * 2.4) + .04 * Math.sin(z * 6 + time * 4));
      p.setXYZ(i, x * n, y * n, z * n); }
    p.needsUpdate = true; geo.computeVertexNormals();
  };
  return g;
}

// ---------------------------------------------------------------- foam heap (shot 7-8): clustered pale balls
function foamHeap(scene) {
  const g = new THREE.Group(), R = rng(91); scene.add(g);
  const m = new THREE.MeshLambertMaterial({ color: '#a8e6bc', flatShading: true });
  for (let i = 0; i < 64; i++) { const a = R() * 6.28, r = .22 + Math.pow(R(), .8) * .95, s = .08 + R() * .13 * (1 - r / 1.4);
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), m); b.position.set(Math.cos(a) * r, s * .6 + (1 - r / 1.2) * .22 * R(), Math.sin(a) * r); b.castShadow = b.receiveShadow = true; g.add(b); }
  g.userData.ink = .9; return g;
}

export async function setup(ctx) {
  const { scene, cam, H } = ctx;
  scene.background = new THREE.Color('#120a1c');
  A = workshop(scene); B = balcony(scene);
  fin = new Chibi(scene, CAST.findik); bil = new Chibi(scene, CAST.bilge);
  spoonM = fin.hold(0, P.spoon({ len: .62 })); spoonM.rotation.x = .3;
  staffM = bil.hold(0, P.staff({ h: 1.0, color: '#9ad8ff' })); staffM.position.y = -.05;
  bookM = new THREE.Group(); const bkMesh = new THREE.Mesh(new THREE.BoxGeometry(.2, .03, .15), new THREE.MeshLambertMaterial({ color: '#7a2a4a' })); bookM.add(bkMesh);
  const pages = new THREE.Mesh(new THREE.BoxGeometry(.18, .035, .13), new THREE.MeshLambertMaterial({ color: '#efe4cc' })); pages.position.y = .01; bookM.add(pages); bil.hold(1, bookM); bookM.rotation.set(1.2, 0, 0); bookM.position.set(-.05, .02, .06);
  cry = P.crystal({ color: '#a24ae2', s: .35, glow: .6 }); scene.add(cry);
  kop = foamMonster(scene);
  foam = foamHeap(scene);
  pillar = beam(scene, [0, 3.3, 0], [0, .45, 0], { r0: .5, r1: .32, color: '#e07ad8', strength: 0 });
  streaks = new Streaks(scene, { aspect: ctx.W / ctx.H });
  streaks.burst(8.15, [-.95, 1.55, .25], 40, { speed: 2.6, life: .55, dur: .5, seed: 2, up: .1 })
         .burst(8.6, [-.2, 1.35, -.1], 70, { speed: 3.2, life: .6, dur: .9, seed: 3, up: .2 })
         .burst(1.95, [0, .8, -.1], 26, { speed: 1.6, life: .5, dur: .5, seed: 4, up: .6, width: .008 });
  sparks = twinkles(scene, [0, 1.6, -.1], [1.4, 2.2, 1.4], { n: 140, color: '#f0a8ff', k: 2.4, px: .06, H, seed: 5, rise: .2 });
  dust = twinkles(scene, [-.5, 1.2, -.5], [5, 2.4, 4], { n: 180, color: '#ffd28a', k: 1.6, px: .03, H, seed: 6 });
  dustB = twinkles(scene, [BX, 1.6, -1], [7, 3, 5], { n: 160, color: '#fff0c8', k: 1.8, px: .03, H, seed: 7 });
  bursts = new Bursts(scene);
  [[9.7, [.45, 1.0, .2], .16], [9.95, [-.45, 1.15, .1], .12], [10.3, [.2, 1.35, .3], .1], [10.65, [-.35, .8, .35], .14], [10.95, [.5, 1.25, -.1], .11], [11.2, [-.1, 1.4, .2], .13]]
    .forEach(([t, p, s]) => bursts.add(t, p, s, .6));
  debris = new Debris(scene, { n: 360, colors: ['#c8f6d4', '#9ae6b4', '#e8fff0', '#7ad6a0'], size: [.05, .035] });
  debris.fire(11.67, [-1.0, .35, -.6], { speed: 3.2, up: 2.8, toward: [.25, .2, 1], bias: .55 });
}

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const pulse = (t, a, b) => (t >= a && t <= b) ? Math.sin(Math.PI * (t - a) / (b - a)) : 0;

export function frame(t, ctx) {
  const { cam } = ctx;
  const s = cams.apply(cam, t), i = s.i;
  const inB = i === 8;
  A.visible = !inB; B.visible = inB; ctx.scene.fog = inB ? fogB : null;
  ctx.scene.background.set(inB ? '#f0b48e' : '#120a1c');
  candles.forEach(c => c.flame.flicker(t));
  // visibility of story objects per shot
  kop.visible = i === 3 || i === 5; foam.visible = i >= 6 && i <= 7; cry.visible = i === 1 && t < 2.32;
  cau.visible = i <= 5; A.fgCandle.visible = A.stand.visible = i === 2;
  cau.rotation.set(0, 0, 0); cau.position.set(0, 0, 0);
  const red = i === 7 ? Math.max(sm(11.6, 11.75, t), 0) : 0;
  redLights.forEach((l, k) => { l.intensity = red * (k ? 1.4 : 2.2); });
  hemiA.color.set(red ? '#ff6a6a' : '#6f7cff'); hemiA.groundColor.set(red ? '#6a0a1a' : '#5a2a3a'); hemiA.intensity = red ? .7 : .8;
  keyA.color.set(red ? '#ff5a4a' : '#ffc07a'); winLight.intensity = red ? .5 : 3; keyA.intensity = red ? 2.5 : 4.2;
  cau.light.intensity = i <= 5 ? .8 + .2 * Math.sin(t * 9) : 0;
  cau.surf.material.color.copy(hdr(i >= 1 && t > 2.3 ? '#f08aff' : '#7affb0', 1.7));
  cau.light.color.set(i >= 1 && t > 2.3 ? '#e07aff' : '#7affb0');
  sparks.update(t, i === 1 ? sm(2.0, 2.4, t) : i === 3 ? .7 : 0);
  dust.update(t, inB ? 0 : (i === 7 ? .3 : .8)); dustB.update(t, inB ? 1 : 0);
  streaks.update(t); bursts.update(t); debris.update(t); debris.mesh.visible = i === 7 && t >= 11.67;
  pillar.setStrength(i === 1 ? .32 * sm(2.28, 2.45, t) : i === 3 ? .18 : 0);

  // ---------------- Fındık
  const fp = { face: {}, rim: { color: '#ffb36a', k: .35 } };
  if (i === 0) {                         // stirring, focused, tongue out; lit green from below
    const st = Math.sin(t * 6.2);
    Object.assign(fp, { x: .13, z: -.62, yaw: 0, armR: [1.0 + .12 * st, .25, 0], armL: [.35, .55, 0], head: [0, .18, .04 * st], lean: .12,
      face: { eyes: t < .9 ? 'half' : 'dot', lid: blinkAt(t, 3, [.9]), mouth: 'cat', brows: 'angry', gy: .6 }, rim: { color: '#7affb0', k: .6 } });
    spoonM.visible = true; spoonM.rotation.set(.35 + .15 * st, 0, .1 * st);
  } else if (i === 1) {                  // crystal held up, then dropped in; hovering a little in the pillar of light
    const drop = sm(2.05, 2.3, t), lift = sm(2.35, 2.9, t);
    Object.assign(fp, { x: .25, z: -.75, yaw: -.25, armR: [1.6 - drop * .6, .2, 0], armL: [.4 + lift * 1.6, 1.0 * lift + .3, 0], hover: lift * .18 + .03 * Math.sin(t * 5) * lift,
      head: [-.2, -.25 * (1 - drop) + .1 * lift, 0], face: { eyes: t < 2.35 ? 'dot' : 'wide', mouth: t < 2.35 ? 'smile' : 'open', open: .6, blush: .7, gy: -.6 }, rim: { color: '#f08aff', k: .5 * lift } });
    spoonM.visible = false;
    const hp = fin.handPos(0); cry.position.set(hp.x, hp.y - .02 - drop * .5, hp.z + .05); cry.rotation.y = t * 2;
  } else if (i === 3) {                  // from behind, looking up at the monster
    Object.assign(fp, { x: .38, z: 1.35, yaw: Math.PI + .15, armR: [.3, .7, 0], armL: [.2, .5, 0], head: [0, -.35, 0], lean: -.08, rim: { color: '#e07aff', k: .9 } });
    spoonM.visible = true; spoonM.rotation.set(.1, 0, .3);
  } else if (i === 4) {                  // nervous grin -> sweat -> blink -> determined star eyes
    const ph = t < 6.62 ? 0 : t < 7.05 ? 1 : 2;
    Object.assign(fp, { x: .13, z: -.62, yaw: .05, armR: [.5, .3, 0], armL: [.3, .3, 0], head: [ph === 1 ? .25 : 0, .05, ph === 1 ? .1 : 0],
      squash: t > 7.08 && t < 7.16 ? .06 : 0,
      face: ph === 0 ? { eyes: 'happy', mouth: 'teeth', sweat: 1 } : ph === 1 ? { eyes: 'half', mouth: 'smile', gx: .8, lid: blinkAt(t, 4, [7.05]) }
        : { eyes: 'star', mouth: 'open', open: .8, blush: 1, brows: 'raised', squash: t < 7.12 ? .5 : 0 }, rim: { color: '#7affb0', k: .5 } });
    spoonM.visible = false;
  } else if (i === 6) {                  // sitting in the foam, bouncing happily
    const b = Math.abs(Math.sin(t * 7.5));
    Object.assign(fp, { x: 0, y: -.16 + b * .05, z: 0, yaw: .35, armR: [1.2, .6 + .4 * b, 0], armL: [1.2, .6 + .4 * b, 0], head: [0, .25, .12 * Math.sin(t * 7.5)],
      face: { eyes: t < 10.4 || t > 11.0 ? 'happy' : 'dot', mouth: t > 10.5 && t < 10.75 ? 'o' : 'open', open: b * .6, blush: 1 }, rim: { color: '#ffb36a', k: .3 } });
    spoonM.visible = false;
  } else if (i === 7) {                  // sheepish in the foam behind Bilge
    Object.assign(fp, { x: .55, y: -.28, z: -.3, yaw: -.6, armR: [.6, .3, 0], armL: [.6, .3, 0], head: [-.3, .1, 0],
      face: { eyes: 'wide', mouth: 'wavy', sweat: 2, stress: 1, brows: 'up' }, rim: { color: '#ff3a3a', k: .8 } });
  } else if (i === 8) {                  // dusk: leaning on the parapet, looking out
    Object.assign(fp, { x: BX + .45, z: -1.05, yaw: Math.PI + .1, armR: [1.3, .2, 0], armL: [1.3, .2, 0], head: [.15, .08, 0], lean: .1, rim: { color: '#ffcf8a', k: .7 } });
    spoonM.visible = false;
  } else {                               // off screen
    Object.assign(fp, { x: 0, z: -50 });
  }
  fp.face.lid = fp.face.lid ?? blinkAt(t, 3, []);
  fin.pose(fp);

  // ---------------- Bilge
  const bp = { face: {}, rim: { color: '#ffb36a', k: .35 } };
  if (i === 1) {                         // reading in the corner, glances up at the flash
    Object.assign(bp, { x: -1.85, z: -1.15, yaw: .55, armR: [.5, .2, 0], armL: [1.1, .2, -.3], head: [t > 2.4 ? .35 : 0, t > 2.4 ? -.05 : .35, 0],
      face: { eyes: t > 2.42 ? 'wide' : 'half', mouth: t > 2.42 ? 'o' : 'line' } });
  } else if (i === 2) {                  // looks up from the book: reading -> panic
    const up = t > 3.55, panic = t > 3.62;
    Object.assign(bp, { x: -1.85, z: -1.15, yaw: .62, armR: [.35, .25, 0], armL: [1.15 - (panic ? .25 : 0), .25, -.3], head: [0, up ? -.12 : .38, panic ? -.06 : 0],
      squash: t > 3.62 && t < 3.7 ? -.05 : 0,
      face: panic ? { eyes: 'wide', mouth: t > 4.35 ? 'wavy' : 'open', open: .5 + .5 * Math.abs(Math.sin(t * 14)), sweat: 2, stress: 1, brows: 'up', squash: t < 3.68 ? .6 : 0 }
        : { eyes: up ? 'dot' : 'half', mouth: 'line', lid: blinkAt(t, 5, [3.55]) }, rim: { color: '#ffb36a', k: .6 } });
  } else if (i === 3) {                  // from behind, staff ready
    Object.assign(bp, { x: -.42, z: 1.5, yaw: Math.PI - .12, armR: [.8, .3, 0], armL: [.2, .3, 0], head: [0, -.3, 0], rim: { color: '#e07aff', k: .9 } });
  } else if (i === 5) {                  // the bolt: staff thrust up, then braced
    const up = sm(7.45, 7.8, t), brace = sm(8.6, 8.9, t);
    Object.assign(bp, { x: -1.0, z: .45, yaw: 1.35, armR: [1.2 + 1.2 * up, .2, 0], armL: [.2 + .9 * brace, 1.1 * brace + .2, 0], lean: -.12 * up + .1 * brace, head: [.45, -.25 * up, 0],
      face: { eyes: brace > .5 ? 'squint' : 'dot', mouth: brace > .5 ? 'grin' : 'teeth', brows: 'angry', open: .7 }, rim: { color: '#9ad8ff', k: .8 * up } });
  } else if (i === 7) {                  // red with rage, stomping; foam explodes
    const k = t - 11.6, stomp = Math.abs(Math.sin(k * 6)) * (k < 1.5 ? 1 : .4);
    Object.assign(bp, { x: -1.05, z: -.95, yaw: .35, armR: [.6 + .6 * stomp, .9, 0], armL: [.6 + .6 * stomp, .9, 0], lean: .1, squash: stomp * .05,
      head: [0, -.05, .06 * Math.sin(k * 11)],
      face: { eyes: k < .7 ? 'glow' : k < 2.4 ? 'squint' : 'glow', mouth: k < .7 ? 'teeth' : 'grin', open: .5 + .5 * Math.abs(Math.sin(k * 13)), brows: 'angry', anger: 1 },
      rim: { color: '#ff3a3a', k: 1.0 } });
  } else if (i === 8) {
    Object.assign(bp, { x: BX - .3, z: -.95, yaw: Math.PI - .15, armR: [.4, .25, 0], armL: [.2, .25, 0], head: [-.25, .05, 0], rim: { color: '#ffcf8a', k: .8 } });
  } else Object.assign(bp, { x: 0, z: -60 });
  bp.face.lid = bp.face.lid ?? blinkAt(t, 5, []);
  bil.pose(bp);
  staffM.visible = i === 3 || i === 5 || i === 8; bookM.visible = i <= 2;
  if (staffM.orb) staffM.orb.material.color.copy(hdr('#9ad8ff', i === 5 ? 2 + 3 * pulse(t, 7.85, 8.4) : 2));

  // ---------------- Köpük, the foam monster
  if (kop.visible) {
    if (i === 3) { const r = sm(4.93, 6.1, t); kop.position.set(0, -1.4 + r * 1.3, -.1); kop.scale.setScalar(.6 + .55 * r);
      kop.arms.forEach((a, k) => { a.rotation.z = (k ? 1 : -1) * (-.6 + 1.2 * sm(5.4, 6.1, t)); }); kop.drawFace(sm(5.6, 6.1, t)); }
    else { const hit = sm(8.6, 9.4, t); kop.position.set(0, -.1 + .15 * Math.sin(t * 3), -.1); kop.scale.setScalar(1.15 * (1 + .25 * hit)); kop.arms.forEach((a, k) => { a.rotation.z = (k ? 1 : -1) * .6; }); kop.drawFace(1); }
    kop.wobble(t, i === 5 ? 1 + 2 * sm(8.6, 9.4, t) : 1);
  }
  // foam heap and the knocked-over cauldron in shots 7-8
  if (foam.visible) { foam.position.set(0, 0, 0); }

  // ---------------- look
  const look = { ...LOOKS[i] };
  if (i === 1) { const f = pulse(t, 2.37, 2.55); look.flash = .42 * f; look.flashColor = [1, .74, 1]; look.bloom = .8 + .6 * f; }
  if (i === 5) { const f = pulse(t, 7.9, 8.15); look.flash = .25 * f; look.flashColor = [1, .97, .8]; look.bloom = .95 + 1.2 * f; }
  if (i === 7) { const f = pulse(t, 11.62, 11.82); look.flash = .7 * f; look.flashColor = [1, .15, .2]; }
  if (i === 6) look.focus = 2.2;
  if (i === 7) { const k = s.x; look.focus = 2.4 - 1.95 * k * k * k; look.range = .9 - .5 * k; }
  return look;
}

// the hand-drawn layer: the bolt and the shock lines
export function overlay(g, t, ctx, look) {
  const { cam, W, H } = ctx, i = cams.index(t);
  if (i === 5 && t >= 7.88 && t <= 8.2) {
    const tip = staffM.orb.getWorldPosition(new THREE.Vector3());
    const a = project([tip.x, tip.y, tip.z], cam, W, H), b = project([0, 1.3, -.1], cam, W, H);
    lightning(g, [a[0], a[1]], [b[0], b[1]], { seed: Math.floor(t * 30), width: 9 * ctx.U * 1.4, fade: 1 - (t - 7.88) / .32 });
  }
  if (i === 5 && t >= 8.6 && t <= 9.5) {
    const a = project([0, 2.6, -.1], cam, W, H), b = project([0, 1.0, -.1], cam, W, H);
    lightning(g, [a[0] + 300 * ctx.U, a[1] - 200 * ctx.U], [b[0], b[1]], { seed: 7 + Math.floor(t * 15), width: 7 * ctx.U * 1.4, fade: .8 * (1 - (t - 8.6) / .9) });
  }
  if (i === 2 && t > 3.62 && t < 4.2) {
    const h = project([-1.85, 1.0, -1.15], cam, W, H);
    shockLines(g, [h[0], h[1]], { r0: 190 * ctx.U, r1: 280 * ctx.U, n: 9, width: 5 * ctx.U, fade: 1 - (t - 3.62) / .58 });
  }
}
