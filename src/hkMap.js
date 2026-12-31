import * as THREE from 'three';

function makeWindowTexture(palette, rows = 28, cols = 10, bg = '#0f1422') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  const cw = c.width / cols;
  const ch = c.height / rows;
  for (let r = 0; r < rows; r++) {
    const floorOn = Math.random() < 0.72;
    for (let col = 0; col < cols; col++) {
      if (!floorOn && Math.random() > 0.25) continue;
      const lit = Math.random() < 0.56;
      if (!lit) {
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
      } else {
        ctx.fillStyle = palette[Math.floor(Math.random() * palette.length)];
      }
      ctx.fillRect(col * cw + 4, r * ch + 4, cw - 8, ch - 8);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeNeonSignMesh(text, color, w = 2.6, h = 7.2) {
  const c = document.createElement('canvas');
  c.width = 112;
  c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0d0c16';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.strokeRect(7, 7, c.width - 14, c.height - 14);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(7, 7, c.width - 14, c.height - 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  const chars = [...text];
  const fs = Math.min(62, Math.floor((c.height - 38) / chars.length));
  ctx.font = `900 ${fs}px "PingFang HK", "Noto Sans TC", sans-serif`;
  chars.forEach((ch, i) => {
    const y = 30 + ((i + 0.5) / chars.length) * (c.height - 60);
    ctx.fillStyle = color;
    ctx.fillText(ch, c.width / 2, y);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(ch, c.width / 2, y);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false })
  );
}

function makeSkyTexture(topHex, midHex, horizHex, sunGlow) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, topHex);
  g.addColorStop(0.36, midHex);
  g.addColorStop(0.51, horizHex);
  g.addColorStop(0.60, sunGlow);
  g.addColorStop(1.0, '#09101d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeWaterRippleTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0c1626';
  ctx.fillRect(0, 0, 512, 512);
  // Crisp horizontal harbour shimmer streaks
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 10 + Math.random() * 44;
    const a = 0.04 + Math.random() * 0.14;
    const colors = [
      `rgba(120,210,255,${a})`,
      `rgba(255,190,120,${a * 0.9})`,
      `rgba(255,110,165,${a * 0.65})`
    ];
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(x, y, w, 1.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(9, 6);
  return t;
}

function makeFishMesh() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xffc65c,
    emissive: 0xff9922,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.4
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 8), bodyMat);
  body.scale.set(1.5, 0.72, 0.42);
  g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.0, 4), bodyMat);
  tail.rotation.z = Math.PI / 2;
  tail.position.x = -1.6;
  tail.scale.set(1.0, 1.0, 0.25);
  g.add(tail);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.55, 1.8, 20),
    new THREE.MeshBasicMaterial({ color: 0xffe49c, side: THREE.DoubleSide, transparent: true, opacity: 0.45, depthWrite: false })
  );
  g.add(ring);
  return g;
}

export function buildHKMap() {
  const group = new THREE.Group();
  group.visible = false;

  // Sky dome (updated dynamically with sunset / night presets)
  const skyTexSunset = makeSkyTexture('#121a36', '#4a3556', '#d87b4c', '#5b3944');
  const skyTexNight = makeSkyTexture('#040814', '#0d1936', '#1e2c4d', '#141e35');
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTexSunset,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(320, 24, 16), skyMat);
  group.add(skyDome);

  // Subtle ambient + hemisphere lighting just for the city scale
  const hemi = new THREE.HemisphereLight(0x88b4ff, 0x2a1d28, 0.65);
  group.add(hemi);

  // Shared procedural window textures
  const winWarm = makeWindowTexture(['#ffd38a', '#ffe8b8', '#ffad66', '#9ad9ff'], 30, 10, '#101624');
  const winCool = makeWindowTexture(['#8ee8ff', '#cceeff', '#ffe4b5', '#7ec0ff'], 34, 12, '#0d1422');
  const winTong = makeWindowTexture(['#ffdd99', '#ffa3b8', '#99ecff', '#fff0cc'], 14, 7, '#1a1721');

  const matWarm = new THREE.MeshStandardMaterial({
    map: winWarm,
    emissiveMap: winWarm,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.85,
    roughness: 0.35,
    metalness: 0.45
  });
  const matCool = new THREE.MeshStandardMaterial({
    map: winCool,
    emissiveMap: winCool,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.82,
    roughness: 0.25,
    metalness: 0.55
  });
  const matTong = new THREE.MeshStandardMaterial({
    map: winTong,
    emissiveMap: winTong,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.65,
    roughness: 0.72,
    metalness: 0.1
  });
  const matGround = new THREE.MeshStandardMaterial({ color: 0x161a24, roughness: 0.78, metalness: 0.12 });
  const matProm = new THREE.MeshStandardMaterial({ color: 0x2a2f3b, roughness: 0.55, metalness: 0.18 });
  const matHill = new THREE.MeshStandardMaterial({ color: 0x101d22, roughness: 0.92, metalness: 0.02 });
  const matGlass = new THREE.MeshStandardMaterial({ color: 0x1b2e47, roughness: 0.18, metalness: 0.78 });
  const matGold = new THREE.MeshBasicMaterial({ color: 0xffd578, toneMapped: false });
  const matCyan = new THREE.MeshBasicMaterial({ color: 0x54ecff, toneMapped: false });
  const matRed = new THREE.MeshBasicMaterial({ color: 0xff4455, toneMapped: false });

  // ===== VICTORIA HARBOUR WATER =====
  const waterTex = makeWaterRippleTexture();
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x101d30,
    map: waterTex,
    emissiveMap: waterTex,
    emissive: new THREE.Color(0x6ba7d8),
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.68
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(480, 260), waterMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = 0;
  group.add(sea);

  // ===== KOWLOON LANDMASS (North: z <= -40) =====
  const kowloonGround = new THREE.Mesh(new THREE.BoxGeometry(360, 2.6, 150), matGround);
  kowloonGround.position.set(0, 1.0, -116);
  group.add(kowloonGround);

  const tstProm = new THREE.Mesh(new THREE.BoxGeometry(220, 2.9, 10), matProm);
  tstProm.position.set(0, 1.15, -42);
  group.add(tstProm);

  // Glowing waterfront promenade edge lights (Kowloon)
  for (let x = -95; x <= 95; x += 12) {
    const lp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 6), matGold);
    lp.position.set(x, 3.3, -38);
    group.add(lp);
  }

  // ===== HK ISLAND LANDMASS (South: z >= +42) =====
  const hkGround = new THREE.Mesh(new THREE.BoxGeometry(360, 2.6, 140), matGround);
  hkGround.position.set(0, 1.0, 114);
  group.add(hkGround);

  const centralProm = new THREE.Mesh(new THREE.BoxGeometry(220, 2.9, 10), matProm);
  centralProm.position.set(0, 1.15, 44);
  group.add(centralProm);

  for (let x = -95; x <= 95; x += 12) {
    const lp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 6), matCyan);
    lp.position.set(x, 3.3, 40);
    group.add(lp);
  }

  // ===== KOWLOON LAUNCHPAD ROOFTOP (Cat's home perch overlooking Victoria Harbour!) =====
  const launchPad = new THREE.Group();
  const lpBody = new THREE.Mesh(new THREE.BoxGeometry(16, 13.5, 14), matTong);
  lpBody.position.set(0, 6.75, -56);
  launchPad.add(lpBody);
  const lpDeck = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.7, 14.8), matProm);
  lpDeck.position.set(0, 13.65, -56);
  launchPad.add(lpDeck);
  const lpLantern = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff5a2c, toneMapped: false }));
  lpLantern.position.set(-5.2, 16.4, -50.2);
  launchPad.add(lpLantern);
  const lpSign1 = makeNeonSignMesh('冰室', '#ff5288', 2.0, 5.4);
  lpSign1.position.set(-8.6, 13.2, -52);
  launchPad.add(lpSign1);
  const lpSign2 = makeNeonSignMesh('旺角', '#3be6ff', 2.0, 5.4);
  lpSign2.position.set(8.6, 13.0, -52);
  launchPad.add(lpSign2);
  group.add(launchPad);

  // ===== LANDMARK 1: Tsim Sha Tsui Clock Tower (尖沙咀鐘樓) =====
  const clockTower = new THREE.Group();
  clockTower.position.set(-28, 2.3, -46);
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x8f3e32, roughness: 0.8 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0xc8c0b4, roughness: 0.75 });
  const ctBase = new THREE.Mesh(new THREE.BoxGeometry(6.8, 5, 6.8), graniteMat);
  ctBase.position.y = 2.5; clockTower.add(ctBase);
  const ctShaft = new THREE.Mesh(new THREE.BoxGeometry(5.0, 20, 5.0), brickMat);
  ctShaft.position.y = 14.5; clockTower.add(ctShaft);
  const ctClock = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.6, 5.5), graniteMat);
  ctClock.position.y = 25.5; clockTower.add(ctClock);
  const dialGeo = new THREE.CircleGeometry(1.6, 16);
  const dialMat = new THREE.MeshBasicMaterial({ color: 0xfff1c4, toneMapped: false });
  [[0, 25.5, 2.8, 0], [0, 25.5, -2.8, Math.PI], [2.8, 25.5, 0, Math.PI / 2], [-2.8, 25.5, 0, -Math.PI / 2]].forEach(([x, y, z, ry]) => {
    const d = new THREE.Mesh(dialGeo, dialMat); d.position.set(x, y, z); d.rotation.y = ry; clockTower.add(d);
  });
  const ctSpire = new THREE.Mesh(new THREE.ConeGeometry(2.6, 7.5, 4), graniteMat);
  ctSpire.position.y = 31.5; ctSpire.rotation.y = Math.PI / 4; clockTower.add(ctSpire);
  group.add(clockTower);

  // ===== LANDMARK 2: ICC (環球貿易廣場, West Kowloon) =====
  const icc = new THREE.Group();
  icc.position.set(-86, 2.3, -68);
  const iccBase = new THREE.Mesh(new THREE.BoxGeometry(20, 86, 18), matCool);
  iccBase.position.y = 43; icc.add(iccBase);
  const iccTop = new THREE.Mesh(new THREE.BoxGeometry(15.5, 16, 14), matGlass);
  iccTop.position.y = 90; icc.add(iccTop);
  const iccCrown = new THREE.Mesh(new THREE.BoxGeometry(16.2, 1.4, 14.6), matCyan);
  iccCrown.position.y = 85.5; icc.add(iccCrown);
  const iccCrown2 = new THREE.Mesh(new THREE.BoxGeometry(15.8, 1.2, 14.2), matGold);
  iccCrown2.position.y = 97.5; icc.add(iccCrown2);
  group.add(icc);

  // ===== LANDMARK 3: IFC (國際金融中心, Central) =====
  const ifc = new THREE.Group();
  ifc.position.set(-44, 2.3, 68);
  const ifcLow = new THREE.Mesh(new THREE.BoxGeometry(18, 42, 16), matCool);
  ifcLow.position.y = 21; ifc.add(ifcLow);
  const ifcMid = new THREE.Mesh(new THREE.BoxGeometry(15, 28, 13.5), matCool);
  ifcMid.position.y = 54; ifc.add(ifcMid);
  const ifcTop = new THREE.Mesh(new THREE.BoxGeometry(12, 18, 11), matGlass);
  ifcTop.position.y = 75; ifc.add(ifcTop);
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 86, 1.1), matGold);
    fin.position.set(i < 2 ? -6.2 : 6.2, 43, i % 2 === 0 ? -5.8 : 5.8);
    ifc.add(fin);
  }
  const ifcHalo = new THREE.Mesh(new THREE.BoxGeometry(12.6, 1.2, 11.6), matGold);
  ifcHalo.position.y = 84; ifc.add(ifcHalo);
  group.add(ifc);

  // ===== LANDMARK 4: Bank of China Tower (中銀大廈) =====
  const boc = new THREE.Group();
  boc.position.set(16, 2.3, 76);
  const bocMat = new THREE.MeshStandardMaterial({ color: 0x20354f, roughness: 0.2, metalness: 0.72 });
  const q1 = new THREE.Mesh(new THREE.BoxGeometry(10, 44, 10), bocMat); q1.position.set(-4.5, 22, -4.5); boc.add(q1);
  const q2 = new THREE.Mesh(new THREE.BoxGeometry(10, 56, 10), bocMat); q2.position.set(4.5, 28, -4.5); boc.add(q2);
  const q3 = new THREE.Mesh(new THREE.BoxGeometry(10, 68, 10), bocMat); q3.position.set(-4.5, 34, 4.5); boc.add(q3);
  const q4 = new THREE.Mesh(new THREE.BoxGeometry(10, 82, 10), bocMat); q4.position.set(4.5, 41, 4.5); boc.add(q4);
  const bocSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.55, 20, 6), matCyan);
  bocSpire.position.set(4.5, 92, 4.5); boc.add(bocSpire);
  // Crisp glowing diagonal X ribs matching iconic I.M. Pei design
  for (let lv = 14; lv <= 68; lv += 18) {
    const d1 = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.55, 0.45), matCyan);
    d1.position.set(0, lv, -9.85); d1.rotation.z = 0.68; boc.add(d1);
    const d2 = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.55, 0.45), matCyan);
    d2.position.set(0, lv, -9.85); d2.rotation.z = -0.68; boc.add(d2);
    const barF = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.36, 0.36), matCyan);
    barF.position.set(0, lv, -9.85); boc.add(barF);
    const barB = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.36, 0.36), matCyan);
    barB.position.set(0, lv, 9.85); boc.add(barB);
    const barL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 20.4), matCyan);
    barL.position.set(-9.85, lv, 0); boc.add(barL);
    const barR = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 20.4), matCyan);
    barR.position.set(9.85, lv, 0); boc.add(barR);
  }
  group.add(boc);

  // ===== LANDMARK 5: HK Observation Wheel (香港摩天輪) =====
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(-14, 15.5, 44);
  const wheelStandMat = new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.4, metalness: 0.5 });
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 16, 8), wheelStandMat);
  legL.position.set(-3.2, -6.5, 2.2); legL.rotation.z = -0.22; wheelGroup.add(legL);
  const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 16, 8), wheelStandMat);
  legR.position.set(3.2, -6.5, 2.2); legR.rotation.z = 0.22; wheelGroup.add(legR);
  const wheelRim = new THREE.Group();
  wheelRim.add(new THREE.Mesh(new THREE.TorusGeometry(11.5, 0.26, 10, 40), new THREE.MeshBasicMaterial({ color: 0xa6f3ff, toneMapped: false })));
  const podGeo = new THREE.SphereGeometry(0.62, 10, 8);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.12, 22.8, 0.12), wheelStandMat);
    spoke.rotation.z = a;
    wheelRim.add(spoke);
    const pod = new THREE.Mesh(podGeo, matGold);
    pod.position.set(Math.cos(a) * 11.5, Math.sin(a) * 11.5, 0);
    wheelRim.add(pod);
  }
  wheelGroup.add(wheelRim);
  group.add(wheelGroup);

  // ===== LANDMARK 6: HKCEC Wan Chai (灣仔會展) =====
  const hkcec = new THREE.Group();
  hkcec.position.set(74, 2.3, 44);
  const cecBase = new THREE.Mesh(new THREE.BoxGeometry(28, 7.5, 16), matCool);
  cecBase.position.y = 3.75; hkcec.add(cecBase);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xcfd6e2, roughness: 0.35, metalness: 0.55 });
  for (let i = 0; i < 3; i++) {
    const wing = new THREE.Mesh(new THREE.CylinderGeometry(7.2 + i * 1.4, 7.2 + i * 1.4, 28 - i * 4, 14, 1, false, 0, Math.PI), roofMat);
    wing.rotation.z = Math.PI / 2;
    wing.scale.set(0.45, 1, 1.1);
    wing.position.set(0, 7.6 + i * 2.2, -1 + i * 1.6);
    hkcec.add(wing);
  }
  const cecGlow = new THREE.Mesh(new THREE.BoxGeometry(26, 0.7, 0.7), matGold);
  cecGlow.position.set(0, 7.6, -8.2); hkcec.add(cecGlow);
  group.add(hkcec);

  // ===== LANDMARK 7: Victoria Peak & Peak Tower (太平山 & 凌霄閣) =====
  for (const [x, z, r, h] of [
    [-16, 138, 62, 58],
    [-76, 142, 52, 46],
    [48, 144, 58, 48],
    [108, 138, 48, 36]
  ]) {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), matHill);
    peak.position.set(x, h / 2, z);
    peak.scale.set(1.25, 1.0, 0.85);
    group.add(peak);
  }
  const peakTower = new THREE.Group();
  peakTower.position.set(-16, 56, 136);
  const ptStem = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 8), matWarm);
  ptStem.position.y = 3; peakTower.add(ptStem);
  const ptBowl = new THREE.Mesh(new THREE.CylinderGeometry(12, 6.2, 4.4, 16), matGold);
  ptBowl.position.y = 7.4; ptBowl.scale.set(1.3, 1, 0.72); peakTower.add(ptBowl);
  group.add(peakTower);

  // ===== LANDMARK 8: Mong Kok Neon Street (旺角霓虹街) =====
  const neonWords = [
    ['冰室', '#ff5288'], ['夜茶', '#ffae3b'], ['當押', '#ff4455'],
    ['麻雀', '#3be6ff'], ['小食', '#a7ff63'], ['海鮮', '#ff6de8'],
    ['藥房', '#ffe45e'], ['旺角', '#3be6ff']
  ];
  for (let i = 0; i < neonWords.length; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -66 - Math.floor(i / 2) * 14;
    const x = 18 + side * 7.5;
    const sign = makeNeonSignMesh(neonWords[i][0], neonWords[i][1], 2.8, 7.6);
    sign.position.set(x, 12 + (i % 3) * 4.2, z);
    sign.rotation.y = side * -0.25;
    group.add(sign);
  }

  // ===== PROCEDURAL SKYLINE FILLER (Kowloon & HK Island) =====
  const rand = (a, b) => a + Math.random() * (b - a);
  const placeTower = (x, z, w, d, h, mat, accent = null) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, 2.3 + h / 2, z);
    group.add(m);
    if (accent && Math.random() < 0.45) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.9, d * 0.92), accent);
      top.position.set(x, 2.3 + h + 0.45, z);
      group.add(top);
    }
  };
  // Kowloon clusters (skip launchpad & neon avenue)
  for (let i = 0; i < 48; i++) {
    const x = rand(-130, 130);
    const z = rand(-132, -52);
    if (Math.abs(x) < 18 && z > -70) continue; // keep launchpad clear
    if (Math.abs(x - 18) < 11 && z > -120 && z < -58) continue; // keep neon alley clear
    if (Math.hypot(x + 86, z + 68) < 22) continue; // keep ICC clear
    const h = rand(14, 48);
    placeTower(x, z, rand(8, 16), rand(8, 15), h, i % 2 === 0 ? matTong : matWarm, i % 3 === 0 ? matRed : matCyan);
  }
  // HK Island towers (skip IFC, BOC, Wheel, HKCEC)
  for (let i = 0; i < 52; i++) {
    const x = rand(-130, 130);
    const z = rand(56, 114);
    if (Math.hypot(x + 44, z - 68) < 20) continue;
    if (Math.hypot(x - 16, z - 76) < 22) continue;
    if (Math.hypot(x - 74, z - 44) < 26) continue;
    const h = rand(22, 66);
    placeTower(x, z, rand(9, 17), rand(9, 15), h, i % 2 === 0 ? matCool : matWarm, i % 3 === 0 ? matGold : matCyan);
  }

  // ===== HARBOUR BOATS (Star Ferry & Red-Sail Aqua Luna!) =====
  const boats = [];
  const makeBoat = (isJunk) => {
    const b = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(isJunk ? 9.5 : 8.5, 1.5, isJunk ? 3.2 : 2.8),
      new THREE.MeshStandardMaterial({ color: isJunk ? 0x3b2416 : 0xf2f0e6, roughness: 0.6 })
    );
    hull.position.y = 0.75; b.add(hull);
    if (isJunk) {
      const sailMat = new THREE.MeshStandardMaterial({ color: 0xcc2b28, emissive: 0x661210, emissiveIntensity: 0.5, side: THREE.DoubleSide });
      for (const ox of [-2.4, 1.4]) {
        const sail = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5.8), sailMat);
        sail.position.set(ox, 4.4, 0); sail.rotation.y = Math.PI / 2; b.add(sail);
      }
    } else {
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.8, 2.3), new THREE.MeshStandardMaterial({ color: 0x2a6646, roughness: 0.5 }));
      cabin.position.y = 2.1; b.add(cabin);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.7, 2.45), matGold);
      glow.position.y = 2.1; b.add(glow);
    }
    group.add(b);
    return b;
  };
  boats.push({ mesh: makeBoat(false), z: -8, dir: 1, speed: 5.5, x: -35 });
  boats.push({ mesh: makeBoat(false), z: 14, dir: -1, speed: 4.8, x: 42 });
  boats.push({ mesh: makeBoat(true), z: 2, dir: 1, speed: 3.4, x: 8 });
  boats.push({ mesh: makeBoat(true), z: -20, dir: -1, speed: 3.0, x: -64 });

  // ===== 8 DISCOVERABLE LANDMARKS =====
  const landmarks = [
    { id: 'launchpad', name: '九龍天台起點', sub: 'Kowloon Rooftop Perch', pos: new THREE.Vector3(0, 18, -56), r: 18, found: false },
    { id: 'clock', name: '尖沙咀鐘樓', sub: 'Tsim Sha Tsui Clock Tower', pos: new THREE.Vector3(-28, 20, -46), r: 22, found: false },
    { id: 'icc', name: '環球貿易廣場 ICC', sub: 'West Kowloon Skyline', pos: new THREE.Vector3(-86, 52, -68), r: 30, found: false },
    { id: 'mongkok', name: '旺角霓虹街', sub: 'Mong Kok Neon Alley', pos: new THREE.Vector3(18, 22, -88), r: 26, found: false },
    { id: 'wheel', name: '香港摩天輪', sub: 'HK Observation Wheel', pos: new THREE.Vector3(-14, 18, 44), r: 24, found: false },
    { id: 'ifc', name: '國際金融中心 IFC', sub: 'Central Harbourfront', pos: new THREE.Vector3(-44, 52, 68), r: 28, found: false },
    { id: 'boc', name: '中銀大廈', sub: 'Bank of China Tower', pos: new THREE.Vector3(16, 52, 76), r: 28, found: false },
    { id: 'peak', name: '太平山凌霄閣', sub: 'Victoria Peak', pos: new THREE.Vector3(-16, 62, 136), r: 36, found: false }
  ];

  // ===== 10 GOLDEN BOOST RINGS =====
  const ringDefs = [
    [0, 18, -26, 0],
    [-16, 22, -28, 0.4],
    [-28, 24, -4, 0.2],
    [-14, 24, 28, 0],
    [-34, 48, 52, 0.3],
    [14, 46, 52, -0.3],
    [56, 22, 34, 0.8],
    [20, 24, -76, 0],
    [-64, 54, -52, -0.6],
    [-16, 64, 114, 0]
  ];
  const rings = ringDefs.map(([x, y, z, ry]) => {
    const rMat = new THREE.MeshBasicMaterial({ color: 0xffd56c, transparent: true, opacity: 0.92, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.34, 10, 32), rMat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(5.3, 0.14, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.55, toneMapped: false })
    );
    mesh.add(halo);
    group.add(mesh);
    return { mesh, pos: new THREE.Vector3(x, y, z), passed: false, cooldown: 0 };
  });

  // ===== 12 FLOATING DRIED FISH TREATS (小魚乾) =====
  const fishCoords = [
    [0, 17, -42], [-22, 19, -36], [12, 16, -24], [32, 16, -8],
    [-40, 18, 4], [-14, 26, 44], [28, 24, 54], [74, 24, 44],
    [18, 20, -68], [18, 24, -96], [-80, 74, -64], [-16, 70, 134]
  ];
  const fishes = fishCoords.map(([x, y, z], i) => {
    const mesh = makeFishMesh();
    mesh.position.set(x, y, z);
    group.add(mesh);
    return { mesh, baseY: y, phase: i * 0.7, collected: false };
  });

  function applyTheme(preset, key) {
    skyMat.map = key === 'night' ? skyTexNight : skyTexSunset;
    skyMat.needsUpdate = true;
    waterMat.color.setHex(preset.waterColor);
    waterMat.emissiveIntensity = key === 'night' ? 0.72 : 0.45;
    hemi.intensity = preset.ambientInt;
  }

  function update(t, dt) {
    waterTex.offset.x += 0.012 * dt;
    waterTex.offset.y += 0.004 * dt;
    wheelRim.rotation.z += 0.22 * dt;
    boats.forEach(b => {
      b.x += b.dir * b.speed * dt;
      if (b.x > 110) b.x = -110;
      if (b.x < -110) b.x = 110;
      b.mesh.position.set(b.x, Math.sin(t * 1.4 + b.z) * 0.14, b.z);
      b.mesh.rotation.y = b.dir > 0 ? 0 : Math.PI;
    });
    rings.forEach((r, i) => {
      r.mesh.rotation.z = t * 0.5 + i;
      if (r.cooldown > 0) r.cooldown -= dt;
      const pulse = r.passed ? 0.96 : 1 + Math.sin(t * 2.8 + i) * 0.05;
      r.mesh.scale.setScalar(pulse);
    });
    fishes.forEach(f => {
      if (f.collected) return;
      f.mesh.position.y = f.baseY + Math.sin(t * 2.4 + f.phase) * 0.85;
      f.mesh.rotation.y = t * 1.8 + f.phase;
    });
  }

  function resetCollectibles() {
    landmarks.forEach(l => { l.found = false; });
    rings.forEach(r => {
      r.passed = false;
      r.cooldown = 0;
      r.mesh.material.color.setHex(0xffd56c);
      r.mesh.material.opacity = 0.92;
    });
    fishes.forEach(f => {
      f.collected = false;
      f.mesh.visible = true;
    });
  }

  return { group, landmarks, rings, fishes, applyTheme, update, resetCollectibles, launchPos: new THREE.Vector3(0, 17, -46) };
}
