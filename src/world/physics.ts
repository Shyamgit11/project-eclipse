import RAPIER from '@dimforge/rapier3d-compat';
export { RAPIER };
export class Physics {
  world: RAPIER.World; static async load() { await RAPIER.init(); return new Physics(); }
  constructor() { this.world = new RAPIER.World({ x: 0, y: -18, z: 0 }); this.world.timestep = 1 / 60; }
  box(x: number, y: number, z: number, hx: number, hy: number, hz: number, ry = 0) { const c = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(.9); if (ry) c.setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }); return this.world.createCollider(c); }
  /** Distance to the first solid hit, or max. */
  ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number, skip?: RAPIER.RigidBody) { const h = this.world.castRay(new RAPIER.Ray({ x, y, z }, { x: dx, y: dy, z: dz }), max, true, undefined, undefined, undefined, skip); return h ? h.timeOfImpact : max; }
}
