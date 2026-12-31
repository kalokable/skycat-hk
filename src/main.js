import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { BREEDS, COATS, WING_TINTS, TIME_PRESETS } from './data.js';
import { buildHKMap } from './hkMap.js';
import { AudioFX } from './audio.js';

const loaderFill = document.getElementById('loaderFill');
const loaderText = document.getElementById('loaderText');
const loadingOverlay = document.getElementById('loadingOverlay');
const setProgress = (pct, msg) => {
  loaderFill.style.width = `${Math.min(100, pct)}%`;
  loaderText.textContent = msg;
};

const canvas = document.getElementById('sceneCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(TIME_PRESETS.sunset.fogColor, 0.022);

const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 460);
camera.position.set(1.48, 1.26, 3.88);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(-0.18, 0.36, 0.0);
controls.minDistance = 1.45;
controls.maxDistance = 6.5;
controls.minPolarAngle = Math.PI * 0.24;
controls.maxPolarAngle = Math.PI * 0.54;
controls.minAzimuthAngle = -Math.PI * 0.42;
controls.maxAzimuthAngle = Math.PI * 0.42;
controls.enablePan = false;
controls.update();

// Subtle calibrated Bloom so only neon/lantern/windows glow softly
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.22,
  0.42,
  1.12
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ===== LIGHTING =====
const keyLight = new THREE.DirectionalLight(0xffb370, 1.9);
keyLight.position.set(-4.5, 4.2, 3.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 16;
const sd = 4.2;
keyLight.shadow.camera.left = -sd; keyLight.shadow.camera.right = sd;
keyLight.shadow.camera.top = sd; keyLight.shadow.camera.bottom = -sd;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x5cc8ff, 1.15);
rimLight.position.set(3.8, 2.4, -3.5);
scene.add(rimLight);

const rooftopGroup = new THREE.Group();
scene.add(rooftopGroup);

const neonBounceL = new THREE.PointLight(0xff5288, 2.0, 6.2, 1.7);
neonBounceL.position.set(-2.35, 1.05, -0.9);
rooftopGroup.add(neonBounceL);

const neonBounceR = new THREE.PointLight(0x3be0ff, 2.6, 7.2, 1.7);
neonBounceR.position.set(2.55, 1.25, -1.4);
rooftopGroup.add(neonBounceR);

const lanternLight = new THREE.PointLight(0xff6b2e, 5.5, 6.5, 1.8);
lanternLight.position.set(-1.35, 1.32, -0.45);
rooftopGroup.add(lanternLight);

// Soft local flight glow light so cat stays crisp & readable against HK night sky
const flightCatLight = new THREE.PointLight(0xffe1b0, 0, 18, 1.2);
scene.add(flightCatLight);

// ===== LOADERS & HELPERS =====
const texLoader = new THREE.TextureLoader();
const rgbeLoader = new RGBELoader();
const gltfLoader = new GLTFLoader();
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();

const glbCache = new Map();
async function loadGLB(url) {
  if (glbCache.has(url)) return glbCache.get(url);
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const gltf = await gltfLoader.loadAsync(url);
      glbCache.set(url, gltf.scene);
      return gltf.scene;
    } catch (e) {
      if (attempt === 1) throw e;
      await new Promise(r => setTimeout(r, 350));
    }
  }
}

function groundAndNormalize(obj, targetH, scaleVec = [1, 1, 1]) {
  const wrap = new THREE.Group();
  const clone = obj.clone(true);
  clone.traverse(n => {
    if (n.isMesh) {
      n.castShadow = true;
      n.receiveShadow = true;
      if (n.material) {
        n.material = n.material.clone();
        if (n.material.isMeshStandardMaterial) {
          n.material.envMapIntensity = 0.85;
          if (n.material.roughness < 0.35) n.material.roughness = 0.55;
        }
      }
    }
  });
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  box.getSize(size);
  const s = targetH / Math.max(0.001, size.y);
  clone.scale.set(s * scaleVec[0], s * scaleVec[1], s * scaleVec[2]);
  clone.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(clone);
  const c2 = new THREE.Vector3();
  box2.getCenter(c2);
  clone.position.set(-c2.x, -box2.min.y, -c2.z);
  wrap.add(clone);
  return wrap;
}

function makeNeonSign(text, color, vertical = true) {
  const W = vertical ? 112 : 300, H = vertical ? 340 : 108;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0e0c18'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.strokeRect(7, 7, W - 14, H - 14);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.strokeRect(7, 7, W - 14, H - 14);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = color; ctx.shadowBlur = 18;
  const chars = [...text];
  if (vertical) {
    const fs = Math.min(62, Math.floor((H - 42) / chars.length));
    ctx.font = `900 ${fs}px "PingFang HK", "Noto Sans TC", sans-serif`;
    chars.forEach((ch, i) => {
      const y = 32 + ((i + 0.5) / chars.length) * (H - 64);
      ctx.fillStyle = color; ctx.fillText(ch, W / 2, y);
      ctx.fillStyle = '#ffffff'; ctx.fillText(ch, W / 2, y);
    });
  } else {
    ctx.font = '900 52px "PingFang HK", "Noto Sans TC", sans-serif';
    ctx.fillStyle = color; ctx.fillText(text, W / 2, H / 2 + 2);
    ctx.fillStyle = '#ffffff'; ctx.shadowBlur = 6; ctx.fillText(text, W / 2, H / 2 + 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(vertical ? 0.52 : 1.38, vertical ? 1.56 : 0.50),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  );
}

function makeSoftGlow(rgbaIn, rgbaOut) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, rgbaIn);
  g.addColorStop(0.4, rgbaOut.replace(',0)', ',0.32)'));
  g.addColorStop(1, rgbaOut);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function makePuddleAlpha() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 256, 256);
  const blobs = [[128, 128, 86, 62], [86, 118, 52, 42], [174, 136, 56, 40], [126, 168, 50, 34]];
  for (const [bx, by, rx, ry] of blobs) {
    const g = ctx.createRadialGradient(bx, by, rx * 0.25, bx, by, rx);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.75, '#ddd');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(bx, by); ctx.scale(1, ry / rx); ctx.translate(-bx, -by);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, rx, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  return new THREE.CanvasTexture(c);
}

// ===== STATE =====
const state = {
  mode: 'creator', // 'creator' | 'flight'
  breedIdx: 0,
  coatIdx: 0,
  wingIdx: 0,
  timeKey: 'sunset',
  wingsSpread: true,
  rainOn: true,
  activeCatGroup: null,
  activeWings: null,
  lanternGroup: null,
  time: 0
};

// Flight physics state
const flight = {
  pos: new THREE.Vector3(0, 17, -46),
  yaw: 0,            // 0 = looking +Z (south across Victoria Harbour toward IFC/BOC/Peak!)
  speed: 0,
  vy: 0,
  roll: 0,
  pitch: 0,
  boostTimer: 0,
  boostCooldown: 0,
  camYawOffset: 0,
  fishCount: 0,
  ringCount: 0,
  landmarkCount: 0
};

// Input state (joystick + buttons + keyboard)
const input = {
  joyX: 0, joyY: 0,
  climb: false, dive: false, boost: false,
  keys: new Set()
};

const hkMap = buildHKMap();
scene.add(hkMap.group);

let bgMesh = null;
const envCache = {};
const bgTexCache = {};

async function applyTimePreset(key) {
  state.timeKey = key;
  const p = TIME_PRESETS[key];
  renderer.toneMappingExposure = p.exposure;
  scene.fog.color.setHex(p.fogColor);
  scene.fog.density = state.mode === 'flight' ? 0.0042 : 0.022;
  keyLight.color.setHex(p.sunColor);
  keyLight.intensity = p.sunInt;
  rimLight.color.setHex(p.rimColor);
  rimLight.intensity = p.rimInt;
  lanternLight.intensity = p.lanternInt;
  bloomPass.strength = state.mode === 'flight' ? p.bloom * 0.85 : p.bloom;
  hkMap.applyTheme(p, key);

  if (!envCache[key]) {
    const hdr = await rgbeLoader.loadAsync(p.hdr);
    envCache[key] = pmrem.fromEquirectangular(hdr).texture;
    hdr.dispose();
  }
  scene.environment = envCache[key];
  scene.environmentIntensity = p.envInt;

  if (!bgTexCache[key]) {
    const t = await texLoader.loadAsync(p.bgTex);
    t.colorSpace = THREE.SRGBColorSpace;
    bgTexCache[key] = t;
  }
  if (bgMesh) {
    bgMesh.material.map = bgTexCache[key];
    bgMesh.material.needsUpdate = true;
  }
  document.querySelectorAll('.time-btn').forEach(b => b.classList.toggle('active', b.dataset.time === key));
}

async function buildRooftopEnvironment() {
  setProgress(20, '載入掃描級水泥 PBR 材質…');
  const [diff, nor, rough] = await Promise.all([
    texLoader.loadAsync('./assets/tex/concrete_diff.jpg'),
    texLoader.loadAsync('./assets/tex/concrete_nor.jpg'),
    texLoader.loadAsync('./assets/tex/concrete_rough.jpg')
  ]);
  diff.colorSpace = THREE.SRGBColorSpace;
  [diff, nor, rough].forEach(t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3.2, 2.2);
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    map: diff, normalMap: nor, normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: rough, roughness: 0.86, metalness: 0.06, color: 0x9b9694
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.5, 6.2), concreteMat);
  deck.position.set(0, -0.25, 0.8); deck.receiveShadow = true;
  rooftopGroup.add(deck);

  const ledge = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.22, 0.62), concreteMat);
  ledge.position.set(0, -0.10, -0.26); ledge.receiveShadow = true; ledge.castShadow = true;
  rooftopGroup.add(ledge);

  const puddleAlpha = makePuddleAlpha();
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: 0x161a24, roughness: 0.04, metalness: 0.22,
    clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 2.4,
    alphaMap: puddleAlpha, transparent: true, opacity: 0.82, depthWrite: false
  });
  for (const [px, pz, sx, sz, ry] of [
    [-0.95, 0.65, 1.85, 1.25, 0.2],
    [1.15, 0.52, 2.1, 1.35, -0.25],
    [0.05, 1.45, 2.4, 1.1, 0.1]
  ]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), puddleMat);
    p.rotation.x = -Math.PI / 2; p.rotation.z = ry; p.position.set(px, 0.008, pz);
    rooftopGroup.add(p);
  }

  const wallMat = concreteMat.clone(); wallMat.color.setHex(0x7c787a);
  const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.4, 3.2), wallMat);
  sideWall.position.set(-2.55, 1.45, 0.2); sideWall.receiveShadow = true; sideWall.castShadow = true;
  rooftopGroup.add(sideWall);

  const rustMat = new THREE.MeshStandardMaterial({ color: 0x4b3b34, roughness: 0.72, metalness: 0.58 });
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 2.9), rustMat);
  awning.position.set(-1.95, 2.42, 0.1); awning.rotation.z = -0.14;
  rooftopGroup.add(awning);

  const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.05, 10), rustMat);
  bracket.rotation.z = Math.PI / 2; bracket.position.set(-1.85, 2.18, -0.45);
  rooftopGroup.add(bracket);

  const cableMat = new THREE.MeshBasicMaterial({ color: 0x111318 });
  [
    [[-3.2, 2.65, -0.2], [-0.4, 2.18, -0.55], [3.6, 2.52, -0.4]],
    [[-3.0, 2.50, -0.5], [0.2, 2.02, -0.9], [3.8, 2.38, -0.65]],
    [[-2.8, 2.34, 0.3], [0.6, 1.92, -0.35], [3.4, 2.26, -0.25]]
  ].forEach(pts => {
    const curve = new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a)));
    rooftopGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.013, 6, false), cableMat));
  });

  const signL = makeNeonSign('冰室', '#ff5288', true);
  signL.position.set(-2.12, 1.18, -0.58); signL.rotation.y = 0.58; signL.scale.setScalar(0.70);
  rooftopGroup.add(signL);

  const signR = makeNeonSign('旺角', '#3be6ff', true);
  signR.position.set(1.26, 1.02, -1.78); signR.rotation.y = -0.28; signR.scale.setScalar(0.68);
  rooftopGroup.add(signR);

  const bgGeo = new THREE.PlaneGeometry(46, 25.8, 20, 1);
  const pos = bgGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, (x * x) * 0.014);
  }
  bgGeo.computeVertexNormals();
  bgMesh = new THREE.Mesh(
    bgGeo,
    new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false })
  );
  bgMesh.position.set(0.2, 4.1, -18.5);
  rooftopGroup.add(bgMesh);

  setProgress(48, '載入寫實天台 3D 物件…');
  const [tankRaw, lanternRaw, scaffRaw, dishRaw, plantRaw] = await Promise.all([
    loadGLB('./assets/models/rooftop-water-tank.glb'),
    loadGLB('./assets/models/red-paper-lantern.glb'),
    loadGLB('./assets/models/steel-scaffolding-section.glb'),
    loadGLB('./assets/models/satellite-dish-antenna.glb'),
    loadGLB('./assets/models/potted-chinese-evergreen.glb')
  ]);

  const tank = groundAndNormalize(tankRaw, 1.65);
  tank.position.set(-2.45, 0, -1.75); tank.rotation.y = 0.45;
  rooftopGroup.add(tank);

  const scaff = groundAndNormalize(scaffRaw, 2.35);
  scaff.position.set(2.55, -0.1, -1.55); scaff.rotation.y = -0.38;
  rooftopGroup.add(scaff);

  const dish = groundAndNormalize(dishRaw, 1.05);
  dish.position.set(1.58, 0, -1.15); dish.rotation.y = -0.68;
  rooftopGroup.add(dish);

  const plant1 = groundAndNormalize(plantRaw, 0.86);
  plant1.position.set(-1.42, 0, -0.05);
  rooftopGroup.add(plant1);

  const plant2 = groundAndNormalize(plantRaw, 0.68);
  plant2.position.set(1.62, 0, 0.28); plant2.rotation.y = 1.6;
  rooftopGroup.add(plant2);

  const lg = new THREE.Group();
  lg.position.set(-1.22, 1.72, -0.45);
  const lanternObj = groundAndNormalize(lanternRaw, 0.68);
  lanternObj.position.y = -0.72;
  lanternObj.traverse(n => {
    if (n.isMesh && n.material && n.material.isMeshStandardMaterial) {
      n.material.emissive = new THREE.Color('#ff4218');
      n.material.emissiveIntensity = 1.15;
    }
  });
  lg.add(lanternObj);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeSoftGlow('rgba(255,170,90,0.85)', 'rgba(255,70,25,0)'),
    blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55
  }));
  glow.scale.set(1.8, 1.8, 1); glow.position.y = -0.38;
  lg.add(glow);
  rooftopGroup.add(lg);
  state.lanternGroup = lg;
}

// ===== RAIN & STEAM =====
const rainCount = 380;
const rainGeo = new THREE.BufferGeometry();
const rainPos = new Float32Array(rainCount * 6);
for (let i = 0; i < rainCount; i++) {
  const rx = (Math.random() - 0.5) * 10;
  const ry = Math.random() * 5.2;
  const rz = (Math.random() - 0.5) * 8 - 0.5;
  rainPos[i * 6] = rx; rainPos[i * 6 + 1] = ry; rainPos[i * 6 + 2] = rz;
  rainPos[i * 6 + 3] = rx - 0.03; rainPos[i * 6 + 4] = ry - 0.28; rainPos[i * 6 + 5] = rz;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainLines = new THREE.LineSegments(
  rainGeo,
  new THREE.LineBasicMaterial({ color: 0xc2dfff, transparent: true, opacity: 0.34, depthWrite: false })
);
scene.add(rainLines);

const steamTex = makeSoftGlow('rgba(210,218,236,0.22)', 'rgba(130,145,175,0)');
const steamSprites = [];
for (let i = 0; i < 8; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0.22 }));
  sp.position.set(-2.15 + (Math.random() - 0.5) * 0.4, 0.25 + (i / 8) * 1.9, -1.25 + (Math.random() - 0.5) * 0.4);
  const s = 0.8 + Math.random() * 0.8;
  sp.scale.set(s, s, 1);
  sp.userData.phase = Math.random() * 6.28;
  sp.userData.baseY = 0.2;
  rooftopGroup.add(sp);
  steamSprites.push(sp);
}

// ===== LOAD & MOUNT REAL SCULPTED CC0 CAT (NO creepy shader!) =====
let heroReqId = 0;
let catInnerModel = null;

async function rebuildHeroCat() {
  const reqId = ++heroReqId;
  const breed = BREEDS[state.breedIdx];
  const coat = COATS[state.coatIdx];
  const wing = WING_TINTS[state.wingIdx];
  document.getElementById('breedDesc').textContent = breed.desc;
  document.getElementById('coatDesc').textContent = coat.desc;

  const modelUrl = (coat.useModel && coat.id !== 'original') ? coat.useModel : breed.file;
  const [catRaw, wingsRaw] = await Promise.all([
    loadGLB(modelUrl),
    loadGLB('./assets/models/white-angel-wings.glb')
  ]);
  if (reqId !== heroReqId) return;

  if (state.activeCatGroup) scene.remove(state.activeCatGroup);

  const hero = new THREE.Group();
  const catObj = groundAndNormalize(catRaw, breed.targetH, breed.scaleVec);
  catObj.rotation.y = (coat.useModel && coat.id !== 'original') ? 0 : breed.rotY;
  catObj.traverse(n => {
    if (n.isMesh && n.material && n.material.isMeshStandardMaterial) {
      // Gentle tint ONLY for cocoa placeholder; all others keep 100% original CC0 texture & eyes!
      if (coat.id === 'cocoa') n.material.color.multiply(new THREE.Color('#a87e62'));
      n.material.roughness = breed.hairless ? 0.54 : 0.78;
      n.material.metalness = 0.0;
      n.material.envMapIntensity = breed.hairless ? 1.15 : 0.72;
    }
  });
  hero.add(catObj);
  catInnerModel = catObj;

  const wingsPivot = new THREE.Group();
  wingsPivot.position.set(...breed.wingPos);
  wingsPivot.rotation.x = breed.wingTiltX;
  const wingsObj = groundAndNormalize(wingsRaw, breed.wingScale * 1.38);
  wingsObj.traverse(n => {
    if (n.isMesh && n.material && n.material.isMeshStandardMaterial) {
      n.material.color.set(wing.color);
      n.material.emissive = new THREE.Color(wing.emissive);
      n.material.emissiveIntensity = wing.emInt;
      n.material.roughness = 0.62;
    }
  });
  wingsObj.position.y = -breed.wingScale * 0.24;
  wingsPivot.add(wingsObj);
  hero.add(wingsPivot);

  if (state.mode === 'creator') {
    hero.position.set(-0.22, 0.0, 0.12);
    hero.rotation.set(0, 0.22, 0);
    hero.scale.setScalar(1.0);
  } else {
    hero.position.copy(flight.pos);
    hero.rotation.set(flight.pitch, flight.yaw, flight.roll);
    hero.scale.setScalar(2.4);
  }

  scene.add(hero);
  state.activeCatGroup = hero;
  state.activeWings = wingsPivot;
}

// ===== MODE SWITCHING (CREATOR <-> OPEN 3D HK FLIGHT) =====
function triggerMeow() {
  AudioFX.unlock();
  AudioFX.playMeow();
  const pop = document.getElementById('meowPopup');
  pop.classList.remove('hidden', 'meow-anim');
  void pop.offsetWidth;
  pop.classList.add('meow-anim');
}

function showLandmarkToast(name, sub) {
  const el = document.getElementById('landmarkToast');
  document.getElementById('landmarkName').textContent = name;
  document.getElementById('landmarkSub').textContent = sub;
  el.classList.remove('hidden', 'toast-anim');
  void el.offsetWidth;
  el.classList.add('toast-anim');
}

function updateFlightStats() {
  document.getElementById('statLandmarks').textContent = `${flight.landmarkCount}/${hkMap.landmarks.length}`;
  document.getElementById('statFish').textContent = `${flight.fishCount}/${hkMap.fishes.length}`;
  document.getElementById('statRings').textContent = `${flight.ringCount}/${hkMap.rings.length}`;
}

function enterFlightMode() {
  AudioFX.unlock();
  AudioFX.playBoost();
  state.mode = 'flight';
  state.wingsSpread = true;

  rooftopGroup.visible = false;
  hkMap.group.visible = true;
  hkMap.resetCollectibles();
  controls.enabled = false;
  scene.fog.density = 0.0042;
  bloomPass.strength = TIME_PRESETS[state.timeKey].bloom * 0.85;
  flightCatLight.intensity = 2.6;

  // Launch right above the Kowloon rooftop facing south over Victoria Harbour!
  flight.pos.copy(hkMap.launchPos);
  flight.yaw = 0; // +Z toward IFC / BOC / Peak
  flight.speed = 18;
  flight.vy = 2;
  flight.roll = 0;
  flight.pitch = 0;
  flight.boostTimer = 0.6;
  flight.boostCooldown = 0;
  flight.camYawOffset = 0;
  flight.fishCount = 0;
  flight.ringCount = 0;
  flight.landmarkCount = 0;
  updateFlightStats();

  if (state.activeCatGroup) {
    state.activeCatGroup.scale.setScalar(2.4);
    state.activeCatGroup.position.copy(flight.pos);
    state.activeCatGroup.rotation.set(0, flight.yaw, 0);
  }
  if (catInnerModel) catInnerModel.rotation.x = 0.25; // slight forward flying pose

  camera.fov = 52;
  camera.updateProjectionMatrix();

  // Switch UI
  document.getElementById('creatorDock').classList.add('hidden');
  document.getElementById('camGroup').classList.add('hidden');
  document.getElementById('brandBlock').classList.add('hidden');
  document.getElementById('btnBackRoof').classList.remove('hidden');
  document.getElementById('flightStats').classList.remove('hidden');
  document.getElementById('flightHud').classList.remove('hidden');
  showLandmarkToast('維多利亞港 · 出發！', '拖動左邊搖桿轉向，右邊爬升／衝刺');
}

function exitFlightMode() {
  state.mode = 'creator';
  hkMap.group.visible = false;
  rooftopGroup.visible = true;
  controls.enabled = true;
  scene.fog.density = 0.022;
  bloomPass.strength = TIME_PRESETS[state.timeKey].bloom;
  flightCatLight.intensity = 0;

  if (state.activeCatGroup) {
    state.activeCatGroup.scale.setScalar(1.0);
    state.activeCatGroup.position.set(-0.22, 0.0, 0.12);
    state.activeCatGroup.rotation.set(0, 0.22, 0);
  }
  if (catInnerModel) catInnerModel.rotation.x = 0;

  camera.fov = 36;
  camera.position.set(1.48, 1.26, 3.88);
  controls.target.set(-0.18, 0.36, 0.0);
  controls.update();
  camera.updateProjectionMatrix();

  document.getElementById('creatorDock').classList.remove('hidden');
  document.getElementById('camGroup').classList.remove('hidden');
  document.getElementById('brandBlock').classList.remove('hidden');
  document.getElementById('btnBackRoof').classList.add('hidden');
  document.getElementById('flightStats').classList.add('hidden');
  document.getElementById('flightHud').classList.add('hidden');
}

// ===== CREATOR UI WIRING =====
const breedGrid = document.getElementById('breedGrid');
BREEDS.forEach((b, i) => {
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'breed-btn'; btn.textContent = b.name;
  btn.onclick = () => {
    state.breedIdx = i;
    state.coatIdx = 0;
    syncUI(); rebuildHeroCat();
  };
  breedGrid.appendChild(btn);
});

const coatGrid = document.getElementById('coatGrid');
COATS.forEach((c, i) => {
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'coat-btn';
  btn.innerHTML = `<span class="swatch" style="background:${c.swatch}"></span><span>${c.name}</span>`;
  btn.onclick = () => { state.coatIdx = i; syncUI(); rebuildHeroCat(); };
  coatGrid.appendChild(btn);
});

const wingGrid = document.getElementById('wingGrid');
WING_TINTS.forEach((w, i) => {
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'wing-btn';
  btn.innerHTML = `<span class="swatch" style="background:${w.swatch}"></span><span>${w.name}</span>`;
  btn.onclick = () => { state.wingIdx = i; syncUI(); rebuildHeroCat(); };
  wingGrid.appendChild(btn);
});

function syncUI() {
  document.querySelectorAll('.breed-btn').forEach((e, i) => e.classList.toggle('active', i === state.breedIdx));
  document.querySelectorAll('.coat-btn').forEach((e, i) => e.classList.toggle('active', i === state.coatIdx));
  document.querySelectorAll('.wing-btn').forEach((e, i) => e.classList.toggle('active', i === state.wingIdx));
}

document.querySelectorAll('.time-btn').forEach(btn => {
  btn.onclick = () => applyTimePreset(btn.dataset.time);
});

const camPresets = {
  hero:  { pos: [1.48, 1.26, 3.88], target: [-0.18, 0.36, 0.0] },
  close: { pos: [0.68, 0.84, 1.98], target: [-0.18, 0.44, 0.08] },
  low:   { pos: [-1.05, 0.52, 2.85], target: [-0.10, 0.58, -0.35] }
};
let camGoal = null;
document.querySelectorAll('.pill-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.pill-btn').forEach(x => x.classList.remove('active'));
    btn.classList.add('active');
    const p = camPresets[btn.dataset.cam];
    camGoal = { pos: new THREE.Vector3(...p.pos), target: new THREE.Vector3(...p.target) };
  };
});
controls.addEventListener('start', () => { camGoal = null; });

document.getElementById('btnRain').onclick = () => {
  state.rainOn = !state.rainOn;
  document.getElementById('btnRain').classList.toggle('active', state.rainOn);
  AudioFX.setRain(state.rainOn);
};

document.getElementById('btnSound').onclick = () => {
  AudioFX.muted = !AudioFX.muted;
  AudioFX.unlock();
  AudioFX.setRain(state.rainOn);
  document.getElementById('btnSound').textContent = AudioFX.muted ? '🔇' : '🔊';
};

document.getElementById('btnToggleWings').onclick = () => {
  state.wingsSpread = !state.wingsSpread;
  document.getElementById('btnToggleWings').textContent = state.wingsSpread ? '展翅' : '收翼';
  document.getElementById('btnToggleWings').classList.toggle('active', state.wingsSpread);
};

document.getElementById('btnMeow').onclick = triggerMeow;
document.getElementById('btnFlyMeow').onclick = triggerMeow;
document.getElementById('btnFly').onclick = enterFlightMode;
document.getElementById('btnBackRoof').onclick = exitFlightMode;

// ===== MOBILE JOYSTICK & RIGHT-THUMB FLIGHT CONTROLS =====
const joyBase = document.getElementById('joystickBase');
const joyKnob = document.getElementById('joystickKnob');
let joyPointerId = null;
let joyCenter = { x: 0, y: 0, r: 50 };

function updateJoy(clientX, clientY) {
  const dx = clientX - joyCenter.x;
  const dy = clientY - joyCenter.y;
  const maxR = joyCenter.r * 0.78;
  const dist = Math.hypot(dx, dy);
  const scale = dist > maxR ? maxR / dist : 1;
  const nx = dx * scale;
  const ny = dy * scale;
  joyKnob.style.transform = `translate(calc(-50% + ${nx}px), calc(-50% + ${ny}px))`;
  input.joyX = nx / maxR; // -1 left .. +1 right
  input.joyY = ny / maxR; // -1 forward .. +1 back
}
joyBase.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  joyPointerId = e.pointerId;
  joyBase.setPointerCapture(e.pointerId);
  const rect = joyBase.getBoundingClientRect();
  joyCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, r: rect.width / 2 };
  updateJoy(e.clientX, e.clientY);
});
joyBase.addEventListener('pointermove', e => {
  if (e.pointerId !== joyPointerId) return;
  updateJoy(e.clientX, e.clientY);
});
const releaseJoy = (e) => {
  if (e.pointerId !== joyPointerId) return;
  joyPointerId = null;
  input.joyX = 0; input.joyY = 0;
  joyKnob.style.transform = 'translate(-50%, -50%)';
};
joyBase.addEventListener('pointerup', releaseJoy);
joyBase.addEventListener('pointercancel', releaseJoy);

function bindHold(id, onChange) {
  const el = document.getElementById(id);
  const set = (v) => { el.classList.toggle('pressed', v); onChange(v); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set(true); });
  el.addEventListener('pointerup', () => set(false));
  el.addEventListener('pointercancel', () => set(false));
  el.addEventListener('pointerleave', () => set(false));
}
bindHold('btnClimb', v => { input.climb = v; });
bindHold('btnDive', v => { input.dive = v; });

document.getElementById('btnBoost').addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (flight.boostCooldown <= 0) {
    flight.boostTimer = 1.25;
    flight.boostCooldown = 2.0;
    AudioFX.playBoost();
  }
});

// Touch/mouse drag on canvas during flight to look around Victoria Harbour
let lookPointerId = null;
let lookLastX = 0;
canvas.addEventListener('pointerdown', e => {
  if (state.mode !== 'flight') return;
  lookPointerId = e.pointerId;
  lookLastX = e.clientX;
});
canvas.addEventListener('pointermove', e => {
  if (state.mode !== 'flight' || e.pointerId !== lookPointerId) return;
  const dx = e.clientX - lookLastX;
  lookLastX = e.clientX;
  flight.camYawOffset -= dx * 0.0045;
  flight.camYawOffset = THREE.MathUtils.clamp(flight.camYawOffset, -1.35, 1.35);
});
canvas.addEventListener('pointerup', () => { lookPointerId = null; });
canvas.addEventListener('pointercancel', () => { lookPointerId = null; });

// Desktop keyboard support
window.addEventListener('keydown', e => {
  input.keys.add(e.code);
  if (state.mode === 'flight' && e.code === 'KeyF' && flight.boostCooldown <= 0) {
    flight.boostTimer = 1.25;
    flight.boostCooldown = 2.0;
    AudioFX.playBoost();
  }
});
window.addEventListener('keyup', e => input.keys.delete(e.code));

// ===== STARTUP =====
(async function init() {
  try {
    syncUI();
    await buildRooftopEnvironment();
    setProgress(72, '載入黃昏藍調 HDRI 同維港全景…');
    await applyTimePreset('sunset');
    setProgress(90, '召喚真實雕刻飛貓模型…');
    await rebuildHeroCat();
    setProgress(100, '完成！');
    loadingOverlay.classList.add('fade-out');
    setTimeout(() => loadingOverlay.classList.add('hidden'), 650);
  } catch (err) {
    console.error(err);
    loaderText.textContent = '載入失敗：' + err.message;
  }
})();

window.addEventListener('resize', () => {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setSize(w, h); composer.setSize(w, h); bloomPass.setSize(w, h);
});

const clock = new THREE.Clock();
const tmpVec = new THREE.Vector3();
const telAlt = document.getElementById('telAlt');
const telSpd = document.getElementById('telSpd');

function updateFlight(t, dt) {
  hkMap.update(t, dt);

  // Merge joystick + keyboard
  let turn = input.joyX;
  let throttle = -input.joyY; // +1 forward, -1 reverse/brake
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) turn -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) turn += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) throttle += 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) throttle -= 0.7;
  turn = THREE.MathUtils.clamp(turn, -1, 1);
  throttle = THREE.MathUtils.clamp(throttle, -0.7, 1);

  const climbing = input.climb || input.keys.has('Space') || input.keys.has('KeyQ');
  const diving = input.dive || input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') || input.keys.has('KeyE');

  if (flight.boostTimer > 0) flight.boostTimer -= dt;
  if (flight.boostCooldown > 0) flight.boostCooldown -= dt;
  const boosting = flight.boostTimer > 0;

  // Smooth steering & gentle auto-cruise so exploring HK feels effortless!
  flight.yaw -= turn * 1.55 * dt;
  const targetSpd = boosting ? 42 : (Math.abs(throttle) > 0.08 ? 14 + throttle * 16 : 11.5);
  flight.speed += (targetSpd - flight.speed) * Math.min(1, dt * 4.5);

  const targetVy = climbing ? 16 : (diving ? -14 : 0);
  flight.vy += (targetVy - flight.vy) * Math.min(1, dt * 5.0);

  // Move along cat forward (+Z local when yaw=0)
  flight.pos.x += Math.sin(flight.yaw) * flight.speed * dt;
  flight.pos.z += Math.cos(flight.yaw) * flight.speed * dt;
  flight.pos.y += flight.vy * dt;

  // Soft Victoria Harbour basin boundaries + water cushion
  flight.pos.x = THREE.MathUtils.clamp(flight.pos.x, -138, 138);
  flight.pos.z = THREE.MathUtils.clamp(flight.pos.z, -142, 148);
  flight.pos.y = THREE.MathUtils.clamp(flight.pos.y, 4.8, 118);

  // Smooth aerodynamic banking & pitch
  const targetRoll = -turn * 0.42;
  const targetPitch = THREE.MathUtils.clamp(-flight.vy * 0.024, -0.34, 0.34);
  flight.roll += (targetRoll - flight.roll) * Math.min(1, dt * 6);
  flight.pitch += (targetPitch - flight.pitch) * Math.min(1, dt * 6);

  if (state.activeCatGroup) {
    state.activeCatGroup.position.copy(flight.pos);
    state.activeCatGroup.rotation.set(flight.pitch, flight.yaw, flight.roll);
  }
  flightCatLight.position.set(flight.pos.x, flight.pos.y + 4.5, flight.pos.z - 2);

  // Dynamic wing flapping (fast on climb/boost, graceful glide on cruise!)
  if (state.activeWings) {
    const flapSpeed = boosting ? 14.0 : (climbing ? 10.5 : (diving ? 2.2 : 5.4));
    const flapAmp = diving ? 0.08 : (boosting ? 0.42 : (climbing ? 0.36 : 0.24));
    state.activeWings.scale.set(1.0, 1.0, 1.0);
    state.activeWings.rotation.z = Math.sin(t * flapSpeed) * flapAmp;
    state.activeWings.rotation.x = BREEDS[state.breedIdx].wingTiltX + (diving ? 0.25 : 0.08) + Math.cos(t * flapSpeed) * 0.08;
  }

  // Smooth chase camera + gentle recentering of look offset
  if (lookPointerId === null) {
    flight.camYawOffset *= Math.pow(0.28, dt);
  }
  const camYaw = flight.yaw + flight.camYawOffset;
  const camDist = boosting ? 14.5 : 12.2;
  const camHeight = 4.6 + (diving ? 1.2 : 0);
  tmpVec.set(
    flight.pos.x - Math.sin(camYaw) * camDist,
    Math.max(3.6, flight.pos.y + camHeight),
    flight.pos.z - Math.cos(camYaw) * camDist
  );
  camera.position.lerp(tmpVec, Math.min(1, dt * 6.5));
  camera.lookAt(
    flight.pos.x + Math.sin(flight.yaw) * 14,
    flight.pos.y + 1.4,
    flight.pos.z + Math.cos(flight.yaw) * 14
  );
  const targetFov = boosting ? 62 : 52;
  if (Math.abs(camera.fov - targetFov) > 0.1) {
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();
  }

  // Collectibles: Boost Rings
  hkMap.rings.forEach(r => {
    if (r.cooldown > 0) return;
    if (flight.pos.distanceTo(r.pos) < 6.4) {
      r.cooldown = 3.0;
      flight.boostTimer = 1.35;
      AudioFX.playChime(659.25);
      if (!r.passed) {
        r.passed = true;
        flight.ringCount++;
        r.mesh.material.color.setHex(0x67e8f9);
        r.mesh.material.opacity = 0.45;
        updateFlightStats();
      }
    }
  });

  // Collectibles: Dried Fish Treats
  hkMap.fishes.forEach(f => {
    if (f.collected) return;
    if (flight.pos.distanceTo(f.mesh.position) < 4.8) {
      f.collected = true;
      f.mesh.visible = false;
      flight.fishCount++;
      AudioFX.playChime(880);
      updateFlightStats();
    }
  });

  // Discoverable HK Landmarks
  hkMap.landmarks.forEach(lm => {
    if (lm.found) return;
    if (flight.pos.distanceTo(lm.pos) < lm.r) {
      lm.found = true;
      flight.landmarkCount++;
      AudioFX.playLandmark();
      updateFlightStats();
      showLandmarkToast(lm.name, lm.sub);
    }
  });

  telAlt.textContent = `高 ${Math.round(flight.pos.y)}m`;
  telSpd.textContent = boosting ? '衝刺中' : (diving ? '俯衝' : (climbing ? '爬升' : '巡航'));
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  state.time += dt;
  const t = state.time;

  if (state.mode === 'creator') {
    if (camGoal) {
      camera.position.lerp(camGoal.pos, 0.08);
      controls.target.lerp(camGoal.target, 0.08);
      if (camera.position.distanceTo(camGoal.pos) < 0.03) camGoal = null;
    }
    controls.update();

    if (state.lanternGroup) {
      state.lanternGroup.rotation.z = Math.sin(t * 1.4) * 0.055;
      state.lanternGroup.rotation.x = Math.cos(t * 1.1) * 0.025;
    }
    if (state.activeWings) {
      const targetScaleX = state.wingsSpread ? 1.0 : 0.42;
      const targetScaleY = state.wingsSpread ? 1.0 : 0.68;
      state.activeWings.scale.x += (targetScaleX - state.activeWings.scale.x) * Math.min(1, dt * 6);
      state.activeWings.scale.y += (targetScaleY - state.activeWings.scale.y) * Math.min(1, dt * 6);
      state.activeWings.rotation.z = Math.sin(t * 1.7) * 0.03;
      state.activeWings.rotation.x = BREEDS[state.breedIdx].wingTiltX + Math.sin(t * 1.4) * 0.04;
    }
    steamSprites.forEach(sp => {
      sp.position.y += 0.22 * dt;
      if (sp.position.y > 2.35) sp.position.y = sp.userData.baseY;
      const life = (sp.position.y - sp.userData.baseY) / 2.15;
      sp.material.opacity = Math.sin(life * Math.PI) * 0.22;
      sp.position.x += Math.sin(t * 0.7 + sp.userData.phase) * 0.04 * dt;
    });
    rainLines.position.set(0, 0, 0);
  } else {
    updateFlight(t, dt);
    rainLines.position.set(flight.pos.x, flight.pos.y - 2.2, flight.pos.z + 2);
  }

  rainLines.visible = state.rainOn;
  if (state.rainOn) {
    const a = rainGeo.attributes.position.array;
    for (let i = 0; i < rainCount; i++) {
      let y = a[i * 6 + 1] - 7.8 * dt;
      if (y < -0.2) y = 4.6 + Math.random() * 0.6;
      const x = a[i * 6];
      a[i * 6 + 1] = y;
      a[i * 6 + 3] = x - 0.03;
      a[i * 6 + 4] = y - 0.30;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  composer.render();
}
animate();
