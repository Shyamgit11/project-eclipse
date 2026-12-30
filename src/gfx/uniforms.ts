import * as THREE from 'three';
const v = <T>(value: T) => ({ value });
/** Uniforms shared by every world material, so weather and time change everything together. */
export const U = {
  uFlip: v(1), uTime: v(0), uNoise: v<THREE.Texture>(null), uSunDir: v(new THREE.Vector3(0, 1, 0)), uSunCol: v(new THREE.Color()),
  uFogCol: v(new THREE.Color()), uZenith: v(new THREE.Color()), uFogDen: v(0.003), uFogFall: v(0.02), uCloud: v(0.4), uStars: v(0),
  uWet: v(0), uRain: v(0), uWind: v(0.3), uNight: v(0), uHour: v(12), uFlash: v(0), uIndoor: v(0), uCorona: v(0),
};
export const P = 96, ROAD = 8, WALK = 5; // block pitch, half carriageway, pavement width
export const DECL = /* glsl */`
uniform float uFlip,uTime,uFogDen,uFogFall,uCloud,uStars,uWet,uRain,uWind,uNight,uHour,uFlash,uIndoor,uCorona;
uniform vec3 uSunDir,uSunCol,uFogCol,uZenith; uniform sampler2D uNoise;
float h11(float n){ return fract(sin(n)*43758.5453); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }`;
export const FOG = /* glsl */`
vec3 airColor(vec3 d){ float s=max(dot(d,uSunDir),0.); return uFogCol+uSunCol*(pow(s,5.)*.28+pow(s,40.)*.4)+vec3(.55,.62,.7)*uFlash*.5; }
vec3 applyFog(vec3 col, vec3 p){ p.y*=uFlip; vec3 r=p-cameraPosition; float d=length(r); vec3 n=r/max(d,.001); float k=n.y*uFogFall*d; float t=abs(k)>1e-3?(1.-exp(-k))/k:1.;
  float a=uFogDen*exp(-max(cameraPosition.y,0.)*uFogFall)*d*t; float f=(1.-exp(-a))*(1.-uIndoor); return mix(col,airColor(vec3(n.x,max(n.y,0.),n.z)),clamp(f,0.,1.)); }`;
type Opt = { uniforms?: any; vHead?: string; fHead?: string; v?: [string, string][]; f?: [string, string][] };
/** Adds the shared uniforms, world position and height fog to a standard material, plus per-material edits. */
export function patch<T extends THREE.Material>(mat: T, key: string, o: Opt = {}): T {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, o.uniforms || {}); let a = sh.vertexShader, b = sh.fragmentShader;
    a = a.replace('#include <common>', `#include <common>\n${DECL}\nvarying vec3 vWP;\n${o.vHead || ''}`).replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        w=instanceMatrix*w;
      #endif
      vWP=(modelMatrix*w).xyz; }`);
    b = b.replace('#include <common>', `#include <common>\n${DECL}\n${FOG}\nvarying vec3 vWP;\n${o.fHead || ''}`).replace('#include <fog_fragment>', 'gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWP);');
    for (const [x, y] of o.v || []) a = a.replace(x, y); for (const [x, y] of o.f || []) b = b.replace(x, y);
    sh.vertexShader = a; sh.fragmentShader = b;
  };
  mat.customProgramCacheKey = () => key; return mat;
}
