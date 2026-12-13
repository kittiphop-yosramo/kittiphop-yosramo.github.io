// riley.dev — ฉากหลังกาแล็กซีทั้งหน้า (Three.js) กล้องบินผ่านกาแล็กซีตามการเลื่อนหน้า
// พอร์ตตัวสร้างกาแล็กซีจากตัวสร้างกาแล็กซีที่ทำไว้เอง (แขนก้นหอย ส่วนป่อง เนบิวลา แนวฝุ่น)
// ภาพดาวเคราะห์: Solar System Scope, CC BY 4.0 (ให้เครดิตไว้ท้ายเว็บ)
import * as THREE from "three";

const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const COARSE = matchMedia("(pointer: coarse)").matches;
const Q = COARSE || innerWidth < 760 ? 0.32 : 1;          // จำนวนดาวบนมือถือลดเหลือราว 1/3
const $ = s => document.querySelector(s);

let renderer;
try { renderer = new THREE.WebGLRenderer({antialias: false, alpha: false, powerPreference: "high-performance"}); }
catch(e){ console.warn("cosmos: no WebGL", e); throw e; }
const cv = renderer.domElement; cv.id = "cosmos"; cv.setAttribute("aria-hidden", "true");
document.body.prepend(cv);
document.documentElement.classList.add("cosmos-on");
window.RILEY_COSMOS = true;
const PR = Math.min(devicePixelRatio, COARSE ? 1.25 : 1.5);
renderer.setPixelRatio(PR);
renderer.setSize(innerWidth, innerHeight, false);
renderer.setClearColor(0x02030a, 1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.55;

const scene = new THREE.Scene();
const pScene = new THREE.Scene();   // ดาวเคราะห์วาดทีหลังสุด ไม่ให้จุดดาวของกาแล็กซีทับหน้าดาว
renderer.autoClear = false;
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.02, 3000);

/* ---------- สุ่มแบบคงที่ (ทุกครั้งที่เปิดได้กาแล็กซีหน้าตาเดิม) ---------- */
let seed = 20261203;
const R = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const rnd = (a = 0, b = 1) => a + R() * (b - a);
const gauss = () => { let u = 0, v = 0; while(!u) u = R(); while(!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const pick = a => a[(R() * a.length) | 0];

/* ---------- shader ดาว/แก๊ส: หมุนรอบแกนใน GPU ไม่คำนวณตำแหน่งบน CPU ---------- */
const U = {uTime: {value: 0}, uSpin: {value: 0}};
function pointsMaterial({mode = 0, scale = 30, opacity = 1, blending = THREE.AdditiveBlending, maxSize = 120, spin = 1}){
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending,
    uniforms: {uTime: U.uTime, uSpin: U.uSpin, uScale: {value: scale}, uOpacity: {value: opacity}, uPR: {value: PR},
               uMode: {value: mode}, uMax: {value: maxSize}, uSpinK: {value: spin}},
    vertexShader: `
      attribute vec3 color; attribute float aSize; attribute float aSeed;
      uniform float uTime, uSpin, uScale, uPR, uMax, uMode, uSpinK;
      varying vec3 vColor; varying float vTw;
      void main(){
        // ด้านในหมุนเร็วกว่าด้านนอกเล็กน้อย ให้แขนดูมีชีวิต
        float r = length(position.xz);
        float a = -uSpin * uSpinK * (1.0 + 0.6 / (1.0 + r * 0.35));
        float c = cos(a), s = sin(a);
        vec3 p = vec3(c * position.x - s * position.z, position.y, s * position.x + c * position.z);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = uMode < 0.5 ? 0.72 + 0.28 * sin(uTime * (1.0 + aSeed * 3.0) + aSeed * 60.0) : 1.0;
        vTw = tw;
        gl_PointSize = min(aSize * uScale * uPR / -mv.z, uMax * uPR) * mix(1.0, tw, 0.6);
        vColor = color;
      }`,
    fragmentShader: `
      uniform float uOpacity, uMode; varying vec3 vColor; varying float vTw;
      void main(){
        vec2 p = gl_PointCoord - 0.5; float d = dot(p, p);
        if(d > 0.25) discard;
        float a = uMode < 0.5 ? exp(-d * 60.0) * 1.5 + exp(-d * 12.0) * 0.4 : exp(-d * 9.0) * smoothstep(0.25, 0.08, d);
        gl_FragColor = vec4(vColor * (uMode < 0.5 ? vTw : 1.0), a * uOpacity);
      }`
  });
}
function makePoints(n, fill, opts){
  n = Math.max(1, Math.round(n));
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), sd = new Float32Array(n);
  const c = new THREE.Color(), v = new THREE.Vector3();
  for(let i = 0; i < n; i++){ const s = fill(i, v, c); pos.set([v.x, v.y, v.z], i * 3); col.set([c.r, c.g, c.b], i * 3); size[i] = s; sd[i] = R(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(size, 1)); g.setAttribute("aSeed", new THREE.BufferAttribute(sd, 1));
  const p = new THREE.Points(g, pointsMaterial(opts)); p.frustumCulled = false; return p;
}

/* ---------- กาแล็กซี ---------- */
const ARMS = 2, R_MAX = 14;
const armAngle = (arm, r) => arm * (Math.PI * 2 / ARMS) + Math.log(Math.max(r, 0.4) / 0.4) / 0.38;
const galaxy = new THREE.Group(); galaxy.rotation.z = 0.08; scene.add(galaxy);
const COL_OLD = ["#ffd6a0", "#ffe8c8", "#ffc890"].map(h => new THREE.Color(h));
const COL_YOUNG = ["#9db8ff", "#c4d4ff", "#ffffff", "#aac4ff", "#b9a8ff"].map(h => new THREE.Color(h));
// ดาวน้อยกว่าต้นฉบับ (300k) จึงขยายขนาดและความสว่างชดเชย และไม่มี bloom
const BOOST = Q < 1 ? 1.55 : 1.25;
galaxy.add(makePoints(90000 * Q, (i, v, c) => {
  const arm4 = i % 4, major = arm4 % 2 === 0, inArm = R() < (major ? .8 : .45);
  const r = inArm ? .6 + Math.pow(R(), .85) * (R_MAX - .6) : Math.min(-Math.log(1 - R() * .995) * 3.2, R_MAX);
  const spread = (major ? .16 : .26) + .035 * r;
  const th = inArm ? armAngle(0, r) + arm4 * Math.PI / 2 : rnd(0, Math.PI * 2);
  v.set(Math.cos(th) * r + gauss() * spread, gauss() * .16 * Math.exp(-r / 9) * (inArm ? 1 : 1.5), Math.sin(th) * r + gauss() * spread);
  const t = Math.min(r / R_MAX, 1), young = inArm && R() < .6 + .3 * t;
  c.copy(young ? pick(COL_YOUNG) : pick(COL_OLD)).multiplyScalar((young ? .5 * (1.05 - t * .35) : .2 * (1.1 - t * .5)) * BOOST);
  let s = rnd(.7, 1.4) * BOOST; if(R() < .012){ s *= 3; c.multiplyScalar(1.8); } return s;
}, {mode: 0, scale: 30, maxSize: 40}));
galaxy.add(makePoints(16000 * Q, (i, v, c) => {           // ส่วนป่องใจกลาง
  const k = Math.pow(R(), 1.8); v.set(gauss() * 1.35, gauss() * .55, gauss()).multiplyScalar(.15 + k * 1.1);
  c.set(v.length() < .8 ? "#fff4dd" : "#ffd29a").multiplyScalar(.16 * BOOST); return rnd(.7, 1.5) * BOOST;
}, {mode: 0, scale: 30, maxSize: 40}));
const NEB = ["#ff4f9c", "#ff6fb8", "#d94fe0", "#7f6bff", "#4f8dff", "#ff8a6b", "#3ad1ff"].map(h => new THREE.Color(h));
galaxy.add(makePoints(3200 * Math.max(Q, .5), (i, v, c) => {   // เนบิวลาตามแขน
  const r = rnd(1.8, 12.5), th = armAngle(i % ARMS, r), sp = .18 + .03 * r;
  v.set(Math.cos(th) * r + gauss() * sp, gauss() * .08, Math.sin(th) * r + gauss() * sp);
  c.copy(pick(NEB)).multiplyScalar(rnd(.14, .3)); return rnd(.5, 1.4);
}, {mode: 1, scale: 30, maxSize: 300}));
galaxy.add(makePoints(600 * Math.max(Q, .5), (i, v, c) => {    // หมอกคลุมจาน
  const r = Math.pow(R(), .7) * 13, a = rnd(0, Math.PI * 2);
  v.set(Math.cos(a) * r, gauss() * .15, Math.sin(a) * r);
  c.set(r < 3 ? "#ffcf8a" : "#5a6cff").multiplyScalar(r < 3 ? .03 : .06); return rnd(2.5, 5);
}, {mode: 1, scale: 30, maxSize: 500}));
const dust = makePoints(9000 * Q, (i, v, c) => {               // แนวฝุ่นมืด
  const r = rnd(1.2, 12), th = armAngle(i % ARMS, r) - .32 / Math.max(r * .25, .6), sp = .1 + .025 * r;
  v.set(Math.cos(th) * r + gauss() * sp, gauss() * .04, Math.sin(th) * r + gauss() * sp);
  c.setRGB(.03, .02, .016); return rnd(.3, .7);
}, {mode: 1, scale: 30, opacity: .4, blending: THREE.NormalBlending, maxSize: 200});
dust.renderOrder = 2; galaxy.add(dust);

function glowTexture(stops){
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, s]) => grd.addColorStop(o, s));
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const sprite = (tex, s, o) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: o})); m.scale.set(s, s, 1); return m; };
const coreTex = glowTexture([[0, "rgba(255,246,225,1)"], [.12, "rgba(255,214,150,.7)"], [.4, "rgba(255,170,90,.18)"], [1, "rgba(0,0,0,0)"]]);
galaxy.add(sprite(coreTex, 7, .7));
galaxy.add(sprite(glowTexture([[0, "rgba(120,110,255,.35)"], [.5, "rgba(70,60,220,.1)"], [1, "rgba(0,0,0,0)"]]), 34, .7));

/* ---------- ท้องฟ้า กาแล็กซีไกลๆ และเนบิวลาฉากหลัง ---------- */
const sky = makePoints(14000 * Math.max(Q, .45), (i, v, c) => {
  v.randomDirection().multiplyScalar(rnd(600, 1200));
  c.copy(R() < .5 ? pick(COL_YOUNG) : pick(COL_OLD)).multiplyScalar(rnd(.3, 1));
  return rnd(1, 2.4) * (R() < .03 ? 2.2 : 1);
}, {mode: 0, scale: 900, maxSize: 8, spin: 0});
scene.add(sky);
scene.add(makePoints(70, (i, v, c) => {
  v.randomDirection().multiplyScalar(rnd(700, 1000));
  c.copy(pick(NEB)).lerp(new THREE.Color("#ffe2c0"), .6).multiplyScalar(rnd(.2, .4)); return rnd(8, 18);
}, {mode: 1, scale: 900, maxSize: 40, spin: 0}));
const NEB_BG = [["rgba(255,79,156,.5)", [-260, 120, -600], 520], ["rgba(90,80,255,.55)", [320, -80, -650], 620], ["rgba(58,209,255,.35)", [80, 260, -700], 480], ["rgba(217,79,224,.4)", [-380, -220, -520], 420]];
NEB_BG.forEach(([col, p, s]) => { const m = sprite(glowTexture([[0, col], [.45, col.replace(/[\d.]+\)$/, ".12)")], [1, "rgba(0,0,0,0)"]]), s, .55); m.position.set(...p); scene.add(m); });

/* ---------- ดาวเคราะห์แบบสมจริง (หนัง=ดาวพฤหัส เกม=ดาวเสาร์ 3D=ดาวศุกร์ เว็บ=โลก เหมือนใน reel) ----------
   shader เอง: เส้นแบ่งกลางวัน/กลางคืน ขอบดาวมืดลง (limb darkening) ชั้นบรรยากาศเรืองที่ขอบ
   โลกมีไฟเมืองด้านกลางคืน แสงสะท้อนบนมหาสมุทร และชั้นเมฆแยก วงแหวนดาวเสาร์มีเงาของดาวพาดทับ */
const loader = new THREE.TextureLoader();
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const tex = (f, srgb = true) => { const t = loader.load(`assets/cosmos/${f}?v=9`); if(srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t; };
const BLACK = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); BLACK.needsUpdate = true;
const OUT = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;
const VS = `varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vP;
  void main(){ vUv = uv; vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const SURFACE_FS = `
  uniform sampler2D uDay, uNight, uSpec; uniform vec3 uSun, uAtmo; uniform float uAtmoK, uNightK, uSpecK, uLimb, uGain;
  varying vec2 vUv; varying vec3 vN; varying vec3 vW;
  void main(){
    vec3 N = normalize(vN), L = normalize(uSun), V = normalize(cameraPosition - vW);
    float ndl = dot(N, L), mu = max(dot(N, V), 0.0);
    float lit = smoothstep(-0.05, 0.2, ndl);
    vec3 day = texture2D(uDay, vUv).rgb;
    float limb = mix(1.0, 0.55 + 0.45 * pow(mu, 0.5), uLimb);
    vec3 col = day * (0.012 + uGain * max(ndl, 0.0) * limb);
    col += texture2D(uNight, vUv).rgb * pow(1.0 - lit, 2.0) * uNightK * vec3(1.0, 0.75, 0.45);
    vec3 H = normalize(L + V);
    col += vec3(1.0, 0.9, 0.75) * texture2D(uSpec, vUv).r * uSpecK * pow(max(dot(N, H), 0.0), 70.0) * lit * 1.6;
    float fres = pow(1.0 - mu, 2.6);
    col += uAtmo * fres * uAtmoK * smoothstep(-0.3, 0.55, ndl) * 0.9;
    gl_FragColor = vec4(col, 1.0);` + OUT + `
  }`;
const CLOUD_FS = `
  uniform sampler2D uMap; uniform vec3 uSun; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
  void main(){
    vec3 N = normalize(vN); float ndl = dot(N, normalize(uSun)), mu = max(dot(N, normalize(cameraPosition - vW)), 0.0);
    float a = texture2D(uMap, vUv).r; a = smoothstep(0.08, 0.9, a);
    gl_FragColor = vec4(vec3(1.0) * (0.01 + 1.2 * max(ndl, 0.0)), a * (0.15 + 0.85 * smoothstep(-0.15, 0.25, ndl)) * smoothstep(0.0, 0.3, mu));` + OUT + `
  }`;
const HALO_FS = `
  uniform vec3 uSun, uAtmo; uniform float uK; varying vec3 vN; varying vec3 vW;
  void main(){
    vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
    float i = pow(smoothstep(0.0, 0.34, abs(dot(N, V))), 1.6);   // สว่างชิดผิวดาว แล้วจางออกไปในอวกาศ
    float day = smoothstep(-0.35, 0.6, dot(-N, normalize(uSun)) * -1.0);
    gl_FragColor = vec4(uAtmo * i * uK * day, 1.0);` + OUT + `
  }`;
const RING_FS = `
  uniform sampler2D uMap; uniform vec3 uSun, uCenter; uniform float uR, uIn, uOut; varying vec3 vW; varying vec3 vP;
  void main(){
    float u = (length(vP.xy) - uIn) / (uOut - uIn); if(u < 0.0 || u > 1.0) discard;
    vec4 c = texture2D(uMap, vec2(u, 0.5));
    vec3 L = normalize(uSun), oc = vW - uCenter; float b = dot(oc, L), h = b * b - (dot(oc, oc) - uR * uR);
    float sh = (h > 0.0 && b < 0.0) ? smoothstep(0.0, uR * uR * 0.08, h) : 0.0;   // เงาของดาวพาดบนวงแหวน
    gl_FragColor = vec4(c.rgb * (0.05 + 1.15 * (1.0 - sh)), c.a * 0.92);` + OUT + `
  }`;
const SUN0 = () => ({value: new THREE.Vector3(1, .3, .5)});
function planet({map, radius, tilt = .3, atmo = "#ffffff", atmoK = .3, halo = 0, night = null, spec = null, clouds = null, limb = .6, gain = .8}){
  const g = new THREE.Group(); g.rotation.z = tilt; const sun = SUN0();
  const seg = COARSE ? 48 : 96;
  const body = new THREE.Mesh(new THREE.SphereGeometry(radius, seg, seg / 2), new THREE.ShaderMaterial({vertexShader: VS, fragmentShader: SURFACE_FS,
    uniforms: {uDay: {value: tex(map)}, uNight: {value: night ? tex(night) : BLACK}, uSpec: {value: spec ? tex(spec, false) : BLACK}, uSun: sun,
               uAtmo: {value: new THREE.Color(atmo)}, uAtmoK: {value: atmoK}, uNightK: {value: night ? 2.2 : 0}, uSpecK: {value: spec ? 1 : 0}, uLimb: {value: limb}, uGain: {value: gain}}}));
  g.add(body); g.userData = {body, sun, radius};
  if(clouds){ const c = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.008, seg, seg / 2), new THREE.ShaderMaterial({vertexShader: VS, fragmentShader: CLOUD_FS,
    transparent: true, depthWrite: false, uniforms: {uMap: {value: tex(clouds, false)}, uSun: sun}})); g.add(c); g.userData.clouds = c; }
  if(halo){ g.add(new THREE.Mesh(new THREE.SphereGeometry(radius * (1 + halo), 64, 32), new THREE.ShaderMaterial({vertexShader: VS, fragmentShader: HALO_FS,
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {uSun: sun, uAtmo: {value: new THREE.Color(atmo)}, uK: {value: .9}}}))); }
  pScene.add(g); return g;
}
// ดาวประจำแต่ละส่วนของหน้า เลื่อนไปส่วนไหน กล้องก็บินไปหาดาวดวงนั้น
const BODY = {
  mercury: planet({map: "mercury.jpg", gain: .9, radius: .62, tilt: .02, atmo: "#c9bfb2", atmoK: 0, limb: .5}),
  venus:   planet({map: "venus.jpg", gain: .8, radius: .95, tilt: .05, atmo: "#ffd98a", atmoK: .9, halo: .06, limb: .9}),
  earth:   planet({map: "earth.jpg", gain: 1.05, radius: 1, tilt: .41, atmo: "#4f9dff", atmoK: 1.1, halo: .055, night: "earth_night.jpg", spec: "earth_spec.jpg", clouds: "earth_clouds.jpg", limb: .35}),
  moon:    planet({map: "moon.jpg", gain: .95, radius: .27, tilt: .1, atmo: "#ffffff", atmoK: 0, limb: .4}),
  uranus:  planet({map: "uranus.jpg", gain: .85, radius: .85, tilt: 1.7, atmo: "#9ff0ff", atmoK: .7, halo: .05, limb: .9}),
  mars:    planet({map: "mars.jpg", gain: .9, radius: .75, tilt: .44, atmo: "#ffb08a", atmoK: .35, halo: .03, limb: .55}),
  jupiter: planet({map: "jupiter.jpg", gain: .68, radius: 1.6, tilt: .05, atmo: "#e8cfa6", atmoK: .25, halo: .035, limb: .8}),
  saturn:  planet({map: "saturn.jpg", gain: .62, radius: 1, tilt: .45, atmo: "#f0dcae", atmoK: .2, halo: .03, limb: .8}),
  neptune: planet({map: "neptune.jpg", gain: .9, radius: .9, tilt: .5, atmo: "#5f8cff", atmoK: .9, halo: .05, limb: .9})
};
const PLANETS = Object.values(BODY);
{ // วงแหวนดาวเสาร์: ภาพแถบแนวนอน แกน u คือรัศมี
  const sat = BODY.saturn, R0 = sat.userData.radius, inner = R0 * 1.24, outer = R0 * 2.36;
  const ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 256, 1), new THREE.ShaderMaterial({vertexShader: VS, fragmentShader: RING_FS,
    transparent: true, side: THREE.DoubleSide, depthWrite: false,
    uniforms: {uMap: {value: tex("saturn_ring.png")}, uSun: sat.userData.sun, uCenter: {value: new THREE.Vector3()}, uR: {value: R0}, uIn: {value: inner}, uOut: {value: outer}}}));
  ring.rotation.x = -Math.PI / 2 + .42; sat.add(ring); sat.userData.ring = ring;
}
// ดวงอาทิตย์: ผิวเรืองแสงเอง + แสงฟุ้งสองชั้น
const SUNBODY = new THREE.Group();
{
  const r = 1.7, m = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32), new THREE.MeshBasicMaterial({map: tex("sun.jpg"), color: new THREE.Color(1.5, 1.25, 1)}));
  SUNBODY.add(m, sprite(glowTexture([[0, "rgba(255,240,200,1)"], [.2, "rgba(255,190,90,.55)"], [.5, "rgba(255,120,40,.12)"], [1, "rgba(0,0,0,0)"]]), r * 7, .9),
                 sprite(glowTexture([[0, "rgba(255,255,240,.0)"], [.42, "rgba(255,230,170,.0)"], [.47, "rgba(255,230,170,.55)"], [.62, "rgba(255,170,80,.1)"], [1, "rgba(0,0,0,0)"]]), r * 3.1, .8));
  SUNBODY.userData = {body: m, radius: r}; pScene.add(SUNBODY);
}

/* ---------- ดาวสว่างที่มีแฉกแสง (diffraction spikes) แบบภาพถ่ายกล้องโทรทรรศน์ ---------- */
const spikeTex = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.translate(128, 128);
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, 60); glow.addColorStop(0, "rgba(255,255,255,1)"); glow.addColorStop(.08, "rgba(230,236,255,.85)"); glow.addColorStop(.35, "rgba(150,170,255,.12)"); glow.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = glow; g.beginPath(); g.arc(0, 0, 60, 0, 7); g.fill();
  [0, Math.PI / 2].forEach(r => { g.save(); g.rotate(r); const l = g.createLinearGradient(-128, 0, 128, 0);
    l.addColorStop(0, "rgba(255,255,255,0)"); l.addColorStop(.5, "rgba(235,240,255,.9)"); l.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = l; g.fillRect(-128, -1.2, 256, 2.4); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const SPIKES = [];
for(let i = 0; i < (Q < 1 ? 14 : 30); i++){
  const m = new THREE.Sprite(new THREE.SpriteMaterial({map: spikeTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    color: new THREE.Color().copy(pick([...COL_YOUNG, ...COL_OLD])), opacity: rnd(.5, .95)}));
  m.position.copy(new THREE.Vector3().randomDirection().multiplyScalar(rnd(500, 900))); const s = rnd(7, 16); m.scale.set(s, s, 1);
  m.userData = {s, ph: rnd(0, 6.28), sp: rnd(.6, 1.6)}; scene.add(m); SPIKES.push(m);
}

/* ---------- ดาวตก ---------- */
const METEORS = [];
const meteorMat = new THREE.LineBasicMaterial({color: 0xdfe4ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false});
function meteor(){
  const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const l = new THREE.Line(g, meteorMat.clone()); l.frustumCulled = false; scene.add(l);
  const dir = new THREE.Vector3(rnd(-1, 1), rnd(-.6, -.2), rnd(-.3, .3)).normalize();
  const start = camera.position.clone().add(new THREE.Vector3(rnd(-30, 30), rnd(8, 22), rnd(-40, -25)).applyQuaternion(camera.quaternion));
  METEORS.push({l, dir, start, t: 0, len: rnd(4, 9), speed: rnd(45, 70)});
}

/* ---------- เส้นทางกล้อง: ทุกส่วนของหน้ามีดาวประจำ ----------
   [ส่วนของหน้า, กล้อง (มุมรอบกาแล็กซี°, ระยะจากใจกลาง, ความสูง) หรือ Vector3, จุดที่มอง, ดาว, ระยะข้างหน้า, ขวา(+)/ซ้าย(-), ขึ้น/ลง] */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ORB = (deg, r, h) => V(Math.cos(deg * Math.PI / 180) * r, h, Math.sin(deg * Math.PI / 180) * r);
const KEYS = [
  ["#top",       V(-10, 7.2, 12.5),   V(0, -3.4, 0)],                         // หน้าแรก: กาแล็กซีเต็มจอ
  ["#interlude", ORB(150, 16, 3.5),   V(0, 0, 0), SUNBODY,      10,  5.2,  .6],   // ดวงอาทิตย์
  ["#move",      ORB(185, 15, 2.2),     V(0, 0, 0), BODY.venus,   5.5,  3.0, -.4],  // ดาวศุกร์
  ["#work",      ORB(220, 15, 3),   V(0, 0, 0), BODY.earth,   6,   -3.4,  .6],  // โลก + ดวงจันทร์
  [".tally",     ORB(255, 15, 2.5),   V(0, 0, 0), BODY.uranus,  5.2,  2.9,  0],   // ดาวยูเรนัส
  [".reveal",    ORB(285, 15, 3.5),   V(0, 0, 0), BODY.mercury, 4.6, -2.5,  .2],  // ดาวพุธ
  ["#clips",     ORB(315, 15, 2),     V(0, 0, 0), BODY.mars,    4.8, -2.8,  .8],  // ดาวอังคาร
  ["#craft",     ORB(350, 16, 3),     V(0, 0, 0), BODY.jupiter, 8,    4.6, -.6],  // ดาวพฤหัส
  ["#about",     ORB(25, 16, 4),      V(0, 0, 0), BODY.saturn,  7.5, -4.2,  .3],  // ดาวเสาร์
  ["#contact",   V(0, 25, 5.5),       V(0, 0, 0), BODY.neptune, 6,    3.2, -1.3]  // ดาวเนปจูน + เห็นทั้งกาแล็กซี
];
const UP = V(0, 1, 0);
KEYS.forEach(([, c, look, P, d, side, up]) => {
  if(!P) return;
  const fwd = look.clone().sub(c).normalize(), right = fwd.clone().cross(UP).normalize(), upv = right.clone().cross(fwd);
  P.position.copy(c).addScaledVector(fwd, d).addScaledVector(right, side).addScaledVector(upv, up);
  if(!P.userData.sun) return;
  // แสงมาจากใจกลางกาแล็กซีผสมทิศของกล้อง ให้เห็นดาวกว่าครึ่งดวง มีเส้นแบ่งกลางวัน/กลางคืน
  const toCore = P.position.clone().negate().normalize(), toCam = c.clone().sub(P.position).normalize();
  P.userData.sun.value.copy(toCore.multiplyScalar(.55).addScaledVector(toCam, .7).addScaledVector(upv, .35).addScaledVector(right, side > 0 ? .3 : -.3).normalize());
  if(P.userData.ring) P.userData.ring.material.uniforms.uCenter.value.copy(P.position);
});
{ // ดวงจันทร์ลอยข้างโลก รับแสงทิศเดียวกัน
  const e = BODY.earth; BODY.moon.position.copy(e.position).add(V(1.9, .55, 1.2)); BODY.moon.userData.sun.value.copy(e.userData.sun.value);
}
// จอแนวตั้ง (มือถือ): ขยับพระอาทิตย์เข้ามาด้านบนกลางจอ ให้เห็นเต็มดวง
function placeSun(){
  const [, c, look, P, d, side, up] = KEYS.find(k => k[3] === SUNBODY), tall = innerWidth / innerHeight < .8;
  const fwd = look.clone().sub(c).normalize(), right = fwd.clone().cross(UP).normalize(), upv = right.clone().cross(fwd);
  P.position.copy(c).addScaledVector(fwd, d).addScaledVector(right, tall ? .8 : side).addScaledVector(upv, tall ? 3 : up);
}
const ANCH = KEYS.map(k => $(k[0]));
// ส่วนที่ถูกตรึงจอ (pin) วัดจากกล่องที่ห่อไว้ ไม่งั้นตำแหน่งจะวิ่งตามการเลื่อน
const anchorTop = el => { if(!el) return 0; const p = el.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el; return p.getBoundingClientRect().top + scrollY; };
const smooth = t => t * t * (3 - 2 * t);
// เคลื่อนกล้องเป็นวงโค้งรอบกาแล็กซี (มุม รัศมี ความสูง) ไม่ตัดผ่านใจกลาง
const cyl = v => [Math.atan2(v.z, v.x), Math.hypot(v.x, v.z), v.y];
function arc(a, b, t, out){
  const [aa, ar, ay] = cyl(a), [ba, br, by] = cyl(b); let d = ba - aa; d = Math.atan2(Math.sin(d), Math.cos(d));
  const ang = aa + d * t, r = ar + (br - ar) * t; return out.set(Math.cos(ang) * r, ay + (by - ay) * t, Math.sin(ang) * r);
}
let SECT = 0;
// ดาวโผล่เฉพาะตอนอยู่ส่วนของตัวเอง (และค่อยๆ ขยายเข้ามาตอนบินใกล้ถึง)
const SHOW = KEYS.map(([, , , P], k) => P ? [P, k] : null).filter(Boolean);
SHOW.push([BODY.moon, KEYS.findIndex(k => k[0] === "#work")]);
function showBodies(){ for(const [P, k] of SHOW){ const d = Math.abs(SECT - k), s = d < .3 ? 1 : d > .6 ? 0 : smooth(1 - (d - .3) / .3); P.visible = s > .001; P.scale.setScalar(Math.max(s, .001)); } }
const pos = KEYS[0][1].clone(), look = KEYS[0][2].clone(), wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3();
function scrollTarget(){
  const y = scrollY + innerHeight * .45;
  const tops = ANCH.map(anchorTop);
  let i = 0; while(i < tops.length - 1 && y >= tops[i + 1]) i++;
  SECT = i >= KEYS.length - 1 ? i : i + Math.min(1, Math.max(0, (y - tops[i]) / Math.max(1, tops[i + 1] - tops[i])));
  if(i >= KEYS.length - 1){ wantPos.copy(KEYS.at(-1)[1]); wantLook.copy(KEYS.at(-1)[2]); return; }
  // ค้างที่ดาวประจำส่วนช่วงแรก แล้วค่อยบินไปดวงถัดไป
  const raw = Math.min(1, Math.max(0, (y - tops[i]) / Math.max(1, tops[i + 1] - tops[i])));
  const t = smooth(Math.min(1, Math.max(0, (raw - .3) / .7)));
  arc(KEYS[i][1], KEYS[i + 1][1], t, wantPos); wantLook.lerpVectors(KEYS[i][2], KEYS[i + 1][2], t);
}

/* ---------- เมาส์ / การเตือนเร่งความเร็ว (warp) ---------- */
const mouse = {x: 0, y: 0, sx: 0, sy: 0};
addEventListener("pointermove", e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; }, {passive: true});
let warp = 0;
document.addEventListener("click", e => { if(e.target.closest('a[href^="#"]')) warp = 1; });   // กดเมนู = กระโดดข้ามอวกาศ
window.cosmosWarp = () => warp = 1;

/* ---------- เล่นกับอวกาศ: ลากหมุนกาแล็กซี, ชี้ดาวเห็นชื่อ, คลิกดาวแล้วซูมเข้าไปดู ---------- */
// ข้อมูลดาวตามลำดับ KEYS (ช่อง 0 = หน้าแรก ไม่มีดาว)
const INFO = [
  {th: "กาแล็กซี", en: "The galaxy", sth: "หน้าแรก", sen: "Home", tex: null},
  {th: "ดวงอาทิตย์", en: "The Sun", sth: "เปิดตัว", sen: "Intro", tex: "sun.jpg", fth: "ใหญ่จนใส่โลกได้ราว 1.3 ล้านใบ", fen: "About 1.3 million Earths would fit inside"},
  {th: "ดาวศุกร์", en: "Venus", sth: "ทำให้ขยับ", sen: "Make it move", tex: "venus.jpg", fth: "ร้อนที่สุดในระบบสุริยะ ราว 465°C", fen: "The hottest planet, about 465°C"},
  {th: "โลก", en: "Earth", sth: "ผลงาน", sen: "Work", tex: "earth.jpg", fth: "ดาวดวงเดียวที่รู้ว่ามีสิ่งมีชีวิต (และคนทำคลิป)", fen: "The only known home of life (and clip makers)"},
  {th: "ดาวยูเรนัส", en: "Uranus", sth: "ตัวเลข", sen: "Numbers", tex: "uranus.jpg", fth: "หมุนตะแคงข้าง แกนเอียงราว 98°", fen: "Spins on its side, tilted about 98°"},
  {th: "ดาวพุธ", en: "Mercury", sth: "แนะนำตัว", sen: "Hello", tex: "mercury.jpg", fth: "หนึ่งปีบนดาวพุธยาวแค่ 88 วัน", fen: "A year here lasts just 88 days"},
  {th: "ดาวอังคาร", en: "Mars", sth: "คลิป", sen: "Clips", tex: "mars.jpg", fth: "มีภูเขาไฟโอลิมปัส สูงราว 22 กม.", fen: "Home of Olympus Mons, about 22 km tall"},
  {th: "ดาวพฤหัสบดี", en: "Jupiter", sth: "ที่ทำได้", sen: "What I do", tex: "jupiter.jpg", fth: "มวลมากกว่าดาวเคราะห์ดวงอื่นรวมกันราว 2.5 เท่า", fen: "About 2.5× the mass of all other planets combined"},
  {th: "ดาวเสาร์", en: "Saturn", sth: "เกี่ยวกับ", sen: "About", tex: "saturn.jpg", ring: true, fth: "เบากว่าน้ำ ถ้ามีอ่างใหญ่พอจะลอยได้", fen: "Less dense than water: it would float"},
  {th: "ดาวเนปจูน", en: "Neptune", sth: "ติดต่อ", sen: "Contact", tex: "neptune.jpg", fth: "ลมแรงที่สุดในระบบสุริยะ ราว 2,000 กม./ชม.", fen: "The fastest winds known, about 2,000 km/h"}
];
const MOON = {th: "ดวงจันทร์", en: "The Moon", sth: "ผลงาน", sen: "Work", fth: "ห่างจากโลกราว 384,000 กม.", fen: "About 384,000 km from Earth"};
const isEN = () => document.documentElement.lang === "en";
const PICK = SHOW.map(([P, k]) => ({P, k, info: P === BODY.moon ? MOON : INFO[k]}));
const FINE = matchMedia("(pointer: fine)").matches;
// ชี้/คลิกโดนเนื้อหาของหน้า ไม่นับว่าโดนดาว
const BLOCK = "a,button,input,select,textarea,label,video,img,figure,canvas:not(#cosmos),p,h1,h2,h3,h4,li,blockquote,code,.btn,.nav,.sheet,.work,.clip,.cr,.cr-feat,.lanyard,.mc,.filters,.about-text,.hero-card,.hero-text,.orbit-rail,.planet-tag";
const ptr = {x: -1e4, y: -1e4, free: false};
addEventListener("pointermove", e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.free = !e.target.closest?.(BLOCK); }, {passive: true});
document.addEventListener("pointerleave", () => { ptr.x = ptr.y = -1e4; });

const tag = Object.assign(document.createElement("div"), {className: "planet-tag", innerHTML: "<b></b><span></span><small></small>"});
tag.setAttribute("aria-hidden", "true"); document.body.append(tag);
let hover = null, focus = null, focusK = 0, focusY = 0, tagFor = null;
const _v = new THREE.Vector3();
function onScreen(item){
  const {P} = item; if(!P.visible || P.scale.x < .5) return null;
  _v.copy(P.position).project(camera); if(_v.z > 1) return null;
  const d = camera.position.distanceTo(P.position);
  const r = (P.userData.radius || 1) * P.scale.x / (d * Math.tan(camera.fov * Math.PI / 360)) * innerHeight / 2;
  return {x: (_v.x + 1) / 2 * innerWidth, y: (1 - _v.y) / 2 * innerHeight, r};
}
function pickAt(x, y){
  let best = null;
  for(const it of PICK){ const s = onScreen(it); if(!s) continue; const d = Math.hypot(x - s.x, y - s.y);
    if(d < s.r * 1.12 + 10 && (!best || d < best.d)) best = {it, s, d}; }
  return best;
}
let tagKey = "";
function paintTag(it, s){
  const en = isEN(), i = it.info, focused = focus === it, key = i.en + focused + en;
  if(key !== tagKey){ tagKey = key;
  tag.children[0].textContent = en ? i.en : i.th;
  tag.children[1].textContent = (en ? "Section · " : "ตอน · ") + (en ? i.sen : i.sth);
  tag.children[2].textContent = focused ? (en ? i.fen : i.fth) + (en ? "  ·  click it again to poke, click space to go back" : "  ·  คลิกดาวอีกทีเพื่อจิ้ม คลิกที่ว่างเพื่อกลับ")
                                        : (en ? "Click to zoom in" : "คลิกเพื่อซูมเข้าไปดู");
  tag.classList.toggle("focused", focused); }
  tagFor = it;
  // ป้ายอยู่ข้างดาวฝั่งที่มีที่ว่าง
  // ป้ายอยู่ข้างดาวฝั่งที่มีที่ว่าง ถ้าไม่มีที่ทั้งสองฝั่ง (ดาวใหญ่เต็มจอ) ย้ายไปไว้ล่างกลางจอ
  const w = tag.offsetWidth || 280, h = tag.offsetHeight || 90, gap = s.r + 18, R = innerWidth - 72;
  let x, y = Math.max(70 + h / 2, Math.min(innerHeight - 24 - h / 2, s.y));
  if(s.x < innerWidth * .62 && s.x + gap + w < R) x = s.x + gap;
  else if(s.x - gap - w > 12) x = s.x - gap - w;
  else if(s.x + gap + w < R) x = s.x + gap;
  else { x = (innerWidth - w) / 2; y = innerHeight - 36 - h / 2; }
  tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translateY(-50%)`;
}
const sfx = n => window.rileySfx?.(n);
function setFocus(it){
  sfx(it ? "zoom" : "out");
  focus = it; focusY = scrollY; warp = Math.max(warp, .45);
  document.documentElement.classList.toggle("planet-focus", !!it);
}
document.addEventListener("click", e => {
  if(REDUCED) return;                                           // ปิดการเคลื่อนไหว: ไม่ซูมดาว
  if(spin.moved) { spin.moved = false; return; }               // เพิ่งลากหมุน ไม่นับเป็นคลิก
  if(e.target.closest(BLOCK)) return;
  const hit = pickAt(e.clientX, e.clientY);
  if(hit){
    if(hit.it.P === SUNBODY) sunTap();
    if(focus === hit.it) poke(hit.it); else setFocus(hit.it);
  }
  else if(focus) setFocus(null);
});
document.addEventListener("keydown", e => { if(e.key === "Escape" && focus) setFocus(null); });
window.cosmosUnfocus = () => focus && setFocus(null);

// ลากที่ว่างเพื่อหมุนกาแล็กซี (เฉพาะเมาส์ จอสัมผัสใช้เลื่อนหน้าตามปกติ) ปล่อยแล้วยังหมุนต่อด้วยแรงเฉื่อย
const spin = {off: 0, vel: 0, down: false, x: 0, moved: false, used: false};
addEventListener("pointerdown", e => {
  if(REDUCED || e.pointerType !== "mouse" || e.button !== 0 || e.target.closest(BLOCK) || pickAt(e.clientX, e.clientY)) return;
  spin.down = true; spin.x = e.clientX; spin.moved = false; spin.vel = 0;
});
addEventListener("pointermove", e => {
  if(!spin.down) return;
  const dx = e.clientX - spin.x; spin.x = e.clientX;
  if(!spin.moved && Math.abs(dx) < 3) return;
  if(!spin.moved){ spin.moved = true; document.documentElement.classList.add("spinning"); getSelection()?.removeAllRanges(); }
  spin.off += dx * .0035; spin.vel = dx * .0035 * 60;
  if(!spin.used){ spin.used = true; document.documentElement.classList.add("spun"); }
}, {passive: true});
addEventListener("pointerup", () => { if(!spin.down) return; spin.down = false; document.documentElement.classList.remove("spinning");
  if(spin.moved) setTimeout(() => spin.moved = false, 0); });

// ป้ายบอกวิธีเล่นใต้หน้าแรก (เฉพาะเมาส์)
if(FINE && !REDUCED){
  const hint = Object.assign(document.createElement("p"), {className: "cosmos-hint"}); hint.setAttribute("aria-hidden", "true");
  const say = () => hint.innerHTML = isEN() ? "<i></i>Drag empty space to spin the galaxy · click a planet to zoom" : "<i></i>ลากที่ว่างเพื่อหมุนกาแล็กซี · คลิกดาวเพื่อซูม";
  say(); document.addEventListener("riley:lang", say); document.addEventListener("riley:ready", say); ($(".hero") || document.body).append(hint);
}

// ไปยังตอนที่ k ของหน้า (ให้กล้องไปหยุดที่ดาวประจำตอนพอดี)
function gotoSection(k){
  const tops = ANCH.map(anchorTop), ih = innerHeight;
  let y = k === 0 ? 0 : k >= tops.length - 1 ? tops[k] - ih * .45 + 40 : tops[k] + (tops[k + 1] - tops[k]) * .12 - ih * .45;
  y = Math.max(0, Math.min(y, document.documentElement.scrollHeight - ih));
  if(focus) setFocus(null);
  sfx("whoosh"); warp = 1; scrollTo({top: y, behavior: REDUCED ? "auto" : "smooth"});
}
window.cosmosMap = {info: INFO, sect: () => SECT, go: gotoSection};
window.cosmosKick = v => { spin.vel += v; warp = 1; };
window.cosmosSunOnScreen = () => onScreen({P: SUNBODY});

// คลิกดาวที่ซูมอยู่ = จิ้มดาว (หมุนติ้ว สั่นนิดๆ) / จิ้มดวงอาทิตย์ 5 ครั้งติดกัน = ซูเปอร์โนวา
function poke(it){ it.P.userData.kick = 1; sfx("poke"); }
let taps = [], nova = 0;
function sunTap(){
  const now = performance.now(); taps = taps.filter(t => now - t < 4000); taps.push(now);
  if(taps.length >= 5 && nova <= 0){ taps = []; nova = 1e-4; warp = 1;
    const s = onScreen({P: SUNBODY}) || {x: innerWidth / 2, y: innerHeight / 2};
    document.dispatchEvent(new CustomEvent("cosmos:nova", {detail: {x: s.x, y: s.y}})); }
}
function novaFx(dt){
  for(const it of PICK){ const u = it.P.userData; if(u.kick > 0){ u.kick = Math.max(0, u.kick - dt * .9);
    it.P.scale.multiplyScalar(1 + .05 * u.kick * Math.sin(performance.now() / 22)); } }
  if(nova <= 0) return;
  nova += dt / 3.2; const p = Math.min(1, nova);
  const f = p < .18 ? 1 - Math.pow(1 - p / .18, 3) : 1 - smooth((p - .18) / .82);
  SUNBODY.scale.multiplyScalar(1 + 2.4 * f);
  renderer.toneMappingExposure = 1.55 + 1.6 * f;
  if(p >= 1){ nova = 0; renderer.toneMappingExposure = 1.55; }
}
document.dispatchEvent(new CustomEvent("cosmos:ready"));

function interact(dt){
  // ซูมเข้า/ออกจากดาว
  if(focus && Math.abs(scrollY - focusY) > 60) setFocus(null);
  if(focus && !focus.P.visible) setFocus(null);
  focusK += ((focus ? 1 : 0) - focusK) * (1 - Math.pow(.02, dt));
  if(focusK > .001){
    const it = focus || tagFor; if(it){
      const P = it.P, r = (P.userData.radius || 1) * P.scale.x * (P.userData.ring ? 2.6 : 1);
      _v.copy(wantPos).sub(P.position).normalize().multiplyScalar(r * 3.1 + .6).add(P.position);
      wantPos.lerp(_v, focusK); wantLook.lerp(P.position, focusK);
    }
  }
  // แรงเฉื่อยของการหมุน
  if(!spin.down){ spin.off += spin.vel * dt; spin.vel *= Math.pow(.08, dt); }
}
function pointerUI(){
  const hit = ptr.free && !spin.down ? pickAt(ptr.x, ptr.y) : null;
  hover = hit ? hit.it : null;
  document.documentElement.classList.toggle("on-planet", !!hover);
  const show = focus || hover;
  if(show && nova <= 0){ const s = onScreen(show); if(s){ paintTag(show, s); tag.classList.add("on"); } else tag.classList.remove("on"); }
  else tag.classList.remove("on");
}
document.addEventListener("riley:lang", () => tagFor && tag.classList.contains("on") && paintTag(tagFor, onScreen(tagFor) || {x: 0, y: 0, r: 0}));

/* ---------- วนเรนเดอร์ ---------- */
function resize(){ placeSun(); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < .8 ? 70 : 55; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight, false); }
addEventListener("resize", resize); resize();
const clock = new THREE.Clock();
let nextMeteor = 3, frames = 0;
function frame(){
  const dt = Math.min(clock.getDelta(), .1), t = clock.elapsedTime;
  scrollTarget(); showBodies(); interact(dt); novaFx(dt);
  const k = REDUCED ? 1 : 1 - Math.pow(.0016, dt);     // ไล่ตามเป้าแบบนุ่มๆ
  pos.lerp(wantPos, k); look.lerp(wantLook, k);
  mouse.sx += (mouse.x - mouse.sx) * .05; mouse.sy += (mouse.y - mouse.sy) * .05;
  camera.position.copy(pos);
  camera.position.x += mouse.sx * 1.6; camera.position.y -= mouse.sy * 1.0;
  camera.lookAt(look);
  camera.updateMatrixWorld(); pointerUI();
  if(!REDUCED){
    U.uTime.value = t; U.uSpin.value = t * .018 + spin.off;
    PLANETS.forEach((p, i) => { p.userData.spin = (p.userData.spin || 0) + dt * (.03 + i * .01) * (focus && focus.P === p ? 6 : 1) * (1 + (p.userData.kick || 0) * 25); p.userData.body.rotation.y = p.userData.spin; if(p.userData.clouds) p.userData.clouds.rotation.y = t * .045; });
    SUNBODY.userData.spin = (SUNBODY.userData.spin || 0) + dt * .02 * (1 + (SUNBODY.userData.kick || 0) * 25); SUNBODY.userData.body.rotation.y = SUNBODY.userData.spin;
    SPIKES.forEach(m => { const k = .85 + .15 * Math.sin(t * m.userData.sp + m.userData.ph); m.scale.set(m.userData.s * k, m.userData.s * k, 1); });
    warp *= Math.pow(.25, dt);
    const fov = (camera.aspect < .8 ? 70 : 55) + warp * 28;
    if(Math.abs(camera.fov - fov) > .01){ camera.fov = fov; camera.updateProjectionMatrix(); }
    if((nextMeteor -= dt) < 0){ meteor(); nextMeteor = rnd(2.5, 7); }
    for(let i = METEORS.length - 1; i >= 0; i--){ const m = METEORS[i]; m.t += dt;
      const head = m.start.clone().addScaledVector(m.dir, m.t * m.speed), tail = head.clone().addScaledVector(m.dir, -m.len);
      m.l.geometry.setFromPoints([tail, head]); m.l.material.opacity = Math.max(0, 1 - m.t / 1.1);
      if(m.t > 1.1){ scene.remove(m.l); m.l.geometry.dispose(); METEORS.splice(i, 1); } }
  }
  renderer.clear(); renderer.render(scene, camera); renderer.clearDepth(); renderer.render(pScene, camera); frames++;
}
let running = false;
const sheetOpen = () => { const s = $("#sheet"); return s && !s.hidden; };
function loop(){ if(document.hidden || sheetOpen()){ running = false; return; } frame(); requestAnimationFrame(loop); }
function wake(){ if(!running && !document.hidden){ running = true; clock.getDelta(); requestAnimationFrame(loop); } }
if(REDUCED){ frame(); addEventListener("scroll", () => requestAnimationFrame(frame), {passive: true}); addEventListener("resize", () => requestAnimationFrame(frame)); }
else {
  document.addEventListener("visibilitychange", wake);
  new MutationObserver(wake).observe($("#sheet") || document.body, {attributes: true, attributeFilter: ["hidden"]});
  wake();
}
window.cosmosFrames = () => frames;
window.cosmosPlanetsOnScreen = () => PLANETS.map(p => { const v = p.position.clone().project(camera); return [Math.round((v.x + 1) / 2 * innerWidth), Math.round((1 - v.y) / 2 * innerHeight), v.z < 1]; });
