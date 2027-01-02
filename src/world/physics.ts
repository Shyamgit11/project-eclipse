import RAPIER from '@dimforge/rapier3d-compat';
export { RAPIER };
export class Physics {
  world: RAPIER.World; static async load() { await RAPIER.init(); return new Physics(); }
  constructor() { this.world = new RAPIER.World({ x: 0, y: -18, z: 0 }); this.world.timestep = 1 / 60; }
  box(x: number, y: number, z: number, hx: number, hy: number, hz: number, ry = 0) { const c = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(.9); if (ry) c.setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }); return this.world.createCollider(c); }
  /** Solid shapes gathered by a Mesher. Slim ones get their own group, so the camera can look past a lamp post. */
  solids(list: number[][], ox = 0, oy = 0, oz = 0) { return list.map(([x, y, z, hx, hy, hz, ry, round]) => { const slim = Math.min(hx, hz) < .3 || y + hy < 1.3, d = round ? RAPIER.ColliderDesc.cylinder(hy, Math.max(.1, hx)) : RAPIER.ColliderDesc.cuboid(Math.max(.04, hx), hy, Math.max(.04, hz)); d.setTranslation(ox + x, oy + y, oz + z).setFriction(.6).setCollisionGroups(slim ? 0x0002ffff : 0x0001ffff); if (ry) d.setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }); return this.world.createCollider(d); }); }
  remove(list: RAPIER.Collider[]) { for (const c of list) this.world.removeCollider(c, false); }
  private body_ = new RAPIER.Capsule(.5, .27);
  /** True if someone could stand with their feet here. */
  free(x: number, y: number, z: number, skip?: RAPIER.RigidBody) { return !this.world.intersectionWithShape({ x, y: y + .86, z }, { x: 0, y: 0, z: 0, w: 1 }, this.body_, undefined, undefined, undefined, skip); }
  /** Distance to the first solid hit, or max. `big` ignores slim things. */
  ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number, skip?: RAPIER.RigidBody, big = false) { const h = this.world.castRay(new RAPIER.Ray({ x, y, z }, { x: dx, y: dy, z: dz }), max, true, undefined, big ? 0xffff0001 : undefined, undefined, skip); return h ? h.timeOfImpact : max; }
}
