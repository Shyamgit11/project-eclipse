import * as THREE from 'three';
import { DECL, FOG, P, ROAD, U, patch } from './uniforms';
import { groundTex, posterTex, signTex } from './textures';

/** Props: colour, metalness, roughness and glow per vertex. aM.w > 0 glows only after dark. */
export const propMat = () => patch(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1 }), 'prop', {
  vHead: 'attribute vec4 aM; varying vec4 vM;', fHead: 'varying vec4 vM;', v: [['#include <color_vertex>', '#include <color_vertex>\n vM=aM;']],
  f: [['#include <roughnessmap_fragment>', 'float up=smoothstep(.6,.95,normalize(cross(dFdx(vWP),dFdy(vWP))).y*uFlip); float roughnessFactor=mix(vM.y,vM.y*.45,uWet*(1.-uIndoor)*(.35+.65*up)); diffuseColor.rgb*=mix(1.,.68,uWet*up*(1.-uIndoor)*(1.-vM.x)); { float n=texture2D(uNoise,vWP.xz*.09+vWP.y*.13).g; diffuseColor.rgb*=.86+.28*n; roughnessFactor=clamp(roughnessFactor*(.85+.3*n),.04,1.); }'], ['#include <metalnessmap_fragment>', 'float metalnessFactor=vM.x;'],
    ['#include <emissivemap_fragment>', 'totalEmissiveRadiance=vColor.rgb*vM.z*mix(1.,mix(.04,1.,uNight),step(.5,vM.w));']] });

/** Buildings. The whole facade is procedural: frames, glass, blinds and a ray-traced room behind every window. */
export const facadeMat = () => patch(new THREE.MeshStandardMaterial({ roughness: .7, metalness: 0 }), 'facade', {
  vHead: 'attribute vec4 aB; varying vec4 vB; varying vec2 vF; varying vec3 vNW;', fHead: `varying vec4 vB; varying vec2 vF; varying vec3 vNW; float gGlass; vec3 gRoom;
   float bx(float x,float a,float b,float w){ return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x)); }`,
  v: [['#include <begin_vertex>', '#include <begin_vertex>\n vB=aB; vF=uv; vNW=normalize(mat3(modelMatrix)*normal); vNW.y*=uFlip;']],
  f: [['#include <map_fragment>', `
    float st=vB.x, sd=vB.y; bool shop=vF.y<4.4&&vB.w>.5; vec2 cs=shop?vec2(4.,4.4):st<.5?vec2(1.6,3.8):st<1.5?vec2(3.2,3.5):st<2.5?vec2(2.2,3.8):vec2(4.6,3.3);
    vec2 g=vF/cs, id=floor(g), f=g-id, fw=fwidth(g); float far=smoothstep(.25,.9,max(fw.x,fw.y));
    vec4 m=shop?vec4(.04,.96,.12,.80):st<.5?vec4(.035,.965,.20,.985):st<1.5?vec4(.2,.8,.24,.84):st<2.5?vec4(.16,.84,.05,.93):vec4(.07,.93,.12,.9);
    float win=bx(f.x,m.x,m.y,fw.x*.6)*bx(f.y,m.z,m.w,fw.y*.6); float mull=st>2.5||shop?1.-bx(f.x,.49,.51,fw.x)*.9:1.; win*=mull; float avg=(m.y-m.x)*(m.w-m.z); gGlass=mix(win,avg,far);
    vec3 wall=st<.5?vec3(.30,.32,.32):st<1.5?mix(vec3(.50,.47,.42),vec3(.36,.29,.24),step(.55,sd)):st<2.5?vec3(.16,.165,.17):mix(vec3(.60,.58,.53),vec3(.40,.43,.41),step(.5,sd)); if(shop) wall=vec3(.09,.09,.092);
    float n1=texture2D(uNoise,vF*.031+sd*7.).r,n2=texture2D(uNoise,vec2(vF.x*.35,vF.y*.02)+sd).g; wall*=.74+.4*n1; wall*=1.-.32*smoothstep(.45,.8,n2)*(st>.5?1.:.4); // streaks of weather
    float seam=(1.-smoothstep(.0,fw.y*1.5+.008,abs(f.y-.02)))*(1.-far); wall*=1.-.45*seam;
    vec3 N=normalize(vNW),T=normalize(vec3(-N.z,0.,N.x)); vec3 eye=vec3(cameraPosition.x,cameraPosition.y*uFlip,cameraPosition.z),pw=vec3(vWP.x,vWP.y*uFlip,vWP.z),r=normalize(pw-eye);
    vec3 d=vec3(dot(r,T)/cs.x,r.y/cs.y,-dot(r,N)/(shop?7.:5.)); vec3 o=vec3(f,0.); vec3 tt=(step(0.,d)-o)/(abs(d)+1e-4)*sign(d+1e-6); float th=min(tt.x,min(tt.y,tt.z)); vec3 hp=o+d*th;
    float rid=h21(id+sd*91.7),rid2=h21(id*1.7+sd*13.1); float hourLit=shop?mix(.25,.95,smoothstep(.2,.5,uNight)*(1.-smoothstep(23.2,23.9,uHour))):mix(.10,vB.z,smoothstep(.15,.8,uNight)*(uHour>1.&&uHour<5.?.35:1.)); float lit=step(rid,hourLit);
    vec3 lamp=rid2<.55?vec3(1.,.72,.42):rid2<.85?vec3(1.,.88,.70):rid2<.94?vec3(.70,.86,.82):vec3(1.,.42,.28); if(shop) lamp=mix(vec3(1.,.80,.55),vec3(1.,.9,.78),rid2);
    vec3 rc=tt.z<=th+1e-4?mix(vec3(.55,.5,.44),vec3(.42,.46,.45),rid2):tt.y<=th+1e-4?(d.y>0.?vec3(.8):vec3(.20,.15,.11)):vec3(.46,.43,.39);
    if(tt.z<=th+1e-4){ vec2 q=hp.xy; float fur=step(q.y,.2+.35*h21(vec2(floor(q.x*4.+rid*9.),rid2*31.))); rc=mix(rc,vec3(.12,.10,.09),fur*.85); if(shop){ float kind=fract(rid*7.3); if(kind<.45){ float rows=4.; vec2 sc=vec2(9.,rows); float sh=step(.9,fract(q.y*rows)); float it=h21(floor(q*sc)+rid); float body=step(fract(q.y*rows),.25+.5*it)*step(.12,fract(q.x*9.)); rc=mix(rc*.7,mix(vec3(.70,.34,.20),mix(vec3(.75,.68,.52),vec3(.22,.34,.30),step(.6,it)),step(.35,it)),body*.8); rc=mix(rc,vec3(.16,.12,.09),sh); } else if(kind<.75){ float pn=step(abs(q.x-.5),.34)*step(abs(q.y-.55),.24); rc=mix(rc,mix(vec3(.62,.20,.12),vec3(.12,.17,.16),step(.6,kind)),pn); rc=mix(rc,vec3(.14,.10,.08),step(q.y,.28)); } else { rc*=.75+.35*step(.5,fract(q.x*7.)); rc=mix(rc,vec3(.10,.08,.07),step(length((q-vec2(.3+.4*rid2,.36))*vec2(1.6,.55)),.17)); } } }
    float gl=1.2/(1.+6.*dot(hp-vec3(.5,.95,.5),hp-vec3(.5,.95,.5))); float strip=(tt.y<=th+1e-4&&d.y>0.)?smoothstep(.12,.08,abs(hp.z-.5))*3.:0.;
    gRoom=rc*lamp*(gl+strip)*lit*(shop?1.5:1.)*mix(.35,1.15,uNight)+rc*.035*(1.-uNight);
    float bl=shop?0.:step(.62,rid2)*step(1.-(.15+.75*rid)*(m.w-m.z)-(1.-m.w),f.y); gRoom=mix(gRoom,vec3(.62,.58,.5)*(lit*lamp*.35*mix(.4,1.,uNight)+.10*(1.-uNight)),bl*.92);
    vec3 far3=lamp*.42*hourLit*mix(.25,1.,uNight)*step(rid,hourLit*1.0); gRoom=mix(gRoom,vec3(.42,.32,.22)*hourLit*mix(.2,.9,uNight),far*.85);
    diffuseColor.rgb=mix(wall,vec3(.02,.026,.026),gGlass);`],
    ['#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.86,.5,uWet*.7),.05,gGlass);'], ['#include <metalnessmap_fragment>', 'float metalnessFactor=0.;'],
    ['#include <normal_fragment_maps>', 'if(gGlass>.5){ vec2 wb=(texture2D(uNoise,floor(vF/cs)*.37+vF*.02).rg-.5)*.012; normal=normalize(normal+vec3(wb,0.)); }'],
    ['#include <emissivemap_fragment>', `{ float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),4.); totalEmissiveRadiance=gRoom*gGlass*(1.-.8*fr)*1.15; float str=exp(-vF.y*.16)*uNight; totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.48)*str*.55*(1.-gGlass); }`],
    ['#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor=mix(material.specularColor,vec3(.16,.175,.17),gGlass);']] });

export const R = { uRefl: { value: null as THREE.Texture }, uRes: { value: new THREE.Vector2(1, 1) }, uReflOn: { value: 1 } };
/** Streets and pavements in one shader: markings, pavers, lamp pools, puddles and roughness-aware planar reflections. */
export function groundMat() {
  const g = groundTex(), m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, normalMap: g.normal, normalScale: new THREE.Vector2(.4, .4), envMapIntensity: .55 });
  return patch(m, 'ground', { uniforms: { ...R, uH: { value: g.height } }, v: [['#include <uv_vertex>', 'vec3 wq=(modelMatrix*vec4(position,1.)).xyz; vNormalMapUv=vec2(wq.x,-wq.z)/3.;']],
    fHead: `uniform sampler2D uRefl,uH; uniform vec2 uRes; uniform float uReflOn; float pud,wetF; vec2 ripN;
      float ln(float x,float c,float w){ float a=fwidth(x)+.003; return smoothstep(w+a,w-a,abs(x-c)); }
      vec2 ripple(vec2 p,float t){ vec2 c=floor(p),f=fract(p)-.5; float a=h21(c),b=h21(c+17.),z=h21(c+41.); float k=fract(t+z); vec2 q=f-(vec2(a,b)-.5)*.5; float d=length(q); return q/max(d,.001)*sin((d-k*.42)*46.)*smoothstep(.07,0.,abs(d-k*.42))*(1.-k); }`,
    f: [['#include <map_fragment>', `
      vec2 w=vWP.xz; float P=${P}.,RW=${ROAD}.; vec2 c=mod(w+P*.5,P)-P*.5; /* centre of nearest road lines at multiples of P, offset half */ vec2 e=mod(w,P)-P*.5; vec2 ae=abs(e); /* distance from road centre lines at (k+.5)P */
      vec4 nz=texture2D(uNoise,w/61.),nz2=texture2D(uNoise,w/13.); vec2 hg=texture2D(uH,vec2(w.x,-w.y)/3.).rg; bool walk=vWP.y*uFlip>.07; vec3 col;
      if(walk){ vec2 q=w/vec2(1.2,.6); q.x+=.5*mod(floor(q.y),2.); vec2 pf=fract(q),pw2=fwidth(q); float j=smoothstep(.0,.018+pw2.x,min(pf.x,1.-pf.x))*smoothstep(0.,.03+pw2.y,min(pf.y,1.-pf.y)); j=mix(j,.93,smoothstep(.2,.7,max(pw2.x,pw2.y))); float t=h21(floor(q)); col=mix(vec3(.30,.29,.27),vec3(.40,.385,.36),t)*(.8+.35*nz2.b)*mix(.45,1.,j); vec2 ed=P*.5-abs(mod(w+P*.5,P)-P*.5); }
      else { col=vec3(.052,.052,.054)+hg.x*.03+(hg.y-.5)*.035; col*=.75+.5*nz.g; bool inX=ae.y<RW,inZ=ae.x<RW; float mk=0.;
        if(!(inX&&inZ)){ float a=inZ?e.x:e.y,l=inZ?w.y:w.x,q=inZ?ae.y:ae.x; float dash=smoothstep(0.,.03,.25-abs(mod(l,8.)/8.-.5)); float open=step(RW+6.5,q); mk=max(max(ln(abs(a),.18,.06)*open,ln(abs(a),3.9,.06)*dash*open),ln(abs(a),7.55,.05)); mk=max(mk,step(RW+1.2,q)*step(q,RW+4.6)*step(.5,fract(a*.9))*step(abs(a),7.2)); mk=max(mk,step(RW+5.6,q)*step(q,RW+6.)*step(.2,-a*sign(inZ?e.y:-e.x))*step(abs(a),7.4)); }
        mk*=.55+.45*smoothstep(.25,.6,nz2.b); col=mix(col,vec3(.60,.59,.55),mk*.85); float tr=exp(-pow((abs(abs(min(ae.x,ae.y)-3.9)-1.9)-.8)*2.2,2.)); col*=1.-.2*tr; }
      wetF=uWet*(1.-uIndoor); pud=smoothstep(.80-wetF*.32,.88-wetF*.28,nz.r*.75+nz2.g*.25)*smoothstep(.05,.4,wetF)*(walk?.75:1.); col*=mix(1.,.5,max(wetF*.8,pud)); diffuseColor.rgb=col;
      ripN=vec2(0.); if(uRain>.02&&distance(vWP,cameraPosition)<38.) ripN=(ripple(w*2.1,uTime*1.3)+ripple(w*3.3+7.3,uTime*1.7+.4))*uRain;`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.80+.15*nz2.b,.42,wetF); roughnessFactor=mix(roughnessFactor,.04,pud);'],
      ['#include <normal_fragment_maps>', 'vec3 fN=normal;\n#include <normal_fragment_maps>\n normal=normalize(mix(normal,fN,max(pud,wetF*.5))); normal=normalize(normal+(viewMatrix*vec4(ripN.x,0.,ripN.y,0.)).xyz*.35*max(pud,.2*wetF));'],
      ['#include <opaque_fragment>', `
        { float L=0.; vec2 q=vWP.xz; for(int i=0;i<2;i++){ vec2 r=i==0?q:q.yx; float a=mod(r.x,P)-P*.5; float s=mod(r.y+P*.5,24.)-12.; float inter=abs(mod(r.y,P)-P*.5); float dl=abs(abs(a)-7.6); float d2=dl*dl+s*s+42.; L+=330./(d2*sqrt(d2))*step(abs(a),24.)*smoothstep(6.,14.,inter); } outgoingLight+=diffuseColor.rgb*vec3(1.,.78,.54)*L*uNight*(1.-uIndoor)*2.0; }
        if(uReflOn>.5){ vec3 VN=(vec4(normal,0.)*viewMatrix).xyz; vec3 v=normalize(cameraPosition-vWP); float fr=mix(.02,.05,wetF)+.95*pow(1.-max(v.y,0.),5.); float ds=length(cameraPosition-vWP); vec2 suv=gl_FragCoord.xy/uRes+vec2(VN.x,-abs(VN.z)*.6)*(.08+1./ds)*mix(.9,.5,pud); float lod=roughnessFactor*6.5; vec3 rf=vec3(0.); float wt=0.;
          for(int i=-2;i<=2;i++){ float k=1.-abs(float(i))*.28; rf+=textureLod(uRefl,clamp(suv+vec2(0.,float(i)*.022*roughnessFactor),.001,.999),lod).rgb*k; wt+=k; } float str=mix(.08,.8,wetF)*(1.-roughnessFactor*.55); str=mix(str,1.,pud); outgoingLight=mix(outgoingLight,rf/wt,clamp(fr*str,0.,1.)); }
        #include <opaque_fragment>`]] });
}
export function signMat() { const t = signTex(); return patch(new THREE.MeshStandardMaterial({ color: '#111', emissive: '#fff', emissiveMap: t, emissiveIntensity: 1, roughness: .4, side: THREE.DoubleSide }), 'sign', { f: [['#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance*=mix(.55,2.7,uNight)*(h11(floor(vEmissiveMapUv.x*2.)+floor(vEmissiveMapUv.y*8.)*3.)>.9?.6+.4*step(.1,fract(sin(floor(uTime*11.))*91.7)):1.);']] }); }
export function posterMat() { const t = posterTex(); return patch(new THREE.MeshStandardMaterial({ map: t, emissive: '#fff', emissiveMap: t, roughness: .55, side: THREE.DoubleSide }), 'poster', { f: [['#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance*=mix(.05,.85,uNight);']] }); }
export const leafMat = () => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide }), 'leaf', { v: [['#include <begin_vertex>', `#include <begin_vertex>\n { vec3 ip=vec3(0.);
   #ifdef USE_INSTANCING
     ip=instanceMatrix[3].xyz;
   #endif
   float k=max(position.y-2.,0.)*.02; float g=sin(uTime*1.4+ip.x*.3+ip.z*.2+position.y*.4)+.5*sin(uTime*5.+position.x*3.+position.z*2.); transformed.xz+=vec2(1.,.5)*g*k*(.4+uWind*2.2); }`]], f: [['#include <emissivemap_fragment>', '{ float bl=pow(max(dot(normalize(cameraPosition-vWP),-uSunDir),0.),3.); totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*bl*.35; }']] });
export function waterMat() { return patch(new THREE.MeshStandardMaterial({ color: '#0b2523', roughness: .1, metalness: .05, envMapIntensity: 1.5 }), 'water', {
  vHead: 'varying float vCr;', fHead: 'varying float vCr;', v: [['#include <begin_vertex>', `#include <begin_vertex>\n { float a=.12+uWind*.45; vec2 p=(modelMatrix*vec4(position,1.)).xz; float s=0.; vec2 d[4]; d[0]=vec2(.3,-.95); d[1]=vec2(-.5,-.86); d[2]=vec2(.8,-.6); d[3]=vec2(-.1,-1.); for(int i=0;i<4;i++){ float w=.12*pow(1.75,float(i)); float ph=dot(d[i],p)*w+uTime*(1.+float(i)*.45); float k=a*pow(.58,float(i)); s+=sin(ph)*k; transformed.xz+=d[i]*cos(ph)*k*.7; } transformed.y+=s; vCr=s/a; }`]],
  f: [['#include <map_fragment>', `float shore=smoothstep(9.,0.,vWP.z-433.); float fn=texture2D(uNoise,vWP.xz*.07+vec2(uTime*.01,-uTime*.03)).b; float foam=smoothstep(.62,.95,shore*(.75+.35*sin(vWP.z*.9-uTime*1.4))+fn*.45)*step(.02,shore)+smoothstep(1.15,1.7,vCr)*smoothstep(.45,.7,fn)*uWind; diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.05,.17,.15),clamp(vCr*.25+.2,0.,1.)),vec3(.75,.78,.76),clamp(foam,0.,1.));`],
    ['#include <normal_fragment_maps>', `{ vec2 q=vWP.xz; float e=.01; vec2 a=q/29.+uTime*vec2(.012,.02),b=q/9.-uTime*vec2(.02,.013); float h=texture2D(uNoise,a).r+.5*texture2D(uNoise,b).g; vec2 g=vec2(texture2D(uNoise,a+vec2(e,0.)).r+.5*texture2D(uNoise,b+vec2(e,0.)).g-h,texture2D(uNoise,a+vec2(0.,e)).r+.5*texture2D(uNoise,b+vec2(0.,e)).g-h); vec3 gn=normalize(cross(dFdx(vWP),dFdy(vWP))); normal=normalize((viewMatrix*vec4(normalize(vec3(-g.x*4.+gn.x*.5,1.,-g.y*4.+gn.z*.5)),0.)).xyz); }`]] }); }
/** Echoes: people the network recorded, replayed as interference. */
export const echoMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uA: { value: 0 } }, vertexShader: `#include <common>\n#include <skinning_pars_vertex>\n uniform float uTime,uA; varying vec3 vN,vV; varying float vY; void main(){\n#include <beginnormal_vertex>\n #include <skinbase_vertex>\n #include <skinnormal_vertex>\n #include <begin_vertex>\n #include <skinning_vertex>\n vec4 w=modelMatrix*vec4(transformed,1.); float gl=step(.93,fract(sin(floor(w.y*14.)+floor(uTime*13.)*7.)*4375.5)); w.x+=gl*.12*(1.3-uA); vY=w.y; vN=normalize(mat3(modelMatrix)*objectNormal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform float uTime,uA; varying vec3 vN,vV; varying float vY; void main(){ float f=pow(1.-abs(dot(normalize(vN),vV)),1.8); float l=.55+.45*sin(vY*160.-uTime*9.); vec3 c=mix(vec3(1.,.30,.16),vec3(1.,.93,.82),f); gl_FragColor=vec4(c*(f*1.6+.10)*l*uA,1.); }` });

export function skyMat() { return new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `${DECL}\nvarying vec3 vD; ${FOG}
  void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 air=airColor(vec3(d.x,y,d.z)); vec3 col=mix(air,uZenith,1.-exp(-y*3.8)); float s=max(dot(d,uSunDir),0.);
   if(uStars>.01){ vec3 q=floor(d*280.); float h=fract(sin(dot(q,vec3(12.98,78.23,37.71)))*43758.5); col+=uStars*step(.998,h)*(.6+.4*sin(uTime*2.+h*9000.))*smoothstep(.05,.4,y)*1.4; }
   vec2 p=d.xz/(y+.14); float n=texture2D(uNoise,p*.05+uTime*.0009).r*.62+texture2D(uNoise,p*.19+uTime*.002).g*.38; float cl=smoothstep(1.02-uCloud,1.36-uCloud*.75,n+.24)*smoothstep(0.,.14,y); float lt=texture2D(uNoise,p*.05+uTime*.0009+uSunDir.xz*.025).r;
   vec3 cc=mix(uZenith*.5+uFogCol*.32,uFogCol*1.05+uSunCol*(.22+.8*pow(s,3.)),clamp((n-lt)*3.+.42,0.,1.))+vec3(.8,.9,1.)*uFlash*(.4+n); 
   float disc=smoothstep(.99935,.99955,s), rim=exp(-abs(acos(min(s,1.))-.036)*150.)*step(.0355,acos(min(s,1.))), ray=pow(texture2D(uNoise,vec2(atan(dot(d,vec3(1.,0.,0.)),d.y)*.6,.3)).r,2.);
   col+=uSunCol*(disc*16.*(1.-uCorona)+pow(s,260.)*1.2*(1.-uCorona))*(1.-cl*.85); col=mix(col,cc,cl*.88);
   if(uCorona>.01){ float a=acos(min(s,1.)); col=mix(col,vec3(.004),uCorona*smoothstep(.1205,.1195,a)); col+=uCorona*vec3(1.,.95,.86)*(exp(-max(a-.12,0.)*22.)*step(.12,a)*(.8+1.4*ray)+exp(-abs(a-.121)*420.)*9.); }
   gl_FragColor=vec4(col,1.); }` }); }
