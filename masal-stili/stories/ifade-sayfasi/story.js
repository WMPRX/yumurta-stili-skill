// ifade-sayfasi — one page with every character of a story in every expression, under even, neutral light.
// Look at it before you render: a face that reads badly here reads badly in the film.
//   node render.mjs ifade-sayfasi --cast=<story> --stills=0      (the story must export CAST = { key: chibiOptions })
import * as THREE from 'three';
import { Chibi } from '../../engine/src/chibi.js';
import { project } from '../../engine/src/fx.js';

export const NAME = 'ifade-sayfasi', DUR = 1, FPS = 30, WORDS = false, SIZE = [1920, 1080];
export const FACES = [
  ['dot', { eyes: 'dot', mouth: 'smile' }],
  ['half', { eyes: 'half', mouth: 'cat', brows: 'angry' }],
  ['wide', { eyes: 'wide', mouth: 'open', open: .6, sweat: 2, stress: 1, brows: 'up' }],
  ['happy', { eyes: 'happy', mouth: 'open', open: .5, blush: 1 }],
  ['star', { eyes: 'star', mouth: 'open', open: .8, blush: 1, brows: 'raised' }],
  ['squint', { eyes: 'squint', mouth: 'grin', open: .8, brows: 'angry' }],
  ['teeth', { eyes: 'dot', mouth: 'teeth', brows: 'angry', anger: 1 }],
  ['glow', { eyes: 'glow', mouth: 'grin', open: .4, brows: 'angry' }],
  ['wavy', { eyes: 'wide', mouth: 'wavy', sweat: 1, brows: 'up' }],
  ['closed', { eyes: 'closed', mouth: 'line' }],
];
const cast = [];
export async function setup({ scene, cam }) {
  const name = new URLSearchParams(location.search).get('cast') || 'kazan';
  const { CAST } = await import(`../${name}/story.js`);
  scene.background = new THREE.Color('#2a2238');
  scene.add(new THREE.HemisphereLight('#c8c0ff', '#5a3a4a', 1.4));
  const d = new THREE.DirectionalLight('#fff0dc', 2.2); d.position.set(2, 3, 5); scene.add(d);
  const keys = Object.keys(CAST), rows = keys.length, cols = FACES.length;
  keys.forEach((k, r) => FACES.forEach(([, f], c) => {
    const ch = new Chibi(scene, { ...CAST[k], hat: { type: 'none' } });
    ch.pose({ x: (c - (cols - 1) / 2) * .42, y: (rows - 1 - r) * .44 - .87, z: 0, face: f });
    ch.base.children.forEach(o => { o.visible = o === ch.neck; }); cast.push(ch);     // heads only
  }));
  const cy = (rows - 1) * .22 + .05; cam.fov = 14; cam.position.set(0, cy, 10.5); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix();
}
export function frame() { return { vignette: .2, bloom: .3, sat: 1.05 }; }
export function overlay(g, t, { W, H, cam }) {
  g.font = `600 ${Math.round(H * .024)}px sans-serif`; g.fillStyle = '#efe6ff'; g.textAlign = 'center';
  const top = cast[0].root.position.y + 1.12;
  FACES.forEach(([n], c) => { const p = project([cast[c].root.position.x, top, 0], cam, W, H); g.fillText(n, p[0], p[1]); });
}
