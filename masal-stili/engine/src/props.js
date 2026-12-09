// props.js — the furniture of the style. Simple soft-shaded forms (cylinders, boxes, lathes) with painted textures;
// rocks, crystals and island undersides are FLAT-SHADED low-poly (each face breaks the light on its own).
// Everything that gives light carries an HDR colour (above 1), so only lights bloom.
import * as THREE from 'three';
import { painted, fabric, poster, nightSky, shade, hdr, canvas, tex, rng, stones } from './boya.js';

const L = (color, map, extra = {}) => new THREE.MeshLambertMaterial({ color, map, ...extra });
const cast = o => { o.traverse(m => { if (m.isMesh && m.layers.mask === 1) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

// a flame: an HDR teardrop that bloom turns into a soft lamp glow; .flicker(t) moves it
export function flame(size = .03, color = '#ffc46a', k = 3.2) {
  const g = new THREE.SphereGeometry(size, 12, 10); g.scale(1, 1.9, 1); g.translate(0, size * 1.1, 0);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: hdr(color, k) }));
  m.castShadow = false; m.userData.ink = 0;
  m.flicker = t => { const f = 1 + .12 * Math.sin(t * 23 + m.id) + .08 * Math.sin(t * 37.3 + m.id * 2); m.scale.set(1 / Math.sqrt(f), f, 1 / Math.sqrt(f)); };
  return m;
}
// a candle: cream wax with a drip, a wick and a flame; light: a warm PointLight (no shadow) if asked
export function candle({ h = .22, r = .035, light = 0, range = 2.2, seed = 1 } = {}) {
  const g = new THREE.Group();
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, h, 16), L('#ffffff', painted({ base: '#efe0c0', seed, lines: 2 }))); wax.position.y = h / 2; g.add(wax);
  const drip = new THREE.Mesh(new THREE.SphereGeometry(r * .5, 8, 6), L('#f4e6c8')); drip.scale.set(1, 2.2, .6); drip.position.set(r * .9, h * .8, 0); g.add(drip);
  const f = flame(r * .55); f.position.y = h + .005; g.add(f); g.flame = f;
  if (light) { const pl = new THREE.PointLight('#ffb766', light, range, 1.6); pl.position.y = h + .06; g.add(pl); g.light = pl; }
  return cast(g);
}
// a cauldron: a dark lathed pot on three feet; its surface glows (HDR) in the potion's colour
export function cauldron({ r = .34, color = '#7affb0', glow = 1.6 } = {}) {
  const g = new THREE.Group();
  const pts = [[0, .02], [r * .6, .03], [r * .95, .14], [r, .26], [r * .92, .4], [r * .82, .46], [r * .9, .5], [r * .86, .52]].map(([x, y]) => new THREE.Vector2(x, y));
  const pot = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), L('#ffffff', painted({ base: '#2c2638', seed: 81, lines: 4 }), { side: THREE.DoubleSide })); pot.position.y = .06; g.add(pot);
  [0, 1, 2].forEach(i => { const a = i * 2.094, leg = new THREE.Mesh(new THREE.CylinderGeometry(.025, .018, .1, 8), L('#221c2c')); leg.position.set(Math.cos(a) * r * .6, .05, Math.sin(a) * r * .6); g.add(leg); });
  const surf = new THREE.Mesh(new THREE.CircleGeometry(r * .8, 32), new THREE.MeshBasicMaterial({ color: hdr(color, glow) }));
  surf.rotation.x = -Math.PI / 2; surf.position.y = .06 + .43; surf.userData.ink = 0; g.add(surf); g.surf = surf;
  const pl = new THREE.PointLight(color, 1.5, 3, 1.4); pl.position.y = .75; g.add(pl); g.light = pl;
  return cast(g);
}
// a shelf with jars: plank + brackets, pastel jars with darker caps (the reference's rows of jars)
export function shelf({ w = 1.2, jars = 6, seed = 3, colors = ['#e88a8a', '#9ad08a', '#e6c46a', '#a69ae6', '#7ac6d6', '#f0a6c6'] } = {}) {
  const g = new THREE.Group(), R = rng(seed);
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, .035, .2), L('#ffffff', painted({ base: '#6a3a24', seed }))); g.add(board);
  [-1, 1].forEach(k => { const b = new THREE.Mesh(new THREE.BoxGeometry(.03, .12, .14), L('#5a301e')); b.position.set(k * w * .4, -.07, -.02); g.add(b); });
  for (let i = 0; i < jars; i++) {
    const c = colors[i % colors.length], h = .1 + R() * .08, r = .035 + R() * .015, x = -w / 2 + .1 + i * (w - .2) / Math.max(1, jars - 1);
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14), L(c)); jar.position.set(x, .018 + h / 2, (R() - .5) * .06); g.add(jar);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, .02, 14), L(shade(c, .6))); cap.position.set(x, .018 + h + .01, jar.position.z); g.add(cap);
  }
  return cast(g);
}
// a potted plant: terracotta pot, a fan of flat pointed leaves, optional pale flowers
export function plant({ s = 1, leaves = 7, flowers = 3, leaf = '#4f7a4a', flower = '#f2c6dc', seed = 5 } = {}) {
  const g = new THREE.Group(), R = rng(seed);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(.09, .065, .13, 16), L('#ffffff', painted({ base: '#b0573a', seed }))); pot.position.y = .065; g.add(pot);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(.08, 16), L('#3a2418')); soil.rotation.x = -Math.PI / 2; soil.position.y = .125; g.add(soil);
  for (let i = 0; i < leaves; i++) { const a = i / leaves * 6.28 + R(), lf = new THREE.Mesh(new THREE.ConeGeometry(.025, .2 + R() * .08, 4), L(shade(leaf, .85 + R() * .3)));
    lf.scale.z = .3; lf.position.set(Math.cos(a) * .03, .2, Math.sin(a) * .03); lf.rotation.set(Math.sin(a) * .5, -a, Math.cos(a) * .5); g.add(lf); }
  for (let i = 0; i < flowers; i++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .2), L('#3f6a3a')); const a = R() * 6.28;
    st.position.set(Math.cos(a) * .03, .22, Math.sin(a) * .03); g.add(st);
    const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(.022, 0), L(flower, null, { flatShading: true })); fl.position.set(Math.cos(a) * .03, .33 + R() * .04, Math.sin(a) * .03); g.add(fl); }
  g.scale.setScalar(s); return cast(g);
}
// a stack of books
export function books({ n = 4, seed = 9, colors = ['#7a3a6a', '#3a5a8a', '#4a7a4a', '#a0603a', '#5a3a8a'] } = {}) {
  const g = new THREE.Group(), R = rng(seed); let y = 0;
  for (let i = 0; i < n; i++) { const h = .04 + R() * .03, b = new THREE.Mesh(new THREE.BoxGeometry(.24 + R() * .06, h, .17 + R() * .03), L(colors[(i + seed) % colors.length]));
    b.position.y = y + h / 2; b.rotation.y = (R() - .5) * .4; y += h; g.add(b);
    const pg = new THREE.Mesh(new THREE.BoxGeometry(.2, h * .7, .005), L('#efe4cc')); pg.position.set(0, b.position.y, .09); pg.rotation.y = b.rotation.y; g.add(pg); }
  return cast(g);
}
// a table / desk with four legs
export function table({ w = 1.1, d = .55, h = .55, color = '#6a3a22' } = {}) {
  const g = new THREE.Group(), m = L('#ffffff', painted({ base: color, seed: 21, lines: 5, rep: [2, 1] }));
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, .05, d), m); top.position.y = h; g.add(top);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.05, h, .05), m); l.position.set(a * (w / 2 - .06), h / 2, b * (d / 2 - .06)); g.add(l); });
  return cast(g);
}
// a desk lamp: a cone shade whose inside glows HDR, a real warm light under it
export function deskLamp({ light = 2, color = '#ffd27a' } = {}) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .02, 16), L('#3a2a2a')); g.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .3), L('#3a2a2a')); stem.position.y = .15; g.add(stem);
  const shadeM = new THREE.Mesh(new THREE.ConeGeometry(.09, .1, 20, 1, true), new THREE.MeshBasicMaterial({ color: hdr(color, 1.6), side: THREE.DoubleSide })); shadeM.position.y = .33; g.add(shadeM);
  const pl = new THREE.PointLight(color, light, 3, 1.5); pl.position.y = .28; g.add(pl); g.light = pl;
  return cast(g);
}
// a crystal cluster: flat-shaded hexagonal prisms with pointed tips; glows from inside (emissive) and can pulse
export function crystal({ color = '#9a4ae0', s = 1, glow = .35 } = {}) {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color, flatShading: true, emissive: new THREE.Color(color), emissiveIntensity: glow });
  const prism = (r, h, x, z, rx, rz) => {
    const geo = new THREE.CylinderGeometry(r, r, h, 6, 1); const p = geo.attributes.position;
    const tip = new THREE.ConeGeometry(r, r * 1.6, 6, 1); tip.translate(0, h / 2 + r * .8, 0);
    const m1 = new THREE.Mesh(geo, mat), m2 = new THREE.Mesh(tip, mat); const k = new THREE.Group(); k.add(m1, m2);
    k.position.set(x, h / 2, z); k.rotation.set(rx, 0, rz); g.add(k);
  };
  prism(.09, .38, 0, 0, 0, 0); prism(.05, .18, .1, .03, .2, -.5); prism(.05, .16, -.09, .02, -.1, .55); prism(.04, .12, .02, -.09, -.5, .1);
  g.scale.setScalar(s); g.mat = mat; return cast(g);
}
// low-poly rocks
export function rock({ s = .12, color = '#5a5068', seed = 1 } = {}) {
  const geo = new THREE.DodecahedronGeometry(s, 0); const p = geo.attributes.position, R = rng(seed);
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (.8 + R() * .4), p.getY(i) * (.6 + R() * .3), p.getZ(i) * (.8 + R() * .4));
  geo.computeVertexNormals();
  return cast(new THREE.Mesh(geo, L(color, null, { flatShading: true })));
}
// a chalk circle drawn on the floor (no ink: it is paint, not a shape). motif: an alchemy circle with a triangle and runes
export function chalkCircle({ r = 1, glow = 0, color = '#f4efe4', seed = 27 } = {}) {
  const [c, g] = canvas(1024, 1024), R = rng(seed), C = 512, s = 480 / 1;
  g.strokeStyle = color; g.lineCap = 'round';
  const ring = (rr, w) => { g.lineWidth = w; g.beginPath(); for (let a = 0; a <= 6.3; a += .05) g.lineTo(C + Math.cos(a) * rr * (1 + (R() - .5) * .006), C + Math.sin(a) * rr * (1 + (R() - .5) * .006)); g.stroke(); };
  ring(s * .98, 9); ring(s * .82, 6);
  g.lineWidth = 7; g.beginPath(); for (let i = 0; i <= 3; i++) { const a = -Math.PI / 2 + i * 2.094; g.lineTo(C + Math.cos(a) * s * .8, C + Math.sin(a) * s * .8); } g.stroke();
  g.beginPath(); for (let i = 0; i <= 3; i++) { const a = Math.PI / 2 + i * 2.094; g.lineTo(C + Math.cos(a) * s * .8, C + Math.sin(a) * s * .8); } g.stroke();
  ring(s * .3, 6);
  g.font = 'bold 44px serif'; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  const runes = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒ';
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; g.save(); g.translate(C + Math.cos(a) * s * .9, C + Math.sin(a) * s * .9); g.rotate(a + Math.PI / 2); g.fillText(runes[i], 0, 0); g.restore(); }
  const t = tex(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, emissive: new THREE.Color('#ffffff'), emissiveMap: t, emissiveIntensity: glow, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.rotation.x = -Math.PI / 2; m.position.y = .004; m.userData.ink = 0; m.receiveShadow = true;
  return m;
}
// a framed window with a night (or any) sky behind it: frame bars are geometry, the sky is an unlit plane
export function windowSky({ w = 1.1, h = .8, sky, bars = [2, 2], frame = '#5a3420' } = {}) {
  const g = new THREE.Group();
  const skyM = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.6, h * 1.6), new THREE.MeshBasicMaterial({ map: sky || nightSky() })); skyM.position.z = -.3; skyM.userData.ink = 0; g.add(skyM);
  const fm = L('#ffffff', painted({ base: frame, seed: 33 })), t = .05;
  const bar = (bw, bh, x, y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, .06), fm); b.position.set(x, y, 0); g.add(b); };
  bar(w + t, t, 0, h / 2); bar(w + t, t, 0, -h / 2); bar(t, h, -w / 2, 0); bar(t, h, w / 2, 0);
  for (let i = 1; i < bars[0]; i++) bar(t * .6, h, -w / 2 + i * w / bars[0], 0);
  for (let i = 1; i < bars[1]; i++) bar(w, t * .6, 0, -h / 2 + i * h / bars[1]);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(w + .2, .04, .16), fm); sill.position.set(0, -h / 2 - .03, .06); g.add(sill);
  return cast(g);
}
// a poster pinned flat on a wall, 3 cm proud of it (two faces in one plane flicker)
export function wallPoster(opts = {}, w = .34, h = .45) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), L('#ffffff', poster(opts))); m.position.z = .03; m.receiveShadow = true; return m;
}
// a string of lights on a sagging wire: bulbs are HDR spheres in several colours
export function stringLights(a, b, { n = 12, sag = .25, colors = ['#ffd36a', '#ff8ab0', '#8ad0ff', '#b6ff8a'], k = 2.4 } = {}) {
  const g = new THREE.Group(), A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, p = A.clone().lerp(B, u); p.y -= Math.sin(Math.PI * u) * sag; pts.push(p); }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .006, 4), L('#1a1418')); g.add(wire);
  for (let i = 1; i < n; i++) { const u = i / n, p = A.clone().lerp(B, u); p.y -= Math.sin(Math.PI * u) * sag + .03;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.025, 10, 8), new THREE.MeshBasicMaterial({ color: hdr(colors[i % colors.length], k) })); bulb.position.copy(p); bulb.userData.ink = 0; g.add(bulb); }
  return g;
}
// hanging herbs on a line (bundles of thin cones)
export function herbs(a, b, { n = 9, seed = 41 } = {}) {
  const g = new THREE.Group(), A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), R = rng(seed);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, A.distanceTo(B)), L('#2a1a14')); wire.position.copy(A).lerp(B, .5); wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.add(wire);
  for (let i = 1; i < n; i++) { const p = A.clone().lerp(B, i / n), col = ['#5a7a4a', '#7a6a9a', '#8a9a5a'][i % 3];
    for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.018, .16, 4), L(shade(col, .8 + R() * .4), null, { flatShading: true }));
      c.position.set(p.x + (R() - .5) * .04, p.y - .09, p.z + (R() - .5) * .03); c.rotation.z = (R() - .5) * .3; g.add(c); } }
  return cast(g);
}
// a floating island: grass cap, flat-shaded rocky underside pointing down
export function island({ r = 2, depth = 2.2, top = '#6a8a4a', rockC = '#6a3a5a', seed = 51 } = {}) {
  const g = new THREE.Group(), R = rng(seed);
  const under = new THREE.ConeGeometry(r, depth, 9, 3); under.rotateX(Math.PI); const p = under.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < depth / 2 - .01) { p.setX(i, p.getX(i) * (.8 + R() * .4)); p.setZ(i, p.getZ(i) * (.8 + R() * .4)); p.setY(i, y + (R() - .5) * .3); } }
  under.computeVertexNormals();
  const u = new THREE.Mesh(under, L(rockC, null, { flatShading: true })); u.position.y = -depth / 2; g.add(u);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * .98, .18, 9), L(top, null, { flatShading: true })); cap.position.y = .05; g.add(cap);
  return cast(g);
}
// a round tower with a cone roof and lit windows
export function tower({ r = .45, h = 2.2, roof = '#5a2f6a', wall = '#8a5a5a', lit = '#ffd36a' } = {}) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, h, 18), L('#ffffff', stones({ base: wall, bw: 120, bh: 60, rep: [3, 3] }))); body.position.y = h / 2; g.add(body);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 1.35, r * 2.2, 18), L(roof)); cone.position.y = h + r * 1.1; g.add(cone);
  [.35, .65].forEach(f => { const w = new THREE.Mesh(new THREE.CircleGeometry(r * .22, 16), new THREE.MeshBasicMaterial({ color: hdr(lit, 1.4) })); w.position.set(0, h * f, r * 1.03); w.userData.ink = 0; g.add(w); });
  return cast(g);
}
// a puffy tree: trunk + a cluster of flat-shaded balls
export function tree({ s = 1, leaf = '#c25a6a', seed = 61 } = {}) {
  const g = new THREE.Group(), R = rng(seed);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.06, .1, .7, 7), L('#5a3a2a', null, { flatShading: true })); trunk.position.y = .35; g.add(trunk);
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.28 + R() * .12, 1), L(shade(leaf, .85 + R() * .3), null, { flatShading: true }));
    b.position.set((R() - .5) * .5, .8 + R() * .3, (R() - .5) * .5); g.add(b); }
  g.scale.setScalar(s); return cast(g);
}
// a wizard's staff with a glowing bulb or a lantern on top
export function staff({ h = .9, top = 'orb', color = '#9ad8ff' } = {}) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.014, .018, h, 8), L('#ffffff', painted({ base: '#7a4a2a', seed: 71 }))); pole.position.y = h * .35; g.add(pole);
  const curl = new THREE.Mesh(new THREE.TorusGeometry(.05, .014, 8, 16, 4.2), L('#7a4a2a')); curl.position.y = h * .85; g.add(curl);
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(.04, 1), new THREE.MeshBasicMaterial({ color: hdr(color, 2.2) })); orb.position.y = h * .85; orb.userData.ink = 0; g.add(orb); g.orb = orb;
  return cast(g);
}
// a big wooden spoon / stirring paddle
export function spoon({ len = .7 } = {}) {
  const g = new THREE.Group(), m = L('#ffffff', painted({ base: '#b07a45', seed: 73 }));
  const h = new THREE.Mesh(new THREE.CylinderGeometry(.013, .016, len, 8), m); h.position.y = -len / 2 + .1; g.add(h);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 8), m); bowl.scale.set(1, 1.5, .45); bowl.position.y = -len + .07; g.add(bowl);
  return cast(g);
}
