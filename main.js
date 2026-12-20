import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { extruded, engraved } from '../shared/text3d.js';
import { makeXR, panel, touchUV } from '../shared/xrkit.js';
{
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const UP = new THREE.Vector3(0, 1, 0);
const V = () => new THREE.Vector3();
const asset = id => { const el = document.getElementById(id); return el ? el.textContent.trim() : null; };
const b64buf = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const IMG = id => 'data:image/jpeg;base64,' + asset(id);
const SERIF = '"Instrument Serif", "Iowan Old Style", Georgia, "Times New Roman", serif';
const SANS = 'Inter, "Instrument Sans", system-ui, -apple-system, "Segoe UI", sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
const PINK = '#c4587a';

/* ================= renderer and the gallery ================= */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
let pxr = Math.min(devicePixelRatio, 1.25);
renderer.setPixelRatio(pxr); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xeeedea);
{ const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose(); }
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.02, 40);
const rig = new THREE.Group(); scene.add(rig); rig.add(camera);
scene.add(new THREE.HemisphereLight(0xffffff, 0xd6d2cc, 1.25));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(1.5, 5, 4);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -5.5, right: 5.5, top: 5, bottom: -5, near: 1, far: 14 }); scene.add(sun); sun.target.position.set(0, 0, 0); scene.add(sun.target);

const ROOM = { x0: -5, x1: 5, z0: -3.6, z1: 4.6, h: 3.4 };
const wallM = new THREE.MeshStandardMaterial({ color: 0xe9e4e0, roughness: 0.92 });
const floorM = new THREE.MeshPhysicalMaterial({ color: 0xd9d4cf, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2 });
const ceilM = new THREE.MeshStandardMaterial({ color: 0xa9a6a1, roughness: 1 });
const white = new THREE.MeshPhysicalMaterial({ color: 0xf3f1ee, roughness: 0.45, clearcoat: 0.3 });
// frosted acrylic for plinths and pedestals: you see the light through them
const frost = new THREE.MeshPhysicalMaterial({ color: 0xf2eef0, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15, transparent: true, opacity: 0.62, ior: 1.45, sheen: 0.4, sheenColor: 0xffe6ee, envMapIntensity: 1.4 });
const frostEdge = new THREE.MeshBasicMaterial({ color: 0xffeef3, transparent: true, opacity: 0.55, toneMapped: false });
const chrome = new THREE.MeshStandardMaterial({ color: 0xb7b9bd, roughness: 0.16, metalness: 1 });
const darkM = new THREE.MeshStandardMaterial({ color: 0x232325, roughness: 0.5 });
const SKIN = new THREE.MeshPhysicalMaterial({ color: 0xf1d2c0, roughness: 0.55, sheen: 0.5, sheenColor: 0xffe3d6 });
const KNIT = new THREE.MeshStandardMaterial({ color: 0x7c8494, roughness: 0.92 });

{
 const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0, cx = (ROOM.x0 + ROOM.x1) / 2, cz = (ROOM.z0 + ROOM.z1) / 2;
 const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorM); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0, cz); fl.receiveShadow = true; scene.add(fl);
 const wall = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, ROOM.h), wallM); m.position.set(x, ROOM.h / 2, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); };
 wall(W, cx, ROOM.z0, 0); wall(W, cx, ROOM.z1, Math.PI); wall(D, ROOM.x0, cz, Math.PI / 2); wall(D, ROOM.x1, cz, -Math.PI / 2);
 const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilM); ce.rotation.x = Math.PI / 2; ce.position.set(cx, ROOM.h, cz); scene.add(ce);
 const strip = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.03, 0.08), new THREE.MeshBasicMaterial({ color: 0xffffff })); strip.position.set(0, ROOM.h - 0.03, -1.4); scene.add(strip);
 // skirting
 const sk = new THREE.MeshStandardMaterial({ color: 0xe2e0dc, roughness: 0.9 });
 for (const [w, x, z, ry] of [[W, cx, ROOM.z0 + 0.005, 0], [D, ROOM.x0 + 0.005, cz, Math.PI / 2], [D, ROOM.x1 - 0.005, cz, -Math.PI / 2]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.08), sk); s.position.set(x, 0.04, z); s.rotation.y = ry; scene.add(s); }
}
function canvasTex(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { cv, ctx: cv.getContext('2d'), tex: t }; }
function texPlane(T, w, h, mat = {}) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: T.tex, transparent: true, ...mat })); }

/* --- the title on the back wall: letters standing out of the wall --- */
{
 const porc = new THREE.MeshPhysicalMaterial({ color: 0x2f2c2a, roughness: 0.35, clearcoat: 0.6 });
 const rose = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(PINK), roughness: 0.3, clearcoat: 0.8, sheen: 0.5, sheenColor: 0xffd0dc });
 const t1 = extruded('Shaped', { font: 'serif', size: 0.3, depth: 0.035, mat: porc }); t1.position.set(-3.1, 2.86, ROOM.z0 + 0.002); scene.add(t1);
 const t2 = extruded('Breath', { font: 'serifIt', size: 0.3, depth: 0.035, mat: rose }); t2.position.set(-3.1 + t1.userData.width + 0.12, 2.86, ROOM.z0 + 0.002); scene.add(t2);
 const sub = engraved([{ text: 'A SOFT ROBOTIC SLEEVE  ·  GROW IT WITH YOUR HAND, SHAPE IT WITH YOUR BREATH', font: `600 % ${SANS}`, size: 0.42, spacing: 3 }], { w: 3.6, h: 0.09, px: 2048, base: '#e9e4e0' });
 sub.position.set(-3.1 + 1.8, 2.72, ROOM.z0 + 0.003); scene.add(sub);
}
/* --- the posters (click one: it opens that chapter) --- */
const CHAPTERS = [
 { t: 'What is it?', bg: '#4a3a4c', img: 'i-hero', head: 'The shape grows between you and the sleeve', text: 'A soft silicone sleeve that wraps your arm and grows roots where you pull, as thick as you breathe. It holds one arm. Your other hand pinches a small bud and pulls: a root grows exactly where you pull, for as long as you pull. Let go, and it freezes. No two visitors leave the same shape.' },
 { t: 'How it works', bg: '#2f4a46', img: 'i-grow', head: 'Rests on the rod · laid over the arm · wraps and grips · pinch and pull', text: 'It rests on a steel rod. Picked up, it is laid over the forearm, wraps, then grips (3.5 kPa, a soft hug). Pinch a bud and pull: it grows where you pull. While you hold it, a long breath in makes it swell; a long breath out makes it slim.' },
 { t: 'Can it be made?', bg: '#3d4559', img: 'i-docked', head: 'Sense, remember, decide, respond', text: 'Sensors feel the arm and read the breath: a radar in the dock sees the chest move, nothing touches you. A controller decides; small pumps fill the grip, the ribs and each root. 14 buds, one root each. 25 cm longest root. 65° of bend at most per 5 cm.' },
 { t: 'Tested', bg: '#5a4440', img: 'i-scen', head: 'Grown with the real segment model', text: 'Every shape in the simulation is grown with the real segment model: at most 25 cm long, at most 65° of bend per 5 cm. Balanced, extreme and failure scenarios were run to find where the sleeve stops being comfortable.' },
 { t: 'The product', bg: '#4a4a3a', img: 'i-wearer', head: 'A living museum exhibit', text: 'At the end it breathes out, lets go of the arm and goes back to its rod, until the next person. Its only sound is its breath. In Homo Viridis (Christiansen et al., 2020) a sleeve swelled the same way every time; here the movement is yours.' },
 { t: 'The whole presentation', bg: '#262427', img: 'i-roots', head: 'Shaped Breath', text: 'Grow it with your hand. Shape it with your breath. Assignment 02 · Parametric proto-twin · museum exhibit.' }
];
const posters = [];
function drawPosterArt(c, k, W, H) {
 c.strokeStyle = 'rgba(244,214,222,0.85)'; c.lineWidth = 2.2;
 const cx = W / 2, cy = H * 0.42;
 if (k === 0) { for (let i = 0; i < 17; i++) { const a = Math.PI * (0.08 + 0.84 * i / 16); c.beginPath(); c.moveTo(cx, cy + 120); c.quadraticCurveTo(cx + Math.cos(a) * 60, cy + 40, cx - Math.cos(a) * 170, cy + 120 - Math.sin(a) * 220); c.stroke(); } c.fillStyle = '#f4d6de'; c.beginPath(); c.arc(cx, cy + 120, 6, 0, 7); c.fill(); }
 else if (k === 1) { for (let j = 0; j < 9; j++) { c.beginPath(); for (let x = 0; x <= 300; x += 4) { const y = Math.exp(-Math.pow((x - 150) / 55, 2)) * (150 - j * 6) * Math.cos((x - 150) / 30 + j * 0.15); c.lineTo(cx - 150 + x, cy + 60 - y); } c.stroke(); } }
 else if (k === 2) { for (let r = 30; r < 200; r += 11) { c.beginPath(); c.arc(cx, cy + 90, r, Math.PI * 1.02, Math.PI * 1.98 + 0.06); c.stroke(); } c.fillStyle = '#3d4559'; c.beginPath(); c.moveTo(cx, cy + 90); c.lineTo(cx - 60, cy + 200); c.lineTo(cx + 60, cy + 200); c.fill(); }
 else if (k === 3) { for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(cx - 130 + i * 2, cy - 110); c.lineTo(cx - 20 + i * 3, cy + 120); c.lineTo(cx + 120 - i * 4, cy - 130 + i * 6); c.stroke(); } }
 else if (k === 4) { for (let row = 0; row < 5; row++) for (let col = 0; col < 4; col++) { const x = cx - 135 + col * 90, y = cy - 140 + row * 70; c.beginPath(); c.ellipse(x, y, 44, 22, 0, 0, Math.PI * 2); c.stroke(); } }
 else { const cols = ['#a7c4b8', '#c9b3d6', '#9fb0d6', '#e0a99b', '#cfc7a2']; for (let col = 0; col < 5; col++) for (let row = 0; row < 6; row++) { c.strokeStyle = cols[col]; c.beginPath(); for (let x = 0; x <= 64; x += 4) c.lineTo(40 + col * 88 + x, 60 + row * 34 + Math.sin(x / 9 + row) * 6); c.stroke(); } }
}
CHAPTERS.forEach((ch, k) => {
 const big = k === 5, W = 512, H = big ? 512 : 640;
 const T = canvasTex(W, H), c = T.ctx;
 if (big) { c.fillStyle = ch.bg; c.fillRect(0, 0, W, H); drawPosterArt(c, k, W, H); c.fillStyle = PINK; c.font = `600 18px ${SANS}`; c.fillText('ALL CHAPTERS', 40, 330); c.fillStyle = '#fff'; c.font = `400 52px ${SERIF}`; c.fillText('The whole', 40, 390); c.fillText('presentation', 40, 440); c.fillStyle = '#b9b4ad'; c.font = `500 15px ${SANS}`; c.fillText('CLICK TO OPEN', 40, 485); }
 else {
  c.fillStyle = '#fbfaf8'; c.fillRect(0, 0, W, H); c.fillStyle = ch.bg; c.fillRect(34, 34, W - 68, H - 170); c.save(); c.beginPath(); c.rect(34, 34, W - 68, H - 170); c.clip(); drawPosterArt(c, k, W, H - 100); c.restore();
  c.fillStyle = '#9a958e'; c.font = `500 15px ${MONO}`; c.fillText('0' + (k + 1), 40, H - 104); c.fillStyle = '#2b2a28'; c.font = `400 34px ${SERIF}`; c.fillText(ch.t, 40, H - 66); c.fillStyle = '#9a958e'; c.font = `500 14px ${SANS}`; c.fillText('CLICK TO OPEN THE CHAPTER', 40, H - 34);
 }
 const w = big ? 0.95 : 0.66, h = w * H / W;
 const g = new THREE.Group(); const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, h + 0.05, 0.03), darkM); g.add(frame);
 const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: T.tex, roughness: 0.85 })); pic.position.z = 0.016; g.add(pic);
 g.position.set(big ? 3.35 : -3.0 + k * 1.2, big ? 2.05 : 2.0, ROOM.z0 + 0.02); scene.add(g); frame.castShadow = true;
 g.userData.chapter = k; posters.push(g);
});
/* --- the TV with the film, on the left wall --- */
let video = null, tvMesh;
{
 const g = new THREE.Group(); g.position.set(ROOM.x0 + 0.04, 1.7, -1.4); g.rotation.y = Math.PI / 2; scene.add(g);
 const fr = new THREE.Mesh(new RoundedBoxGeometry(1.86, 1.08, 0.05, 2, 0.01), darkM); g.add(fr);
 video = document.createElement('video'); video.muted = true; video.loop = true; video.playsInline = true; video.crossOrigin = 'anonymous';
 const vs = asset('v-hero'); if (vs) video.src = URL.createObjectURL(new Blob([b64buf(vs)], { type: 'video/webm' }));
 const poster = new THREE.TextureLoader().load(IMG('i-hero')); poster.colorSpace = THREE.SRGBColorSpace;
 tvMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.0), new THREE.MeshBasicMaterial({ map: poster, toneMapped: false })); tvMesh.position.z = 0.027; g.add(tvMesh);
 g.userData.chapter = 0; posters.push(g);
}
/* --- the right-wall panel: an etched glass plate --- */
{
 const g = new THREE.Group(); g.position.set(ROOM.x1 - 0.06, 1.75, -1.3); g.rotation.y = -Math.PI / 2; scene.add(g);
 const glass = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.95, 0.012, 2, 0.004), new THREE.MeshPhysicalMaterial({ color: 0x2f2d2c, roughness: 0.08, transparent: true, opacity: 0.88, clearcoat: 1 })); g.add(glass);
 for (const [x, y] of [[-0.3, 0.42], [0.3, 0.42], [-0.3, -0.42], [0.3, -0.42]]) { const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 16).rotateX(Math.PI / 2), chrome); pin.position.set(x, y, -0.03); g.add(pin); }
 const lines = [{ text: 'ASSIGNMENT 02 · MUSEUM', font: `600 % ${SANS}`, size: 0.035, y: 0.1, spacing: 2 }, { text: 'What is in this', font: `400 % ${SERIF}`, size: 0.075, y: 0.2 }, { text: 'presentation', font: `400 % ${SERIF}`, size: 0.075, y: 0.27 }];
 ['What is it?', 'How it works', 'Can it be made?', 'Tested', 'The product', 'The device: grow your own', 'The camera: a photo with the visitors'].forEach((s, i) => lines.push({ text: '—  ' + s, font: `400 % ${SANS}`, size: 0.034, y: 0.38 + i * 0.075 }));
 const et = engraved(lines, { w: 0.62, h: 0.87, px: 1024, etched: true, align: 'left' }); et.position.z = 0.0065; g.add(et);
}

/* ================= the sleeve: shell, 14 buds, roots ================= */
const RO = 0.047, RI = 0.04, SL = 0.17, BUD_R = 0.0065;
const shellGeo = (() => {
 const s = new THREE.Shape(), a0 = -Math.PI / 3, a1 = Math.PI * 4 / 3;
 s.absarc(0, 0, RO, a0, a1, false); s.absarc(0, 0, RI, a1, a0, true); s.closePath();
 const g = new THREE.ExtrudeGeometry(s, { depth: SL, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.0028, bevelSegments: 4, curveSegments: 56 });
 g.translate(0, 0, -SL / 2); g.rotateY(Math.PI / 2); g.computeVertexNormals(); return g;
})();
const shellM = new THREE.MeshPhysicalMaterial({ color: 0xfbf7f6, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.6, sheenColor: 0xffffff });
const budGeo = new THREE.SphereGeometry(BUD_R, 16, 12).scale(1, 0.75, 1);
const budM = new THREE.MeshPhysicalMaterial({ color: 0xfff6f6, roughness: 0.3, clearcoat: 0.6 });
const rootM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: 0.3, sheen: 0.8, sheenColor: 0xffe8ec, sheenRoughness: 0.4 });
const BUD_OF = new WeakMap(), ROOT_OF = new WeakMap();
const BUD_SLOTS = (() => { const out = []; const rows = [[Math.PI * 0.27, 4], [Math.PI * 0.5, 5], [Math.PI * 0.73, 5]]; for (const [th, n] of rows) for (let i = 0; i < n; i++) out.push({ th, x: (i - (n - 1) / 2) * (SL * 0.82 / 4) }); return out; })();
function makeSleeve(mat = shellM) {
 const g = new THREE.Group(); const shell = new THREE.Mesh(shellGeo, mat); shell.castShadow = true; shell.receiveShadow = true; g.add(shell);
 const S = { group: g, shell, buds: [], roots: [] };
 for (const b of BUD_SLOTS) {
  const n = new THREE.Vector3(0, Math.sin(b.th), -Math.cos(b.th)), p = new THREE.Vector3(b.x, 0, 0).addScaledVector(n, RO + 0.0015);
  const m = new THREE.Mesh(budGeo, budM.clone()); m.position.copy(p); m.quaternion.setFromUnitVectors(UP, n); m.castShadow = true; g.add(m);
  const bud = { pos: p, n, mesh: m, root: null }; BUD_OF.set(m, bud); S.buds.push(bud);
 }
 return S;
}
/* a root is grown step by step: 1 cm per step, at most 13° of turn per step (65° per 5 cm), at most 25 cm */
const STEP = 0.01, MAXLEN = 0.25, MAXTURN = THREE.MathUtils.degToRad(13);
const radiusOf = b => 0.0055 + 0.0105 * b;   // a breath out: slim, a breath in: swollen
function rootGeometry(pts, rad) {
 const n = pts.length; if (n < 2) return null;
 const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
 const L = curve.getLength(), segs = Math.max(6, Math.ceil(L / 0.0035)), RS = 12;
 const fr = curve.computeFrenetFrames(segs, false), P = curve.getSpacedPoints(segs);
 const pos = new Float32Array((segs + 1) * RS * 3), col = new Float32Array((segs + 1) * RS * 3), nor = new Float32Array((segs + 1) * RS * 3);
 const tip = Math.min(0.016, L * 0.4);
 for (let i = 0; i <= segs; i++) {
  const u = i / segs, s = u * L, fi = u * (n - 1), i0 = Math.floor(fi), i1 = Math.min(n - 1, i0 + 1), f = fi - i0;
  let r = rad[i0] * (1 - f) + rad[i1] * f;
  const band = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * s / 0.017), 8);   // the rings that keep the breath
  r *= 1 + 0.07 * band;
  if (s < 0.008) r *= 1 + 0.55 * (1 - s / 0.008);
  if (s > L - tip) { const t = (s - (L - tip)) / tip; r *= Math.sqrt(Math.max(0, 1 - t * t)); }
  const N = fr.normals[i], B = fr.binormals[i];
  for (let j = 0; j < RS; j++) {
   const a = j / RS * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), k = (i * RS + j) * 3;
   const nx = N.x * ca + B.x * sa, ny = N.y * ca + B.y * sa, nz = N.z * ca + B.z * sa;
   pos[k] = P[i].x + nx * r; pos[k + 1] = P[i].y + ny * r; pos[k + 2] = P[i].z + nz * r; nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz;
   const pink = 0.25 + 0.55 * band + 0.2 * (r / 0.016);
   col[k] = 0.97 - 0.04 * pink; col[k + 1] = 0.84 - 0.2 * pink; col[k + 2] = 0.86 - 0.16 * pink;
  }
 }
 const idx = [];
 for (let i = 0; i < segs; i++) for (let j = 0; j < RS; j++) { const a = i * RS + j, b = i * RS + (j + 1) % RS, c = (i + 1) * RS + j, d = (i + 1) * RS + (j + 1) % RS; idx.push(a, c, b, b, c, d); }
 const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
 return g;
}
function newRoot(S, bud, breath) {
 const r = radiusOf(breath), root = { bud, pts: [bud.pos.clone(), bud.pos.clone().addScaledVector(bud.n, 0.004)], rad: [r, r], mesh: null, len: 0.004, done: false, sway: Math.random() * 6 };
 bud.root = root; S.roots.push(root);
 root.mesh = new THREE.Mesh(new THREE.BufferGeometry(), rootM); root.mesh.castShadow = true; ROOT_OF.set(root.mesh, root); S.group.add(root.mesh);
 bud.mesh.visible = false; return root;
}
function refreshRoot(root) { const g = rootGeometry(root.pts, root.rad); if (g) { root.mesh.geometry.dispose(); root.mesh.geometry = g; } }
const _d = V(), _w = V(), _ax = V(), _q = new THREE.Quaternion();
// grow toward a target (sleeve coordinates); returns true when it grew
function growToward(root, target, breath, rod = null, maxSteps = 4) {
 if (root.done) return false; let grew = false;
 for (let k = 0; k < Math.min(4, maxSteps); k++) {
  if (root.len >= MAXLEN - 1e-4) { root.done = true; break; }
  const n = root.pts.length, last = root.pts[n - 1];
  _d.subVectors(last, root.pts[n - 2]).normalize();
  _w.subVectors(target, last); if (_w.length() < STEP * 0.8) break; _w.normalize();
  const ang = _d.angleTo(_w); if (ang > 1.75) break;   // the pointer is behind the tip: it waits for you to pull
  if (ang > MAXTURN) { _ax.crossVectors(_d, _w); if (_ax.lengthSq() < 1e-10) _ax.set(0, 1, 0); _ax.normalize(); _w.copy(_d).applyQuaternion(_q.setFromAxisAngle(_ax, MAXTURN)); }
  const step = Math.min(STEP, MAXLEN - root.len), p = last.clone().addScaledVector(_w, step);
  // never into the arm
  const rr = Math.hypot(p.y, p.z), minR = RO + 0.006; if (rr < minR && Math.abs(p.x) < SL / 2 + 0.03) { const s = minR / Math.max(rr, 1e-4); p.y *= s; p.z *= s; }
  if (rod && p.y < -0.03 + radiusOf(breath)) p.y = -0.03 + radiusOf(breath);
  root.pts.push(p); root.rad.push(radiusOf(breath)); root.len += step; grew = true;
  // it reaches the rod: it grips it
  if (rod) { const t = clamp(_ax.subVectors(p, rod.a).dot(rod.dir), 0, rod.len), c = rod.a.clone().addScaledVector(rod.dir, t), dist = p.distanceTo(c); if (dist < rod.r + radiusOf(breath) + 0.004) { grip(root, c, rod, breath); break; } }
 }
 if (grew) refreshRoot(root); return grew;
}
function grip(root, c, rod, breath) {
 const last = root.pts[root.pts.length - 1], v = _ax.subVectors(last, c).normalize().clone(), b = V().crossVectors(rod.dir, v).normalize(), R = rod.r + radiusOf(breath) * 0.9;
 const sgn = Math.sign(_d.dot(rod.dir)) || 1;
 for (let i = 1; i <= 16; i++) { const a = i / 16 * Math.PI * 2.1; root.pts.push(c.clone().addScaledVector(rod.dir, sgn * i * 0.0016).addScaledVector(v, Math.cos(a) * R).addScaledVector(b, Math.sin(a) * R)); root.rad.push(radiusOf(breath) * (1 - i / 40)); }
 root.done = true; root.gripped = true; refreshRoot(root);
}
// grow a whole root along a list of targets (for the visitors' sleeves and the glass case)
function growPreset(S, budI, targets, breathFn) {
 const bud = S.buds[budI]; if (bud.root) return; const root = newRoot(S, bud, breathFn(0));
 for (const t of targets) for (let k = 0; k < 40 && !root.done; k++) { const b = breathFn(root.len / MAXLEN); if (!growToward(root, t, b)) break; }
 root.done = true;
}
const PRESETS = {
 fan(S) { [0, 1, 2, 3, 4, 5, 6, 7, 8].forEach((bi, i) => { const a = -1.15 + i * 0.29, b = S.buds[bi].pos; growPreset(S, bi, [b.clone().add(V().set(0, Math.cos(a), Math.sin(a)).multiplyScalar(0.12)), b.clone().add(V().set(0.03 * Math.sin(i), Math.cos(a) * 0.9, Math.sin(a) * 1.3).multiplyScalar(0.22))], t => 0.25 + 0.6 * Math.sin(t * Math.PI)); }); },
 torch(S) { [4, 5, 6, 7, 8, 10, 11, 12].forEach((bi, i) => { const b = S.buds[bi].pos, s = i % 2 ? 1 : -1; growPreset(S, bi, [b.clone().add(V(0, 0.1, 0).set(0, 0.1, 0)), b.clone().add(V().set(s * 0.02, 0.2, s * 0.03 * Math.cos(i)))], t => 0.85 - 0.6 * t); }); },
 wings(S) { [0, 3, 4, 8, 9, 13, 10, 12].forEach((bi, i) => { const b = S.buds[bi].pos, s = b.x < 0 ? -1 : 1; growPreset(S, bi, [b.clone().add(V().set(s * 0.06, 0.07, 0)), b.clone().add(V().set(s * 0.2, 0.06 + (i % 3) * 0.04, (i % 2 ? 0.05 : -0.05)))], t => 0.4 + 0.5 * Math.sin(t * 7) * 0.5 + 0.2); }); },
 curl(S) { [1, 5, 6, 7, 11, 12].forEach((bi, i) => { const b = S.buds[bi].pos, a = i * 1.1; growPreset(S, bi, [b.clone().add(V().set(0.04 * Math.cos(a), 0.09, 0.04 * Math.sin(a))), b.clone().add(V().set(0.12 * Math.cos(a), 0.13, 0.12 * Math.sin(a))), b.clone().add(V().set(0.08 * Math.cos(a + 2), 0.06, 0.08 * Math.sin(a + 2)))], t => 0.3 + 0.7 * t); }); }
};

/* ================= the device: the dock, its steel rod, and your arm ================= */
const DEV = new THREE.Group(); DEV.position.set(3.95, 0, 1.6); DEV.rotation.y = -Math.PI / 2; scene.add(DEV);
const TOP = 1.0, ROD_Y = TOP + 0.17, ROD_Z = -0.1, ARM_Z = 0.035;
const rod = { a: V(), dir: V(), len: 0, r: 0.016 };
let rodMesh, myArm;
{
 const ped = new THREE.Mesh(new RoundedBoxGeometry(0.95, TOP, 0.62, 3, 0.012), frost); ped.position.y = TOP / 2; ped.castShadow = true; DEV.add(ped);
 const pedTop = new THREE.Mesh(new RoundedBoxGeometry(0.97, 0.03, 0.64, 2, 0.008), white); pedTop.position.y = TOP - 0.015; pedTop.receiveShadow = pedTop.castShadow = true; DEV.add(pedTop);
 const glowLine = new THREE.Mesh(new THREE.BoxGeometry(0.93, 0.004, 0.6), frostEdge); glowLine.position.y = 0.02; DEV.add(glowLine);
 const baseM = new THREE.MeshPhysicalMaterial({ color: 0xe4ddd2, roughness: 0.55, clearcoat: 0.25 });
 const base = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.05, 0.2, 3, 0.018), baseM); base.position.set(0, TOP + 0.025, -0.14); base.castShadow = base.receiveShadow = true; DEV.add(base);
 const slot = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.016, 0.01, 2, 0.004), darkM); slot.position.set(0, TOP + 0.026, -0.038); DEV.add(slot);
 const led = new THREE.Mesh(new THREE.CircleGeometry(0.004, 16), new THREE.MeshBasicMaterial({ color: 0x8fd3ff, toneMapped: false })); led.position.set(0.17, TOP + 0.03, -0.0395); DEV.add(led);
 for (const x of [-0.15, 0.15]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.12, 16), chrome); p.position.set(x, TOP + 0.11, ROD_Z); p.castShadow = true; DEV.add(p); }
 rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(rod.r, rod.r, 0.38, 32), chrome); rodMesh.rotation.z = Math.PI / 2; rodMesh.position.set(0, ROD_Y, ROD_Z); rodMesh.castShadow = true; DEV.add(rodMesh);
 for (const x of [-0.19, 0.19]) { const cap = new THREE.Mesh(new THREE.SphereGeometry(rod.r, 16, 12), chrome); cap.position.set(x, ROD_Y, ROD_Z); DEV.add(cap); }
 // a small card on the pedestal
 const card = engraved([{ text: 'Grow your own', font: `400 % ${SERIF}`, size: 0.42 }, { text: 'PINCH A BUD AND PULL  ·  BREATHE', font: `600 % ${SANS}`, size: 0.16, spacing: 3 }], { w: 0.62, h: 0.14, px: 1024, base: '#f3f1ee' });
 card.position.set(0, TOP - 0.008, 0.2); card.rotation.x = -Math.PI / 2; card.scale.setScalar(0.62); card.position.z = 0.24; DEV.add(card);
 const card2 = extruded('Grow your own', { font: 'serifIt', size: 0.05, depth: 0.006, mat: new THREE.MeshPhysicalMaterial({ color: 0xf6f3f0, roughness: 0.35, clearcoat: 0.6 }), align: 'center' }); card2.position.set(0, 0.55, 0.311); DEV.add(card2);
 // your forearm, laid in front of the dock (only there while you use it)
 myArm = buildArm({ shoulder: V().set(0.5, 1.27, 0.17), elbow: V().set(0.23, TOP + 0.045, ARM_Z), wrist: V().set(-0.1, TOP + 0.04, ARM_Z), palm: V().set(0, -1, 0), side: 'left' }); myArm.visible = false; DEV.add(myArm);
}
// an arm that belongs to you: sweater from the shoulder, bare forearm, a hand at the end (all in the parent's space)
function limb(a, b, r0, r1, mat, seg = 20) {
 const d = V().subVectors(b, a), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, seg, 1, false); g.translate(0, L / 2, 0);
 const mm = new THREE.Mesh(g, mat); mm.position.copy(a); mm.quaternion.setFromUnitVectors(UP, d.normalize()); mm.castShadow = true; return mm;
}
function buildArm({ shoulder, elbow, wrist, palm, side = 'left' }) {
 const g = new THREE.Group(), dir = V().subVectors(wrist, elbow).normalize();
 const sweaterEnd = elbow.clone().addScaledVector(dir, 0.06);
 g.add(limb(shoulder, elbow, 0.055, 0.05, KNIT, 22), limb(elbow, sweaterEnd, 0.05, 0.047, KNIT, 22));
 const j = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), KNIT); j.position.copy(elbow); g.add(j);
 const rib = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.006, 8, 32), KNIT); rib.position.copy(sweaterEnd); rib.quaternion.setFromUnitVectors(V().set(0, 0, 1), dir); g.add(rib);
 g.add(limb(elbow.clone().addScaledVector(dir, 0.03), wrist, 0.036, 0.027, SKIN, 24));
 // the hand: palm, four fingers (slightly curled), a thumb
 const z = palm.clone().addScaledVector(dir, -palm.dot(dir)).normalize(), x = V().crossVectors(dir, z).normalize();
 const hand = new THREE.Group(); hand.position.copy(wrist); hand.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, dir, z)); g.add(hand);
 const pm = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), SKIN); pm.scale.set(0.043, 0.052, 0.017); pm.position.set(0, 0.045, 0); pm.castShadow = true; hand.add(pm);
 const s = side === 'left' ? -1 : 1;
 [[-0.027, 0.034, 0.03], [-0.009, 0.042, 0.033], [0.009, 0.04, 0.031], [0.026, 0.032, 0.025]].forEach(([fx, l1, l2]) => {
  const k1 = V().set(fx * s, 0.088, 0), k2 = k1.clone().add(V().set(0, l1, l1 * 0.25)), k3 = k2.clone().add(V().set(0, l2 * 0.8, l2 * 0.6));
  hand.add(limb(k1, k2, 0.0095, 0.0088, SKIN, 10), limb(k2, k3, 0.0088, 0.0075, SKIN, 10));
  for (const p of [k1, k2, k3]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0088, 10, 8), SKIN); b.position.copy(p); hand.add(b); }
 });
 const t0 = V().set(-0.032 * s, 0.03, 0.006), t1 = t0.clone().add(V().set(-0.022 * s, 0.03, 0.018)), t2 = t1.clone().add(V().set(-0.006 * s, 0.026, 0.016));
 hand.add(limb(t0, t1, 0.012, 0.01, SKIN, 10), limb(t1, t2, 0.01, 0.0085, SKIN, 10)); for (const p of [t1, t2]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 10, 8), SKIN); b.position.copy(p); hand.add(b); }
 g.userData.fore = { elbow: elbow.clone(), wrist: wrist.clone(), dir, palm: z };
 return g;
}
function rodInSleeve(S) { // the rod's axis in the sleeve's coordinates
 rodMesh.updateWorldMatrix(true, false); S.group.updateWorldMatrix(true, false);
 const a = V().set(0, -0.19, 0).applyMatrix4(rodMesh.matrixWorld), b = V().set(0, 0.19, 0).applyMatrix4(rodMesh.matrixWorld);
 S.group.worldToLocal(a); S.group.worldToLocal(b); rod.a.copy(a); rod.dir.subVectors(b, a); rod.len = rod.dir.length(); rod.dir.normalize(); return rod;
}
// the sleeve that lives on this rod
const my = makeSleeve(); DEV.add(my.group);
const ON_ROD = { p: new THREE.Vector3(0, ROD_Y - (RI - rod.r) - 0.001, ROD_Z), q: new THREE.Quaternion() };
const ON_ARM = { p: new THREE.Vector3(0.07, TOP + 0.04, ARM_Z), q: new THREE.Quaternion() };
my.group.position.copy(ON_ROD.p);
let sleeveAnim = null;   // the sleeve moving between the rod and the arm

/* ================= the visitors (mannequins wearing their sleeves) ================= */
const PLINTHS = [{ x: -2.25, kind: 'fan', pose: 'raise', tone: [0xcfc6bf, 0x8f7a74] }, { x: -0.75, kind: 'torch', pose: 'front', tone: [0xb9ab9a, 0x6e5f52] }, { x: 2.25, kind: 'wings', pose: 'show', tone: [0x4f4848, 0xb79690] }];
const YOU_SPOT = new THREE.Vector3(0.75, 0, -2.0), PLINTH_Z = -2.0;
const people = []; let you = null, xbot = null, youSleeve = null;
function plinth(x, z, mine = false) {
 const p = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.1, 64), frost); p.position.set(x, 0.05, z); p.castShadow = true; p.receiveShadow = true; scene.add(p);
 const lip = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.004, 6, 96), frostEdge); lip.rotation.x = Math.PI / 2; lip.position.set(x, 0.1, z); scene.add(lip);
 if (mine) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.385, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(PINK), toneMapped: false, transparent: true })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.102, z); scene.add(ring);
  const lab = engraved([{ text: 'YOUR PLACE', font: `600 % ${SANS}`, size: 0.5, align: 'center', color: PINK, spacing: 6 }], { w: 0.5, h: 0.1, px: 1024, etched: false, base: '#efeaec' }); lab.material.transparent = true; lab.material.opacity = 0.95; lab.rotation.x = -Math.PI / 2; lab.position.set(x, 0.1015, z + 0.2); scene.add(lab);
  p.userData.mine = true; return { p, ring };
 }
 return { p };
}
for (const P of PLINTHS) plinth(P.x, PLINTH_Z);
const myPlinth = plinth(YOU_SPOT.x, YOU_SPOT.z, true);
// the camera on its tripod, facing the plinths
const TRIPOD = new THREE.Group(); TRIPOD.position.set(0, 0, 2.7); scene.add(TRIPOD);
const photoCam = new THREE.PerspectiveCamera(47, 4 / 3, 0.05, 30);
let tally, shutterBtn;
{
 const legM = new THREE.MeshStandardMaterial({ color: 0x2e2e30, roughness: 0.5, metalness: 0.5 });
 for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5, leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.009, 1.36, 10), legM); leg.position.set(Math.cos(a) * 0.17, 0.66, Math.sin(a) * 0.17); leg.rotation.set(Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14); leg.castShadow = true; TRIPOD.add(leg); }
 const head = new THREE.Group(); head.position.y = 1.36; TRIPOD.add(head);
 const body = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.11, 0.09, 3, 0.012), darkM); body.castShadow = true; head.add(body);
 const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.09, 32).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x111112, roughness: 0.3, metalness: 0.6 })); lens.position.z = -0.085; head.add(lens);
 const glass = new THREE.Mesh(new THREE.CircleGeometry(0.03, 32), new THREE.MeshPhysicalMaterial({ color: 0x223344, roughness: 0.05, metalness: 0.3, clearcoat: 1 })); glass.position.z = -0.131; glass.rotation.y = Math.PI; head.add(glass);
 tally = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), new THREE.MeshBasicMaterial({ color: 0x552222, toneMapped: false })); tally.position.set(0.06, 0.035, -0.046); head.add(tally);
 const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 20), new THREE.MeshStandardMaterial({ color: new THREE.Color(PINK), emissive: new THREE.Color(PINK), emissiveIntensity: 0.4 })); btn.position.set(-0.045, 0.06, 0.0); head.add(btn); shutterBtn = btn;
 // a sign on the tripod
 const plaque = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.13, 0.012, 2, 0.004), new THREE.MeshStandardMaterial({ color: 0x3a3836, roughness: 0.4, metalness: 0.3 })); plaque.position.set(0, 1.0, 0.13); plaque.rotation.x = -0.35; TRIPOD.add(plaque);
 const sign = engraved([{ text: 'A photo with the visitors', font: `italic 400 % ${SERIF}`, size: 0.36, color: '#f4d6de' }, { text: 'PRESS THE PINK BUTTON', font: `600 % ${SANS}`, size: 0.17, color: '#c9c3bd', spacing: 3 }], { w: 0.38, h: 0.11, px: 1024, base: '#3a3836' }); sign.position.set(0, 1.0, 0.137); sign.rotation.x = -0.35; TRIPOD.add(sign);
 const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 8), legM); arm.position.set(0, 1.12, 0.08); arm.rotation.x = 0.5; TRIPOD.add(arm);
 photoCam.position.set(0, 1.36, TRIPOD.position.z - 0.15); photoCam.lookAt(0, 1.0, PLINTH_Z); scene.add(photoCam);
}
// the glass case with a grown sleeve, and the visitors' wall
{
 const g = new THREE.Group(); g.position.set(-3.9, 0, 0.6); scene.add(g);
 const ped = new THREE.Mesh(new RoundedBoxGeometry(0.62, 1.0, 0.62, 3, 0.01), frost); ped.position.y = 0.5; ped.castShadow = true; g.add(ped);
 const glass = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.55, 0.58), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.12, clearcoat: 1, depthWrite: false })); glass.position.y = 1.276; g.add(glass);
 const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: 0xcfd6d8, transparent: true, opacity: 0.6 })); edges.position.copy(glass.position); g.add(edges);
 const S = makeSleeve(); PRESETS.curl(S); S.group.position.set(0, 1.05, 0); S.group.rotation.y = 0.6; g.add(S.group);
}
const WALL = { photos: [], slots: [] };
{
 const lm = new THREE.MeshPhysicalMaterial({ color: 0x6f6a66, roughness: 0.4, clearcoat: 0.5 });
 const lab = extruded("Visitors' wall", { font: 'serifIt', size: 0.13, depth: 0.02, mat: lm }); lab.position.set(ROOM.x0 + 0.002, 2.4, 1.2); lab.rotation.y = Math.PI / 2; scene.add(lab);
 const lab2 = engraved([{ text: 'YOUR PHOTOS LAND HERE', font: `600 % ${SANS}`, size: 0.6, spacing: 4 }], { w: 1.2, h: 0.05, px: 1024, base: '#e9e4e0' }); lab2.position.set(ROOM.x0 + 0.004, 2.3, 1.2 + 0.6); lab2.rotation.y = Math.PI / 2; scene.add(lab2);
 for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) {
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.38), new THREE.MeshBasicMaterial({ color: 0xe6e3de })); slot.position.set(ROOM.x0 + 0.012, 2.0 - r * 0.5, 1.45 + k * 0.56); slot.rotation.y = Math.PI / 2; scene.add(slot); WALL.slots.push(slot);
 }
}

/* ================= walking and looking ================= */
const me = { pos: new THREE.Vector3(-1.3, 1.6, 3.95), yaw: -0.22, pitch: -0.08, glide: null };
const keys = new Set();
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let mode = 'walk', started = false, wearing = false, ptr = null, onSpot = false;
const setNdc = e => ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
const SPOTS = {
 device: () => { const p = DEV.localToWorld(V().set(0.6, 1.5, 0.28)), l = DEV.localToWorld(V().set(-0.05, TOP + 0.07, -0.04)); return { pos: p, look: l }; },
 walkDevice: () => ({ pos: DEV.localToWorld(V().set(0, 1.6, 1.25)), look: DEV.localToWorld(V().set(0, 1.1, 0)) }),
 myPlace: () => ({ pos: V().set(YOU_SPOT.x, 1.7, YOU_SPOT.z), look: V().set(0, 1.36, TRIPOD.position.z) })
};
function glideTo(s, dur = 0.9, then = null) {
 const d = V().subVectors(s.look, s.pos);
 const g = { from: me.pos.clone(), to: s.pos.clone(), y0: me.yaw, p0: me.pitch, y1: Math.atan2(-d.x, -d.z), p1: Math.atan2(d.y, Math.hypot(d.x, d.z)), t: 0, dur, then };
 let dy = g.y1 - g.y0; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; g.y1 = g.y0 + dy; me.glide = g;
}
const BLOCKS = () => [...PLINTHS.map(P => ({ x: P.x, z: PLINTH_Z, r: 0.62 })), { x: 0, z: TRIPOD.position.z, r: 0.38 }, { x: -3.9, z: 0.6, r: 0.55 }, { x: DEV.position.x, z: DEV.position.z, r: 0.62 }];
function walk(dt) {
 if (me.glide) { const g = me.glide; g.t = Math.min(1, g.t + dt / g.dur); const e = g.t * g.t * (3 - 2 * g.t); me.pos.lerpVectors(g.from, g.to, e); me.yaw = g.y0 + (g.y1 - g.y0) * e; me.pitch = g.p0 + (g.p1 - g.p0) * e; if (g.t >= 1) { me.glide = null; if (g.then) g.then(); } }
 const tr = 1.5 * dt;
 if (mode === 'walk') {
  if (keys.has('arrowleft')) me.yaw += tr; if (keys.has('arrowright')) me.yaw -= tr;
  if (keys.has('arrowup')) me.pitch = Math.min(1.35, me.pitch + tr); if (keys.has('arrowdown')) me.pitch = Math.max(-1.35, me.pitch - tr);
  const f = V().set(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)), r = V().set(Math.cos(me.yaw), 0, -Math.sin(me.yaw)), mv = V();
  if (keys.has('w') || keys.has('z')) mv.add(f); if (keys.has('s')) mv.sub(f); if (keys.has('d')) mv.add(r); if (keys.has('a') || keys.has('q')) mv.sub(r);
  if (mv.lengthSq() && !countdown) { me.glide = null; me.pos.addScaledVector(mv.normalize(), (keys.has('shift') ? 2.8 : 1.4) * dt); me.pos.y += (1.6 - me.pos.y) * Math.min(1, dt * 4); }
  me.pos.x = clamp(me.pos.x, ROOM.x0 + 0.3, ROOM.x1 - 0.3); me.pos.z = clamp(me.pos.z, ROOM.z0 + 0.35, ROOM.z1 - 0.3);
  if (!me.glide) for (const b of BLOCKS()) { const dx = me.pos.x - b.x, dz = me.pos.z - b.z, d = Math.hypot(dx, dz); if (d < b.r) { me.pos.x = b.x + dx / (d || 1) * b.r; me.pos.z = b.z + dz / (d || 1) * b.r; } }
 } else if (mode === 'dock' && ['w', 'a', 's', 'd', 'z', 'q'].some(k => keys.has(k)) && !me.glide) leaveDock();
 if (!renderer.xr.isPresenting) { camera.position.copy(me.pos); camera.quaternion.setFromEuler(new THREE.Euler(me.pitch, me.yaw, 0, 'YXZ')); }
 const hp = renderer.xr.isPresenting ? xr.head : me.pos;
 const was = onSpot; onSpot = mode === 'walk' && Math.hypot(hp.x - YOU_SPOT.x, hp.z - YOU_SPOT.z) < 0.5;
 if (onSpot && !was && !countdown) toast(wearing ? 'You are on your place. Click the camera, or press P, for your photo.' : 'Your place. Grow a sleeve at the device first, or click the camera for a photo as you are.');
}

/* ================= the breath ================= */
let breath = 0.5, breathDir = 0, holdIn = false, holdOut = false;
function updateBreath(dt) {
 breathDir = holdIn || keys.has(' ') || (mode === 'dock' && keys.has('arrowup')) ? 1 : holdOut || keys.has('shift') || (mode === 'dock' && keys.has('arrowdown')) ? -1 : 0;
 if (breathDir > 0) breath = Math.min(1, breath + dt / 2.6); else if (breathDir < 0) breath = Math.max(0, breath - dt / 2.6); else breath += (0.5 - breath) * Math.min(1, dt * 0.7);
 const ringC = 2 * Math.PI * 40; $('ringFill').style.strokeDashoffset = String(ringC * (1 - breath));
 $('ringWord').textContent = breathDir > 0 ? 'breathing in' : breathDir < 0 ? 'breathing out' : 'steady';
 $('ringSub').textContent = breath > 0.72 ? 'roots swell' : breath < 0.28 ? 'roots slim' : 'medium';
 $('ring').className = 'ring ' + (breathDir > 0 ? 'in' : breathDir < 0 ? 'out' : '');
 // the sleeve's ribs breathe too
 const s = 1 + (breath - 0.5) * 0.04; my.shell.scale.set(1, s, s);
}

/* ================= the device: put it on, grow, wear ================= */
let pull = null; const pullPlane = new THREE.Plane();
function enterDock() {
 if (mode === 'dock') return;
 mode = 'dock'; myArm.visible = true; fpArm.visible = false; $('dockUI').hidden = false; $('help').innerHTML = HELP.dock;
 glideTo(SPOTS.device(), 1.0);
 if (!wearing) { sleeveAnim = { t: 0, from: ON_ROD, to: ON_ARM }; toast('The sleeve lifts off its rod, wraps your arm, and grips.'); breathSound(0.6); }
 else { my.group.position.copy(ON_ARM.p); my.group.visible = true; toast('Back at the device: keep growing, or take a new sleeve.'); }
 wearing = true; updateDockUI();
}
function leaveDock() {
 if (mode !== 'dock') return;
 if (pull) endPull();
 mode = 'walk'; myArm.visible = false; $('dockUI').hidden = true; $('help').innerHTML = HELP.walk;
 if (my.roots.length) { my.group.visible = false; wearing = true; buildCarry(); fpArm.visible = true; toast('You are wearing it. Walk to the visitors and stand on the pink place: the camera faces it.'); }
 else { wearing = false; sleeveAnim = { t: 0, from: ON_ARM, to: ON_ROD }; my.group.visible = true; }
 const s = SPOTS.walkDevice(); glideTo({ pos: V().set(s.pos.x, 1.6, s.pos.z), look: V().set(0, 1.4, -1) }, 0.8);
}
function newSleeve() {
 for (const r of my.roots) { my.group.remove(r.mesh); r.mesh.geometry.dispose(); }
 my.roots.length = 0; for (const b of my.buds) { b.root = null; b.mesh.visible = true; }
 breathSound(0.8); toast('It breathes out, lets go, and starts again: a new sleeve.'); updateDockUI();
}
function updateDockUI() {
 const n = my.roots.length, L = my.roots.reduce((m, r) => Math.max(m, r.len), 0);
 $('dockStats').textContent = `${n} / 14 roots · longest ${Math.round(L * 100)} cm${my.roots.some(r => r.gripped) ? ' · gripping the rod' : ''}`;
 $('wearBtn').disabled = !n;
}
function buds() { return my.buds.filter(b => !b.root).map(b => b.mesh); }
function startPull(hit) {
 let root = ROOT_OF.get(hit.object), bud = BUD_OF.get(hit.object);
 if (bud && !bud.root) root = newRoot(my, bud, breath);
 if (!root) return false;
 if (root.done && root.len < MAXLEN - 0.005 && !root.gripped) root.done = false;
 const tipW = my.group.localToWorld(root.pts[root.pts.length - 1].clone());
 pullPlane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(V()).negate(), tipW);
 pull = { root, budget: 0.02, lastT: null }; refreshRoot(root); updateDockUI(); return true;
}
function movePull() {
 if (!pull) return; ray.setFromCamera(ndc, camera);
 const p = ray.ray.intersectPlane(pullPlane, V()); if (!p) return;
 let t = my.group.worldToLocal(p);
 const R = rodInSleeve(my), o = my.group.worldToLocal(ray.ray.origin.clone()), dl = my.group.worldToLocal(ray.ray.origin.clone().add(ray.ray.direction)).sub(o).normalize();
 // closest point between the pointer's ray and the rod: if you point at the rod, the root reaches for it
 const w0 = V().subVectors(o, R.a), bb = dl.dot(R.dir), dd = dl.dot(w0), ee = R.dir.dot(w0), den = 1 - bb * bb;
 if (den > 1e-6) { const sc = (bb * ee - dd) / den, tc = clamp((ee - bb * dd) / den, 0, R.len); const pr = o.clone().addScaledVector(dl, sc), pc = R.a.clone().addScaledVector(R.dir, tc); if (pr.distanceTo(pc) < 0.03) t = pc; }
 // a root only grows as far as your hand has pulled
 if (pull.lastT) pull.budget += Math.min(0.05, t.distanceTo(pull.lastT)); pull.lastT = t.clone();
 const n0 = pull.root.pts.length;
 if (growToward(pull.root, t, breath, R, Math.floor(pull.budget / STEP))) { pull.budget -= (pull.root.pts.length - n0) * STEP; growSound(); updateDockUI(); }
 if (pull.root.done) { if (pull.root.gripped) toast('It gripped the rod.'); else if (pull.root.len >= MAXLEN - 1e-3) toast('25 cm: the longest a root can grow.'); endPull(); }
}
function endPull() { if (!pull) return; pull.root.done = true; pull = null; updateDockUI(); }

/* the sleeve on your own arm while you walk (bottom right of your view) */
const fpArm = new THREE.Group(); camera.add(fpArm); fpArm.visible = false;
// your left arm, raised in front of you the way you look at a watch: sweater from your shoulder, the sleeve on your forearm
const FP_ARM = { shoulder: V().set(0.34, -0.5, 0.02), elbow: V().set(0.27, -0.21, -0.36), wrist: V().set(-0.09, -0.13, -0.45), palm: V().set(0.05, -0.75, -0.65).normalize(), side: 'left' };
fpArm.add(buildArm(FP_ARM));
function sleeveOnFore(target, fore, k = 0.5) {   // put a sleeve group on a forearm: along it, buds facing out of the back of the arm
 const x = fore.dir.clone(), y = fore.palm.clone().negate(); y.addScaledVector(x, -y.dot(x)).normalize(); const z = V().crossVectors(x, y);
 target.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); target.position.copy(fore.elbow).lerp(fore.wrist, k);
}
function buildCarry() {
 const old = fpArm.getObjectByName('carry'); if (old) fpArm.remove(old);
 const c = my.group.clone(); c.name = 'carry'; c.scale.set(1, 1, 1); c.visible = true; c.traverse(o => { o.castShadow = false; });
 sleeveOnFore(c, fpArm.children[0].userData.fore, 0.52); fpArm.add(c);
}

/* ================= the photo with the visitors ================= */
let countdown = null;
function takePhoto() {
 if (countdown) return;
 if (mode === 'dock') leaveDock();
 const go = () => { countdown = { n: 3, t: 0 }; showCount(3); beep(660); };
 if (!onSpot) glideTo(SPOTS.myPlace(), 1.1, go); else { glideTo(SPOTS.myPlace(), 0.5, go); }
}
function showCount(n) { const el = $('count'); el.textContent = n; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
function updateCountdown(dt) {
 if (!countdown) { tally.material.color.set(0x552222); return; }
 countdown.t += dt; tally.material.color.set(Math.sin(countdown.t * 18) > 0 ? 0xff3344 : 0x552222);
 if (countdown.t >= 1) { countdown.t = 0; countdown.n--; if (countdown.n > 0) { showCount(countdown.n); beep(660); } else { $('count').textContent = ''; countdown = null; snap(); } }
}
function poseYou() {
 if (!you) return;
 const at = renderer.xr.isPresenting && Math.hypot(xr.head.x - YOU_SPOT.x, xr.head.z - YOU_SPOT.z) < 1.2 ? V().set(xr.head.x, 0, xr.head.z) : YOU_SPOT;
 you.root.position.set(at.x, 0.1, at.z); you.root.rotation.y = Math.atan2(TRIPOD.position.x - at.x, TRIPOD.position.z - at.z);
 you.root.updateMatrixWorld(true);
 if (youSleeve) { scene.remove(youSleeve); youSleeve = null; }
 if (wearing && my.roots.length) { youSleeve = my.group.clone(); youSleeve.visible = true; youSleeve.traverse(o => { if (o.isMesh) o.castShadow = true; }); attachSleeve(you, youSleeve); youSleeve.scale.multiplyScalar(1.15); scene.add(youSleeve); }
}
function snap() {
 beep(1320, 0.05); shutter();
 if (renderer.xr.isPresenting) { snapVR(); return; }
 poseYou(); you.root.visible = true; if (youSleeve) youSleeve.visible = true;
 const fpv = fpArm.visible; fpArm.visible = false;
 photoCam.aspect = renderer.domElement.width / renderer.domElement.height; photoCam.updateProjectionMatrix();
 TRIPOD.visible = false; renderer.render(scene, photoCam); TRIPOD.visible = true;
 const W = 1200, H = 900, pad = 48, cv = document.createElement('canvas'); cv.width = W + pad * 2; cv.height = H + pad * 2 + 120;
 const c = cv.getContext('2d'); c.fillStyle = '#fbfaf8'; c.fillRect(0, 0, cv.width, cv.height);
 const sw = renderer.domElement.width, sh = renderer.domElement.height, want = W / H; let cw = sw, ch = sw / want; if (ch > sh) { ch = sh; cw = sh * want; }
 c.drawImage(renderer.domElement, (sw - cw) / 2, (sh - ch) / 2, cw, ch, pad, pad, W, H);
 c.fillStyle = '#2b2a28'; c.font = `400 56px ${SERIF}`; c.fillText('Shaped', pad, H + pad + 78); const w = c.measureText('Shaped ').width; c.fillStyle = PINK; c.font = `italic 400 56px ${SERIF}`; c.fillText('Breath', pad + w + 6, H + pad + 78);
 c.fillStyle = '#8b8883'; c.font = `500 22px ${MONO}`; c.textAlign = 'right'; const n = my.roots.length; c.fillText(`${new Date().toLocaleDateString()} · ${wearing && n ? n + ' roots, grown by you' : 'with the visitors'}`, cv.width - pad, H + pad + 74); c.textAlign = 'left';
 you.root.visible = false; if (youSleeve) youSleeve.visible = false; fpArm.visible = fpv;
 $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on');
 const url = cv.toDataURL('image/jpeg', 0.92);
 $('photoImg').src = url; $('photoDl').href = url; $('photoDl').download = `shaped-breath-photo-${Date.now() % 100000}.jpg`;
 setTimeout(() => { $('photo').hidden = false; }, 380);
 pinPhoto(cv); lastPhoto = url;
}
let lastPhoto = null;
function pinPhoto(cv) {
 const i = WALL.photos.length % WALL.slots.length, slot = WALL.slots[i];
 const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
 slot.material = new THREE.MeshBasicMaterial({ map: t }); slot.scale.set(1, (cv.height / cv.width) * 0.44 / 0.38, 1);
 WALL.photos.push(t);
}

/* ================= sound: its only sound is its breath ================= */
let AC = null, airG, airF, master;
function initAudio() {
 if (AC) { if (AC.state !== 'running') AC.resume(); return; }
 AC = new (window.AudioContext || window.webkitAudioContext)();
 master = AC.createGain(); master.gain.value = 0.7; master.connect(AC.destination);
 const len = AC.sampleRate * 2, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0); let last = 0;
 for (let i = 0; i < len; i++) { last = last * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = last * 6; }
 const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
 airF = AC.createBiquadFilter(); airF.type = 'bandpass'; airF.frequency.value = 700; airF.Q.value = 0.6;
 airG = AC.createGain(); airG.gain.value = 0; src.connect(airF); airF.connect(airG); airG.connect(master); src.start();
}
function breathSound(sec) { if (!AC) return; const t = AC.currentTime; airG.gain.cancelScheduledValues(t); airG.gain.setTargetAtTime(0.09, t, 0.15); airG.gain.setTargetAtTime(0.0, t + sec, 0.35); }
let growT = 0; function growSound() { if (!AC) return; growT = 0.12; }
function beep(f, dur = 0.12) { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02); }
function shutter() { if (!AC) return; const t = AC.currentTime, n = AC.createBufferSource(), b = AC.createBuffer(1, AC.sampleRate * 0.08, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4); n.buffer = b; const g = AC.createGain(); g.gain.value = 0.25; n.connect(g); g.connect(master); n.start(t); }
function updateSound(dt) {
 if (!AC) return; const t = AC.currentTime;
 growT = Math.max(0, growT - dt);
 const breathing = mode === 'dock' && breathDir !== 0;
 const want = (breathing ? 0.05 : 0) + (growT > 0 ? 0.035 : 0);
 if (!sleeveAnim) airG.gain.setTargetAtTime(want, t, 0.12);
 airF.frequency.setTargetAtTime(breathDir > 0 ? 950 : breathDir < 0 ? 520 : 700, t, 0.2);
}

/* ================= pointer and keys ================= */
const cvs = renderer.domElement;
cvs.addEventListener('contextmenu', e => e.preventDefault());
function pick(list, recursive = true) { ray.setFromCamera(ndc, camera); return ray.intersectObjects(list, recursive)[0] || null; }
function rootMeshes() { return my.roots.filter(r => !r.gripped && r.len < MAXLEN - 0.005).map(r => r.mesh); }
cvs.addEventListener('pointerdown', e => {
 if (!started || countdown) return; initAudio(); setNdc(e); try { cvs.setPointerCapture(e.pointerId); } catch (_) { }
 ptr = { moved: 0, btn: e.button, mode: 'look' };
 if (mode === 'dock' && e.button === 0 && !sleeveAnim) { const h = pick([...buds(), ...rootMeshes()], false); if (h && startPull(h)) { ptr.mode = 'pull'; return; } }
});
addEventListener('pointermove', e => {
 setNdc(e); if (!ptr) { hover(); return; }
 const mx = e.movementX || 0, my_ = e.movementY || 0; ptr.moved += Math.abs(mx) + Math.abs(my_);
 if (ptr.mode === 'look') { me.yaw += mx * 0.0042; me.pitch = clamp(me.pitch + my_ * 0.0042, -1.35, 1.35); if (me.glide && !me.glide.then) me.glide = null; }
 else if (ptr.mode === 'pull') movePull();
});
addEventListener('pointerup', e => {
 if (!ptr) return; const p = ptr; ptr = null; setNdc(e);
 if (p.mode === 'pull') { endPull(); return; }
 if (p.mode === 'look' && p.moved < 6 && p.btn === 0) clickWorld();
});
function rootOf(o, list) { while (o) { if (list.includes(o)) return o; o = o.parent; } return null; }
function clickWorld() {
 const h = pick([DEV, TRIPOD, myPlinth.p, myPlinth.ring, ...posters]); if (!h) return;
 const o = h.object;
 if (rootOf(o, [TRIPOD])) { takePhoto(); return; }
 if (rootOf(o, [DEV])) { if (mode !== 'dock') enterDock(); return; }
 if (o === myPlinth.p || o === myPlinth.ring) { glideTo(SPOTS.myPlace(), 1.0); return; }
 const pst = rootOf(o, posters); if (pst) openChapter(pst.userData.chapter);
}
function hover() {
 if (!started) return; let cur = 'grab';
 if (mode === 'dock') { const h = pick([...buds(), ...rootMeshes()], false); for (const b of my.buds) b.mesh.material.emissive.setHex(0); if (h) { cur = 'crosshair'; if (BUD_OF.has(h.object)) h.object.material.emissive.setHex(0x6a2a3a); } }
 else { const h = pick([DEV, TRIPOD, myPlinth.p, ...posters]); if (h) cur = 'pointer'; }
 cvs.style.cursor = cur;
}
addEventListener('keydown', e => {
 if (!started) return; const k = e.key.toLowerCase(); keys.add(k);
 if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
 if (k === 'escape') { if (!$('photo').hidden) $('photo').hidden = true; else if (!$('chapter').hidden) $('chapter').hidden = true; else if (mode === 'dock') leaveDock(); }
 if (k === 'p') takePhoto(); if (k === 'g' && mode !== 'dock') { initAudio(); enterDock(); } if (k === 'f' && mode === 'dock') leaveDock();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => { keys.clear(); holdIn = holdOut = false; });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
const holdBtn = (id, set) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); initAudio(); set(true); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => set(false)); };
holdBtn('inBtn', v => { holdIn = v; }); holdBtn('outBtn', v => { holdOut = v; });
$('wearBtn').addEventListener('click', () => leaveDock());
$('newBtn').addEventListener('click', () => newSleeve());
$('photoClose').addEventListener('click', () => { $('photo').hidden = true; });
$('chapClose').addEventListener('click', () => { $('chapter').hidden = true; });
function openChapter(k) { const ch = CHAPTERS[k]; $('chapImg').src = IMG(ch.img); $('chapNo').textContent = k < 5 ? '0' + (k + 1) + ' · ' + ch.t : ch.t; $('chapHead').textContent = ch.head; $('chapText').textContent = ch.text; $('chapter').hidden = false; }

/* ================= toasts, help ================= */
const HELP = {
 walk: '<b>drag</b> look · <b>WASD</b> walk · <b>click</b> the device, a poster or the camera · <b>G</b> device · <b>P</b> photo',
 dock: '<b>press on a bud and pull</b>: a root grows where you pull · <b>hold Space</b> breathe in (thicker) · <b>hold Shift</b> breathe out (thinner) · <b>F</b> wear it'
};
let toastT = 0; function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); toastT = 4.2; if (renderer.xr.isPresenting) vrCaption(t); }

/* ================= the people, once the model is in ================= */
const aimV1 = V(), aimV2 = V(), aimQ = new THREE.Quaternion(), aimQ2 = new THREE.Quaternion();
function aim(bone, child, dirW) {
 bone.updateWorldMatrix(true, true);
 const p0 = bone.getWorldPosition(aimV1), cur = child.getWorldPosition(aimV2).sub(p0).normalize();
 const dq = new THREE.Quaternion().setFromUnitVectors(cur, dirW.clone().normalize());
 const wq = bone.getWorldQuaternion(aimQ).premultiply(dq);
 bone.quaternion.copy(bone.parent.getWorldQuaternion(aimQ2).invert().multiply(wq)); bone.updateWorldMatrix(false, true);
}
const POSES = {
 raise: { arm: [0.8, 0.1, 0.45], fore: [0.12, 1, 0.3], hand: [0.05, 1, 0.2] },
 front: { arm: [0.32, -0.88, 0.32], fore: [-0.35, 0.18, 1], hand: [-0.4, 0.1, 1] },
 show: { arm: [0.62, -0.55, 0.55], fore: [0.15, 0.6, 0.85], hand: [0.1, 0.6, 0.8] },
 you: { arm: [0.78, -0.05, 0.55], fore: [0.05, 0.85, 0.55], hand: [0.0, 0.9, 0.4] }
};
function makePerson(tone) {
 const o = skClone(xbot.scene), bones = {};
 o.traverse(n => {
  if (n.isBone) bones[n.name.replace('mixamorig:', '').replace('mixamorig', '')] = n;
  if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; n.frustumCulled = false; n.material = /Joints/i.test(n.name) ? new THREE.MeshStandardMaterial({ color: tone[1], roughness: 0.45, metalness: 0.1 }) : new THREE.MeshPhysicalMaterial({ color: tone[0], roughness: 0.42, clearcoat: 0.3 }); }
 });
 o.updateMatrixWorld(true);
 const top = (bones.HeadTop_End || bones.Head).getWorldPosition(V()).y, foot = Math.min((bones.LeftToe_End || bones.LeftFoot).getWorldPosition(V()).y, (bones.RightToe_End || bones.RightFoot).getWorldPosition(V()).y);
 o.scale.multiplyScalar(1.72 / Math.max(1e-6, top - foot)); o.updateMatrixWorld(true);
 const foot2 = Math.min((bones.LeftToe_End || bones.LeftFoot).getWorldPosition(V()).y, (bones.RightToe_End || bones.RightFoot).getWorldPosition(V()).y); o.position.y -= foot2 - 0.015;
 const root = new THREE.Group(); root.add(o); scene.add(root);
 const mixer = new THREE.AnimationMixer(o), idle = xbot.animations.find(a => a.name === 'idle');
 if (idle) { mixer.clipAction(idle).play(); mixer.update(0.6); }
 return { root, o, bones, mixer };
}
function pose(P, name, faceTo) {
 P.root.updateMatrixWorld(true); const q = P.root.getWorldQuaternion(new THREE.Quaternion()), L = POSES[name], toW = a => V().fromArray(a).applyQuaternion(q);
 const B = P.bones; if (!B.LeftArm) return;
 aim(B.LeftArm, B.LeftForeArm, toW(L.arm)); aim(B.LeftForeArm, B.LeftHand, toW(L.fore)); if (B.LeftHandMiddle1) aim(B.LeftHand, B.LeftHandMiddle1, toW(L.hand));
}
function attachSleeve(P, sleeveGroup) {
 const B = P.bones; P.root.updateMatrixWorld(true);
 const e = B.LeftForeArm.getWorldPosition(V()), w = B.LeftHand.getWorldPosition(V());
 const ax = V().subVectors(w, e), armLen = ax.length(); ax.normalize();
 const face = V(0, 0, 1).set(0, 0, 1).applyQuaternion(P.root.quaternion);
 let up = V().copy(face).addScaledVector(ax, -face.dot(ax)); if (up.lengthSq() < 1e-4) up.set(0, 1, 0); up.normalize();
 // the sleeve's buds face the camera; it sits on the forearm, a bit towards the wrist
 const z = V().crossVectors(ax, up), m = new THREE.Matrix4().makeBasis(ax.clone().negate(), up, z.negate());
 sleeveGroup.quaternion.setFromRotationMatrix(m); sleeveGroup.position.copy(e).lerp(w, 0.55);
 const s = clamp(armLen / 0.27, 0.75, 1.3) * 1.15; sleeveGroup.scale.setScalar(s);
}
async function loadPeople() {
 const s = asset('m-xbot'); if (!s) return;
 xbot = await new GLTFLoader().parseAsync(b64buf(s), '');
 for (const P of PLINTHS) {
  const per = makePerson(P.tone); per.root.position.set(P.x, 0.1, PLINTH_Z); per.root.rotation.y = Math.atan2(-P.x * 0.15, 1);
  pose(per, P.pose); const S = makeSleeve(); PRESETS[P.kind](S); attachSleeve(per, S.group); scene.add(S.group); people.push(per);
 }
 you = makePerson([0xf2eeea, PINK_HEX]); pose(you, 'you'); you.root.visible = false;
}
const PINK_HEX = 0xc4587a;

/* ================= the loop ================= */
const clock = new THREE.Clock(); let frames = 0, fpsT = 0, now = 0;
function update(dt) {
 now += dt;
 vrUpdate(dt); walk(dt); updateBreath(dt); updateCountdown(dt); updateSound(dt);
 if (sleeveAnim) {
  const a = sleeveAnim; a.t = Math.min(1, a.t + dt / 1.5); const e = a.t * a.t * (3 - 2 * a.t);
  my.group.position.lerpVectors(a.from.p, a.to.p, e); my.group.position.y += Math.sin(Math.PI * e) * 0.12;
  const wrap = a.to === ON_ARM ? (a.t < 0.75 ? 1.14 : 1.14 - 0.14 * (a.t - 0.75) / 0.25) : 1.0 + 0.14 * Math.sin(Math.PI * e);
  my.group.scale.set(1, wrap, wrap);
  if (a.t >= 1) { sleeveAnim = null; my.group.scale.set(1, 1, 1); if (a.to === ON_ARM) toast('It grips (a soft hug). Press on a bud and pull.'); }
 }
 // roots sway a little
 for (const r of my.roots) if (r.done && !r.gripped && r.mesh.visible && mode === 'dock') { r.mesh.rotation.x = Math.sin(now * 0.9 + r.sway) * 0.012; }
 if (mode === 'walk' && fpArm.visible) fpArm.position.y = Math.sin(now * 1.6) * 0.004;
 if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
 if (video && started && video.paused && video.readyState >= 2 && !tvMesh.material.map.isVideoTexture) { const vt = new THREE.VideoTexture(video); vt.colorSpace = THREE.SRGBColorSpace; tvMesh.material.map = vt; tvMesh.material.needsUpdate = true; video.play().catch(() => { }); }
 frames++; fpsT += dt;
 if (fpsT > 1.5) { const fps = frames / fpsT; frames = 0; fpsT = 0; const np = fps < 32 ? Math.max(0.6, pxr - 0.15) : fps > 55 ? Math.min(Math.min(devicePixelRatio, 1.25), pxr + 0.05) : pxr; if (Math.abs(np - pxr) > 0.01) { pxr = np; renderer.setPixelRatio(pxr); } }
}
/* ================= the headset: Quest 3, your real hands ================= */
const xr = makeXR({ renderer, scene, camera, rig, bounds: { x0: ROOM.x0 + 0.35, x1: ROOM.x1 - 0.35, z0: ROOM.z0 + 0.4, z1: ROOM.z1 - 0.35 },
 blocked: (p) => BLOCKS().some((b) => Math.hypot(p.x - b.x, p.z - b.z) < b.r * 0.75),
 claim: (H) => vrClaim(H), onPinch: (H) => vrPinch(H), onMove: (H) => vrMove(H), onRelease: (H) => vrRelease(H) });
const VR = { wear: null, pull: null };
const cap = panel(0.62, 0.11, 1024); camera.add(cap.mesh); cap.mesh.position.set(0, -0.26, -0.75); cap.mesh.visible = false; let capT = 0;
function vrCaption(t) { const { ctx: c, cv } = cap; c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = 'rgba(43,42,40,0.86)'; const r = cv.height / 2; c.beginPath(); c.roundRect(4, 4, cv.width - 8, cv.height - 8, r - 4); c.fill(); c.fillStyle = '#fff'; c.font = `500 38px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = 38; while (c.measureText(t).width > cv.width - 60 && s > 20) { s -= 2; c.font = `500 ${s}px ${SANS}`; } c.fillText(t, cv.width / 2, cv.height / 2 + 2); cap.tex.needsUpdate = true; cap.mesh.visible = true; capT = 5; }
const bp = panel(0.15, 0.075, 512); scene.add(bp.mesh); bp.mesh.visible = false; let bpLast = '';
function drawBreathPanel() {
 const word = breathDir > 0 ? 'breathing in' : breathDir < 0 ? 'breathing out' : 'steady', key = word + Math.round(breath * 20);
 if (key === bpLast) return; bpLast = key; const { ctx: c, cv } = bp, W = cv.width, H = cv.height;
 c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 40); c.fill();
 c.lineWidth = 16; c.strokeStyle = '#eee9e6'; c.beginPath(); c.arc(H / 2, H / 2, H * 0.32, 0, 7); c.stroke();
 c.strokeStyle = breathDir > 0 ? PINK : breathDir < 0 ? '#9fb3c8' : '#e9b6c5'; c.beginPath(); c.arc(H / 2, H / 2, H * 0.32, -Math.PI / 2, -Math.PI / 2 + breath * Math.PI * 2); c.stroke();
 c.fillStyle = '#2b2a28'; c.font = `400 54px ${SERIF}`; c.textBaseline = 'middle'; c.fillText(word, H + 10, H * 0.38); c.fillStyle = '#77746f'; c.font = `500 24px ${SANS}`; c.fillText('fist: in  ·  pinch: out', H + 12, H * 0.72); bp.tex.needsUpdate = true;
}
const _f = V(), _y = V(), _z = V(), _wq = V();
function wearPose() {   // the sleeve on your real forearm: along it, buds on the back of the arm
 const H = VR.wear; if (!H || !H.tracked) return false;
 if (H.isHand) { const wj = H.h.joints['wrist']; wj.getWorldQuaternion(_q); } else H.grip.getWorldQuaternion(_q);
 _f.set(0, 0, 1).applyQuaternion(_q); _y.set(0, 1, 0).applyQuaternion(_q); _y.addScaledVector(_f, -_y.dot(_f)).normalize(); _z.crossVectors(_f, _y);
 my.group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(_f, _y, _z)); my.group.position.copy(H.isHand ? H.wrist : H.grip.getWorldPosition(_wq)).addScaledVector(_f, 0.11).addScaledVector(_y, -0.005);
 bp.mesh.position.copy(my.group.position).addScaledVector(_y, 0.12); bp.mesh.lookAt(xr.head); return true;
}
const sleeveWorld = () => my.group.getWorldPosition(V());
function nearGrow(H) {   // a free bud, or the tip of a root that can still grow, under your pinch
 let best = null, bd = 0.04;
 for (const b of my.buds) if (!b.root) { const d = my.group.localToWorld(b.pos.clone()).distanceTo(H.pp); if (d < bd) { bd = d; best = { bud: b }; } }
 for (const r of my.roots) if (!r.gripped && r.len < MAXLEN - 0.005) { const d = my.group.localToWorld(r.pts[r.pts.length - 1].clone()).distanceTo(H.pp); if (d < bd) { bd = d; best = { root: r }; } }
 return best;
}
const near = (o, p, d) => o.getWorldPosition(V()).distanceTo(p) < d;
const newBtn = (() => { const pl = panel(0.2, 0.06, 512), c = pl.ctx; c.fillStyle = '#2b2a28'; c.beginPath(); c.roundRect(2, 2, pl.cv.width - 4, pl.cv.height - 4, 60); c.fill(); c.fillStyle = '#fff'; c.font = `600 44px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('New sleeve', pl.cv.width / 2, pl.cv.height / 2); pl.tex.needsUpdate = true; pl.mesh.position.set(0.3, TOP + 0.002, 0.22); pl.mesh.rotation.x = -Math.PI / 2; DEV.add(pl.mesh); pl.mesh.visible = false; return pl.mesh; })();
function vrClaim(H) {
 if (H === VR.wear) return true;
 if (VR.wear && nearGrow(H)) return true;
 if (!VR.wear && near(my.group, H.pp, 0.2)) return true;
 if (shutterBtn && near(shutterBtn, H.pp, 0.12)) return true;
 if (newBtn.visible && near(newBtn, H.pp, 0.12)) return true;
 for (const p of posters) if (near(p, H.pp, 0.6) && Math.abs(p.worldToLocal(H.pp.clone()).z) < 0.2) return true;
 return false;
}
function vrPinch(H) {
 if (H === VR.wear) return;
 if (VR.wear) { const n = nearGrow(H); if (n) { const root = n.root || newRoot(my, n.bud, breath); root.done = false; VR.pull = { H, root, budget: 0.02, last: my.group.worldToLocal(H.pp.clone()) }; refreshRoot(root); breathSound(0.3); return; } }
 if (!VR.wear && near(my.group, H.pp, 0.2)) {
  const other = xr.hands.find((x) => x !== H && x.tracked); VR.wear = other || H;
  scene.attach(my.group); my.group.scale.set(1, 1.14, 1.14); sleeveAnim = null; wearing = true; mode = 'walk'; bp.mesh.visible = true; newBtn.visible = true;
  vrCaption('It wraps your arm and grips. With your other hand: pinch a bud and pull.'); breathSound(0.8); return;
 }
 if (shutterBtn && near(shutterBtn, H.pp, 0.12)) { if (!countdown) { countdown = { n: 3, t: 0 }; beep(660); vrCaption('3 · 2 · 1 · look at the camera'); } return; }
 if (newBtn.visible && near(newBtn, H.pp, 0.12)) { vrReturn(); return; }
 for (const p of posters) if (near(p, H.pp, 0.6)) { vrChapter(p); return; }
}
function vrMove(H) {
 const P = VR.pull; if (!P || P.H !== H) return;
 const t = my.group.worldToLocal(H.pp.clone()); P.budget += Math.min(0.05, t.distanceTo(P.last)); P.last.copy(t);
 const n0 = P.root.pts.length; if (growToward(P.root, t, breath, rodInSleeve(my), Math.floor(P.budget / STEP))) { P.budget -= (P.root.pts.length - n0) * STEP; growSound(); }
 if (P.root.done) { if (P.root.gripped) vrCaption('It gripped the rod.'); else if (P.root.len >= MAXLEN - 1e-3) vrCaption('25 cm: the longest a root can grow.'); VR.pull = null; }
}
function vrRelease(H) { if (VR.pull && VR.pull.H === H) { VR.pull.root.done = true; VR.pull = null; } }
function vrReturn() {   // at the end it breathes out, lets go of the arm and goes back to its rod
 VR.wear = null; VR.pull = null; bp.mesh.visible = false; newBtn.visible = false; DEV.attach(my.group); my.group.position.copy(ON_ROD.p); my.group.quaternion.identity(); my.group.scale.set(1, 1, 1);
 newSleeve(); wearing = false; vrCaption('It breathes out, lets go, and goes back to its rod.');
}
// the chapters, as a panel beside the poster you pinched
const chapImgs = CHAPTERS.map((ch) => { const im = new Image(); im.src = IMG(ch.img); return im; });
const chap = panel(0.9, 0.78, 1024); scene.add(chap.mesh); chap.mesh.visible = false; let chapT = 0;
function vrChapter(p) {
 const k = p.userData.chapter, ch = CHAPTERS[k], { ctx: c, cv } = chap, W = cv.width, H = cv.height, im = chapImgs[k];
 c.clearRect(0, 0, W, H); c.fillStyle = '#fbfaf8'; c.beginPath(); c.roundRect(0, 0, W, H, 30); c.fill();
 if (im.complete) { const ih = (W - 60) * im.height / im.width; c.drawImage(im, 30, 30, W - 60, Math.min(ih, H * 0.55)); }
 c.fillStyle = PINK; c.font = `600 24px ${SANS}`; c.fillText((k < 5 ? '0' + (k + 1) + ' · ' : '') + ch.t.toUpperCase(), 34, H * 0.55 + 70);
 c.fillStyle = '#2b2a28'; c.font = `400 44px ${SERIF}`; c.fillText(ch.head.slice(0, 48), 34, H * 0.55 + 122);
 c.fillStyle = '#55534f'; c.font = `400 25px ${SANS}`; let line = '', y = H * 0.55 + 170; for (const w of ch.text.split(' ')) { if (c.measureText(line + w).width > W - 70) { c.fillText(line, 34, y); y += 34; line = ''; } line += w + ' '; } c.fillText(line, 34, y);
 chap.tex.needsUpdate = true; chap.mesh.visible = true; chapT = 25;
 const at = p.getWorldPosition(V()), toHead = V().subVectors(xr.head, at).setY(0).normalize(); chap.mesh.position.copy(at).addScaledVector(toHead, 0.45).setY(1.55); chap.mesh.lookAt(xr.head.x, 1.55, xr.head.z);
}
// the photo, in the headset: rendered into a texture, shown in front of you, pinned on the wall
const shot = { mesh: null, t: 0 };
function snapVR() {
 poseYou(); you.root.visible = true; if (youSleeve) youSleeve.visible = true;
 const hv = xr.hands.map((H) => H.viz.visible); xr.hands.forEach((H) => { H.viz.visible = false; }); const mv = my.group.visible; my.group.visible = false; bp.mesh.visible = false; cap.mesh.visible = false;
 const rt = new THREE.WebGLRenderTarget(1200, 900, { samples: 4 });
 photoCam.aspect = 4 / 3; photoCam.updateProjectionMatrix(); TRIPOD.visible = false;
 renderer.xr.enabled = false; const prev = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, photoCam); renderer.setRenderTarget(prev); renderer.xr.enabled = true;
 TRIPOD.visible = true; you.root.visible = false; if (youSleeve) youSleeve.visible = false; my.group.visible = mv; xr.hands.forEach((H, i) => { H.viz.visible = hv[i]; }); bp.mesh.visible = !!VR.wear;
 if (!shot.mesh) { shot.mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.48), new THREE.MeshBasicMaterial({ map: rt.texture })); const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.58), new THREE.MeshBasicMaterial({ color: 0xfbfaf8 })); fr.position.set(0, -0.03, -0.002); shot.mesh.add(fr); scene.add(shot.mesh); }
 shot.mesh.material.map = rt.texture; shot.mesh.material.needsUpdate = true; shot.mesh.visible = true; shot.t = 9;
 const fwd = V(0, 0, -1).applyQuaternion(renderer.xr.getCamera().quaternion).setY(0).normalize(); shot.mesh.position.copy(xr.head).addScaledVector(fwd, 0.85); shot.mesh.position.y -= 0.08; shot.mesh.lookAt(xr.head);
 const i = WALL.photos.length % WALL.slots.length, slot = WALL.slots[i]; slot.material = new THREE.MeshBasicMaterial({ map: rt.texture }); slot.scale.set(1, 0.44 * 0.75 / 0.38, 1); WALL.photos.push(rt.texture);
 vrCaption('Your photo with the visitors. It is pinned on the visitors\' wall too.');
}
// a small instruction card in the lower-left corner of your view, only in the headset
function makeVRHint(THREE, camera, title, lines) {
  const W = 640, H = 60 + lines.length * 40, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'); c.fillStyle = 'rgba(30,29,28,0.72)'; c.beginPath(); c.roundRect(0, 0, W, H, 28); c.fill();
  c.fillStyle = '#fff'; c.font = '600 30px Inter, system-ui, sans-serif'; c.fillText(title, 26, 44);
  c.font = '400 25px Inter, system-ui, sans-serif'; c.fillStyle = '#e6e2de'; lines.forEach((l, i) => c.fillText(l, 26, 88 + i * 40));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const w = 0.2, m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * H / W), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  m.renderOrder = 1000; m.position.set(-0.2, -0.17, -0.55); m.rotation.set(0.15, 0.3, 0); m.visible = false; camera.add(m); return m;
}
const vrHint = makeVRHint(THREE, camera, 'In the headset', ['Walk, or pinch in the air, point at', '  the floor and let go: move there', 'Pinch the sleeve on its rod: wear it', 'Free hand: pinch a bud and pull', 'Sleeve hand: fist = in, pinch = out', 'Pink button on the camera: photo']);
function vrUpdate(dt) {
 vrHint.visible = renderer.xr.isPresenting;
 if (!renderer.xr.isPresenting) return;
 xr.update(dt);
 if (VR.wear) { if (wearPose()) { holdIn = VR.wear.isHand && VR.wear.fist; holdOut = VR.wear.isHand && VR.wear.pinch; drawBreathPanel(); } else { holdIn = holdOut = false; } const s = my.group.scale.y; if (s > 1.001) my.group.scale.set(1, s - (s - 1) * Math.min(1, dt * 3), s - (s - 1) * Math.min(1, dt * 3)); }
 if (capT > 0) { capT -= dt; if (capT <= 0) cap.mesh.visible = false; }
 if (chapT > 0) { chapT -= dt; if (chapT <= 0) chap.mesh.visible = false; }
 if (shot.mesh && shot.t > 0) { shot.t -= dt; if (shot.t <= 0) shot.mesh.visible = false; }
 // a hint when you come near the device
 if (!VR.wear && xr.head.distanceTo(DEV.position) < 1.6 && !VR.saidDev) { VR.saidDev = true; vrCaption('Pinch the sleeve on its rod: it wraps your other arm.'); }
 if (VR.wear && Math.hypot(xr.head.x - YOU_SPOT.x, xr.head.z - YOU_SPOT.z) < 0.6 && !VR.saidSpot) { VR.saidSpot = true; vrCaption('Your place. Press the pink button on the camera.'); }
}
async function enterVR() {
 initAudio(); started = true; $('intro').hidden = true; $('help').hidden = true; $('dockUI').hidden = true; fpArm.visible = false; if (mode === 'dock') { mode = 'walk'; myArm.visible = false; }
 const ok = await xr.enter({ scale: 0.9, onEnd: () => { rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); $('help').hidden = false; if (VR.wear) vrReturn(); } }).catch((e) => { toast('Could not start VR: ' + (e.message || e)); return false; });
 if (!ok) return;
 rig.position.set(me.pos.x, 0, me.pos.z); rig.rotation.set(0, me.yaw, 0); camera.position.set(0, 0, 0); camera.quaternion.identity();
 if (video && video.src) video.play().catch(() => { });
 vrCaption('Walk, or pinch in the air, point at the floor and let go to move. The device is on your right.');
}
xr.supported().then((ok) => { for (const id of ['vrGo', 'vrTop']) { const b = $(id); if (b) { b.hidden = !ok; b.onclick = enterVR; } } });

$('help').innerHTML = HELP.walk;
$('go').addEventListener('click', () => { initAudio(); started = true; $('intro').hidden = true; $('help').hidden = false; if (video && video.src) video.play().catch(() => { }); toast('Walk to the device on the right (or click it) to grow your own sleeve.'); });
walk(0);
loadPeople().then(() => { $('go').disabled = false; $('go').textContent = 'Enter the museum'; }).catch(err => { console.error(err); $('go').disabled = false; $('go').textContent = 'Enter the museum'; });
window.SB = { vr: { claim: (H) => vrClaim(H), pinch: (H) => vrPinch(H), move: (H) => vrMove(H), release: (H) => vrRelease(H), VR, snapVR: () => snapVR(), wearPose: () => wearPose(), shot, my, budWorld: (i) => my.group.localToWorld(my.buds[i].pos.clone()), shutterW: () => shutterBtn.getWorldPosition(new THREE.Vector3()), WALL }, growDebug(bi, tgt) { const b = my.buds[bi]; const r = b.root || newRoot(my, b, 0.5); const R = rodInSleeve(my); const t = V().fromArray(tgt); for (let i = 0; i < 40 && !r.done; i++) growToward(r, t, 0.5, R); return { pts: r.pts.map(p => p.toArray().map(v => +v.toFixed(3))), grip: !!r.gripped, len: r.len }; }, rodInSleeve: () => { const r = rodInSleeve(my); return { a: r.a.toArray(), dir: r.dir.toArray(), len: r.len }; }, V: () => new THREE.Vector3(), me, my, enterDock, leaveDock, takePhoto, newSleeve, get mode() { return mode; }, get wearing() { return wearing; }, people, get you() { return you; }, camera, renderer, scene, DEV, keys, set holdIn(v) { holdIn = v; }, get breath() { return breath; }, budClient(i) { const p = my.group.localToWorld(my.buds[i].pos.clone()).project(camera); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; }, worldClient(v) { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; }, TRIPOD, get countdown() { return countdown; }, get lastPhoto() { return lastPhoto; }, glideTo, SPOTS, get started() { return started; } };
renderer.setAnimationLoop(() => { const dt = Math.min(clock.getDelta(), 0.05); update(dt); renderer.render(scene, camera); });
}
