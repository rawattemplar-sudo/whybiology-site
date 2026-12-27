// Turns packed fighter data into a skinned figure with skin, cloth, hair, eye and flesh shaders.
(() => {
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
const B = { pelvis: 0, spine: 1, chest: 2, neck: 3, head: 4, lua: 5, lfa: 6, lh: 7, rua: 8, rfa: 9, rh: 10, lth: 11, lsh: 12, lft: 13, rth: 14, rsh: 15, rft: 16 };
const HELP = [[2, 5], [5, 6], [2, 8], [8, 9], [0, 11], [11, 12], [0, 14], [14, 15]];   // bones that turn half way, so elbows and knees keep their volume
const cv = (w, h, f, srgb) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d', { willReadFrequently: true }), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
// tileable height -> normal map with the height kept in blue
function relief(n, h, k) { return cv(n, n, g => { const a = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) a[y * n + x] = h(x / n, y / n); const im = g.createImageData(n, n), d = im.data; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, l = a[y * n + (x + n - 1) % n], r = a[y * n + (x + 1) % n], u = a[((y + n - 1) % n) * n + x], b = a[((y + 1) % n) * n + x]; d[i * 4] = 128 + (l - r) * k * 127; d[i * 4 + 1] = 128 + (u - b) * k * 127; d[i * 4 + 2] = a[i] * 255; d[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); }); }
const vn = (() => { const S = 64, t = Float32Array.from({ length: S * S }, rnd); return (x, y, p) => { x *= p; y *= p; const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const q = (a, b) => t[(((b % p) + p) % p % S) * S + (((a % p) + p) % p % S)]; return (q(xi, yi) * (1 - fx) + q(xi + 1, yi) * fx) * (1 - fy) + (q(xi, yi + 1) * (1 - fx) + q(xi + 1, yi + 1) * fx) * fy; }; })();
const D = {};   // detail maps, made once
function detail(k) {
  if (D[k]) return D[k];
  const f = {
    weave: () => relief(256, (x, y) => { const n = 32, i = Math.floor(x * n), j = Math.floor(y * n), u = x * n - i, v = y * n - j, w = ((i + j) & 3) < 2, th = Math.sin((w ? u : v) * Math.PI) * .75 + Math.sin((w ? v : u) * Math.PI) * .25; return th * .75 + rnd() * .18; }, 1.3),
    fine: () => relief(256, (x, y) => { const n = 64, i = Math.floor(x * n), j = Math.floor(y * n), u = x * n - i, v = y * n - j; return (Math.sin(((i + j) & 1 ? u : v) * Math.PI)) * .7 + rnd() * .2; }, .8),
    leather: () => relief(256, (x, y) => { let a = 9, b = 9; const n = 22, X = x * n, Y = y * n; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const cx = Math.floor(X) + i, cy = Math.floor(Y) + j, qx = ((cx % n) + n) % n, qy = ((cy % n) + n) % n, h = Math.sin(qx * 127.1 + qy * 311.7) * 43758.5, g = Math.sin(qx * 269.5 + qy * 183.3) * 43758.5, d = Math.hypot(cx + (h - Math.floor(h)) - X, cy + (g - Math.floor(g)) - Y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return Math.min(1, (b - a) * 2.4) * .8 + vn(x, y, 16) * .2; }, 1.5),
    flesh: () => relief(256, (x, y) => { let s = 0, a = .5; for (let p = 8; p <= 64; p *= 2) { s += a * Math.abs(vn(x + p, y, p) * 2 - 1); a *= .55; } return 1 - s; }, 2.2),
    brushed: () => relief(256, (x, y) => vn(x, y, 8) * .3 + vn(x * .06, y, 64) * .5 + rnd() * .15, .35),
  }[k]; return D[k] = f();
}
const FG = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fleshGlow(vec3 p,float t){vec3 q=p*9.+n3(p*14.)*.9;float na=n3(q),nb=n3(q*2.1+7.),gq=length(fwidth(q))+1e-5;float a=abs(na-.5)/max(fwidth(na)/gq,.22),b=abs(nb-.5)/max(fwidth(nb)/gq/2.1,.22);float v=smoothstep(.085,.0,a)+.4*smoothstep(.09,.0,b);float w=.45+.55*sin(t*2.6-p.y*5.+n3(p*3.)*4.);return v*w*smoothstep(.35,.6,n3(p*3.3+2.))*1.6;}`;
const TW = `vec3 tri=pow(abs(normalize(vBN)),vec3(4.));tri/=tri.x+tri.y+tri.z;`;
const KICK = { uK1d: { value: V(-.78, .42, -.46).normalize() }, uK2d: { value: V(.82, .3, -.5).normalize() }, uKfd: { value: V(.25, .35, 1).normalize() }, uK1c: { value: new T.Color(3, 2.6, 2) }, uK2c: { value: new T.Color(1.2, 1.5, 2) }, uKfc: { value: new T.Color(.5, .5, .5) } };   // camera-relative rim and fill lights, fighters only
// Lean fighter shader: sun with soft shadow + two rim lights + fill, all four worked out side by side, one or two reflection lookups. Same look as the stock material at a fraction of the work.
const LEANF = (m, o) => `
#define STANDARD
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
uniform vec3 diffuse,emissive,specularColor,sheenColor;uniform float roughness,metalness,opacity,specularIntensity,clearcoat,clearcoatRoughness,envMapIntensity;varying vec3 vViewPosition,vNormal;
#ifdef USE_MAP
uniform sampler2D map;varying vec2 vMapUv;
#endif
#ifdef USE_NORMALMAP
uniform sampler2D normalMap;uniform vec2 normalScale;varying vec2 vNormalMapUv;
#endif
#ifdef USE_ENVMAP
uniform samplerCube envMap;
#endif
#include <alphatest_pars_fragment>
varying vec4 vCl;varying vec3 vBP,vBN${o.det ? ',vKx,vKy' : ''};uniform float uFlash,uRimK,uT,uDS,uDK,uGK;uniform vec3 uRim,uFlashC,uGlow,uK1d,uK2d,uKfd,uK1c,uK2c,uKfc;uniform sampler2D uDet,uVein;
void main(){
 vec4 diffuseColor=vec4(diffuse,opacity);
 #ifdef USE_MAP
 vec4 sampledDiffuseColor=texture2D(map,vMapUv);diffuseColor*=sampledDiffuseColor;
 #endif
 diffuseColor.rgb*=vCl.rgb;float bao=clamp(vCl.a,0.,1.);
 ${o.col || ''}
 #include <alphatest_fragment>
 vec3 v=normalize(vViewPosition),n=normalize(vNormal);float face=1.;
 #ifdef DOUBLE_SIDED
 face=gl_FrontFacing?1.:-1.;n*=face;
 #endif
 vec3 n0=n;float ro=roughness;
 ${o.det || o.glowm === 'vein' ? 'vec3 bn=normalize(vBN),tri=bn*bn;tri*=tri;tri/=tri.x+tri.y+tri.z;' : ''}
 ${o.det ? `vec3 dq=vBP*uDS;vec3 dA=texture2D(uDet,dq.zy).rgb,dB=texture2D(uDet,dq.xz).rgb,dC=texture2D(uDet,dq.xy).rgb;float dH=dA.b*tri.x+dB.b*tri.y+dC.b*tri.z;diffuseColor.rgb*=mix(1.,.55+dH*.75,uDK);
 vec3 g=(vec3(0.,dA.gr*2.-1.)*tri.x+vec3(dB.r*2.-1.,0.,dB.g*2.-1.)*tri.y+vec3(dC.rg*2.-1.,0.)*tri.z)*uDK;g-=bn*dot(g,bn);n=normalize(n-(vKx*g.x+vKy*g.y+cross(vKx,vKy)*g.z)*.8);` : ''}
 ${o.skin || o.flex ? `vec3 q0=dFdx(vViewPosition),q1=dFdy(vViewPosition);vec2 uvt=${o.skin ? 'vNormalMapUv' : 'vMapUv'},s0=dFdx(uvt),s1=dFdy(uvt);vec3 p1=cross(q1,n0),p0=cross(n0,q0);vec3 tT=p1*s0.x+p0*s1.x,tB=p1*s0.y+p0*s1.y;float tl=inversesqrt(max(max(dot(tT,tT),dot(tB,tB)),1e-20));` : ''}
 ${o.skin ? 'vec3 tx=texture2D(normalMap,vNormalMapUv).xyz;vec2 nq=(tx.xy*2.-1.)*normalScale;n=normalize((tT*nq.x+tB*nq.y)*-tl+n0*sqrt(max(0.,1.-dot(nq,nq))));ro=tx.z;' : ''}
 vec3 dn=max(abs(dFdx(n0)),abs(dFdy(n0)));ro=min(1.,max(ro,.0525)+min(max(dn.x,max(dn.y,dn.z)),.35));
 float nv=clamp(dot(n,v),.03,1.),kb=.25+.75*bao;
 vec3 dif=diffuseColor.rgb*(1.-metalness),f0=mix(.04*specularColor*specularIntensity,diffuseColor.rgb,metalness);float f90=mix(specularIntensity,1.,metalness);
 mat4x3 L=mat4x3(vec3(0.,1.,0.),uK1d,uK2d,uKfd),C=mat4x3(vec3(0.),uK1c*kb,uK2c*kb,uKfc*kb);
 #if NUM_DIR_LIGHTS>0
 L[0]=directionalLights[0].direction;float sh=1.;
 #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
 vec3 sc=vDirectionalShadowCoord[0].xyz;if(all(greaterThan(sc.xy,vec2(0.)))&&all(lessThan(sc.xy,vec2(1.)))){vec2 px=1.6/directionalLightShadows[0].shadowMapSize;sc.z+=directionalLightShadows[0].shadowBias;sh=.25*(texture(directionalShadowMap[0],vec3(sc.xy+px*vec2(.35,.9),sc.z))+texture(directionalShadowMap[0],vec3(sc.xy+px*vec2(-.9,.35),sc.z))+texture(directionalShadowMap[0],vec3(sc.xy+px*vec2(-.35,-.9),sc.z))+texture(directionalShadowMap[0],vec3(sc.xy+px*vec2(.9,-.35),sc.z)));}
 #endif
 C[0]=directionalLights[0].color*sh;
 #endif
 vec4 rl=n*L,lv=v*L,nl=max(rl,0.),ih=inversesqrt(max(2.+2.*lv,1e-3)),nh=min(max((rl+dot(n,v))*ih,0.),1.),vh=(1.+lv)*ih,fc=exp2((-5.55473*vh-6.98316)*vh);
 ${o.skin ? `vec3 wr=vec3(.42,.16,.09)*${(o.sss ?? 1).toFixed(2)},wd=(1.+wr)*(1.+wr);mat3x4 CT=transpose(C);vec3 dd=.15*(C*nl)+.85*vec3(dot(CT[0],clamp((rl+wr.x)/wd.x,0.,1.)),dot(CT[1],clamp((rl+wr.y)/wd.y,0.,1.)),dot(CT[2],clamp((rl+wr.z)/wd.z,0.,1.)));` : 'vec3 dd=C*nl;'}
 float a=ro*ro,a2=a*a;
 ${o.flex ? `vec3 tg=tB*tl*face;tg=normalize(tg-n0*dot(tg,n0));vec4 th=((tg*L)+dot(tg,v))*ih,sx=sqrt(max(1.-th*th,0.));vec4 sp=nl*(pow(sx,vec4(70.))*.6+pow(sx,vec4(9.))*.3);` : `vec4 e=nh*nh*(a2-1.)+1.;vec4 sp=nl*min(.1592*a2/(e*e*mix(2.*nl*nv,nl+nv,a)+1e-4),30.);`}
 vec3 spd=f0*(C*(sp*(1.-fc)))+f90*(C*(sp*fc));
 vec4 rr=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a004=min(rr.x*rr.x,exp2(-9.28*nv))*rr.x+rr.y;vec2 ab=vec2(-1.04,1.04)*a004+rr.zw;vec3 fr=f0*ab.x+f90*ab.y,ind=vec3(0.),spi=vec3(0.),coat=vec3(0.);
 vec3 rw=((-v+2.*dot(n,v)*n)*mat3(viewMatrix)),nw=n*mat3(viewMatrix);float k1=1.;
 #ifdef USE_ENVMAP
 ind=textureLod(envMap,nw,ENVMAP_MAX_LOD).rgb*envMapIntensity;spi=textureLod(envMap,normalize(mix(rw,nw,a2)),ro*ENVMAP_MAX_LOD).rgb*envMapIntensity*fr;
 #endif
 #ifdef USE_CLEARCOAT
 float cv0=clamp(dot(n0,v),.03,1.),cf=.04+.96*pow(1.-cv0,5.);k1=1.-clearcoat*cf;float cr=max(clearcoatRoughness,.0525),ca=cr*cr,ca2=ca*ca;vec4 cl0=max(n0*L,0.),ch=min(max((n0*L+dot(n0,v))*ih,0.),1.),ce=ch*ch*(ca2-1.)+1.;coat=C*(cl0*min(.1592*ca2/(ce*ce*mix(2.*cl0*cv0,cl0+cv0,ca)+1e-4),60.)*(.04+.96*fc))*clearcoat;
 #ifdef USE_ENVMAP
 coat+=textureLod(envMap,(-v+2.*dot(n0,v)*n0)*mat3(viewMatrix),cr*ENVMAP_MAX_LOD).rgb*envMapIntensity*clearcoat*cf*bao;
 #endif
 #endif
 #ifdef USE_SHEEN
 float sf=1.-nv;ind+=0.;coat+=sheenColor*(sf*sf*(.35*dd+.6*ind*bao)+.04*dd);
 #endif
 vec3 aoC=${o.skin ? 'vec3(sqrt(bao)*(.62+.38*bao),bao,bao)' : 'vec3(bao)'};spd*=${o.skin ? 'bao*bao*bao' : 'mix(1.,bao,.8)'};spd=min(spd,${o.skin ? 'vec3(.55)*smoothstep(.02,.25,dot(n0,v))' : 'vec3(6.)'});
 vec3 emi=emissive;float rm=1.-nv;rm=rm*rm*rm*uRimK*(.35+.65*bao)*(.55+.45*nw.y);emi+=uRim*rm*(.25+diffuseColor.rgb)+uFlashC*uFlash*.55;
 ${o.glowm === 'vein' ? 'vec3 vp=vBP*1.3+vec3(.31,.17,.55);vec3 vA=texture2D(uVein,vp.zy).rgb*tri.x+texture2D(uVein,vp.xz).rgb*tri.y+texture2D(uVein,vp.xy).rgb*tri.z;emi+=uGlow*uGK*vA.r*vA.b*(.45+.55*sin(uT*2.6-vBP.y*5.+vA.g*4.))*1.7;' : o.glow ? `emi+=uGlow*uGK*${o.glowm || '0.'};` : ''}
 ${o.flex ? 'ind*=1.5;' : ''}vec3 col=(dif*(ind*aoC+dd*.3183*mix(vec3(1.),aoC,.55))+spi*bao*bao+spd)*k1+coat+emi;
 gl_FragColor=vec4(clamp(col,0.,200.),diffuseColor.a);
 #ifdef OPAQUE
 gl_FragColor.a=1.;
 #endif
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`;
// glowing veins of the tumours: r = vein, g = timing, b = where they show
const veins = () => D.vein ||= cv(512, 512, g => { const n = 512, im = g.createImageData(n, n), d = im.data, F = new Float32Array(n * n), H = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, w = vn(u + .3, v + .1, 14) * .1; F[y * n + x] = vn(u + w, v + w, 8); H[y * n + x] = vn(u + w + .4, v + w, 18); } const st = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, X = (x + 1) % n, Y = (y + 1) % n, q = (A, k) => { const gr = Math.hypot(A[y * n + X] - A[i], A[Y * n + x] - A[i]) * n / k; return Math.abs(A[i] - .5) / Math.max(gr, 1.1); }; d[i * 4] = 255 * Math.min(1, st(.042, 0, q(F, 8)) + .4 * st(.05, 0, q(H, 18))); d[i * 4 + 1] = 255 * vn(x / n, y / n, 3); d[i * 4 + 2] = 255 * st(.4, .68, vn(x / n + .5, y / n + .2, 4)); d[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); });
// Every material goes through here: baked shade, hit flash, rim light, fabric detail, soft skin.
function patch(m, o) {
  const u = m.userData.u = { uFlash: { value: 0 }, uFlashC: { value: new T.Color(1, .9, .75) }, uRim: { value: new T.Color(.5, .6, .8) }, uRimK: { value: o.rim ?? .35 }, uT: { value: 0 }, uSway: { value: V(0, 0, 0) }, uDet: { value: o.det ? detail(o.det) : null }, uDS: { value: o.ds || 20 }, uDK: { value: o.dk ?? .5 }, uGlow: { value: new T.Color(o.glow || 0) }, uGK: { value: 1 }, uVein: { value: o.glowm === 'vein' ? veins() : null }, uCrit: { value: 0 }, ...KICK };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 cl;${o.flex ? 'attribute float fx;uniform vec3 uSway;' : ''}varying vec4 vCl;varying vec3 vBP,vBN${o.det ? ',vKx,vKy' : ''};uniform float uT;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCl=cl;vBP=position;vBN=normal;').replace('#include <skinning_vertex>', `#include <skinning_vertex>\n${o.flex ? 'transformed+=uSway*fx*fx;' : ''}${o.det ? `
#ifdef USE_SKINNING
mat3 Kq=mat3(modelViewMatrix)*mat3(skinMatrix);
#else
mat3 Kq=mat3(modelViewMatrix);
#endif
vKx=normalize(Kq[0]);vKy=normalize(Kq[1]);` : ''}`);
    if (!window.SLOWFIG) { s.fragmentShader = LEANF(m, o); return; }
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vCl;varying vec3 vBP,vBN;uniform float uFlash,uRimK,uT,uDS,uDK,uGK,uCrit;uniform vec3 uRim,uFlashC,uGlow,uK1d,uK2d,uKfd,uK1c,uK2c,uKfc;uniform sampler2D uDet;${/fleshGlow/.test(o.glowm || '') ? FG : ''}`);
    f = f.replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb*=vCl.rgb;${o.det ? `${TW} vec3 dq=vBP*uDS;vec4 dA=texture2D(uDet,dq.zy),dB=texture2D(uDet,dq.xz),dC=texture2D(uDet,dq.xy);float dH=dA.b*tri.x+dB.b*tri.y+dC.b*tri.z;diffuseColor.rgb*=mix(1.,.55+dH*.75,uDK);` : ''}${o.col || ''}`);
    if (o.det) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{vec3 g=(vec3(0.,dA.gr*2.-1.)*tri.x+vec3(dB.r*2.-1.,0.,dB.g*2.-1.)*tri.y+vec3(dC.rg*2.-1.,0.)*tri.z)*uDK;vec3 e1=dFdx(vBP),e2=dFdy(vBP),p1=dFdx(-vViewPosition),p2=dFdy(-vViewPosition);vec3 bn=normalize(vBN);g-=bn*dot(g,bn);vec3 c1=cross(e2,bn),c2=cross(bn,e1);float dt=dot(e1,c1);if(abs(dt)>1e-14){float a=dot(g,c1)/dt,b=dot(g,c2)/dt;vec3 w=p1*a+p2*b;float fade=1./(1.+dot(fwidth(dq),vec3(1.))*3.);normal=normalize(normal-w*fade);}}`);
    f = f.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>\n#if defined(RE_Direct)\n{IncidentLight kl;kl.visible=true;float kb=.25+.75*clamp(vCl.a,0.,1.);kl.direction=uK1d;kl.color=uK1c*kb;RE_Direct(kl,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);kl.direction=uK2d;kl.color=uK2c*kb;RE_Direct(kl,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);kl.direction=uKfd;kl.color=uKfc*kb;RE_Direct(kl,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}\n#endif`);
    if (o.skin) {
      f = f.replace('#include <normal_fragment_maps>', `{vec3 tx=texture2D(normalMap,vNormalMapUv).xyz;vec2 q=(tx.xy*2.-1.)*normalScale;vec3 mapN=vec3(q,sqrt(max(0.,1.-dot(q,q))));normal=normalize(tbn*mapN);roughnessFactor=tx.z*${(o.rk || 1).toFixed(2)};}`)
        .replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', `float rl=dot(geometryNormal,directLight.direction);vec3 wr=vec3(.42,.16,.09)*${(o.sss ?? 1).toFixed(2)};vec3 irradiance=mix(vec3(dotNL),clamp((rl+wr)/((1.+wr)*(1.+wr)),0.,1.),.85)*directLight.color;`));
      f = f.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness;');
    }
    f = f.replace('#include <aomap_fragment>', `float bao=clamp(vCl.a,0.,1.);vec3 aoC=${o.skin ? 'pow(vec3(bao),vec3(.62,1.,1.12))' : 'vec3(bao)'};reflectedLight.indirectDiffuse*=aoC;reflectedLight.indirectSpecular*=bao*bao;reflectedLight.directDiffuse*=mix(vec3(1.),aoC,.55);reflectedLight.directSpecular*=${o.skin ? 'bao*bao*bao' : 'mix(1.,bao,.8)'};${o.skin ? 'reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.55)*smoothstep(.02,.25,dot(normalize(vNormal),normalize(vViewPosition))));' : 'reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(6.));'}
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect*=bao;
#endif
#ifdef USE_SHEEN
sheenSpecularIndirect*=bao;
#endif
{float ndv=saturate(dot(normal,normalize(vViewPosition)));float rm=pow(1.-ndv,3.2)*uRimK*(.35+.65*bao)*(.55+.45*inverseTransformDirection(normal,viewMatrix).y);totalEmissiveRadiance+=uRim*rm*(.25+diffuseColor.rgb);}totalEmissiveRadiance+=uGlow*uGK*(${o.glowm || '0.'});totalEmissiveRadiance+=uFlashC*uFlash*.55;`);
    s.fragmentShader = f.replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif(any(isnan(gl_FragColor))||any(isinf(gl_FragColor)))gl_FragColor=vec4(0.,0.,0.,1.);gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(200.));');
  };
  m.customProgramCacheKey = () => JSON.stringify([o.det ? 1 : 0, o.skin, o.sss, o.rk, o.flex, o.glowm, o.col]);
  return m;
}
const P = (c, r, o = {}) => ({ color: c, roughness: r, metalness: 0, ...o });
const MATS = {
  wool: c => patch(new T.MeshPhysicalMaterial(P(c.wool || 0x1b1c22, .82, { sheen: .3, sheenRoughness: .45, envMapIntensity: .7, specularIntensity: .5, sheenColor: new T.Color(c.sheen || 0x30343f) })), { det: 'weave', ds: 34, dk: .8, rim: .3 }),
  satin: c => patch(new T.MeshPhysicalMaterial(P(c.satin || 0x121318, .48, { sheen: .25, sheenRoughness: .35, envMapIntensity: .8, specularIntensity: .7, sheenColor: new T.Color(0x3a3f50) })), { det: 'fine', ds: 34, dk: .45, rim: .3 }),
  shirt: c => patch(new T.MeshPhysicalMaterial(P(c.shirt || 0x22232b, .7, { sheen: .2, envMapIntensity: .8, specularIntensity: .6, sheenColor: new T.Color(0x40455a) })), { det: 'fine', ds: 30, dk: .5 }),
  trouser: c => patch(new T.MeshPhysicalMaterial(P(c.trouser || 0x15161b, .8, { sheen: .2, envMapIntensity: .7, specularIntensity: .5, sheenRoughness: .5, sheenColor: new T.Color(0x2c303c) })), { det: 'weave', ds: 38, dk: .7, rim: .3 }),
  leather: c => patch(new T.MeshPhysicalMaterial(P(c.leather || 0x120b08, .5, { clearcoat: .12, clearcoatRoughness: .35, envMapIntensity: .5, specularIntensity: .45 })), { det: 'leather', ds: 14, dk: .35 }),
  rubber: () => patch(new T.MeshStandardMaterial(P(0x0b0b0c, .8)), {}),
  metal: c => patch(new T.MeshStandardMaterial(P(c.metal || 0xb9bcc6, .28, { metalness: 1 })), { det: 'brushed', ds: 12, dk: .3 }),
  button: c => patch(new T.MeshPhysicalMaterial(P(c.button || 0x0c0c10, .3, { clearcoat: .8 })), {}),
  teeth: () => patch(new T.MeshPhysicalMaterial(P(0xe9e0cf, .3, { clearcoat: .6 })), { col: 'diffuseColor.rgb*=.75;' }),
  tongue: () => patch(new T.MeshStandardMaterial(P(0x9c4a48, .4)), {}),
  hair: (c, tex) => patch(new T.MeshPhysicalMaterial(P(c.hair || 0x17110f, .46, { map: hairMap(tex), alphaTest: .32, side: T.DoubleSide, anisotropy: .75, anisotropyRotation: Math.PI / 2, specularIntensity: c.hairS || .5, envMapIntensity: c.hairS ? .15 : .35, alphaToCoverage: true, specularColor: new T.Color(c.hairSpec || 0xffe8d8) })), { flex: 1, rim: .55, col: 'diffuseColor.rgb*=diffuseColor.rgb*0.+(.35+.9*sampledDiffuseColor.g)*(.6+.55*(1.-vMapUv.y));' }),
  lash: () => patch(new T.MeshStandardMaterial({ color: 0x050303, roughness: 1, envMapIntensity: .2, map: lash(), alphaTest: .3, side: T.DoubleSide, alphaToCoverage: true }), {}),
  // the heroes' suits
  armour: c => patch(new T.MeshPhysicalMaterial(P(c.armour, .42, { metalness: .45, clearcoat: .8, clearcoatRoughness: .18, envMapIntensity: .75 })), { det: 'brushed', ds: 9, dk: .25, rim: .5 }),
  armour2: c => patch(new T.MeshPhysicalMaterial(P(c.armour2, .44, { metalness: .8, clearcoat: .4, clearcoatRoughness: .25, envMapIntensity: .75 })), { det: 'brushed', ds: 9, dk: .3, rim: .5 }),
  suit: c => patch(new T.MeshPhysicalMaterial(P(c.suit, .55, { sheen: .4, sheenColor: new T.Color(c.suitSheen || 0x6688aa), clearcoat: .15, clearcoatRoughness: .5 })), { det: 'leather', ds: 26, dk: .4, rim: .5 }),
  glow: c => patch(new T.MeshStandardMaterial(P(0x0a0a10, .3)), { glow: c.glow, glowm: '1.' }),
  // the tumours: baked colour, wet coat, veins that pulse
  flesh: c => patch(new T.MeshPhysicalMaterial(P(c.flesh || 0xffffff, .5, { clearcoat: .55, clearcoatRoughness: .32, envMapIntensity: .7 })), { det: 'flesh', ds: c.fds || 7, dk: .85, rim: .7, glow: c.glow, glowm: window.SLOWFIG ? 'fleshGlow(vBP,uT)' : 'vein', skin: 0 }),
  horn: c => patch(new T.MeshPhysicalMaterial(P(c.horn || 0x2a1418, .4, { clearcoat: .6 })), { det: 'leather', ds: 12, dk: .22, rim: .6 }),
  hide: c => patch(new T.MeshPhysicalMaterial(P(c.hide || 0x1a0b0c, .7, { clearcoat: .2, clearcoatRoughness: .5 })), { det: 'flesh', ds: 11, dk: .7, rim: .5 }),
};
MATS.wool2 = MATS.wool;
const img = s => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = s; });
let _h, _l; const hairMap = i => _h ||= (() => { const t = new T.Texture(window.HAIRIMG); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; })();
const lash = () => _l ||= cv(256, 64, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const im = g.getImageData(0, 0, w, h); g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineCap = 'round'; g.fillStyle = '#fff'; g.fillRect(0, h - 7, w, 7); for (let i = 0; i < 46; i++) { const x = i / 46 * w + rnd() * 4, t = 12 + rnd() * 26, b = (x / w - .5) * 26 + rnd() * 8; g.lineWidth = 1.2 + rnd() * 1.3; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + b * .3, h - (h - t) * .6, x + b, t); g.stroke(); } });
const eyeTex = {}; function eyeMap(iris, k) { const key = iris + (k || ''); return eyeTex[key] ||= cv(512, 512, (g, w) => {
  const c = w / 2, R = w * .245, G = g.createRadialGradient(c, c, R, c, c, c); G.addColorStop(0, k ? k : '#efe8e2'); G.addColorStop(.6, k ? k : '#e6d6cd'); G.addColorStop(1, k ? k : '#c98f84'); g.fillStyle = G; g.fillRect(0, 0, w, w);
  if (!k) for (let i = 0; i < 34; i++) { const a = rnd() * 6.283; let r = c, x = c + Math.cos(a) * r, y = c + Math.sin(a) * r, t = a + Math.PI; g.strokeStyle = `rgba(170,40,36,${.10 + rnd() * .16})`; g.lineWidth = .7 + rnd() * 1.1; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 9; j++) { t += (rnd() - .5) * .9; x += Math.cos(t) * 10; y += Math.sin(t) * 10; if (Math.hypot(x - c, y - c) < R + 22) break; g.lineTo(x, y); } g.stroke(); }
  const q = new T.Color(iris), s = (m, a = 1) => `rgba(${Math.min(255, q.r ** .45 * 255 * m) | 0},${Math.min(255, q.g ** .45 * 255 * m) | 0},${Math.min(255, q.b ** .45 * 255 * m) | 0},${a})`; const I = g.createRadialGradient(c, c, R * .2, c, c, R); I.addColorStop(0, s(.55)); I.addColorStop(.45, s(1.15)); I.addColorStop(.82, s(.8)); I.addColorStop(.94, s(.25)); I.addColorStop(1, s(.2, 0)); g.fillStyle = I; g.beginPath(); g.arc(c, c, R, 0, 7); g.fill();
  for (let i = 0; i < 190; i++) { const a = rnd() * 6.283, r0 = R * (.4 + rnd() * .1), r1 = R * (.62 + rnd() * .3); g.strokeStyle = rnd() < .55 ? s(1.7, .30) : s(.3, .32); g.lineWidth = .8 + rnd() * 1.6; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a + .04) * r1, c + Math.sin(a + .04) * r1); g.stroke(); }
  g.fillStyle = '#050303'; g.beginPath(); g.arc(c, c, R * .43, 0, 7); g.fill(); g.fillStyle = '#ffffffd9'; g.beginPath(); g.ellipse(c - R * .32, c - R * .36, R * .15, R * .12, -.6, 0, 7); g.fill(); }, true); }
const eyeGeo = r => { const g = new T.SphereGeometry(r, 32, 24), p = g.attributes.position, uv = g.attributes.uv, n = p.count, cl = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); uv.setXY(i, z / r * .5 + .5, y / r * .5 + .5); cl[i * 4] = cl[i * 4 + 1] = cl[i * 4 + 2] = 255; cl[i * 4 + 3] = 255 * Math.max(.25, Math.min(1, 1.05 - Math.max(0, y / r - .02) * 2.1 - Math.max(0, Math.abs(z / r) - .45) * .7)); } g.setAttribute('cl', new T.BufferAttribute(cl, 4, true)); return g; };

const READY = {};
async function load(id) {   // unpack once, share between both sides
  if (READY[id]) return READY[id]; const A = ASSET[id], raw = Uint8Array.from(atob(A.bin), c => c.charCodeAt(0)), buf = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); A.bin = null;
  if (!window.HAIRIMG && window.HAIRSRC) window.HAIRIMG = await img(HAIRSRC); const tex = {}; for (const k in A.tex) { const t = new T.Texture(await img(A.tex[k])); if (k !== 'n') t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; tex[k] = t; }
  const parts = A.meta.parts.map(m => {
    const g = new T.BufferGeometry(), n = m.v, q = new Int16Array(buf, m.p, n * 3), pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = q[i] / 32767 * m.e + m.c[i % 3];
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); if (m.nr !== undefined) { const nb = new Int8Array(buf, m.nr, n * 3), nn = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) nn[i * 4 + j] = nb[i * 3 + j]; const ib = new T.InterleavedBuffer(nn, 4); g.setAttribute('normal', new T.InterleavedBufferAttribute(ib, 3, 0, true)); }
    g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(buf, m.si, n * 4), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(buf, m.sw, n * 4), 4, true)); if (m.cl !== undefined) g.setAttribute('cl', new T.BufferAttribute(new Uint8Array(buf, m.cl, n * 4), 4, true));
    if (m.uv !== undefined) g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(buf, m.uv, n * 2), 2, true)); if (m.fx !== undefined) g.setAttribute('fx', new T.BufferAttribute(new Uint8Array(buf, m.fx, n), 1, true));
    if (m.mo) { g.morphTargetsRelative = true; g.morphAttributes.position = []; g.morphAttributes.normal = []; for (const [, s, a, b] of m.mo) { const d = new Int16Array(buf, a, n * 3), e = new Int8Array(buf, b, n * 3); g.morphAttributes.position.push(new T.BufferAttribute(Float32Array.from(d, v => v / 32767 * s), 3)); g.morphAttributes.normal.push(new T.BufferAttribute(Float32Array.from(e, v => v / 63), 3)); } }
    g.setIndex(new T.BufferAttribute(n < 65536 ? new Uint16Array(buf, m.i, m.t * 3) : new Uint32Array(buf, m.i, m.t * 3), 1)); return { g, m };
  });
  return READY[id] = { parts, tex, meta: A.meta };
}
const SHADOW = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });   // a plain low body that is only seen by the sun
const MO = ['angry', 'grit', 'open', 'hurt', 'smile', 'blink'];
const FACE = { calm: { }, fight: { angry: .35 }, attack: { angry: .9, grit: .55 }, shout: { angry: .8, open: .8 }, hurt: { hurt: 1 }, smile: { smile: .8 }, sad: { hurt: .3, angry: .1 }, ko: { hurt: .8, blink: .4 } };
function build(d, tint) {
  const A = READY[d.id], J = A.meta.J.map(p => V(...p)), root = new T.Group(), bones = []; for (let i = 0; i < 25; i++) { const b = new T.Bone(); b.position.copy(J[i < 17 ? i : HELP[i - 17][1]]); root.add(b); bones.push(b); } root.updateMatrixWorld(true);
  const sk = new T.Skeleton(bones), c = { ...d.pal, ...d.skins[+tint || 0] }, mats = [], cache = {}, morphs = [], M = k => cache[k] ||= (() => { const m = k === 'skin' ? patch(new T.MeshPhysicalMaterial(P(c.skin || 0xffffff, .5, { map: A.tex.c, normalMap: A.tex.n, normalScale: new T.Vector2(.9, .9), specularIntensity: .55 })), { skin: 1, rim: .3, rk: 1 }) : MATS[k](c, A.tex); mats.push(m); return m; })();
  for (const { g, m } of A.parts) { const sh = m.m === '_shadow', s = new T.SkinnedMesh(g, sh ? SHADOW : M(m.m)); s.castShadow = sh || m.m === 'hair'; s.receiveShadow = !sh; s.frustumCulled = false; s.name = m.n; root.add(s); s.bind(sk, new T.Matrix4()); if (m.m === 'hair') s.renderOrder = 2; if (g.morphAttributes.position) { s.updateMorphTargets(); morphs.push(s); } }
  const eyes = []; if (A.meta.eyes) { const eg = A.eg ||= eyeGeo(A.meta.er || .0151), em = patch(new T.MeshPhysicalMaterial(P(0xffffff, .18, { map: eyeMap(c.iris || '#4a2a16', c.sclera), clearcoat: 1, clearcoatRoughness: .03 })), { rim: 0, glow: c.eyeGlow, glowm: c.eyeGlow ? '1.' : '0.' }); mats.push(em); for (const e of A.meta.eyes) { const o = new T.Mesh(eg, em); o.position.set(...e).sub(J[4]); bones[4].add(o); eyes.push(o); } }
  const w = Object.fromEntries(MO.map(k => [k, 0])); let nb = 1 + Math.random() * 3, name = 'calm';
  const face = { set(n) { name = n; }, look: V(1, 0, 0), step(t, dt) { const T0 = FACE[name] || {}; if (t > nb) nb = t + 1.6 + Math.random() * 3.4; const bl = name === 'hurt' || name === 'ko' ? 0 : Math.max(0, 1 - Math.abs(nb - .09 - t) / .08); const k = 1 - Math.exp(-dt * 16); for (const m of MO) { w[m] += ((T0[m] || 0) - w[m]) * k; } for (const s of morphs) MO.forEach((m, i) => { s.morphTargetInfluences[i] = m === 'blink' ? Math.max(w[m], bl) : w[m]; }); for (const e of eyes) { e.rotation.y = this.yaw || 0; e.rotation.z = this.pitch || 0; } } };
  const chains = (d.chains || []).map(q => new Chain(q, bones, J, c)); chains.forEach(q => mats.push(q.mesh.material));
  return { root, bones, J, mats, face, chains, d, eyes };
}
// Verlet cords: tendrils, sash ends, a neuron's axon.
const T1 = V(0, 0, 0), T2 = V(0, 0, 0), T3 = V(0, 0, 0);
class Chain {
  constructor(c, bones, J, pal) {
    this.c = c; this.bone = bones[c.bone]; this.off = V(...c.at).sub(J[c.bone]); this.n = c.n; this.p = []; this.q = []; const R = this.R = c.round || 2, g = new T.BufferGeometry(), N = this.n * (R + (c.round ? 1 : 0)); this.S = R + (c.round ? 1 : 0);
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('cl', new T.BufferAttribute(new Uint8Array(N * 4).fill(255), 4, true)); const uv = new Float32Array(N * 2); for (let i = 0; i < this.n; i++) for (let j = 0; j < this.S; j++) { uv[(i * this.S + j) * 2] = j / R; uv[(i * this.S + j) * 2 + 1] = i / this.n; } g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    const ix = []; for (let i = 0; i < this.n - 1; i++) for (let j = 0; j < (c.round ? R : 1); j++) { const a = i * this.S + j, b = a + 1; ix.push(a, b, a + this.S, b, b + this.S, a + this.S); } g.setIndex(ix);
    const m = MATS[c.m](c.pal ? { ...pal, ...c.pal } : pal); if (!c.round) m.side = T.DoubleSide; this.mesh = new T.Mesh(g, m); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.w = V(0, 0, 0); this.a = 0; this.v = Array.from({ length: c.n }, () => V(0, 0, 0));
  }
  anchor() { return this.w.copy(this.off).applyMatrix4(this.bone.matrixWorld); }
  reset() { const a = this.anchor(); this.p = []; this.q = []; for (let i = 0; i < this.n; i++) { const v = a.clone().add(V(0, -i * this.c.len, 0)); this.p.push(v); this.q.push(v.clone()); } }
  // moves in fixed 1/60 s steps of game time, drawn in between, so hair swings the same at any frame rate and slows with the supers
  step(t, dt = 1 / 60) {
    if (!this.p.length) this.reset(); const a = this.anchor(); if (a.distanceTo(this.p[0]) > 1.5) this.reset(); this.a = Math.min(3, this.a + dt * 60); while (this.a >= 1) { this.a -= 1; this.move(t, a); }
    const p = this.p, q = this.q, v = this.v, n = this.n, k = this.a; for (let i = 0; i < n; i++) v[i].copy(q[i]).lerp(p[i], k); const dx = a.x - v[0].x, dy = a.y - v[0].y, dz = a.z - v[0].z; for (let i = 0; i < n; i++) { const f = 1 - i / n; v[i].x += dx * f; v[i].y += dy * f; v[i].z += dz * f; }
    this.draw(v);
  }
  move(t, a) {
    const p = this.p, q = this.q, c = this.c, dr = V(...(c.dir || [-1, 0, 0])).transformDirection(this.bone.matrixWorld), wig = c.wig || 0;
    q[0].copy(p[0]); for (let i = 1; i < this.n; i++) { const vx = (p[i].x - q[i].x) * .93, vy = (p[i].y - q[i].y) * .93, vz = (p[i].z - q[i].z) * .93, k = (c.stiff || 0) / i; q[i].copy(p[i]); p[i].x += vx + dr.x * k + Math.sin(t * 3 + i * .7 + this.off.z * 40) * (.0004 + wig); p[i].y += vy - (c.g ?? .0032) + dr.y * k + Math.cos(t * 2.6 + i * .8) * wig; p[i].z += vz + dr.z * k + Math.cos(t * 2.3 + i * .6 + this.off.z * 20) * (.0005 + wig); }
    for (let k = 0; k < 5; k++) { p[0].copy(a); for (let i = 1; i < this.n; i++) { const d = T1.copy(p[i]).sub(p[i - 1]), l = d.length() || 1e-6; d.multiplyScalar((l - c.len) / l); if (i === 1) p[i].sub(d); else { p[i - 1].addScaledVector(d, .5); p[i].addScaledVector(d, -.5); } if (p[i].y < .02) p[i].y = .02; } }
  }
  draw(p) {
    const c = this.c, A = this.mesh.geometry.attributes, sd = V(0, 0, 1).transformDirection(this.bone.matrixWorld), S = this.S, R = this.R;
    for (let i = 0; i < this.n; i++) { const e = i / (this.n - 1), w = c.w * (c.taper ? 1 - .88 * e ** 1.3 : 1) * (c.bead ? 1 + c.bead * Math.sin(i * 1.9) : 1), t0 = T1.copy(p[Math.min(i + 1, this.n - 1)]).sub(p[Math.max(i - 1, 0)]).normalize(), s = T2.copy(sd).addScaledVector(t0, -sd.dot(t0)).normalize(), u = T3.copy(t0).cross(s);
      for (let j = 0; j < S; j++) { let x, y, nx, ny; if (c.round) { nx = Math.cos(j / R * 6.283); ny = Math.sin(j / R * 6.283); x = nx * w; y = ny * w; } else { x = j ? w : -w; y = 0; nx = 0; ny = 1; } const o = i * S + j; A.position.setXYZ(o, p[i].x + s.x * x + u.x * y, p[i].y + s.y * x + u.y * y, p[i].z + s.z * x + u.z * y); A.normal.setXYZ(o, s.x * nx + u.x * ny, s.y * nx + u.y * ny, s.z * nx + u.z * ny); } }
    A.position.needsUpdate = A.normal.needsUpdate = true;
  }
}
window.Body = { KICK, B, HELP, build, load, patch, detail, MATS, cv, relief, vn, rnd, READY };
})();
