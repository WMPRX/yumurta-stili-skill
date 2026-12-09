// post.js — the look of masal-stili: hand-drawn ink on EVERYTHING (world and characters), lens blur,
// drawn effects on top, broad bloom on light sources, a heavy vignette and a saturated, near-black-violet grade.
//
// Pipeline per frame:
//   1. world colour, layers 0 + 2 (2 = painted faces: they colour the head but never make a line) -> rtWorld (+ depth)
//   2. normals + ink weight, layer 0                                                                -> rtNormal
//      every mesh can carry userData.ink (line weight, 1 = world, ~1.7 = characters, 0 = no line)
//   3. ink: depth jumps and normal creases, width = weight x a slow brush noise (thick-thin, never a CAD line) -> rtInk
//   4. lens blur by depth (close-ups: background soft; foreground objects past the lens: very soft)     -> rtLens
//   5. effects, layer 1 (sparks, streaks, beams, glows), over a depth-only copy of the world               -> rtFx
//   6. composite + bloom (only values above 1 glow) + grade (lift, saturation, contrast, vignette, flash)
import * as THREE from 'three';

const FS_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const DEPTH_FN = `
uniform float near; uniform float far;
float linZ(float d){ float z = d * 2.0 - 1.0; return (2.0 * near * far) / (far + near - z * (far - near)); }
`;
const NOISE = `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
`;

// normals in rgb, ink weight in alpha
const NRM_V = `varying vec3 vN;
void main(){ vec4 p = vec4(position, 1.0); vec3 n = normal;
#ifdef USE_INSTANCING
  p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
#endif
  vN = normalize(normalMatrix * n); gl_Position = projectionMatrix * modelViewMatrix * p; }`;
const NRM_F = `uniform float uInk; varying vec3 vN; void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; gl_FragColor = vec4(n * 0.5 + 0.5, uInk); }`;

const INK_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tNormal;
uniform vec2 res; uniform vec3 inkColor; uniform float inkPx; uniform float inkStrength; uniform float boil;
uniform float depthThresh; uniform float normalThresh;
${DEPTH_FN}
${NOISE}
void main(){
  vec3 c = texture2D(tColor, vUv).rgb;
  float dc = texture2D(tDepth, vUv).x;
  float z = linZ(dc);
  vec4 nc4 = texture2D(tNormal, vUv);
  // brush: the width swells and thins along a line (two octaves of slow noise), and the stroke is a little dry
  vec2 sp = vUv * res / inkPx;
  float br = 0.55 + 0.75 * vnoise(sp * 0.045 + boil) + 0.25 * vnoise(sp * 0.16 - boil);
  float wFar = mix(1.0, 0.62, clamp((z - 3.0) / 40.0, 0.0, 1.0));      // far lines thinner
  float e = 0.0;
  for (int ring = 1; ring <= 3; ring++) {
    float rr = float(ring) / 3.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.785398;
      vec2 dir = vec2(cos(a), sin(a));
      vec4 nn4 = texture2D(tNormal, vUv + dir * rr * inkPx * 2.2 / res);
      float wgt = max(nc4.a, nn4.a);                      // the heavier object of the two decides the width
      float reach = wgt * br * wFar;                        // in units of inkPx*2.2
      if (rr > reach || wgt < 0.01) continue;
      vec2 o = dir * rr * inkPx * 2.2 / res;
      float zn = linZ(texture2D(tDepth, vUv + o).x);
      float dz = (zn - z) / z;
      float edge = smoothstep(depthThresh, depthThresh * 2.0, dz);                     // near side of a depth jump
      float ncr = 1.0 - dot(nc4.rgb * 2.0 - 1.0, nn4.rgb * 2.0 - 1.0);
      edge = max(edge, smoothstep(normalThresh, normalThresh + 0.3, ncr) * step(rr, reach * 0.55)); // creases: half width
      e = max(e, edge * (1.0 - 0.35 * smoothstep(reach * 0.6, reach, rr)));
    }
  }
  float dry = 0.82 + 0.18 * vnoise(sp * 0.9);
  float far01 = clamp((z - 25.0) / 80.0, 0.0, 1.0);
  float k = clamp(e * inkStrength * dry * (1.0 - far01 * 0.5), 0.0, 1.0);
  gl_FragColor = vec4(mix(c, inkColor, k), 1.0);
}`;

const LENS_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 res;
uniform float focus; uniform float cocMax; uniform float range;
${DEPTH_FN}
const int N = 40;
float coc(float z){ float d = z - focus; return clamp(abs(d) * (d < 0.0 ? 2.4 : 1.0) / max(range, 0.01), 0.0, d < 0.0 ? 1.8 : 1.0) * cocMax; }
void main(){
  float z = linZ(texture2D(tDepth, vUv).x);
  float r = coc(z);
  if (r < 0.6) { gl_FragColor = texture2D(tColor, vUv); return; }
  vec3 acc = vec3(0.0); float wsum = 0.0;
  for (int i = 0; i < N; i++) {
    float fi = float(i);
    float a = fi * 2.39996;
    float rr = sqrt((fi + 0.5) / float(N));
    vec2 o = vec2(cos(a), sin(a)) * rr * r / res;
    float zs = linZ(texture2D(tDepth, vUv + o).x);
    float w = zs < z ? clamp(coc(zs) / max(r, 0.001), 0.0, 1.0) : 1.0;
    acc += texture2D(tColor, vUv + o).rgb * w; wsum += w;
  }
  gl_FragColor = vec4(acc / max(wsum, 0.001), 1.0);
}`;

const COMP_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tWorld; uniform sampler2D tFx;
void main(){ vec3 w = texture2D(tWorld, vUv).rgb; vec4 f = texture2D(tFx, vUv); gl_FragColor = vec4(w * (1.0 - f.a) + f.rgb, 1.0); }`;

const BRIGHT_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform vec2 texel; uniform float threshold; uniform float knee;
void main(){
  vec3 c = texture2D(tColor, vUv + texel * vec2(-1.0, -1.0)).rgb + texture2D(tColor, vUv + texel * vec2(1.0, -1.0)).rgb
         + texture2D(tColor, vUv + texel * vec2(-1.0, 1.0)).rgb + texture2D(tColor, vUv + texel * vec2(1.0, 1.0)).rgb;
  c = min(c * 0.25, vec3(12.0));
  float br = max(c.r, max(c.g, c.b));
  float soft = clamp(br - threshold + knee, 0.0, 2.0 * knee); soft = soft * soft / (4.0 * knee + 1e-4);
  gl_FragColor = vec4(c * max(soft, br - threshold) / max(br, 1e-4), 1.0);
}`;
const BLUR_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform vec2 dir;
void main(){
  vec3 c = texture2D(tColor, vUv).rgb * 0.227027;
  c += (texture2D(tColor, vUv + dir * 1.3846).rgb + texture2D(tColor, vUv - dir * 1.3846).rgb) * 0.316216;
  c += (texture2D(tColor, vUv + dir * 3.2308).rgb + texture2D(tColor, vUv - dir * 3.2308).rgb) * 0.070270;
  gl_FragColor = vec4(c, 1.0);
}`;

const FINAL_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tComp; uniform sampler2D tB0; uniform sampler2D tB1; uniform sampler2D tB2; uniform sampler2D tB3; uniform sampler2D tB4; uniform vec2 res;
uniform float sat; uniform vec3 shadeTint; uniform vec3 lift; uniform float vignette; uniform vec3 vigColor; uniform float contrast;
uniform float flash; uniform vec3 flashColor; uniform vec3 tint; uniform float bloom; uniform float grain; uniform float seed;
${NOISE}
void main(){
  vec3 c = texture2D(tComp, vUv).rgb;
  vec3 b = texture2D(tB0, vUv).rgb * 0.5 + texture2D(tB1, vUv).rgb * 0.9 + texture2D(tB2, vUv).rgb * 1.5 + texture2D(tB3, vUv).rgb * 2.2 + texture2D(tB4, vUv).rgb * 2.4;
  b /= 1.0 + 0.4 * max(b.r, max(b.g, b.b));
  c += b * bloom;
  c *= tint;
  c = pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));      // linear -> display (textures were painted as display colours)
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, sat);
  c = (c - 0.5) * contrast + 0.5;
  // the vignette is wide and dark (corners about half the centre) and goes violet, not grey
  vec2 q = vUv - 0.5; q.x *= res.x / res.y;
  float v = smoothstep(0.25, 1.05, length(q) * 1.15);
  c = mix(c, c * vigColor, vignette * v);
  // split tone: the shadows lean violet-burgundy, never neutral grey
  float sh = 1.0 - smoothstep(0.0, 0.42, l);
  c *= mix(vec3(1.0), shadeTint, sh);
  c = lift + c * (1.0 - lift);
  c = mix(c, flashColor, flash);
  c += (hash(vUv * res + seed) - 0.5) * grain;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

export class Post {
  constructor(renderer, W, H) {
    this.r = renderer; this.W = W; this.H = H;
    const U = Math.min(W, H) / 1080; this.U = U;
    const mk = (depth) => {
      const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
      if (depth) { rt.depthTexture = new THREE.DepthTexture(W, H); rt.depthTexture.type = THREE.UnsignedIntType; }
      return rt;
    };
    this.rtWorld = mk(true); this.rtNormal = mk(true); this.rtInk = mk(false); this.rtLens = mk(false); this.rtComp = mk(false);
    this.rtFx = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
    this.rtFx.depthTexture = new THREE.DepthTexture(W, H); this.rtFx.depthTexture.type = THREE.UnsignedIntType;
    this.bl = [4, 8, 16, 32, 64].map(d => { const w = Math.max(2, Math.round(W / d)), h = Math.max(2, Math.round(H / d));
      const t = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); return { w, h, a: t(), b: t() }; });
    this.nrm = new Map();
    this.depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });
    this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = (frag, uniforms) => {
      const m = new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
      const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); return { m, s };
    };
    const res = new THREE.Vector2(W, H);
    this.ink = quad(INK_FRAG, {
      tColor: { value: null }, tDepth: { value: null }, tNormal: { value: null }, res: { value: res },
      near: { value: .05 }, far: { value: 400 }, inkColor: { value: new THREE.Color('#120a16') },
      inkPx: { value: 4.2 * U }, inkStrength: { value: .95 }, boil: { value: 0 },
      depthThresh: { value: .03 }, normalThresh: { value: .45 },
    });
    this.lens = quad(LENS_FRAG, { tColor: { value: null }, tDepth: { value: null }, res: { value: res }, near: { value: .05 }, far: { value: 400 },
      focus: { value: 5 }, cocMax: { value: 0 }, range: { value: 6 } });
    this.comp = quad(COMP_FRAG, { tWorld: { value: null }, tFx: { value: null } });
    this.bright = quad(BRIGHT_FRAG, { tColor: { value: null }, texel: { value: new THREE.Vector2(1 / W, 1 / H) }, threshold: { value: 1.0 }, knee: { value: .15 } });
    this.blur = quad(BLUR_FRAG, { tColor: { value: null }, dir: { value: new THREE.Vector2() } });
    this.final = quad(FINAL_FRAG, {
      tComp: { value: null }, tB0: { value: null }, tB1: { value: null }, tB2: { value: null }, tB3: { value: null }, tB4: { value: null }, res: { value: res },
      bloom: { value: .8 }, sat: { value: 1.15 }, lift: { value: new THREE.Vector3(.012, .004, .02) }, vignette: { value: .5 }, shadeTint: { value: new THREE.Vector3(.88, .62, 1.2) },
      vigColor: { value: new THREE.Vector3(.32, .2, .42) }, contrast: { value: 1.04 }, flash: { value: 0 }, flashColor: { value: new THREE.Vector3(1, 1, 1) },
      tint: { value: new THREE.Vector3(1, 1, 1) }, grain: { value: .012 }, seed: { value: 0 },
    });
  }
  _nrmMat(w) {
    const k = Math.round(w * 20) / 20;
    if (!this.nrm.has(k)) this.nrm.set(k, new THREE.ShaderMaterial({ vertexShader: NRM_V, fragmentShader: NRM_F, side: THREE.DoubleSide, uniforms: { uInk: { value: k } } }));
    return this.nrm.get(k);
  }
  // look: { focus, coc (px at 1080 short side), range, sat, lift:[r,g,b], vignette, vigColor, flash, flashColor:[r,g,b],
  //         tint:[r,g,b], shadeTint:[r,g,b], bloom, bloomAt, ink (strength), inkPx, contrast, grain, boil }
  render(scene, cam, look = {}, t = 0) {
    const r = this.r, U = this.U;
    const so = scene.userData.shadowOnly || [], was = so.map(o => o.visible);
    r.shadowMap.needsUpdate = true;
    cam.layers.set(0); cam.layers.enable(2);
    r.setRenderTarget(this.rtWorld); r.setClearColor(0x000000, 1); r.clear(); r.render(scene, cam);
    so.forEach(o => { o.visible = false; });
    // normals + ink weight: swap materials per mesh (weight lives in userData.ink, inherited from the nearest parent that sets it)
    cam.layers.set(0);
    const bg = scene.background, fog = scene.fog; scene.background = null; scene.fog = null;
    const swapped = [];
    scene.traverseVisible(o => {
      if (!o.isMesh || !o.layers.test(cam.layers)) return;
      let w = 1, p = o; while (p) { if (p.userData.ink != null) { w = p.userData.ink; break; } p = p.parent; }
      swapped.push([o, o.material]); o.material = this._nrmMat(w);
    });
    r.setRenderTarget(this.rtNormal); r.setClearColor(0x8080ff, 0); r.clear(); r.render(scene, cam);
    swapped.forEach(([o, m]) => { o.material = m; });
    // effects: world depth first (no colour), then layer 1 on a transparent target
    scene.overrideMaterial = this.depthOnly;
    r.setRenderTarget(this.rtFx); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, cam);
    scene.overrideMaterial = null;
    cam.layers.set(1); r.autoClear = false; r.render(scene, cam); r.autoClear = true; cam.layers.set(0);
    scene.background = bg; scene.fog = fog; r.setClearColor(0x000000, 1);
    so.forEach((o, i) => { o.visible = was[i]; });

    const iu = this.ink.m.uniforms;
    iu.tColor.value = this.rtWorld.texture; iu.tDepth.value = this.rtWorld.depthTexture; iu.tNormal.value = this.rtNormal.texture;
    iu.near.value = cam.near; iu.far.value = cam.far;
    iu.inkStrength.value = look.ink ?? .95; iu.inkPx.value = (look.inkPx ?? 4.2) * U;
    iu.boil.value = look.boil ? Math.floor(t * look.boil) * 1.7 : 0;     // boil: lines re-drawn n times a second (0 = still)
    r.setRenderTarget(this.rtInk); r.render(this.ink.s, this.fsCam);

    const lu = this.lens.m.uniforms;
    lu.tColor.value = this.rtInk.texture; lu.tDepth.value = this.rtWorld.depthTexture; lu.near.value = cam.near; lu.far.value = cam.far;
    lu.focus.value = look.focus ?? 5; lu.cocMax.value = (look.coc ?? 0) * U; lu.range.value = look.range ?? 6;
    r.setRenderTarget(this.rtLens); r.render(this.lens.s, this.fsCam);

    const cu = this.comp.m.uniforms; cu.tWorld.value = this.rtLens.texture; cu.tFx.value = this.rtFx.texture;
    r.setRenderTarget(this.rtComp); r.render(this.comp.s, this.fsCam);

    const bu = this.bright.m.uniforms, ku = this.blur.m.uniforms, B = this.bl;
    bu.tColor.value = this.rtComp.texture; bu.threshold.value = look.bloomAt ?? 1.12;
    r.setRenderTarget(B[0].b); r.render(this.bright.s, this.fsCam);
    ku.tColor.value = B[0].b.texture; ku.dir.value.set(1 / B[0].w, 0); r.setRenderTarget(B[0].a); r.render(this.blur.s, this.fsCam);
    ku.tColor.value = B[0].a.texture; ku.dir.value.set(0, 1 / B[0].h); r.setRenderTarget(B[0].b); r.render(this.blur.s, this.fsCam);
    ku.tColor.value = B[0].b.texture; ku.dir.value.set(1 / B[0].w, 0); r.setRenderTarget(B[0].a); r.render(this.blur.s, this.fsCam);
    for (let i = 1; i < B.length; i++) {
      ku.tColor.value = B[i - 1].a.texture; ku.dir.value.set(1 / B[i].w, 0); r.setRenderTarget(B[i].b); r.render(this.blur.s, this.fsCam);
      ku.tColor.value = B[i].b.texture; ku.dir.value.set(0, 1 / B[i].h); r.setRenderTarget(B[i].a); r.render(this.blur.s, this.fsCam);
    }
    const fu = this.final.m.uniforms;
    fu.tComp.value = this.rtComp.texture; fu.tB0.value = B[0].a.texture; fu.tB1.value = B[1].a.texture; fu.tB2.value = B[2].a.texture; fu.tB3.value = B[3].a.texture; fu.tB4.value = B[4].a.texture;
    fu.bloom.value = look.bloom ?? .8; fu.sat.value = look.sat ?? 1.15; fu.vignette.value = look.vignette ?? .5; fu.shadeTint.value.set(...(look.shadeTint ?? [.88, .62, 1.2]));
    fu.contrast.value = look.contrast ?? 1.04; fu.flash.value = look.flash ?? 0; fu.grain.value = look.grain ?? .012; fu.seed.value = (t * 37.13) % 97;
    fu.flashColor.value.set(...(look.flashColor ?? [1, 1, 1])); fu.vigColor.value.set(...(look.vigColor ?? [.32, .2, .42]));
    fu.lift.value.set(...(look.lift ?? [.012, .004, .02])); fu.tint.value.set(...(look.tint ?? [1, 1, 1]));
    r.setRenderTarget(null); r.render(this.final.s, this.fsCam);
  }
}
