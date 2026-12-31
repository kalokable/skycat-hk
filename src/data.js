// Exact 8 user-requested breeds (摺耳貓 removed).
// Each breed keeps its own authentic 3D sculpted silhouette, ears, fur length, and eye color.
export const BREEDS = [
  {
    id: 'hk_shorthair', name: '港短', desc: '橘色虎斑港短 · 坐姿亮綠眼',
    file: './assets/models/tabby-house-cat.glb',
    targetH: 0.96, scaleVec: [1, 1, 1], rotY: 0.0,
    headDir: [-0.07, 1.00], avgLum: 0.383, eyeMode: 0,
    wingPos: [0, 0.36, -0.18], wingScale: 0.56, wingTiltX: 0.22,
    defaultTint: '#ffffff', hairless: false
  },
  {
    id: 'british', name: '英短', desc: '圓面厚毛藍灰英短 · 銅金眼',
    file: './assets/models/british-shorthair-cat.glb',
    targetH: 0.94, scaleVec: [1, 1, 1], rotY: 0.0,
    headDir: [0.01, 1.00], avgLum: 0.453, eyeMode: 2,
    wingPos: [0, 0.38, -0.20], wingScale: 0.58, wingTiltX: 0.24,
    defaultTint: '#8e9eb3', hairless: false
  },
  {
    id: 'munchkin', name: '曼基貓', desc: '短腿圓身棕白虎斑（幼貓比例）',
    file: './assets/models/realistic-kitten.glb',
    targetH: 0.78, scaleVec: [1.10, 0.74, 1.12], rotY: 0.0,
    headDir: [-0.01, 1.00], avgLum: 0.359, eyeMode: 0,
    wingPos: [0, 0.26, -0.18], wingScale: 0.48, wingTiltX: 0.22,
    defaultTint: '#ffffff', hairless: false
  },
  {
    id: 'persian', name: '波斯貓', desc: '雪白蓬鬆長毛波斯貓 · 臥姿',
    file: './assets/models/fluffy-persian-cat.glb',
    targetH: 0.74, scaleVec: [1, 1, 1], rotY: -0.78,
    headDir: [0.82, 0.57], avgLum: 0.708, eyeMode: 3,
    wingPos: [0, 0.28, -0.18], wingScale: 0.60, wingTiltX: 0.28,
    defaultTint: '#ffffff', hairless: false
  },
  {
    id: 'siamese', name: '暹羅貓', desc: '象牙重點色暹羅貓 · 藍寶石眼',
    file: './assets/models/siamese-cat.glb',
    targetH: 1.02, scaleVec: [1, 1, 1], rotY: 0.16,
    headDir: [-0.17, 0.98], avgLum: 0.347, eyeMode: 1,
    wingPos: [0, 0.40, -0.18], wingScale: 0.58, wingTiltX: 0.22,
    defaultTint: '#ffffff', hairless: false
  },
  {
    id: 'mainecoon', name: '緬因貓', desc: '耳毛威武灰棕虎斑緬因貓 · 琥珀眼',
    file: './assets/models/maine-coon-cat.glb',
    targetH: 1.10, scaleVec: [1, 1, 1], rotY: -0.18,
    headDir: [0.35, 0.94], avgLum: 0.077, eyeMode: 2,
    wingPos: [0, 0.44, -0.22], wingScale: 0.70, wingTiltX: 0.20,
    defaultTint: '#ffffff', hairless: false
  },
  {
    id: 'hairless', name: '無毛貓', desc: '灰藍絲滑無毛貓（同源無毛體型）',
    file: './assets/models/sphynx-cat.glb',
    targetH: 0.92, scaleVec: [1.05, 0.95, 1.02], rotY: 0.0,
    headDir: [0.00, 1.00], avgLum: 0.407, eyeMode: 0,
    wingPos: [0, 0.36, -0.20], wingScale: 0.54, wingTiltX: 0.22,
    defaultTint: '#b4bac4', hairless: true
  },
  {
    id: 'sphynx', name: '史芬克斯貓', desc: '粉白大耳褶皺史芬克斯貓',
    file: './assets/models/sphynx-cat.glb',
    targetH: 1.02, scaleVec: [0.96, 1.04, 1.02], rotY: 0.0,
    headDir: [0.00, 1.00], avgLum: 0.407, eyeMode: 0,
    wingPos: [0, 0.42, -0.20], wingScale: 0.60, wingTiltX: 0.20,
    defaultTint: '#f5ded8', hairless: true
  }
];

// Coats NEVER swap/overwrite the selected breed!
// coatMode maps directly to src/coatShader.js anatomical PBR fur patterns.
export const COATS = [
  { id: 'original', name: '原色', coatMode: 0, desc: '保留當前品種原本寫實毛色', swatch: 'linear-gradient(135deg,#e59344,#8f4012)' },
  { id: 'orange_tabby', name: '橘貓', coatMode: 1, desc: '暖橘底配深橘虎斑紋、白胸口', swatch: 'linear-gradient(135deg,#e08234 45%,#943d14 85%)' },
  { id: 'brown_tabby', name: '棕色虎斑', coatMode: 2, desc: '栗棕底配深啡虎斑條紋（非豹紋）', swatch: 'linear-gradient(135deg,#8f6645 42%,#2c190f 42%,#2c190f 66%,#8f6645 66%)' },
  { id: 'silver_tabby', name: '銀虎斑', coatMode: 3, desc: '冷冽銀白底配炭黑虎斑條紋', swatch: 'linear-gradient(135deg,#cbd2da 40%,#232730 40%,#232730 66%,#cbd2da 66%)' },
  { id: 'silver_shaded', name: '銀影', coatMode: 4, desc: '純白身軀配背／尾漸層銀灰毛尖', swatch: 'linear-gradient(180deg,#525b68 0%,#b8c1cc 45%,#f4f6f9 100%)' },
  { id: 'golden_shaded', name: '金影', coatMode: 5, desc: '奶白胸腹配背／尾漸層金杏毛尖', swatch: 'linear-gradient(180deg,#945c24 0%,#d99d4c 46%,#fdf2d8 100%)' },
  { id: 'calico', name: '三花', coatMode: 6, desc: '純白底配鮮橘與炭黑不規則色塊', swatch: 'linear-gradient(135deg,#f0ebe3 34%,#dc6e22 34%,#dc6e22 67%,#1b1a20 67%)' },
  { id: 'point', name: '重點色', coatMode: 7, desc: '米白身配深啡面具、耳、腳掌同尾', swatch: 'linear-gradient(135deg,#ebe0ce 50%,#332118 50%)' },
  { id: 'tuxedo', name: '乳牛', coatMode: 8, desc: '亮黑背部頭頂配雪白領巾同白襪', swatch: 'linear-gradient(135deg,#1a1c24 52%,#f2f0eb 52%)' },
  { id: 'blue', name: '藍灰', coatMode: 9, desc: '深邃霧藍灰絲絨純色', swatch: 'linear-gradient(135deg,#6f7f91,#445160)' },
  { id: 'cocoa', name: '朱古力', coatMode: 10, desc: '濃郁深啡朱古力絲絨純色', swatch: 'linear-gradient(135deg,#6e442c,#352014)' }
];

export const WING_TINTS = [
  { id: 'white', name: '純白羽', color: '#f2eee8', emissive: '#e8d8c0', emInt: 0.08, swatch: 'linear-gradient(135deg,#f8f6f2,#c9c3bb)' },
  { id: 'gold', name: '夕陽金', color: '#f0c87e', emissive: '#ffaa44', emInt: 0.16, swatch: 'linear-gradient(135deg,#f6dda8,#b86c2f)' },
  { id: 'cyan', name: '霓虹冰藍', color: '#a8e8f2', emissive: '#38d2ff', emInt: 0.22, swatch: 'linear-gradient(135deg,#d6f4fa,#3b789b)' },
  { id: 'dusk', name: '暮夜灰', color: '#646b7a', emissive: '#8878b8', emInt: 0.10, swatch: 'linear-gradient(135deg,#81899c,#2c313f)' }
];

export const TIME_PRESETS = {
  sunset: {
    hdr: './assets/hdri/twilight_1k.hdr',
    bgTex: './assets/tex/hk_sunset.jpg',
    exposure: 1.0,
    envInt: 0.78,
    sunColor: 0xffb370,
    sunInt: 2.0,
    rimColor: 0x5cc8ff,
    rimInt: 1.25,
    lanternInt: 7.5,
    bloom: 0.24,
    fogColor: 0x262134
  },
  night: {
    hdr: './assets/hdri/night_1k.hdr',
    bgTex: './assets/tex/hk_night.jpg',
    exposure: 0.96,
    envInt: 0.62,
    sunColor: 0x8fb0e8,
    sunInt: 0.9,
    rimColor: 0x38e8ff,
    rimInt: 1.85,
    lanternInt: 11,
    bloom: 0.34,
    fogColor: 0x0e1422
  }
};
