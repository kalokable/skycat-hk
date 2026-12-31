export const BREEDS = [
  {
    id: 'hk_shorthair', name: '港短', desc: '橘色虎斑港短',
    file: './assets/models/tabby-house-cat.glb',
    targetH: 0.96, scaleVec: [1, 1, 1], rotY: 0.0,
    wingPos: [0, 0.36, -0.18], wingScale: 0.56, wingTiltX: 0.22,
    hairless: false
  },
  {
    id: 'british', name: '英短', desc: '圓面厚毛英國短毛貓',
    file: './assets/models/british-shorthair-cat.glb',
    targetH: 0.94, scaleVec: [1, 1, 1], rotY: 0.0,
    wingPos: [0, 0.38, -0.20], wingScale: 0.58, wingTiltX: 0.24,
    hairless: false
  },
  {
    id: 'munchkin', name: '曼基貓', desc: '超短腿圓身小可愛',
    file: './assets/models/realistic-kitten.glb',
    targetH: 0.80, scaleVec: [1.08, 0.78, 1.12], rotY: 0.0,
    wingPos: [0, 0.28, -0.18], wingScale: 0.50, wingTiltX: 0.22,
    hairless: false
  },
  {
    id: 'persian', name: '波斯貓', desc: '雪白蓬鬆長毛波斯貓',
    file: './assets/models/fluffy-persian-cat.glb',
    targetH: 0.76, scaleVec: [1, 1, 1], rotY: -0.78,
    wingPos: [0, 0.30, -0.18], wingScale: 0.62, wingTiltX: 0.28,
    hairless: false
  },
  {
    id: 'siamese', name: '暹羅貓', desc: '修長優雅藍眼重點色',
    file: './assets/models/siamese-cat.glb',
    targetH: 1.02, scaleVec: [1, 1, 1], rotY: 0.16,
    wingPos: [0, 0.40, -0.18], wingScale: 0.58, wingTiltX: 0.22,
    hairless: false
  },
  {
    id: 'mainecoon', name: '緬因貓', desc: '耳毛威武霸氣長毛王',
    file: './assets/models/maine-coon-cat.glb',
    targetH: 1.10, scaleVec: [1, 1, 1], rotY: -0.18,
    wingPos: [0, 0.44, -0.22], wingScale: 0.70, wingTiltX: 0.20,
    hairless: false
  },
  {
    id: 'hairless', name: '無毛貓', desc: '細膩絲滑溫潤膚質',
    file: './assets/models/sphynx-cat.glb',
    targetH: 0.96, scaleVec: [1.02, 0.98, 1.0], rotY: 0.0,
    wingPos: [0, 0.38, -0.20], wingScale: 0.56, wingTiltX: 0.22,
    hairless: true
  },
  {
    id: 'sphynx', name: '史芬克斯貓', desc: '埃及大耳褶皺線條',
    file: './assets/models/sphynx-cat.glb',
    targetH: 1.02, scaleVec: [0.96, 1.04, 1.02], rotY: 0.0,
    wingPos: [0, 0.42, -0.20], wingScale: 0.60, wingTiltX: 0.20,
    hairless: true
  }
];

// Reverted to pure original CC0 GLB textures (zero creepy procedural stripes or eye mutation).
export const COATS = [
  { id: 'original', name: '原色', desc: '原裝寫實貓貓貼圖', useModel: null, swatch: 'linear-gradient(135deg,#e59344,#8f4012)' },
  { id: 'orange_tabby', name: '橘貓', desc: '原裝橘色虎斑貓', useModel: './assets/models/tabby-house-cat.glb', swatch: 'linear-gradient(135deg,#e59344 45%,#9a4514 85%)' },
  { id: 'brown_tabby', name: '棕色虎斑', desc: '原裝棕紋虎斑貓', useModel: './assets/models/maine-coon-cat.glb', swatch: 'linear-gradient(135deg,#996f4c 42%,#362013 42%,#362013 66%,#8a6242 66%)' },
  { id: 'silver_tabby', name: '銀虎斑', desc: '原裝銀灰虎紋美短', useModel: './assets/models/american-shorthair-cat.glb', swatch: 'linear-gradient(135deg,#cbd2da 40%,#2d323b 40%,#2d323b 66%,#cbd2da 66%)' },
  { id: 'silver_shaded', name: '銀影', desc: '待精修 · 暫用白毛長毛', useModel: './assets/models/fluffy-persian-cat.glb', swatch: 'linear-gradient(180deg,#525b68 0%,#b8c1cc 48%,#f8fafc 100%)' },
  { id: 'golden_shaded', name: '金影', desc: '待精修 · 暫用暖金長毛', useModel: './assets/models/fluffy-persian-cat.glb', swatch: 'linear-gradient(180deg,#9c692b 0%,#e0b872 48%,#fff3d4 100%)' },
  { id: 'calico', name: '三花', desc: '原裝招財三花貓', useModel: './assets/models/calico-cat.glb', swatch: 'linear-gradient(135deg,#efe8dc 34%,#d97328 34%,#d97328 67%,#1e1d22 67%)' },
  { id: 'point', name: '重點色', desc: '原裝暹羅重點色', useModel: './assets/models/siamese-cat.glb', swatch: 'linear-gradient(135deg,#dfd0ba 50%,#3b2920 50%)' },
  { id: 'tuxedo', name: '乳牛', desc: '原裝黑白賓士貓', useModel: './assets/models/tuxedo-cat.glb', swatch: 'linear-gradient(135deg,#1f2128 52%,#f1efe9 52%)' },
  { id: 'blue', name: '藍灰', desc: '原裝霧藍英短', useModel: './assets/models/british-shorthair-cat.glb', swatch: 'linear-gradient(135deg,#6f7e90,#46515e)' },
  { id: 'cocoa', name: '朱古力', desc: '待精修 · 暫用暖啡色調', useModel: null, swatch: 'linear-gradient(135deg,#6d4733,#382216)' }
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
    fogColor: 0x262134,
    skyTop: 0x1b2444,
    skyMid: 0x5e4259,
    skyHoriz: 0xe88b55,
    waterColor: 0x131f33,
    ambientInt: 0.55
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
    fogColor: 0x0e1422,
    skyTop: 0x060a16,
    skyMid: 0x101c38,
    skyHoriz: 0x283355,
    waterColor: 0x09111f,
    ambientInt: 0.42
  }
};
