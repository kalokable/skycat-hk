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
import { applyCoatShader } from './coatShader.js';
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
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(TIME_PRESETS.sunset.fogColor, 0.022);

const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 140);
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

// Subtle calibrated Bloom so only lantern/neon signs glow — zero white blowout on cat!
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.22,
  0.42,
  1.08
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ===== LIGHTING =====
const keyLight = new THREE.DirectionalLight(0xffb370, 1.9);
keyLight.position.set(-4.5, 4.2, 3.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 16;
const sd = 4.2;
keyLight.shadow.camera.left = -sd; keyLight.shadow.camera.right = sd;
keyLight.shadow.camera.top = sd; keyLight.shadow.camera.bottom = -sd;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

// Cool cyan-blue neon rim light from behind-right to outline fur & feathers!
const rimLight = new THREE.DirectionalLight(0x5cc8ff, 1.15);
rimLight.position.set(3.8, 2.4, -3.5);
scene.add(rimLight);

// Subtle magenta/cyan rooftop neon bounce lights
const neonBounceL = new THREE.PointLight(0xff5288, 2.0, 6.2, 1.7);
neonBounceL.position.set(-2.35, 1.05, -0.9);
scene.add(neonBounceL);

const neonBounceR = new THREE.PointLight(0x3be0ff, 2.6, 7.2, 1.7);
neonBounceR.position.set(2.55, 1.25, -1.4);
scene.add(neonBounceR);

const lanternLight = new THREE.PointLight(0xff6b2e, 5.5, 6.5, 1.8);
lanternLight.position.set(-1.35, 1.32, -0.45);
scene.add(lanternLight);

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
      // Preserve PBR richness from sculpted GLBs while avoiding plastic glare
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
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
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

// ===== BUILD KOWLOON ROOFTOP SCENE =====
const state = {
  breedIdx: 0,
  coatIdx: 0,
  wingIdx: 0,
  timeKey: 'sunset',
  wingsSpread: true,
  rainOn: true,
  camPreset: 'hero',
  activeCatGroup: null,
  activeWings: null,
  lanternGroup: null,
  time: 0
};

let bgMesh = null;
const envCache = {};
const bgTexCache = {};

async function applyTimePreset(key) {
  state.timeKey = key;
  const p = TIME_PRESETS[key];
  renderer.toneMappingExposure = p.exposure;
  scene.fog.color.setHex(p.fogColor);
  keyLight.color.setHex(p.sunColor);
  keyLight.intensity = p.sunInt;
  rimLight.color.setHex(p.rimColor);
  rimLight.intensity = p.rimInt;
  lanternLight.intensity = p.lanternInt;
  bloomPass.strength = p.bloom;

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
    map: diff,
    normalMap: nor,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: rough,
    roughness: 0.86,
    metalness: 0.06,
    color: 0x9b9694
  });

  // Main rooftop slab + thick weathered front parapet ledge where the cat sits!
  const deck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.5, 6.2), concreteMat);
  deck.position.set(0, -0.25, 0.8);
  deck.receiveShadow = true;
  scene.add(deck);

  // Raised concrete edge parapet (gives authentic Stray ledge framing!)
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.22, 0.62), concreteMat);
  ledge.position.set(0, -0.10, -0.26);
  ledge.receiveShadow = true;
  ledge.castShadow = true;
  scene.add(ledge);

  // Wet mirror rainwater puddles right on the ledge and deck!
  const puddleAlpha = makePuddleAlpha();
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: 0x161a24,
    roughness: 0.04,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.4,
    alphaMap: puddleAlpha,
    transparent: true,
    opacity: 0.82,
    depthWrite: false
  });
  for (const [px, pz, sx, sz, ry] of [
    [-0.95, 0.65, 1.85, 1.25, 0.2],
    [1.15, 0.52, 2.1, 1.35, -0.25],
    [0.05, 1.45, 2.4, 1.1, 0.1]
  ]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = ry;
    p.position.set(px, 0.008, pz);
    scene.add(p);
  }

  // Left weathered stairwell concrete side wall (frames scene + holds hanging lantern & neon sign!)
  const wallMat = concreteMat.clone();
  wallMat.color.setHex(0x7c787a);
  const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.4, 3.2), wallMat);
  sideWall.position.set(-2.55, 1.45, 0.2);
  sideWall.receiveShadow = true;
  sideWall.castShadow = true;
  scene.add(sideWall);

  // Rusted metal roof overhang edge
  const rustMat = new THREE.MeshStandardMaterial({ color: 0x4b3b34, roughness: 0.72, metalness: 0.58 });
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 2.9), rustMat);
  awning.position.set(-1.95, 2.42, 0.1);
  awning.rotation.z = -0.14;
  scene.add(awning);

  // Curved iron lantern bracket
  const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.05, 10), rustMat);
  bracket.rotation.z = Math.PI / 2;
  bracket.position.set(-1.85, 2.18, -0.45);
  scene.add(bracket);

  // Overhead sagging catenary power cables silhouetted against Victoria Harbour!
  const cableMat = new THREE.MeshBasicMaterial({ color: 0x111318 });
  [
    [[-3.2, 2.65, -0.2], [-0.4, 2.18, -0.55], [3.6, 2.52, -0.4]],
    [[-3.0, 2.50, -0.5], [0.2, 2.02, -0.9], [3.8, 2.38, -0.65]],
    [[-2.8, 2.34, 0.3], [0.6, 1.92, -0.35], [3.4, 2.26, -0.25]]
  ].forEach(pts => {
    const curve = new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a)));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.013, 6, false), cableMat));
  });

  // Glowing Cantonese Neon Signs framing the Kowloon depth!
  const signL = makeNeonSign('冰室', '#ff5288', true);
  signL.position.set(-2.12, 1.18, -0.58);
  signL.rotation.y = 0.58;
  signL.scale.setScalar(0.70);
  scene.add(signL);

  const signR = makeNeonSign('旺角', '#3be6ff', true);
  signR.position.set(1.26, 1.02, -1.78);
  signR.rotation.y = -0.28;
  signR.scale.setScalar(0.68);
  scene.add(signR);

  // Photorealistic Curved Panoramic Victoria Harbour Backdrop!
  const bgGeo = new THREE.PlaneGeometry(46, 25.8, 20, 1);
  const pos = bgGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, (x * x) * 0.014); // gentle wraparound parallax curve
  }
  bgGeo.computeVertexNormals();
  bgMesh = new THREE.Mesh(
    bgGeo,
    new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false })
  );
  bgMesh.position.set(0.2, 4.1, -18.5);
  scene.add(bgMesh);

  // Load REAL CC0 3D Rooftop Props!
  setProgress(48, '載入寫實天台 3D 物件（水塔／燈籠／棚架／盆栽）…');
  const [tankRaw, lanternRaw, scaffRaw, dishRaw, plantRaw] = await Promise.all([
    loadGLB('./assets/models/rooftop-water-tank.glb'),
    loadGLB('./assets/models/red-paper-lantern.glb'),
    loadGLB('./assets/models/steel-scaffolding-section.glb'),
    loadGLB('./assets/models/satellite-dish-antenna.glb'),
    loadGLB('./assets/models/potted-chinese-evergreen.glb')
  ]);

  const tank = groundAndNormalize(tankRaw, 1.65);
  tank.position.set(-2.45, 0, -1.75);
  tank.rotation.y = 0.45;
  scene.add(tank);

  const scaff = groundAndNormalize(scaffRaw, 2.35);
  scaff.position.set(2.55, -0.1, -1.55);
  scaff.rotation.y = -0.38;
  scene.add(scaff);

  const dish = groundAndNormalize(dishRaw, 1.05);
  dish.position.set(1.58, 0, -1.15);
  dish.rotation.y = -0.68;
  scene.add(dish);

  const plant1 = groundAndNormalize(plantRaw, 0.86);
  plant1.position.set(-1.42, 0, -0.05);
  scene.add(plant1);

  const plant2 = groundAndNormalize(plantRaw, 0.68);
  plant2.position.set(1.62, 0, 0.28);
  plant2.rotation.y = 1.6;
  scene.add(plant2);

  // Hanging glowing Red Silk Lantern (fully visible in frame!)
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
  glow.scale.set(1.8, 1.8, 1);
  glow.position.y = -0.38;
  lg.add(glow);
  scene.add(lg);
  state.lanternGroup = lg;
}

// ===== RAIN & STEAM ATMOSPHERE =====
const rainCount = 460;
const rainGeo = new THREE.BufferGeometry();
const rainPos = new Float32Array(rainCount * 6);
for (let i = 0; i < rainCount; i++) {
  const rx = (Math.random() - 0.5) * 9.5;
  const ry = Math.random() * 4.8;
  const rz = (Math.random() - 0.5) * 6.5 - 0.5;
  rainPos[i*6] = rx; rainPos[i*6+1] = ry; rainPos[i*6+2] = rz;
  rainPos[i*6+3] = rx - 0.03; rainPos[i*6+4] = ry - 0.28; rainPos[i*6+5] = rz;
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
  scene.add(sp);
  steamSprites.push(sp);
}

// ===== LOAD & MOUNT REAL SCULPTED CC0 CAT + FEATHERED WINGS =====
let heroReqId = 0;
let activeBreedId = null;
let activeCatMaterials = [];
let activeWingMaterials = [];

function updateCoatUniforms() {
  const coat = COATS[state.coatIdx];
  activeCatMaterials.forEach(mat => {
    if (mat.userData && mat.userData.coatUniforms) {
      mat.userData.coatUniforms.uCoatMode.value = coat.coatMode;
    }
  });
}

function updateWingColors() {
  const wing = WING_TINTS[state.wingIdx];
  activeWingMaterials.forEach(mat => {
    mat.color.set(wing.color);
    mat.emissive = new THREE.Color(wing.emissive);
    mat.emissiveIntensity = wing.emInt;
  });
}

async function rebuildHeroCat() {
  const reqId = ++heroReqId;
  const breed = BREEDS[state.breedIdx];
  const coat = COATS[state.coatIdx];
  const wing = WING_TINTS[state.wingIdx];
  document.getElementById('breedDesc').textContent = breed.desc;
  document.getElementById('coatDesc').textContent = coat.desc;

  // Fast path: same breed already mounted — instant 0ms uniform update!
  if (state.activeCatGroup && activeBreedId === breed.id) {
    updateCoatUniforms();
    updateWingColors();
    return;
  }

  const [catRaw, wingsRaw] = await Promise.all([
    loadGLB(breed.file),
    loadGLB('./assets/models/white-angel-wings.glb')
  ]);
  // Abort if user switched again while GLBs were still downloading!
  if (reqId !== heroReqId) return;

  if (state.activeCatGroup) scene.remove(state.activeCatGroup);

  const hero = new THREE.Group();
  hero.position.set(-0.22, 0.0, 0.12);
  hero.rotation.y = breed.rotY + 0.22;

  const catObj = groundAndNormalize(catRaw, breed.targetH, breed.scaleVec);
  const nextCatMats = [];
  catObj.traverse(n => {
    if (n.isMesh && n.material && n.material.isMeshStandardMaterial) {
      n.geometry.computeBoundingBox();
      const bb = n.geometry.boundingBox;
      const boxMin = bb.min.clone();
      const boxSize = new THREE.Vector3();
      bb.getSize(boxSize);

      n.material.roughness = breed.hairless ? 0.54 : 0.78;
      n.material.metalness = 0.0;
      n.material.envMapIntensity = breed.hairless ? 1.15 : 0.72;
      applyCoatShader(n.material, {
        boxMin,
        boxSize,
        headDir: breed.headDir || [0, 1],
        coatMode: coat.coatMode,
        avgLum: breed.avgLum ?? 0.35,
        eyeMode: breed.eyeMode ?? 0,
        defaultTint: breed.defaultTint || '#ffffff',
        hairless: Boolean(breed.hairless)
      });
      nextCatMats.push(n.material);
    }
  });
  hero.add(catObj);

  // Mount real sculpted 3D feathered angel wings cleanly at the cat's shoulders!
  const wingsPivot = new THREE.Group();
  wingsPivot.position.set(...breed.wingPos);
  wingsPivot.rotation.x = breed.wingTiltX;
  const wingsObj = groundAndNormalize(wingsRaw, breed.wingScale * 1.38);
  const nextWingMats = [];
  wingsObj.traverse(n => {
    if (n.isMesh && n.material && n.material.isMeshStandardMaterial) {
      n.material.color.set(wing.color);
      n.material.emissive = new THREE.Color(wing.emissive);
      n.material.emissiveIntensity = wing.emInt;
      n.material.roughness = 0.62;
      nextWingMats.push(n.material);
    }
  });
  // Seat wing base right on shoulder blades (no hovering behind ears!)
  wingsObj.position.y = -breed.wingScale * 0.24;
  wingsPivot.add(wingsObj);
  hero.add(wingsPivot);

  scene.add(hero);
  state.activeCatGroup = hero;
  state.activeWings = wingsPivot;
  activeBreedId = breed.id;
  activeCatMaterials = nextCatMats;
  activeWingMaterials = nextWingMats;
}

// ===== UI WIRING =====
const breedGrid = document.getElementById('breedGrid');
BREEDS.forEach((b, i) => {
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'breed-btn'; btn.textContent = b.name;
  btn.onclick = () => {
    state.breedIdx = i;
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
document.getElementById('btnToggleWings').classList.add('active');

document.getElementById('btnMeow').onclick = () => {
  AudioFX.unlock();
  AudioFX.playMeow();
  const pop = document.getElementById('meowPopup');
  pop.classList.remove('hidden', 'meow-anim');
  void pop.offsetWidth;
  pop.classList.add('meow-anim');
};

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
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  state.time += dt;
  const t = state.time;

  if (camGoal) {
    camera.position.lerp(camGoal.pos, 0.08);
    controls.target.lerp(camGoal.target, 0.08);
    if (camera.position.distanceTo(camGoal.pos) < 0.03) camGoal = null;
  }
  controls.update();

  // Gentle lantern sway & warm flicker
  if (state.lanternGroup) {
    state.lanternGroup.rotation.z = Math.sin(t * 1.4) * 0.055;
    state.lanternGroup.rotation.x = Math.cos(t * 1.1) * 0.025;
  }

  // Subtle living wing breathing & spread/fold transition
  if (state.activeWings) {
    const targetScaleX = state.wingsSpread ? 1.0 : 0.42;
    const targetScaleY = state.wingsSpread ? 1.0 : 0.68;
    const curX = state.activeWings.scale.x;
    state.activeWings.scale.x = curX + (targetScaleX - curX) * Math.min(1, dt * 6);
    state.activeWings.scale.y += (targetScaleY - state.activeWings.scale.y) * Math.min(1, dt * 6);
    state.activeWings.rotation.z = Math.sin(t * 1.7) * 0.03;
    state.activeWings.rotation.x = BREEDS[state.breedIdx].wingTiltX + Math.sin(t * 1.4) * 0.04;
  }

  // Soft rising rooftop steam
  steamSprites.forEach(sp => {
    sp.position.y += 0.22 * dt;
    if (sp.position.y > 2.35) sp.position.y = sp.userData.baseY;
    const life = (sp.position.y - sp.userData.baseY) / 2.15;
    sp.material.opacity = Math.sin(life * Math.PI) * 0.22;
    sp.position.x += Math.sin(t * 0.7 + sp.userData.phase) * 0.04 * dt;
  });

  // Fine falling rain streaks
  rainLines.visible = state.rainOn;
  if (state.rainOn) {
    const a = rainGeo.attributes.position.array;
    for (let i = 0; i < rainCount; i++) {
      let y = a[i*6+1] - 7.8 * dt;
      if (y < -0.2) y = 4.6 + Math.random() * 0.6;
      const x = a[i*6];
      const z = a[i*6+2];
      a[i*6+1] = y;
      a[i*6+3] = x - 0.03;
      a[i*6+4] = y - 0.30;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  composer.render();
}
animate();
