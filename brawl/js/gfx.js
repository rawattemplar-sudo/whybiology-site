// Renderer, light rig and film look. Quality steps down by itself when a device cannot keep up.
(() => {
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
// The film chain is three small steps: the scene, a quarter-size glow, and one last pass that does tone, glow, grade and edge smoothing together.
const TRI = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (f, u, d = {}, o = {}) => new T.ShaderMaterial({ uniforms: u, defines: d, vertexShader: TRI, fragmentShader: 'varying vec2 u;' + f, depthTest: false, depthWrite: false, toneMapped: false, ...o });
const BRIGHT = () => pass('uniform sampler2D t;uniform vec2 px,uS;void main(){vec2 m=uS-px;vec3 c=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)*2.-1.;vec3 q=min(texture2D(t,min(u*uS+o*px,m)).rgb,vec3(24.));float l=dot(q,vec3(.2126,.7152,.0722)),k=1./(1.+l*.35);c+=q*smoothstep(1.2,1.6,l)*k;w+=k;}gl_FragColor=vec4(c/w,1.);}', { t: { value: null }, px: { value: new T.Vector2() }, uS: { value: new T.Vector2(1, 1) } });
const DOWN = () => pass('uniform sampler2D t;uniform vec2 px;void main(){gl_FragColor=.25*(texture2D(t,u+px)+texture2D(t,u-px)+texture2D(t,u+vec2(px.x,-px.y))+texture2D(t,u+vec2(-px.x,px.y)));}', { t: { value: null }, px: { value: new T.Vector2() } });
const UP = () => pass('uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec4 c=texture2D(t,u)*4.;c+=2.*(texture2D(t,u+vec2(px.x,0.))+texture2D(t,u-vec2(px.x,0.))+texture2D(t,u+vec2(0.,px.y))+texture2D(t,u-vec2(0.,px.y)));c+=texture2D(t,u+px)+texture2D(t,u-px)+texture2D(t,u+vec2(px.x,-px.y))+texture2D(t,u+vec2(-px.x,px.y));gl_FragColor=vec4(c.rgb*.0625*k,1.);}', { t: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } }, {}, { blending: T.AdditiveBlending, transparent: true });
const FU = { t: { value: null }, tB: { value: null }, uS: { value: new T.Vector2(1, 1) }, px: { value: new T.Vector2() }, uB: { value: .3 }, uV: { value: .32 }, uSat: { value: 1.06 }, uCon: { value: 1.08 }, uZ: { value: 0 }, uTime: { value: 0 } };
const FINAL = aa => pass(`uniform sampler2D t,tB;uniform vec2 uS,px;uniform float uB,uV,uSat,uCon,uZ,uTime;
vec3 S(vec2 p){return texture2D(t,clamp(p*uS,px*.5,uS-px*.5)).rgb;}float L(vec3 c){float l=dot(c,vec3(.3,.59,.11));return sqrt(l/(1.+l));}vec3 K(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
void main(){vec2 d=u-.5;vec3 c;if(uZ>.002){c=vec3(0.);for(int i=0;i<6;i++){float k=1.-uZ*.05*float(i)*dot(d,d)*2.;c+=vec3(S(.5+d*k*(1.+uZ*.004)).r,S(.5+d*k).g,S(.5+d*k*(1.-uZ*.004)).b);}c/=6.;}else{c=S(u);
#ifdef AA
vec2 q=px/uS;float nw=L(S(u+q*vec2(-1.,-1.))),ne=L(S(u+q*vec2(1.,-1.))),sw=L(S(u+q*vec2(-1.,1.))),se=L(S(u+q)),m=L(c),lo=min(m,min(min(nw,ne),min(sw,se))),hi=max(m,max(max(nw,ne),max(sw,se)));if(hi-lo>.04+.1*hi){vec2 g=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se));g=clamp(g/(min(abs(g.x),abs(g.y))+max((nw+ne+sw+se)*.03,.008)),-6.,6.)*q;vec3 a=.5*(K(S(u-g*.1667))+K(S(u+g*.1667))),b=a*.5+.25*(K(S(u-g*.5))+K(S(u+g*.5)));b=b/(1.-min(max(b.r,max(b.g,b.b)),.99));a=a/(1.-min(max(a.r,max(a.g,a.b)),.99));float lb=L(b);c=lb<lo||lb>hi?a:b;}
#endif
}
#ifdef GLOW
c+=texture2D(tB,u).rgb*uB;
#endif
c=toneMapping(c);c=sRGBTransferOETF(vec4(c,1.)).rgb;
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);c=(c-.5)*uCon+.5;c*=1.-uV*smoothstep(.16,.72,dot(d,d)*1.7);float n=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)*.012;gl_FragColor=vec4(c,1.);}`, FU, aa, { toneMapped: true });
const LV = [{ aa: 0, glow: 0, sh: 1024, lo: .5 }, { aa: 0, glow: 1, sh: 1024, lo: .7 }, { aa: 4, glow: 1, sh: 2048, lo: .85 }];   // the three levels of detail; lo = sharpness below which the next level down is better
const X = {
  scene: null, stage: null, id: null, ratio: 1, max: 1, level: 1, top: 2, tier: 'auto', W: 1, H: 1, env: {}, grade: { uniforms: FU },
  init(cv) {
    const R = this.R = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.AgXToneMapping; R.info.autoReset = false; R.debug.onShaderError = (gl, p, v, f) => { this.err = (gl.getProgramInfoLog(p) || gl.getShaderInfoLog(f) || gl.getShaderInfoLog(v) || 'shader error').slice(0, 200); console.error(this.err); }; const gl = R.getContext(), di = gl.getExtension('WEBGL_debug_renderer_info'); this.gpu = String(gl.getParameter(di ? di.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); this.weak = /SwiftShader|Basic Render|llvmpipe/i.test(this.gpu) ? 2 : /Intel|UHD|Iris|Vega|Radeon\(TM\) Graphics|Radeon Graphics|Mali|Adreno|PowerVR|Apple GPU/i.test(this.gpu) ? 1 : 0; this.cam = new T.PerspectiveCamera(34, 1, .1, 170); this.fs = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)).setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2)), null); this.fs.frustumCulled = false; this.fsS = new T.Scene(); this.fsS.add(this.fs); this.fsC = new T.Camera(); this.fin = [FINAL({ AA: 1 }), FINAL({ AA: 1, GLOW: 1 }), FINAL({ GLOW: 1 })]; this.mb = BRIGHT(); this.md = DOWN(); this.mu = UP(); this.tq = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.sun = new T.DirectionalLight(0xffffff, 3); const l = this.sun; l.castShadow = true; Object.assign(l.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: 1, far: 26 }); l.shadow.bias = -.0005; l.shadow.normalBias = .014; l.shadow.radius = 2.2; l.shadow.mapSize.set(2048, 2048); return this;
  },
  make() { // screen-size buffers. Sharpness changes only move the drawn area inside them, so nothing is rebuilt during a fight
    const { W, H } = this, q = LV[this.level], w = Math.max(2, Math.round(W * this.max)), h = Math.max(2, Math.round(H * this.max)); if (this.rt && this.rt.width === w && this.rt.height === h && this.rt.samples === q.aa) return; this.rt?.dispose(); this.rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: q.aa });
    (this.bl || []).forEach(t => t.dispose()); this.bl = []; let x = Math.round(W / 3), y = Math.round(H / 3); for (let i = 0; i < 5 && y > 5; i++) { this.bl.push(new T.WebGLRenderTarget(x, y, { type: T.HalfFloatType, depthBuffer: false })); x = Math.round(x / 2); y = Math.round(y / 2); } this.area();
  },
  area() { const s = Math.min(1, this.ratio / this.max), w = Math.max(2, Math.round(this.rt.width * s)), h = Math.max(2, Math.round(this.rt.height * s)); this.rt.viewport.set(0, 0, w, h); this.rt.scissor.set(0, 0, w, h); this.rt.scissorTest = true; FU.uS.value.set(w / this.rt.width, h / this.rt.height); FU.px.value.set(1 / this.rt.width, 1 / this.rt.height); },
  size(w, h) { this.W = w; this.H = h; const { R, cam } = this; R.setPixelRatio(Math.min(devicePixelRatio || 1, Math.max(1, this.max))); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); this.make(); },
  // Automatic and Best both start light. Best is allowed to climb higher.
  quality(q) {
    this.tier = q; const w = this.weak, d = devicePixelRatio || 1; this.top = q === 'low' ? 0 : q === 'high' ? 2 : [2, 1, 0][w]; this.level = Math.min(this.top, w > 1 ? 0 : 1); this.max = Math.min(d, q === 'low' ? .8 : q === 'high' ? 1.75 : [1.5, 1.25, .8][w]); this.ratio = Math.min(this.max, q === 'low' ? .8 : [1, .85, .6][w]); this.ctl = { n: 0, t: 0, m: 0, stuck: 20, good: 0, wait: 2.5, up: 9, ceil: 9, idle: 0, fail: 0, was: 0 }; this.shadow(LV[this.level].sh); if (this.scene) this.size(this.W, this.H);
  },
  shadow(m) { const s = this.sun.shadow; if (s.mapSize.x === m) return; s.mapSize.set(m, m); s.map?.dispose(); s.map = null; },
  lev(l) { this.level = l; this.shadow(LV[l].sh); this.make(); },
  // Called every live frame with the time since the last one. Keeps the average at 60 a second: gives up sharpness within half a second when frames are late, and takes it back slowly.
  watch(raw) {
    const c = this.ctl; if (raw <= 0) return; c.n++; c.t += raw; c.m = Math.max(c.m, raw); c.up += raw; if (c.idle > 0) { c.idle -= raw; c.n = c.t = c.m = 0; return; } if (c.t < .4 || c.n < 8) return;
    const avg = (c.t - c.m) / (c.n - 1), gpu = this.gms; c.n = c.t = c.m = 0;   // one odd hiccup does not count
    if (avg > .0188) { // late
      c.good = 0; if (c.up < 3) { c.wait = Math.min(90, c.wait * 2.5); c.ceil = this.ratio * .96; } if (c.fail && avg > c.was * .95) { if (++c.fail > 5) { c.fail = 0; c.idle = c.stuck *= 2; this.ratio = Math.min(this.max, c.from); if (this.level < c.fl) this.lev(c.fl); this.area(); return; } } else { c.fail = 1; c.from = this.ratio; c.fl = this.level; } c.was = avg; c.up = 9;
      const k = Math.max(.72, Math.min(.93, Math.sqrt(.0158 / avg))); this.ratio *= k; const lo = LV[this.level].lo; if (this.ratio < lo) { if (this.level > 0) { this.ratio = Math.max(this.ratio, lo); this.lev(this.level - 1); } else this.ratio = lo; } this.area(); return; }
    c.fail = 0; c.good += avg < .0174 ? .4 : 0; if (c.good < c.wait || gpu > 10.5) return; c.good = 0;
    if (this.ratio < this.max - .01 && (this.ratio < c.ceil || c.wait < 80)) { this.ratio = Math.min(this.max, this.ratio * 1.1); c.up = 0; this.area(); } else if (this.level < this.top && !(gpu > 7)) { c.up = 0; this.lev(this.level + 1); }
  },
  // Build every shader before it is needed, off the main thread where the browser can, so nothing freezes on first sight.
  async warm(note) {
    const { R, scene, cam } = this, rt = this.warmRT ||= new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType }), gl = R.getContext(), ext = gl.getExtension('KHR_parallel_shader_compile'), old = R.getRenderTarget(); R.setRenderTarget(rt); try { R.compile(scene, cam); if (!this.warmF) { this.warmF = 1; for (const m of [this.mb, this.md, this.mu]) { this.fs.material = m; R.compile(this.fsS, this.fsC); } R.setRenderTarget(null); for (const m of this.fin) { this.fs.material = m; R.compile(this.fsS, this.fsC); } } } finally { R.setRenderTarget(old); }
    if (!ext) return; const all = R.info.programs.map(p => p.program), end = performance.now() + 90000; for (;;) { const left = all.filter(p => !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)).length; note?.(all.length - left, all.length); if (!left || performance.now() > end) return; await new Promise(r => setTimeout(r, 60)); }
  },
  stageOn(id) {
    if (this.id === id) return false; if (this.scene) this.scene.remove(this.sun, this.sun.target); const C = this.cache ||= {};
    this.id = id; const R = this.R; if (!C[id]) { const s = new T.Scene(); C[id] = { s, st: STAGES[id].make(s) }; } const s = this.scene = C[id].s, st = this.stage = C[id].st; s.background = new T.Color(st.bg); s.fog = new T.FogExp2(st.fogc, st.fog); s.add(this.sun, this.sun.target); this.sun.color.set(st.sun); this.sun.intensity = st.sunI; this.dir = V(...st.kp).normalize(); this.aim(V(0, 0, 0)); st.tick(0, 0); for (const f of STAGEU.uBall.value) f.set(0, -99, 0, 0);
    if (!this.env[id]) { const p = new T.PMREMGenerator(R), tm = R.toneMapping, sh = R.shadowMap.enabled; R.toneMapping = T.NoToneMapping; s.environment = this.blank ||= p.fromScene(new T.Scene(), 0, .1, 10, { size: 256 }).texture; s.environmentIntensity = 0; this.env[id] = p.fromScene(s, .012, .1, 160, { size: 256, position: V(0, 1.4, 0) }).texture; R.toneMapping = tm; p.dispose(); }
    s.environment = this.env[id]; s.environmentIntensity = st.envI; R.toneMappingExposure = st.exp; const K = Body.KICK; K.uK1c.value.set(st.kick[0]).multiplyScalar(st.kick[1]); K.uK2c.value.set(st.kick[2]).multiplyScalar(st.kick[3]); K.uKfc.value.set(st.sun).lerp(new T.Color(1, 1, 1), .5).multiplyScalar(st.fill); this.size(this.W, this.H); return true;
  },
  aim(c) { const t = this.sun.target; t.position.set(c.x, .9, c.z); this.sun.position.copy(t.position).addScaledVector(this.dir, 12); t.updateMatrixWorld(); },
  balls(rigs) { const U = STAGEU.uBall.value; let i = 0; for (const r of rigs) for (const [b, q] of [[13, .115], [16, .115], [12, .12], [15, .12], [0, .2], [2, .22]]) { if (i > 11) return; const e = r.bones[b].matrixWorld.elements; U[i++].set(e[12], e[13], e[14], q * r.root.scale.x); } for (; i < 12; i++) U[i].set(0, -99, 0, 0); },
  draw(m, to) { this.fs.material = m; this.R.setRenderTarget(to); this.R.render(this.fsS, this.fsC); },
  render(t, dt) {
    const { R, rt, bl, tq } = this, gl = R.getContext(); this.stage.tick(t, dt); R.info.reset(); FU.uTime.value = t;
    // where the browser allows it, ask the graphics card how long a frame really took
    let q = null; if (tq) { if (this.q0) { if (gl.getQueryParameter(this.q0, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(tq.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(this.q0, gl.QUERY_RESULT) / 1e6; this.gms = this.gms ? this.gms + (ms - this.gms) * .15 : ms; } gl.deleteQuery(this.q0); this.q0 = null; } } if (!this.q0) { q = this.q0 = gl.createQuery(); gl.beginQuery(tq.TIME_ELAPSED_EXT, q); } }
    R.setRenderTarget(rt); R.render(this.scene, this.cam); const g = LV[this.level].glow; R.autoClear = false;
    if (g) { const { mb, md, mu } = this, U = mb.uniforms; U.t.value = rt.texture; U.uS.value.copy(FU.uS.value); U.px.value.set(FU.uS.value.x / bl[0].width * .5, FU.uS.value.y / bl[0].height * .5); this.draw(mb, bl[0]); for (let i = 1; i < bl.length; i++) { md.uniforms.t.value = bl[i - 1].texture; md.uniforms.px.value.set(.5 / bl[i - 1].width, .5 / bl[i - 1].height).multiplyScalar(1.6); this.draw(md, bl[i]); } for (let i = bl.length - 1; i > 0; i--) { mu.uniforms.t.value = bl[i].texture; mu.uniforms.px.value.set(1 / bl[i].width, 1 / bl[i].height); mu.uniforms.k.value = .85; this.draw(mu, bl[i - 1]); } FU.tB.value = bl[0].texture; }
    FU.t.value = rt.texture; this.draw(this.fin[LV[this.level].aa ? 2 : g ? 1 : 0], null); R.autoClear = true; if (q) gl.endQuery(tq.TIME_ELAPSED_EXT);
  },
};
window.Gfx = X;
})();
