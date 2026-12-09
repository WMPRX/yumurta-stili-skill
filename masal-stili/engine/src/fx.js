// fx.js — the drawn effects of the style, placed IN the 3D world (layer 1: no ink, over a depth copy of the world):
//   streaks   bright yellow-white rectangles that shoot outwards from a source (the crystal shot of the reference)
//   twinkles  soft dust / glitter specks that drift and twinkle (5, 9), magic sparkles around a spell (2)
//   bursts    comic sparkle stars: white fill, dark outline, many points (✺), pop in and out (7)
//   beam      a soft cone of coloured light from above (the ritual spotlight, 2)
//   debris    hundreds of flat chips (leaves, confetti) thrown at the camera (8) — on layer 0, real shadows, no ink
// and 2D overlay helpers (drawn after the grade, like a hand-drawn layer): lightning(), shockLines()
import * as THREE from 'three';
import { canvas, rng, hdr } from './boya.js';

export function addBlend(m) {
  m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation;
  m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneFactor;
  m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
  m.transparent = true; m.depthWrite = false; return m;
}
let _soft;
function softTex() {
  if (_soft) return _soft;
  const [c, g] = canvas(128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return (_soft = new THREE.CanvasTexture(c));
}
export function glow(scene, pos, color = '#ffc070', size = .6, strength = .8) {
  const s = new THREE.Sprite(addBlend(new THREE.SpriteMaterial({ map: softTex(), color, opacity: strength })));
  s.position.set(...pos); s.scale.setScalar(size); s.layers.set(1); scene.add(s); return s;
}

// ---- streaks: each one a camera-facing quad stretched along its own velocity
const STREAK_V = `
attribute vec3 aP0; attribute vec3 aDir; attribute vec4 aD; // aD: birth, life, speed, width
uniform float uT; uniform float uLen; uniform float uAspect; varying float vA; varying vec2 vUv;
void main(){
  float age = uT - aD.x; float u = age / aD.y;
  vA = (u < 0.0 || u > 1.0) ? 0.0 : sin(3.14159 * clamp(u, 0.0, 1.0));
  float ease = 1.0 - pow(1.0 - clamp(u, 0.0, 1.0), 2.0);
  vec3 head = aP0 + aDir * aD.z * aD.y * ease;
  vec3 tail = head - aDir * uLen * (0.4 + 0.6 * vA);
  vec4 ch = projectionMatrix * modelViewMatrix * vec4(head, 1.0), ct = projectionMatrix * modelViewMatrix * vec4(tail, 1.0);
  vec2 sh = ch.xy / ch.w, st = ct.xy / ct.w; vec2 d = sh - st; d.x *= uAspect; d = normalize(d + 1e-6); vec2 n = vec2(-d.y, d.x); n.x /= uAspect;
  vec4 c = position.y > 0.0 ? ch : ct;
  c.xy += n * position.x * aD.w * c.w;
  vUv = vec2(position.x + 0.5, position.y > 0.0 ? 1.0 : 0.0);
  gl_Position = (vA <= 0.0) ? vec4(2.0, 2.0, 2.0, 1.0) : c;
}`;
const STREAK_F = `
uniform vec3 uColor; varying float vA; varying vec2 vUv;
void main(){ float e = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x); float a = vA * e * (0.35 + 0.65 * vUv.y); if (a < 0.01) discard; gl_FragColor = vec4(uColor, a); }`;
export class Streaks {
  // bursts are added with .burst(t0, origin, n, { speed, life, spread, up, width })
  constructor(scene, { max = 400, color = '#ffe08a', k = 3.2, len = .35, aspect = 16 / 9 } = {}) {
    const base = new THREE.PlaneGeometry(1, 1); const geo = new THREE.InstancedBufferGeometry(); geo.index = base.index; geo.attributes.position = base.attributes.position;
    this.p0 = new Float32Array(max * 3); this.dir = new Float32Array(max * 3); this.d = new Float32Array(max * 4);
    geo.setAttribute('aP0', new THREE.InstancedBufferAttribute(this.p0, 3)); geo.setAttribute('aDir', new THREE.InstancedBufferAttribute(this.dir, 3)); geo.setAttribute('aD', new THREE.InstancedBufferAttribute(this.d, 4));
    geo.instanceCount = 0; this.geo = geo; this.n = 0; this.max = max;
    this.mat = addBlend(new THREE.ShaderMaterial({ vertexShader: STREAK_V, fragmentShader: STREAK_F, side: THREE.DoubleSide,
      uniforms: { uT: { value: 0 }, uLen: { value: len }, uAspect: { value: aspect }, uColor: { value: hdr(color, k) } } }));
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.frustumCulled = false; this.mesh.layers.set(1); scene.add(this.mesh);
  }
  burst(t0, o, n, { speed = 2.2, life = .5, spread = 1, up = .3, width = .012, dur = .4, seed = 1 } = {}) {
    const R = rng(seed);
    for (let i = 0; i < n && this.n < this.max; i++, this.n++) {
      const a = R() * 6.283, el = (R() - .3) * spread + up; const d = new THREE.Vector3(Math.cos(a), el, Math.sin(a)).normalize();
      this.p0.set([o[0] + d.x * .1, o[1] + d.y * .1, o[2] + d.z * .1], this.n * 3); this.dir.set([d.x, d.y, d.z], this.n * 3);
      this.d.set([t0 + R() * dur, life * (.6 + R() * .8), speed * (.6 + R() * .8), width * (.6 + R() * .9)], this.n * 4);
    }
    this.geo.instanceCount = this.n; ['aP0', 'aDir', 'aD'].forEach(k => { this.geo.attributes[k].needsUpdate = true; }); return this;
  }
  update(t) { this.mat.uniforms.uT.value = t; }
}

// ---- twinkles: drifting specks that fade in and out
const TW_V = `
attribute vec4 aD; uniform float uT; uniform float uScale; varying float vA;
void main(){ vec3 p = position + vec3(sin(uT * 0.7 + aD.x * 6.0), cos(uT * 0.5 + aD.x * 4.0) + uT * aD.z, sin(uT * 0.6 + aD.x * 5.0)) * 0.06;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); vA = pow(0.5 + 0.5 * sin(uT * aD.y + aD.x * 30.0), 3.0) * smoothstep(0.15, 0.6, -mv.z);
  gl_PointSize = aD.w * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`;
const TW_F = `uniform vec3 uColor; uniform float uOn; varying float vA;
void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q); float a = (smoothstep(0.5, 0.0, d) * 0.6 + smoothstep(0.12, 0.0, d)) * vA * uOn; if (a < 0.01) discard; gl_FragColor = vec4(uColor, a); }`;
export function twinkles(scene, center, size, { n = 120, color = '#ffd88a', k = 2.2, px = .05, rise = 0, H = 1080, seed = 3 } = {}) {
  const R = rng(seed), pos = new Float32Array(n * 3), d = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { pos.set([center[0] + (R() - .5) * size[0], center[1] + (R() - .5) * size[1], center[2] + (R() - .5) * size[2]], i * 3); d.set([R(), 2 + R() * 5, rise * (.5 + R()), px * (.4 + R())], i * 4); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aD', new THREE.BufferAttribute(d, 4));
  const mat = addBlend(new THREE.ShaderMaterial({ vertexShader: TW_V, fragmentShader: TW_F, uniforms: { uT: { value: 0 }, uScale: { value: H }, uColor: { value: hdr(color, k) }, uOn: { value: 1 } } }));
  const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.layers.set(1); scene.add(p);
  p.update = (t, on = 1) => { mat.uniforms.uT.value = t; mat.uniforms.uOn.value = on; }; return p;
}

// ---- comic sparkle stars (✺): white with a dark outline, pop in with an overshoot, spin a little, pop out
let _burstTex;
function burstTex() {
  if (_burstTex) return _burstTex;
  const [c, g] = canvas(256, 256); const C = 128, pts = 8;
  const path = (r0, r1) => { g.beginPath(); for (let i = 0; i < pts * 2; i++) { const a = i * Math.PI / pts - Math.PI / 2, r = i % 2 ? r1 : r0 * (i % 4 === 0 ? 1 : .72); g.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r); } g.closePath(); };
  path(118, 34); g.lineJoin = 'round'; g.strokeStyle = '#170b19'; g.lineWidth = 16; g.stroke(); g.fillStyle = '#fffaf0'; g.fill();
  return (_burstTex = new THREE.CanvasTexture(c));
}
export class Bursts {
  constructor(scene) { this.scene = scene; this.items = []; }
  // add(t0, pos, size, life)
  add(t0, pos, size = .12, life = .7) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: burstTex(), transparent: true, depthWrite: false })); s.layers.set(1); s.position.set(...pos); s.visible = false;
    this.scene.add(s); this.items.push({ s, t0, size, life }); return this;
  }
  update(t) {
    for (const it of this.items) {
      const u = (t - it.t0) / it.life; it.s.visible = u >= 0 && u <= 1;
      if (!it.s.visible) continue;
      const k = u < .25 ? 1.25 * Math.sin(u / .25 * Math.PI / 2) : u > .75 ? (1 - u) / .25 : 1 + .05 * Math.sin(u * 20);
      it.s.scale.setScalar(it.size * Math.max(0, k)); it.s.material.rotation = u * .8;
    }
  }
}

// ---- a soft cone of light (spotlight from the ceiling)
const BEAM_V = `varying vec3 vN; varying vec3 vV; varying vec2 vUv;
void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const BEAM_F = `
uniform vec3 uColor; uniform float uStrength; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
void main(){
  float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.3);
  float v = clamp(vUv.y, 0.0, 1.0);
  float along = (0.35 + 0.65 * v) * smoothstep(1.0, 0.94, v);
  float a = f * along * uStrength; if (a < 0.002) discard; gl_FragColor = vec4(uColor, a);
}`;
export function beam(scene, from, to, { r0 = .25, r1 = 1.1, color = '#e08ad0', strength = .3 } = {}) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), len = a.distanceTo(b);
  const geo = new THREE.CylinderGeometry(r0, r1, len, 48, 1, true);
  const mat = addBlend(new THREE.ShaderMaterial({ vertexShader: BEAM_V, fragmentShader: BEAM_F, side: THREE.DoubleSide, uniforms: { uColor: { value: new THREE.Color(color) }, uStrength: { value: strength } } }));
  const m = new THREE.Mesh(geo, mat); m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize());
  m.layers.set(1); scene.add(m); m.setStrength = s => { mat.uniforms.uStrength.value = s; }; return m;
}

// ---- debris: flat chips thrown out from a point, tumbling, with gravity and drag
export class Debris {
  constructor(scene, { n = 300, colors = ['#2f5a34', '#3d6e3a', '#24482c', '#4f7f3f'], size = [.05, .03], seed = 9 } = {}) {
    const geo = new THREE.BoxGeometry(size[0], .004, size[1]);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#ffffff' }), n);
    this.mesh.castShadow = true; this.mesh.userData.ink = 0; this.mesh.frustumCulled = false;
    const R = rng(seed); this.p = [];
    for (let i = 0; i < n; i++) { this.mesh.setColorAt(i, new THREE.Color(colors[i % colors.length])); this.p.push({ a: R() * 6.28, el: R(), sp: .5 + R(), spin: [R() * 9, R() * 9, R() * 9], d: R() * .15 }); }
    this.n = n; this.o = new THREE.Vector3(); this.t0 = 1e9; this.dummy = new THREE.Object3D(); scene.add(this.mesh); this.mesh.visible = false;
  }
  fire(t0, origin, { speed = 3.5, up = 2.6, toward = [0, 0, 1], bias = .6 } = {}) { this.t0 = t0; this.o.set(...origin); this.cfg = { speed, up, toward: new THREE.Vector3(...toward).normalize(), bias }; return this; }
  update(t) {
    const age = t - this.t0; this.mesh.visible = age >= 0;
    if (age < 0) return;
    const { speed, up, toward, bias } = this.cfg, D = this.dummy;
    this.p.forEach((q, i) => {
      const a = Math.max(0, age - q.d);
      const dir = new THREE.Vector3(Math.cos(q.a), 0, Math.sin(q.a)).lerp(toward, bias).normalize();
      const s = speed * q.sp, drag = (1 - Math.exp(-a * 1.6)) / 1.6;
      D.position.set(this.o.x + dir.x * s * drag, this.o.y + up * q.el * drag * 1.4 - .9 * a * a, this.o.z + dir.z * s * drag);
      D.position.y = Math.max(.01, D.position.y);
      D.rotation.set(q.spin[0] * a, q.spin[1] * a, q.spin[2] * a); D.scale.setScalar(a > 0 ? 1 : 0); D.updateMatrix(); this.mesh.setMatrixAt(i, D.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---- 2D overlay helpers (canvas, drawn after the grade). project() turns a world point into pixels.
export function project(v, cam, W, H) { const p = new THREE.Vector3(...v).project(cam); return [(p.x * .5 + .5) * W, (-p.y * .5 + .5) * H, p.z]; }
// a zigzag bolt with a soft glow, thick-thin like a drawn stroke. a, b in pixels. life 0..1 fades it.
export function lightning(g, a, b, { seed = 1, width = 10, color = '#fff6c8', glowColor = 'rgba(255,220,120,.9)', fade = 1, segs = 9 } = {}) {
  const R = rng(seed), pts = [a];
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
  for (let i = 1; i < segs; i++) { const u = i / segs, o = (R() - .5) * L * .18; pts.push([a[0] + dx * u + nx * o, a[1] + dy * u + ny * o]); }
  pts.push(b);
  g.save(); g.globalAlpha = fade; g.lineJoin = 'miter'; g.lineCap = 'round';
  g.shadowColor = glowColor; g.shadowBlur = width * 3;
  g.strokeStyle = glowColor; g.lineWidth = width * 1.8; g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.stroke();
  g.shadowBlur = 0; g.strokeStyle = color; g.lineWidth = width * .7; g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.stroke();
  g.restore();
}
// radiating shock / emphasis lines around a point (manga style), thin white with a dark edge
export function shockLines(g, c, { r0 = 60, r1 = 120, n = 10, seed = 2, width = 5, fade = 1, color = '#fffaf0' } = {}) {
  const R = rng(seed); g.save(); g.globalAlpha = fade; g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .3, a0 = r0 * (1 + R() * .2), a1 = r1 * (.8 + R() * .4);
    const p0 = [c[0] + Math.cos(a) * a0, c[1] + Math.sin(a) * a0], p1 = [c[0] + Math.cos(a) * a1, c[1] + Math.sin(a) * a1];
    g.strokeStyle = '#170b19'; g.lineWidth = width + 4; g.beginPath(); g.moveTo(...p0); g.lineTo(...p1); g.stroke();
    g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.moveTo(...p0); g.lineTo(...p1); g.stroke(); }
  g.restore();
}
