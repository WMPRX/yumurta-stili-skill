// kamera.js — the measured camera of masal-stili (analiz/veri/olcu_referans.json, STIL_KITABI.md §2):
//   * a cut every 1.1-3.6 s (median 1.8 s); ALL transitions are hard cuts, no dissolves, no fades
//   * no shot is static: every shot is one smooth move — a slow push (dolly-in) or pull (dolly-out), often with a
//     slight truck, tilt or orbit. Measured: the picture scales about 0.28 % per frame; pushes and pulls are about
//     equally common (33 % / 35 % of frames), panning is small (90th percentile 2 px per frame at 640 wide)
//   * Dutch angles (4-8°) in the magic / chaos moments, a roll that drifts a degree or two through the shot
//   * one shot may accelerate (the climax push from full figure to an extreme close-up in 3.6 s)
//   * camera shake only on impacts (lightning, burst)
import * as THREE from 'three';

export const ease = {
  linear: x => x,
  inOut: x => x * x * (3 - 2 * x),
  out: x => 1 - (1 - x) * (1 - x),
  in: x => x * x,
  accel: x => x * x * x,          // the climax push: slow, then rushing in
};

// shots: [{ t, pos:[from,to], look:[from,to], fov:[from,to], roll:[from,to] (deg), ease, orbit:{ c:[x,y,z], a:[from,to] (deg) } }]
//   a shot lasts until the next shot's t (hard cut). Any pair can be a single value (no change).
//   orbit replaces pos: the camera circles c at pos[0]'s distance and height, from angle a[0] to a[1] (0° = +z side).
export class Shots {
  constructor(shots, { fps = 30 } = {}) { this.s = shots; this.fps = fps; this.kicks = []; }
  kick(t, amp = 1, dur = .35) { this.kicks.push({ t, amp, dur }); return this; }
  index(t) { let i = 0; while (i + 1 < this.s.length && this.s[i + 1].t <= t) i++; return i; }
  at(t) {
    const i = this.index(t), a = this.s[i], t1 = this.s[i + 1]?.t ?? a.end ?? a.t + 2;
    const x = Math.min(1, Math.max(0, (t - a.t) / (t1 - a.t))), e = (ease[a.ease] || ease.linear)(x);
    const pair = (v, d) => v == null ? d : Array.isArray(v) && Array.isArray(v[0]) ? v[0].map((q, k) => q + (v[1][k] - q) * e) : v;
    const num = (v, d) => v == null ? d : Array.isArray(v) ? v[0] + (v[1] - v[0]) * e : v;
    let pos = pair(a.pos, [0, 1, 3]);
    const look = pair(a.look, [0, 1, 0]);
    if (a.orbit) {
      const c = a.orbit.c, p0 = Array.isArray(a.pos[0]) ? a.pos[0] : a.pos, ang = num(a.orbit.a, 0) * Math.PI / 180;
      const r = a.orbit.r != null ? num(a.orbit.r) : Math.hypot(p0[0] - c[0], p0[2] - c[2]);      // orbit.r: [from, to] pushes in while circling
      pos = [c[0] + Math.sin(ang) * r, num(a.orbit.y, p0[1]), c[2] + Math.cos(ang) * r];
    }
    let fov = num(a.fov, 40), roll = num(a.roll, 0);
    // impact shake: decays over its duration, flips every frame (like a hand-held hit)
    let sx = 0, sy = 0;
    for (const k of this.kicks) { const age = t - k.t; if (age >= 0 && age < k.dur) { const f = Math.round(age * this.fps), d = (1 - age / k.dur) * k.amp;
      sx += d * .025 * (f % 2 ? -1 : 1) * Math.sin(f * 1.7 + 1); sy += d * .018 * Math.cos(f * 2.3); roll += d * .8 * (f % 2 ? 1 : -1); } }
    return { i, pos: [pos[0] + sx, pos[1] + sy, pos[2]], look, fov, roll, x };
  }
  apply(cam, t) {
    const s = this.at(t);
    cam.position.set(...s.pos); cam.up.set(0, 1, 0); cam.lookAt(...s.look);
    if (s.roll) cam.rotateZ(s.roll * Math.PI / 180);
    cam.fov = s.fov; cam.updateProjectionMatrix();
    return s;
  }
}
