import * as THREE from 'three';
const C = new THREE.Color(), E = new THREE.Euler(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), N3 = new THREE.Matrix3();
export type Mat = { m?: number; r?: number; e?: number; night?: number };
const F = [[1, 0, 0, 0, 0, -1], [-1, 0, 0, 0, 0, 1], [0, 1, 0, 1, 0, 0], [0, -1, 0, 1, 0, 0], [0, 0, 1, 1, 0, 0], [0, 0, -1, -1, 0, 0]];
const SHAPES = new Map<string, THREE.BufferGeometry>();
/** Keeps shapes that repeat all over the city, so each is worked out once. */
export const shape = (k: string, f: () => THREE.BufferGeometry) => { let g = SHAPES.get(k); if (!g) { if (SHAPES.size > 600) SHAPES.clear(); SHAPES.set(k, g = f()); } return g; };
/** Collects boxes, cylinders and quads into single merged buffers so a whole block draws in a handful of calls. */
export class Mesher {
  p: number[] = []; n: number[] = []; c: number[] = []; a: number[] = []; i: number[] = [];
  fp: number[] = []; fn: number[] = []; fu: number[] = []; fb: number[] = []; fi: number[] = [];
  sp: number[] = []; sn: number[] = []; su: number[] = []; si: number[] = []; pp: number[] = []; pn: number[] = []; pu: number[] = []; pi: number[] = [];
  /** When set, every shape standing at body height is also noted here, so what looks solid is solid. Each entry: x, y, z, half sizes, turn, and 1 for round. */
  solid: number[][] | null = null;
  private stop(x: number, y: number, z: number, hx: number, hy: number, hz: number, ry: number, round: number) { if (this.solid && y - hy < 1.5 && y + hy > .5 && Math.max(hx, hz) > .03) this.solid.push([x, y, z, hx, hy, hz, ry, round]); }
  box(x: number, y: number, z: number, sx: number, sy: number, sz: number, col: string, o: Mat = {}, ry = 0) {
    this.stop(x, y, z, sx / 2, sy / 2, sz / 2, ry, 0);
    C.set(col); const s = Math.sin(ry), k = Math.cos(ry), h = [sx / 2, sy / 2, sz / 2];
    for (const [nx, ny, nz, ux, uy, uz] of F) { const b = this.p.length / 3, vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
      for (const [a, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = (nx + ux * a + vx * d) * h[0], ly = (ny + uy * a + vy * d) * h[1], lz = (nz + uz * a + vz * d) * h[2]; this.p.push(x + lx * k + lz * s, y + ly, z - lx * s + lz * k); this.n.push(nx * k + nz * s, ny, -nx * s + nz * k); this.c.push(C.r, C.g, C.b); this.a.push(o.m || 0, o.r ?? .7, o.e || 0, o.night || 0); }
      this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  }
  geo(g: THREE.BufferGeometry, col: string, o: Mat = {}, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1) {
    C.set(col); M.compose(V1.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Array.isArray(s) ? V2.set(...s) : V2.set(s, s, s)); N3.getNormalMatrix(M); const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length, b = this.p.length / 3, e = M.elements, q = N3.elements, mm = o.m || 0, rr = o.r ?? .7, ee = o.e || 0, nn = o.night || 0;
    for (let k = 0; k < n; k += 3) { const x = P[k], y = P[k + 1], z = P[k + 2], a = N[k], c = N[k + 1], d = N[k + 2]; this.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); const u = q[0] * a + q[3] * c + q[6] * d, v = q[1] * a + q[4] * c + q[7] * d, w = q[2] * a + q[5] * c + q[8] * d, l = 1 / (Math.sqrt(u * u + v * v + w * w) || 1); this.n.push(u * l, v * l, w * l); this.c.push(C.r, C.g, C.b); this.a.push(mm, rr, ee, nn); }
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(b + g.index.getX(k)); else for (let k = 0; k < n / 3; k++) this.i.push(b + k);
  }
  cyl(x: number, y: number, z: number, r1: number, r2: number, h: number, col: string, o: Mat = {}, seg = 10) { this.stop(x, y + h / 2, z, Math.max(r1, r2), h / 2, Math.max(r1, r2), 0, 1); this.geo(shape(`c${r1},${r2},${h},${seg}`, () => new THREE.CylinderGeometry(r1, r2, h, seg)), col, o, x, y + h / 2, z); }
  /** Four facade walls; uv is in metres so the shader can lay out storeys. */
  walls(x: number, y0: number, z: number, w: number, d: number, h: number, style: number, seed: number, lit: number, shop: number) {
    const f = [[1, 0, w / 2, d], [-1, 0, w / 2, d], [0, 1, d / 2, w], [0, -1, d / 2, w]]; for (const [nx, nz, off, len] of f) { const b = this.fp.length / 3, tx = nz, tz = -nx, u0 = Math.floor(seed * 40) * 13; for (const [a, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { this.fp.push(x + nx * off + tx * a * len / 2, y0 + v * h, z + nz * off + tz * a * len / 2); this.fn.push(nx, 0, nz); this.fu.push(u0 + (a + 1) * len / 2, y0 - .15 + v * h); this.fb.push(style, seed, lit, shop); } this.fi.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  }
  private quad(P: number[], N: number[], U: number[], I: number[], x: number, y: number, z: number, w: number, h: number, ry: number, uv: number[]) { const b = P.length / 3, k = Math.cos(ry), s = Math.sin(ry); for (const [a, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + a * w / 2 * k, y + v * h / 2, z - a * w / 2 * s); N.push(s, 0, k); U.push(a < 0 ? uv[0] : uv[2], v < 0 ? uv[1] : uv[3]); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  sign(id: number, x: number, y: number, z: number, w: number, ry: number) { const u = (id % 2) * .5, v = 1 - ((id >> 1) + 1) / 8; this.quad(this.sp, this.sn, this.su, this.si, x, y, z, w, w / 4, ry, [u, v, u + .5, v + .125]); this.box(x - Math.sin(ry) * .07, y, z - Math.cos(ry) * .07, w + .12, w / 4 + .12, .1, '#151515', { r: .5, m: .6 }, ry); }
  poster(id: number, x: number, y: number, z: number, w: number, ry: number) { const u = (id % 4) / 4, v = 1 - ((id >> 2) + 1) / 2; this.quad(this.pp, this.pn, this.pu, this.pi, x, y, z, w, w * 2, ry, [u, v, u + .25, v + .5]); }
  static mk(p: number[], n: number[], i: number[], ex: [string, number[], number][]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); for (const [k, a, s] of ex) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(i, 1) : new THREE.Uint16BufferAttribute(i, 1)); g.computeBoundingSphere(); return g; }
  props() { return Mesher.mk(this.p, this.n, this.i, [['color', this.c, 3], ['aM', this.a, 4]]); } facade() { return Mesher.mk(this.fp, this.fn, this.fi, [['uv', this.fu, 2], ['aB', this.fb, 4]]); } signs() { return Mesher.mk(this.sp, this.sn, this.si, [['uv', this.su, 2]]); } posters() { return Mesher.mk(this.pp, this.pn, this.pi, [['uv', this.pu, 2]]); }
}
