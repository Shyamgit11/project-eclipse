import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { patch } from '../gfx/uniforms';
import { echoMat } from '../gfx/materials';
export type Model = 'aiden' | 'lena' | 'renn' | 'bask' | 'officer';
const src: Record<string, THREE.Group> = {}, tex: Record<string, THREE.Texture> = {}, clips: Record<string, THREE.AnimationClip> = {}, mats = new Map<string, THREE.Material>();
export const SKINS = ['#d3a184', '#b98462', '#8f5f43', '#6a432f', '#4a2e21', '#e0b79b'];
export async function loadActors(tick: (n: number) => void) {
  const L = new GLTFLoader(), T = new THREE.TextureLoader(), M: Model[] = ['aiden', 'lena', 'renn', 'bask', 'officer'], O = ['aiden_0', 'aiden_1', 'aiden_2', 'aiden_3', 'renn_0', 'renn_1', 'renn_2', 'lena_0', 'lena_1', 'lena_2', 'bask_0', 'bask_1', 'officer_0']; let n = 0; const total = M.length + O.length + 1, d = () => tick(++n / total);
  await Promise.all([...M.map(async m => { src[m] = (await L.loadAsync(`models/${m}.glb`)).scene; d(); }), ...O.map(async o => { const t = await T.loadAsync(`tex/${o}.webp`); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; tex[o] = t; d(); }), (async () => { for (const a of (await L.loadAsync('models/clips.glb')).animations) clips[a.name] = a; d(); })()]);
}
function material(m: any, model: string, outfit: string, skin: string, hair: string) {
  const n = m.name as string, k = [n, model, outfit, skin, hair].join(); if (mats.has(k)) return mats.get(k); const c = m.clone(); c.name = n; c.metalness = 0;
  if (n === 'body' && model !== 'officer') { c.color.set(skin); c.roughness = .52; } if (/garment_(male|female)|^body/.test(n) && (n !== 'body' || model === 'officer')) { c.map = tex[outfit]; c.color.set('#fff'); c.roughness = model === 'officer' ? .55 : .86; } if (/hair|brows/.test(n)) { c.color.set(hair); c.alphaTest = .35; c.transparent = false; c.roughness = .6; } if (/shoes/.test(n)) c.color.set(model === 'aiden' ? '#4a4340' : '#8a857c'); c.envMapIntensity = .9;
  patch(c, 'actor-' + (n === 'body' && model !== 'officer' ? 'skin' : 'cloth') + (c.map ? 'm' : '') + (c.alphaTest ? 'a' : ''), n === 'body' && model !== 'officer' ? { f: [['#include <map_fragment>', '#include <map_fragment>\n { float q=texture2D(uNoise,vViewPosition.xy*.9).b; diffuseColor.rgb*=vec3(1.)+vec3(.05,-.03,-.04)*(q-.5); }'], ['#include <emissivemap_fragment>', '{ float nv=abs(dot(normalize(vViewPosition),normal)); totalEmissiveRadiance+=diffuseColor.rgb*vec3(.30,.09,.05)*pow(1.-nv,2.)*(.12+.5*length(uSunCol)*(1.-uNight)); }']] } : {}); mats.set(k, c); return c;
}
/** A person: shared skeleton, shared clips, own outfit and mixer. */
export class Rig {
  g = new THREE.Group(); body: THREE.Object3D; mixer: THREE.AnimationMixer; acts: Record<string, THREE.AnimationAction> = {}; cur = ''; small: THREE.Object3D[] = []; bones: Record<string, THREE.Bone> = {}; acc = 0; nod = 0; nodT = 0; dist = 0; shade: any[] = []; shaded = true; echo?: THREE.ShaderMaterial;
  constructor(public model: Model, outfit: string, o: { skin?: string; hair?: string; h?: number; ghost?: boolean } = {}) {
    this.body = clone(src[model]); this.body.scale.setScalar(o.h || 1); this.g.add(this.body); if (o.ghost) this.echo = echoMat();
    this.body.traverse((m: any) => { if (m.isBone) this.bones[m.name] = m; if (!m.isMesh) return; if (this.echo) { if (/eyes|lash|brow/.test(m.material.name)) m.visible = false; m.material = this.echo; m.castShadow = false; } else { if (/eyes|lash|brows/.test(m.material.name)) this.small.push(m); m.material = material(m.material, model, outfit, o.skin || SKINS[0], o.hair || '#6b5a4a'); m.castShadow = !/eyes|lash|brow/.test(m.material.name); if (m.castShadow) this.shade.push(m); m.receiveShadow = true; } m.frustumCulled = false; });
    // A hidden figure has no need of 65 fresh bone matrices, three times a frame.
    const g = this.g, up = g.updateMatrixWorld; g.updateMatrixWorld = function (f) { if (this.visible) up.call(this, f); };
    this.mixer = new THREE.AnimationMixer(this.body); this.play('Idle_Loop', 0); this.mixer.setTime(Math.random() * 2);
  }
  play(n: string, fade = .22, speed = 1, once = false) { const c = clips[n]; if (!c) return; let a = this.acts[n]; if (!a) a = this.acts[n] = this.mixer.clipAction(c); a.timeScale = speed; if (this.cur === n) return; const p = this.acts[this.cur]; a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.timeScale = speed; a.play(); if (p && fade > 0) p.crossFadeTo(a, fade, false); else if (p) p.stop(); this.cur = n; }
  /** Animation rate falls with distance, which is where crowds usually cost the most. */
  update(dt: number, dist = 0) { this.dist = dist; const sh = dist < 26; if (sh !== this.shaded) { this.shaded = sh; for (const m of this.shade) m.castShadow = sh; } this.acc += dt; const step = dist > 45 ? .1 : dist > 22 ? .05 : 0; if (this.acc >= step) { this.mixer.update(this.acc); this.acc = 0; this.nod += (this.nodT - this.nod) * .1; if (Math.abs(this.nod) > .01) { this.bones.neck_01?.rotateX(this.nod * .4); this.bones.Head?.rotateX(this.nod * .6); } } const s = dist < 11; for (const o of this.small) o.visible = s; }
  dispose() { this.g.removeFromParent(); this.mixer.stopAllAction(); this.echo?.dispose(); }
}
