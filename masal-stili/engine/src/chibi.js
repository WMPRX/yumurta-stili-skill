// chibi.js — the cast of masal-stili: 3D chibi bodies with a 2D drawn face.
// Measured on the reference (analiz/neon.md, STIL_KITABI.md):
//   * about 4 heads tall without the hat; the head is a soft, slightly flattened ball with NO nose
//   * the face (eyes, brows, mouth, blush, sweat) is a flat drawing on the head (yuz.js), never modelled
//   * hands are dark matte balls on thin dark wrists, no fingers; legs are thin dark sticks (boots optional)
//   * hats and hoods are huge (a witch brim about twice the shoulder width) and bend
//   * hair is a few chunky leaf-shaped locks, each one outlined by the ink pass
//   * clothes are painted (boya.fabric): soft blotches, drawn folds, stitches, patches; shading is soft, never 2-tone cel
//   * a motivated rim light (warm from a lamp, red in a red room) washes the edge facing away from the camera
// Units are metres; the figure stands at its origin, facing +z. Its RIGHT hand is on -x.
import * as THREE from 'three';
import { fabric, painted, shade, hdr } from './boya.js';
import { drawFace, drawGlow } from './yuz.js';

const HAND = '#1a1320';

// Lambert with a rim term: rim.color * pow(1 - N.V, rim.p) * rim.k is ADDED, so a lamp behind the figure draws its edge.
export function rimMat(rim, params) {
  const m = new THREE.MeshLambertMaterial(params);
  m.onBeforeCompile = sh => {
    sh.uniforms.rimColor = rim.color; sh.uniforms.rimK = rim.k; sh.uniforms.rimP = rim.p;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimColor; uniform float rimK; uniform float rimP;')
      .replace('#include <opaque_fragment>', `
        { vec3 Vv = normalize(vViewPosition); float fr = pow(1.0 - abs(dot(normalize(normal), Vv)), rimP);
          outgoingLight += rimColor * fr * rimK; }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'rim';
  return m;
}

function bendCone(r, h, bend, seg = 28, rows = 14, open = false) {
  const g = new THREE.ConeGeometry(r, h, seg, rows, open);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) + h / 2) / h;           // 0 at the base, 1 at the tip
    p.setX(i, p.getX(i) + bend[0] * t * t); p.setZ(i, p.getZ(i) + bend[1] * t * t); p.setY(i, p.getY(i) - Math.abs(bend[0] + bend[1]) * .25 * t * t);
  }
  g.computeVertexNormals(); return g;
}

export class Chibi {
  // opt: { name, skin, hair:{color, style:'spiky'|'bob'|'curly'|'none'}, ears:'elf'|'none', hat:{type:'witch'|'hood'|'cap'|'none', color, band, bend:[x,z], tall},
  //        robe:{color, pattern, accent, patches, patchColor, trim, len:'long'|'short', tattered}, scarf, belt, boots, beard, glasses, iris, scale }
  constructor(scene, opt = {}) {
    this.o = opt; this.scene = scene;
    const S = opt.scale ?? 1;
    this.rim = { color: { value: new THREE.Color(opt.rimColor || '#ffb36a') }, k: { value: .0 }, p: { value: 2.6 } };
    const M = (color, map, extra = {}) => rimMat(this.rim, { color, map, ...extra });
    const root = this.root = new THREE.Group(); root.userData.ink = opt.ink ?? 1.6; root.scale.setScalar(S); scene.add(root);
    this.base = new THREE.Group(); root.add(this.base);          // hover / squash pivot
    const skin = opt.skin || '#ecdff0';             // pale lavender-white: the reference heads are never paper white
    const R = .155;                                              // head radius (width); 4 heads ~ 1.05 m
    this.R = R;
    // ---- legs: thin dark sticks, optional boots
    this.legs = [-1, 1].map(k => {
      const leg = new THREE.Group(); leg.position.set(k * .052, .3, 0); this.base.add(leg);
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .29, 8), M(HAND)); stick.position.y = -.145; leg.add(stick);
      if (opt.boots) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), M(opt.boots, painted({ base: opt.boots, seed: 31 })));
        b.scale.set(.048, .042, .066); b.position.set(0, -.27, .016); leg.add(b);
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.034, .04, .06, 14), M(shade(opt.boots, .8))); cuff.position.y = -.22; leg.add(cuff); }
      else { const f = new THREE.Mesh(new THREE.SphereGeometry(.02, 10, 8), M(HAND)); f.position.y = -.29; leg.add(f); }
      return leg;
    });
    // ---- body: a lathed robe / dress with a painted fabric
    const rb = opt.robe || {}, long = rb.len === 'long';
    const W0 = rb.width ?? 1;                                    // the torso stays narrower than the head
    const prof = (long ? [[.17, .05], [.172, .08], [.15, .25], [.122, .45], [.104, .6], [.098, .67], [.075, .72], [.045, .745]]
                       : [[.165, .27], [.167, .3], [.142, .38], [.118, .5], [.104, .6], [.098, .67], [.075, .72], [.045, .745]]).map(([r, y]) => [r * W0, y]);
    const lg = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 56);
    if (rb.tattered) { const p = lg.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - prof[0][1]) < 1e-4) {
      const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) + Math.abs(((a * 9 / Math.PI) % 2 + 2) % 2 - 1) * .07); } lg.computeVertexNormals(); }
    const robeTex = fabric({ base: rb.color || '#4b3a9a', pattern: rb.pattern, accent: rb.accent, patches: rb.patches || 0, patchColor: rb.patchColor, trim: rb.trim, trimH: .07, seed: rb.seed || 41, rep: [2, 1] });
    robeTex.wrapT = THREE.ClampToEdgeWrapping;
    this.robe = new THREE.Mesh(lg, M('#ffffff', robeTex, { side: THREE.DoubleSide })); this.base.add(this.robe);
    if (rb.apron) { const ag = new THREE.LatheGeometry(prof.slice(0, 6).map(([r, y]) => new THREE.Vector2(r + .008, y)), 24, -Math.PI * .28, Math.PI * .56);
      const ap = new THREE.Mesh(ag, M('#ffffff', fabric({ base: rb.apron, seed: 43, folds: 8, hatch: .3 }), { side: THREE.DoubleSide })); ap.rotation.y = Math.PI / 2 - Math.PI / 2; this.base.add(ap); this.apron = ap; }
    if (opt.belt) { const b = new THREE.Mesh(new THREE.TorusGeometry(.112 * (rb.width ?? 1), .015, 8, 40), M(opt.belt)); b.rotation.x = Math.PI / 2; b.position.y = .52; b.scale.set(1, 1, 1); this.base.add(b);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(.05, .035, .02), M('#d8b45a')); buckle.position.set(0, .52, .118 * (rb.width ?? 1)); this.base.add(buckle); }
    if (opt.bottles) opt.bottles.forEach((c, i) => {                 // little glass bottles on the belt: they glow a little
      const a = -.9 + i * .55, bt = new THREE.Group(); bt.position.set(Math.sin(a) * .135, .46, Math.cos(a) * .135); this.base.add(bt);
      const glass = new THREE.Mesh(new THREE.SphereGeometry(.03, 14, 10), new THREE.MeshBasicMaterial({ color: hdr(c, 1.15) })); bt.add(glass);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(.01, .012, .03, 8), M('#e8e0d0')); neck.position.y = .035; bt.add(neck);
      const cork = new THREE.Mesh(new THREE.CylinderGeometry(.012, .011, .015, 8), M('#9a6a3a')); cork.position.y = .055; bt.add(cork); });
    if (opt.scarf) { const sc = new THREE.Mesh(new THREE.TorusGeometry(.075, .036, 12, 30), M('#ffffff', fabric({ base: opt.scarf, seed: 47, folds: 10, rep: [3, 1] })));
      sc.rotation.x = Math.PI / 2; sc.position.y = .73; sc.scale.set(1, 1, .8); this.base.add(sc);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(.06, .14, .025), M(opt.scarf)); tail.position.set(.05, .66, .1); tail.rotation.set(.25, 0, .25); this.base.add(tail); }
    // ---- arms: shoulder pivot, puffy sleeve, thin dark wrist, ball hand
    const sleeve = rb.sleeve || rb.color || '#4b3a9a';
    this.arms = [-1, 1].map(k => {
      const pv = new THREE.Group(); pv.position.set(k * .1 * (rb.width ?? 1), .675, 0); pv.rotation.order = 'ZXY'; this.base.add(pv);
      const sl = new THREE.Mesh(new THREE.CylinderGeometry(.036, .062, .17, 16), M('#ffffff', fabric({ base: sleeve, seed: 51 + k, folds: 6, hatch: .2, trim: rb.trim, trimH: .12 }), { side: THREE.DoubleSide }));
      sl.position.y = -.09; pv.add(sl);
      const wr = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .07, 8), M(HAND)); wr.position.y = -.19; pv.add(wr);
      const hand = new THREE.Group(); hand.position.y = -.235; pv.add(hand);
      const hm = new THREE.Mesh(new THREE.SphereGeometry(.043, 16, 12), M(opt.gloves || HAND)); hand.add(hm);
      return { pv, hand };
    });
    // ---- head
    this.neck = new THREE.Group(); this.neck.position.y = .745; this.base.add(this.neck);
    this.head = new THREE.Group(); this.head.position.y = .125; this.neck.add(this.head);
    const hg = new THREE.SphereGeometry(1, 48, 32);
    this.headMesh = new THREE.Mesh(hg, M(skin)); this.headMesh.scale.set(R * 1.06, R * .9, R * .98); this.head.add(this.headMesh);
    // the drawn face: a shell just outside the head, planar UVs (256 px = one radius), layer 2 = colour only, never inked
    this.fc = document.createElement('canvas'); this.fc.width = this.fc.height = 512;
    this.ft = new THREE.CanvasTexture(this.fc); this.ft.colorSpace = THREE.SRGBColorSpace; this.ft.anisotropy = 8;
    const shell = (map, mat) => {
      const g = new THREE.SphereGeometry(1.012, 48, 32, Math.PI / 2 - 1.35, 2.7, .25, Math.PI - .5);
      const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / 2, .5 + p.getY(i) / 2);
      const m = new THREE.Mesh(g, mat); m.layers.set(2); this.headMesh.add(m); return m;
    };
    this.faceMesh = shell(this.ft, new THREE.MeshLambertMaterial({ map: this.ft, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.gc = document.createElement('canvas'); this.gc.width = this.gc.height = 512;
    this.gt = new THREE.CanvasTexture(this.gc);
    const gm = new THREE.MeshBasicMaterial({ map: this.gt, color: hdr(opt.glowColor || '#ff3048', 3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    this.glowMesh = shell(this.gt, gm); this.glowMesh.visible = false;
    this.faceLook = { skin, iris: opt.iris, glasses: opt.glasses, eyeX: opt.eyeX, eyeY: opt.eyeY, eyeH: opt.eyeH, mouthY: opt.mouthY };
    // ears
    if (opt.ears === 'elf') [-1, 1].forEach(k => { const e = new THREE.Mesh(new THREE.ConeGeometry(.032, .12, 10), M(skin));
      e.position.set(k * R * 1.02, -.005, -.01); e.rotation.set(0, 0, -k * 1.25); this.head.add(e); });
    // hair: a back mass and chunky leaf-shaped locks over the brow
    const hc = opt.hair?.color || '#3d4a8a', style = opt.hair?.style || 'spiky';
    if (style !== 'none') {
      const hm = M('#ffffff', painted({ base: hc, seed: 61, lines: 6 }));
      const sph = (lat, lon, r) => new THREE.Vector3(Math.sin(lon) * Math.cos(lat) * R * 1.06 * r, Math.sin(lat) * R * .9 * r, Math.cos(lon) * Math.cos(lat) * R * .98 * r);
      // back and crown: everything but a window over the face
      const back = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 22, Math.PI / 2 + .95, Math.PI * 2 - 1.9, 0, Math.PI * (style === 'spiky' ? .62 : .7)), hm);
      back.scale.set(R * 1.12, R * 1.02, R * 1.06); this.head.add(back);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 12, 0, Math.PI * 2, 0, Math.PI * .3), hm);
      crown.scale.set(R * 1.1, R * 1.02, R * 1.05); this.head.add(crown);
      // bangs: flat leaf-shaped locks lying on the forehead, tips at the brow line
      const locks = style === 'bob' ? 8 : style === 'curly' ? 9 : 7;
      for (let i = 0; i < locks; i++) {
        const u = (i / (locks - 1) - .5) * 2, lon = u * .95;
        const base = sph(1.0, lon * .8, 1.04), tip = sph(style === 'spiky' ? .2 : .3, lon * (1.05 + (i % 2) * .08), 1.07 + (style === 'spiky' ? .04 : 0));
        tip.y += (i % 2) * .012;
        const len = base.distanceTo(tip), dir = tip.clone().sub(base).normalize();
        const n = base.clone().add(tip).multiplyScalar(.5).normalize(), x = new THREE.Vector3().crossVectors(n, dir).normalize(); n.crossVectors(dir, x).normalize();   // right-handed: x, -dir, n
        const lock = new THREE.Mesh(new THREE.ConeGeometry(style === 'curly' ? .04 : .036, len, 6, 1), hm);
        lock.geometry.translate(0, len / 2, 0); lock.geometry.rotateX(Math.PI);           // base at the origin, tip along -y... then aim it
        const m = new THREE.Matrix4().makeBasis(x, dir.clone().negate(), n); lock.quaternion.setFromRotationMatrix(m);
        lock.position.copy(base); lock.scale.set(1, 1, .4); this.head.add(lock);
      }
      if (style === 'bob' || style === 'curly') [-1, 1].forEach(k => {          // side locks down to the jaw
        const sl = new THREE.Mesh(new THREE.ConeGeometry(.05, .2, 6, 1), hm); sl.position.set(k * R * 1.0, -.03, -.005); sl.rotation.set(Math.PI, 0, -k * .12); sl.scale.set(1, 1, .5); this.head.add(sl); });
    }
    if (opt.beard) {                                             // a pointed wedge that starts BELOW the drawn mouth (the mouth stays visible)
      const len = .22, b = new THREE.Mesh(bendCone(.095, len, [0, .05], 16, 6), M('#ffffff', painted({ base: opt.beard, seed: 67, lines: 9 })));
      b.rotation.x = Math.PI; b.position.set(0, -R * .62 - len / 2 + .015, R * .72); b.scale.set(1, 1, .42); this.head.add(b); this.beard = b;
      [-1, 1].forEach(k => { const m = new THREE.Mesh(new THREE.ConeGeometry(.02, .09, 6), b.material); m.rotation.z = k * 1.9; m.position.set(k * .045, -R * .36, R * .9); m.scale.z = .5; this.head.add(m); });  // mustache ends
    }
    // hat
    const hat = opt.hat || { type: 'none' };
    if (hat.type !== 'none') {
      const hm = M('#ffffff', fabric({ base: hat.color || '#5a3ab0', seed: 71, folds: 10, patches: hat.patches || 0, patchColor: hat.patchColor, pattern: hat.pattern, accent: hat.accent, rep: [2, 1] }), { side: THREE.DoubleSide });
      const grp = this.hat = new THREE.Group(); this.head.add(grp);
      if (hat.type === 'witch') {
        grp.position.y = R * .62; grp.rotation.x = -.12;
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(R * 2.25, R * 2.3, .02, 48), hm); grp.add(brim);
        const cone = new THREE.Mesh(bendCone(R * 1.02, (hat.tall ?? .42), hat.bend || [.1, -.08]), hm); cone.position.y = (hat.tall ?? .42) / 2; grp.add(cone);
        if (hat.band) { const band = new THREE.Mesh(new THREE.CylinderGeometry(R * .99, R * 1.04, .05, 32), M(hat.band)); band.position.y = .035; grp.add(band); }
      } else if (hat.type === 'cap') {                               // a soft pointed cap that flops to one side, with a pompom
        grp.position.y = R * .45; grp.rotation.x = -.1;
        const cone = new THREE.Mesh(bendCone(R * 1.08, hat.tall ?? .34, hat.bend || [.2, -.05], 28, 16), hm); cone.position.y = (hat.tall ?? .34) / 2 - .02; grp.add(cone);
        const rimg = new THREE.Mesh(new THREE.TorusGeometry(R * 1.04, .026, 10, 36), M(hat.band || shade(hat.color || '#c06a30', 1.25))); rimg.rotation.x = Math.PI / 2; rimg.position.y = -.005; grp.add(rimg);
        const pom = new THREE.Mesh(new THREE.IcosahedronGeometry(.045, 1), M(hat.band || '#f2e2c0')); pom.position.set((hat.bend || [.2])[0] + .01, (hat.tall ?? .34) - .1, (hat.bend || [0, -.05])[1]); grp.add(pom);
        if (hat.goggles) { const gg = new THREE.Group(); gg.position.set(0, .05, R * .97); gg.rotation.x = -.2; grp.add(gg);
          [-1, 1].forEach(k => { const lens = new THREE.Mesh(new THREE.CylinderGeometry(.042, .042, .03, 20), M('#b08040')); lens.rotation.x = Math.PI / 2; lens.position.x = k * .05; gg.add(lens);
            const glass = new THREE.Mesh(new THREE.CircleGeometry(.03, 20), new THREE.MeshBasicMaterial({ color: hdr('#9fe8ff', 1.05) })); glass.position.set(k * .05, 0, .016); gg.add(glass); }); }
      } else if (hat.type === 'hood') {
        grp.position.set(0, .01, -.01);
        const hood = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 24, Math.PI / 2 + 1.05, Math.PI * 2 - 2.1, 0, Math.PI * .74), hm);
        hood.scale.set(R * 1.24, R * 1.14, R * 1.16); hood.position.z = -.02; grp.add(hood);
        const tip = new THREE.Mesh(bendCone(R * .55, .2, [0, -.12], 16, 8), hm); tip.position.set(0, R * 1.1, -R * .45); tip.rotation.x = -.6; grp.add(tip);
      }
    }
    this.root.traverse(o => { if (o.isMesh && o.layers.mask === 1) { o.castShadow = true; o.receiveShadow = true; } });
    this.faceMesh.castShadow = this.glowMesh.castShadow = false;
    this._key = '';
    this.face({});
  }
  // redraw the face only when it changes
  face(st) {
    const key = JSON.stringify(st);
    if (key === this._key) return;
    this._key = key;
    drawFace(this.fc.getContext('2d'), st, this.faceLook); this.ft.needsUpdate = true;
    this.glowMesh.visible = drawGlow(this.gc.getContext('2d'), st, this.faceLook); this.gt.needsUpdate = true;
  }
  // p: { x, y, z, yaw, lean (forward, rad), tilt (sideways), hover, squash, head:[yaw, pitch, roll],
  //      armR:[fwd, out, twist], armL:[...], legR, legL (swing, rad), rim:{color, k}, face:{...}, s (scale) }
  pose(p = {}) {
    const r = this.root;
    r.position.set(p.x ?? r.position.x, (p.y ?? 0) + (p.hover ?? 0), p.z ?? r.position.z);
    r.rotation.set(0, p.yaw ?? 0, 0);
    if (p.s) r.scale.setScalar(p.s);
    const sq = p.squash ?? 0;
    this.base.rotation.set(p.lean ?? 0, 0, p.tilt ?? 0);
    this.base.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5);
    const h = p.head || [0, 0, 0]; this.neck.rotation.set(h[1] || 0, h[0] || 0, h[2] || 0, 'YXZ');
    const A = [p.armR || [0, .12, 0], p.armL || [0, .12, 0]];
    this.arms.forEach((a, i) => { const k = i === 0 ? -1 : 1; a.pv.rotation.set(-(A[i][0] || 0), A[i][2] || 0, k * (A[i][1] ?? .12)); });
    this.legs.forEach((l, i) => { l.rotation.x = (i === 0 ? p.legR : p.legL) ?? 0; });
    if (p.rim) { this.rim.color.value.set(p.rim.color ?? this.rim.color.value); this.rim.k.value = p.rim.k ?? 0; }
    if (p.face) this.face(p.face);
    return this;
  }
  // world position of a hand (0 = right, 1 = left), e.g. to put a spark on a wand
  handPos(i = 0, out = new THREE.Vector3()) { this.root.updateMatrixWorld(true); return this.arms[i].hand.getWorldPosition(out); }
  hold(i, obj) { this.arms[i].hand.add(obj); obj.traverse(o => { if (o.isMesh) { o.castShadow = true; } }); return obj; }
}
