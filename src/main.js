import * as THREE from 'three';
import { ASSETS } from './assets.js';
import { createTextures } from './textures.js';
import { SoundEngine } from './audio.js';
import { buildHeroine, buildGuard, buildDog, BOARD_SKINS, CHARACTER_SKINS } from './characters.js';
import { createSkyDome, createEnvironment, createAssetFactories, LANE_W, TRAIN_W, TRAIN_H, RAMP_LEN } from './world.js';

// ================== UI & SAVE ==================
const $ = (id) => document.getElementById(id);
const ui = {
  hud: $('hud'), scoreVal: $('scoreVal'), coinsVal: $('coinsVal'), bestHud: $('bestHud'), multBadge: $('multBadge'),
  distHud: $('distHud'), comboBadge: $('comboBadge'),
  boardBtn: $('boardBtn'), boardCount: $('boardCount'),
  musicBtn: $('musicBtn'), muteBtn: $('muteBtn'), pauseBtn: $('pauseBtn'),
  powerupBar: $('powerupBar'),
  toast: $('toast'), toastText: $('toastText'),
  startOverlay: $('startOverlay'), pauseOverlay: $('pauseOverlay'), gameOverOverlay: $('gameOverOverlay'),
  shopOverlay: $('shopOverlay'), shopGrid: $('shopGrid'), shopCoins: $('shopCoins'), shopTabs: $('shopTabs'),
  missionsPanel: $('missionsPanel'), endMissions: $('endMissions'), missionsSection: $('missionsSection'),
  dailyBtn: $('dailyBtn'),
  bankCoins: $('bankCoins'), bestStart: $('bestStart'), portraitChip: $('portraitChip'),
  playBtn: $('playBtn'), openShopBtn: $('openShopBtn'), closeShopBtn: $('closeShopBtn'),
  resumeBtn: $('resumeBtn'), restartPauseBtn: $('restartPauseBtn'), menuBtn: $('menuBtn'),
  shakeToggleBtn: $('shakeToggleBtn'), gfxToggleBtn: $('gfxToggleBtn'),
  reviveBtn: $('reviveBtn'), retryBtn: $('retryBtn'), endShopBtn: $('endShopBtn'),
  newRecordBadge: $('newRecordBadge'), crashReason: $('crashReason'),
  endScore: $('endScore'), endCoins: $('endCoins'), endBest: $('endBest'),
  endDist: $('endDist'), endSpeed: $('endSpeed'), endBank: $('endBank'),
  vignette: $('hitVignette'),
};

// Fix: index.html has no Tailwind CSS; apply explicit inline styles so portrait frames the face cleanly
ui.portraitChip.innerHTML = `<img src="${ASSETS.portrait}" alt="Retrato cartoon" style="width:100%;height:100%;object-fit:cover;object-position:50% 18%;display:block;" />`;

const STORE_KEY = 'trilho_rush_pro_v1';
const MISSION_POOL = [
  { type: 'coin', target: 25, reward: 50, label: 'Pegue 25 moedas' },
  { type: 'dist', target: 250, reward: 60, label: 'Corra 250 m' },
  { type: 'raspao', target: 2, reward: 70, label: 'Faça 2 RASPÕES!' },
  { type: 'powerup', target: 2, reward: 65, label: 'Pegue 2 power-ups' },
  { type: 'board', target: 1, reward: 40, label: 'Use 1 prancha' },
  { type: 'coin', target: 60, reward: 100, label: 'Pegue 60 moedas' },
  { type: 'dist', target: 600, reward: 120, label: 'Corra 600 m' },
  { type: 'raspao', target: 5, reward: 120, label: 'Faça 5 RASPÕES!' },
  { type: 'powerup', target: 4, reward: 110, label: 'Pegue 4 power-ups' },
];
const UPGRADE_DEFS = [
  { key: 'magnet',   name: 'Imã Turbo',   icon: '🧲', base: 11, color: '#fb7185' },
  { key: 'sneakers', name: 'Super Tênis', icon: '👟', base: 11, color: '#4ade80' },
  { key: 'jetpack',  name: 'Jetpack',     icon: '🚀', base: 7.5, color: '#fb923c' },
  { key: 'double',   name: 'Pontos 2x',   icon: '⭐', base: 13, color: '#fde047' },
];
const UPGRADE_COSTS = [80, 160, 280, 420, 600];
const ACHIEVEMENTS = [
  { id: 'first_run', icon: '🏃', label: 'Primeira Corrida', desc: 'Inicie 1 corrida', reward: 40, check: (s) => (s.totalRuns || 0) >= 1 },
  { id: 'dist_500',  icon: '🛤️', label: 'Explorador',       desc: 'Corra 500 m numa vez', reward: 80, check: (_, r) => r.dist >= 500 },
  { id: 'dist_1500', icon: '🌆', label: 'Maratonista Neon', desc: 'Corra 1.500 m numa vez', reward: 160, check: (_, r) => r.dist >= 1500 },
  { id: 'coins_100', icon: '🪙', label: 'Caçador de Ouro',  desc: '100 moedas numa corrida', reward: 120, check: (_, r) => r.coins >= 100 },
  { id: 'raspao_10', icon: '⚡', label: 'Rei do Raspão',    desc: '10 RASPÕES! no total', reward: 150, check: (s) => ((s.stats && s.stats.raspao) || 0) >= 10 },
  { id: 'board_2',   icon: '🛹', label: 'Colecionador',     desc: 'Tenha 2 pranchas', reward: 90, check: (s) => (s.ownedBoards || []).length >= 2 },
  { id: 'upg_1',     icon: '🔧', label: 'Turbinado',        desc: 'Compre 1 melhoria', reward: 100, check: (s) => Object.values(s.upgrades || {}).some(v => v > 0) },
  { id: 'score_3k',  icon: '🏆', label: 'Lenda dos Trilhos', desc: 'Faça 3.000 pontos', reward: 200, check: (s, r) => Math.max(s.best || 0, r.score) >= 3000 },
];
let save = {
  best: 0, coins: 0, ownedBoards: ['neon'], activeBoard: 'neon',
  ownedChars: ['luna'], activeChar: 'luna',
  upgrades: { magnet: 0, sneakers: 0, jetpack: 0, double: 0 },
  achievements: [], stats: { raspao: 0, mystery: 0 },
  lastDaily: '', dailyStreak: 0,
  reduceShake: false, graphics: 'auto', missions: null, totalRuns: 0, missionSeq: 0,
};
try {
  const raw = localStorage.getItem(STORE_KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    save = {
      ...save,
      ...parsed,
      upgrades: { ...save.upgrades, ...(parsed.upgrades || {}) },
      stats: { ...save.stats, ...(parsed.stats || {}) },
      ownedChars: Array.isArray(parsed.ownedChars) && parsed.ownedChars.length ? parsed.ownedChars : ['luna'],
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
    };
  }
} catch (_) {}
function pickMission(avoidTypes) {
  const candidates = MISSION_POOL.filter(m => !avoidTypes.includes(m.type));
  const src = candidates.length ? candidates : MISSION_POOL;
  const tpl = src[Math.floor(Math.random() * src.length)];
  save.missionSeq = (save.missionSeq || 0) + 1;
  return { id: `m_${save.missionSeq}`, ...tpl, progress: 0 };
}
function ensureMissions() {
  if (!Array.isArray(save.missions) || save.missions.length !== 3) {
    save.missions = [
      { id: 'm_1', ...MISSION_POOL[0], progress: 0 },
      { id: 'm_2', ...MISSION_POOL[1], progress: 0 },
      { id: 'm_3', ...MISSION_POOL[2], progress: 0 },
    ];
  }
}
ensureMissions();
function persist() { try { localStorage.setItem(STORE_KEY, JSON.stringify(save)); } catch (_) {} }
function powDur(key) {
  const def = UPGRADE_DEFS.find(u => u.key === key);
  const lv = Math.min(5, Math.max(0, (save.upgrades && save.upgrades[key]) || 0));
  return (def ? def.base : 10) + lv * 2;
}
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function canClaimDaily() { return save.lastDaily !== todayKey(); }
function dailyRewardAmount() { return Math.min(150, 50 + ((save.dailyStreak || 0) % 5) * 25); }
function updateDailyBtn() {
  if (!ui.dailyBtn) return;
  const avail = canClaimDaily();
  ui.dailyBtn.classList.toggle('hidden', !avail);
  if (avail) ui.dailyBtn.textContent = `🎁 Diário +${dailyRewardAmount()}`;
}

const sfx = new SoundEngine();

// ================== SETUP THREE.JS ==================
const canvas = $('gameCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || '') || Math.min(window.innerWidth, window.innerHeight) < 600;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

function applyGraphics() {
  const modeGfx = save.graphics || 'auto';
  const dpr = window.devicePixelRatio || 1;
  if (modeGfx === 'low') {
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = false;
  } else if (modeGfx === 'high') {
    renderer.setPixelRatio(Math.min(dpr, 2));
    renderer.shadowMap.enabled = true;
  } else {
    renderer.setPixelRatio(Math.min(dpr, isMobile ? 1.5 : 2));
    renderer.shadowMap.enabled = true;
  }
  renderer.shadowMap.needsUpdate = true;
  if (ui.gfxToggleBtn) {
    const lbl = modeGfx === 'low' ? 'Gráficos: Leve' : modeGfx === 'high' ? 'Gráficos: Alto' : 'Gráficos: Auto';
    ui.gfxToggleBtn.textContent = lbl;
  }
  if (ui.shakeToggleBtn) {
    ui.shakeToggleBtn.textContent = save.reduceShake ? 'Tremor: Reduzido' : 'Tremor: Normal';
  }
}
applyGraphics();

const scene = new THREE.Scene();
const fog = new THREE.FogExp2(0x8fd8ff, 0.0064);
scene.fog = fog;

const camera = new THREE.PerspectiveCamera(62, 1, 0.4, 340);

// Iluminação vibrante com sombras suaves e frustum otimizado para nitidez mobile
const hemi = new THREE.HemisphereLight(0xdff6ff, 0x64748b, 1.12);
scene.add(hemi);

const sunLight = new THREE.DirectionalLight(0xfff6dc, 1.88);
sunLight.position.set(14, 26, 12);
sunLight.target.position.set(0, 0, -14);
scene.add(sunLight.target);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 85;
sunLight.shadow.camera.left = -12;
sunLight.shadow.camera.right = 12;
sunLight.shadow.camera.top = 18;
sunLight.shadow.camera.bottom = -14;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.56);
rimLight.position.set(-14, 10, -24);
scene.add(rimLight);

const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const tex = createTextures(maxAniso);
const sky = createSkyDome();
scene.add(sky.mesh);
const env = createEnvironment(scene, tex);
const factory = createAssetFactories(tex);

// Personagens 3D
const heroine = buildHeroine(tex);
scene.add(heroine.root);
const guard = buildGuard();
scene.add(guard.root);
const dog = buildDog();
scene.add(dog.root);

function applyBoardSkin() {
  const skin = BOARD_SKINS.find(s => s.id === save.activeBoard) || BOARD_SKINS[0];
  heroine.setBoardSkin(skin);
}
function applyCharacterSkin() {
  const skin = CHARACTER_SKINS.find(s => s.id === save.activeChar) || CHARACTER_SKINS[0];
  heroine.setCharacterSkin(skin);
}
applyBoardSkin();
applyCharacterSkin();

// Onda de choque 3D ao quebrar prancha
const shockRing = new THREE.Mesh(
  new THREE.TorusGeometry(1.0, 0.14, 10, 28),
  new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0 })
);
shockRing.rotation.x = Math.PI * 0.5;
shockRing.visible = false;
scene.add(shockRing);
let shockTimer = 0;

// ================== PARTÍCULAS VIA INSTANCEDMESH (1 DRAW CALL, ZERO GC) ==================
const MAX_PARTICLES = 120;
const pGeo = new THREE.OctahedronGeometry(0.11, 0);
const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false });
const pInst = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTICLES);
pInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
pInst.frustumCulled = false;
scene.add(pInst);

const pDummy = new THREE.Object3D();
const pColor = new THREE.Color();
const pPool = [];
for (let i = 0; i < MAX_PARTICLES; i++) {
  pDummy.scale.setScalar(0);
  pDummy.updateMatrix();
  pInst.setMatrixAt(i, pDummy.matrix);
  pPool.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, s: 1, life: 0, max: 0.4, drag: 0.98 });
}
pInst.instanceMatrix.needsUpdate = true;
let pCursor = 0;

function burst(x, y, z, color, count = 10, spread = 6, sizeScale = 1.0) {
  pColor.setHex(color);
  for (let i = 0; i < count; i++) {
    const pt = pPool[pCursor];
    pCursor = (pCursor + 1) % MAX_PARTICLES;
    const a = Math.random() * Math.PI * 2;
    const sp = (0.35 + Math.random() * 0.8) * spread;
    pt.active = true;
    pt.x = x; pt.y = y; pt.z = z;
    pt.vx = Math.cos(a) * sp;
    pt.vy = (0.4 + Math.random() * 1.05) * spread;
    pt.vz = Math.sin(a) * sp;
    pt.rx = Math.random() * Math.PI;
    pt.ry = Math.random() * Math.PI;
    pt.s = (0.65 + Math.random() * 0.95) * sizeScale;
    pt.life = 0;
    pt.max = 0.28 + Math.random() * 0.3;
    pInst.setColorAt(pCursor === 0 ? MAX_PARTICLES - 1 : pCursor - 1, pColor);
  }
  if (pInst.instanceColor) pInst.instanceColor.needsUpdate = true;
}

const CONFETTI_COLORS = [0xfde047, 0x38bdf8, 0xf472b6, 0x4ade80, 0xfb923c, 0xc084fc];
function confetti(x, y, z, count = 28) {
  for (let i = 0; i < count; i++) {
    const pt = pPool[pCursor];
    const idx = pCursor;
    pCursor = (pCursor + 1) % MAX_PARTICLES;
    const a = Math.random() * Math.PI * 2;
    const sp = 2.5 + Math.random() * 6.5;
    pt.active = true;
    pt.x = x; pt.y = y; pt.z = z;
    pt.vx = Math.cos(a) * sp;
    pt.vy = 4.2 + Math.random() * 7.0;
    pt.vz = Math.sin(a) * sp * 0.6;
    pt.rx = Math.random() * Math.PI;
    pt.ry = Math.random() * Math.PI;
    pt.s = 0.75 + Math.random() * 0.85;
    pt.life = 0;
    pt.max = 0.55 + Math.random() * 0.45;
    pColor.setHex(CONFETTI_COLORS[i % CONFETTI_COLORS.length]);
    pInst.setColorAt(idx, pColor);
  }
  if (pInst.instanceColor) pInst.instanceColor.needsUpdate = true;
}

function updateParticles(dt, activeSpd) {
  let dirty = false;
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const pt = pPool[i];
    if (!pt.active) continue;
    dirty = true;
    pt.life += dt;
    if (pt.life >= pt.max) {
      pt.active = false;
      pDummy.scale.setScalar(0);
      pDummy.updateMatrix();
      pInst.setMatrixAt(i, pDummy.matrix);
      continue;
    }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.z += (pt.vz + activeSpd * 0.28) * dt;
    pt.vy -= 22 * dt;
    pt.rx += dt * 7;
    pt.ry += dt * 5;
    const frac = 1 - pt.life / pt.max;
    pDummy.position.set(pt.x, pt.y, pt.z);
    pDummy.rotation.set(pt.rx, pt.ry, 0);
    pDummy.scale.setScalar(pt.s * frac);
    pDummy.updateMatrix();
    pInst.setMatrixAt(i, pDummy.matrix);
  }
  if (dirty) pInst.instanceMatrix.needsUpdate = true;
}

// Recuperação de perda de contexto WebGL (mobile/GPU reset)
let contextLost = false;
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  contextLost = true;
});
canvas.addEventListener('webglcontextrestored', () => {
  contextLost = false;
});

// Resize responsivo mobile/desktop
let W = 390, H = 844;
function resize() {
  W = window.innerWidth; H = window.innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ================== ESTADO DO JOGO ==================
const BASE_SPEED = 24;
const MAX_SPEED = 54;
const GRAVITY = 50;
const JUMP_VEL = 17.8;
const SUPER_JUMP_VEL = 24.5;
const VIEW_DIST = 170;
const ROLL_DUR = 0.64;
const COYOTE_DUR = 0.11;
const BUFFER_DUR = 0.18;

let mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'
let time = 0, distance = 0, score = 0, runCoins = 0, speed = BASE_SPEED;
let boardsLeft = 3, trauma = 0, shakeT = 0, toastTimer = 0, lastPatternZ = -35;
let lastPat = -1;
let lastTapMs = 0, hitStop = 0, camBank = 0, camFov = 62;
let vignetteTimer = 0;
let playElapsed = 0;
let camRigX = 0, camRigY = 2.35, camRigZ = 5.6;
let bufferedAction = null, bufferTimer = 0;
let wasAirborne = false, fastFalling = false;
let gameOverTimer = null;
let revivedThisRun = false, coinsBankedForRun = 0, lastDistMission = 0;
let lastStrideSign = 1, lastWarnSec = -1;

let shopTab = 'boards';
let lastZoneIdx = 0;
let countUpRaf = null;
let tunnelPlayed = false;

function checkAchievements() {
  const runSnap = { dist: Math.floor(distance), coins: runCoins, score: Math.floor(score) };
  let unlocked = false;
  for (const a of ACHIEVEMENTS) {
    if (save.achievements.includes(a.id)) continue;
    if (a.check(save, runSnap)) {
      save.achievements.push(a.id);
      save.coins += a.reward;
      unlocked = true;
      sfx.achievement();
      confetti(state.x, state.y + 1.5, -0.5, 28);
      showToast(`🏅 ${a.label} +${a.reward}!`, '#fde047');
    }
  }
  if (unlocked && mode !== 'playing') persist();
}

function recordMission(type, delta) {
  if (!save.missions || delta <= 0) return;
  let changed = false;
  for (let i = 0; i < save.missions.length; i++) {
    const m = save.missions[i];
    if (m.type !== type) continue;
    m.progress += delta;
    changed = true;
    if (m.progress >= m.target) {
      save.coins += m.reward;
      sfx.mission();
      confetti(state.x, state.y + 1.35, -0.4, 22);
      showToast(`🎯 +${m.reward} MOEDAS!`, '#4ade80');
      const otherTypes = save.missions.filter((_, idx) => idx !== i).map(x => x.type);
      save.missions[i] = pickMission(otherTypes);
    }
  }
  if (changed && mode !== 'playing') persist();
}

function renderMissions(targetEl) {
  if (!targetEl || !save.missions) return;
  targetEl.innerHTML = save.missions.map(m => {
    const cur = Math.min(m.target, Math.floor(m.progress));
    const pct = Math.max(0, Math.min(100, (cur / m.target) * 100));
    return `
      <div class="mission-row">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;font-weight:800;">
          <span style="color:#f8fafc;">${m.label}</span>
          <span class="mono" style="color:#fcd34d;white-space:nowrap;">${cur}/${m.target} · +${m.reward}</span>
        </div>
        <div class="pow-track"><div class="pow-fill bg-emerald-400" style="width:${pct}%"></div></div>
      </div>`;
  }).join('');
}

// Expose minimal read-only state for automated playtests
window.__TRILHO__ = {
  get mode() { return mode; },
  get score() { return Math.floor(score); },
  get coins() { return runCoins; },
  get bankCoins() { return save.coins; },
  get dist() { return Math.floor(distance); },
  get lane() { return state.lane; },
  get y() { return Number(state.y.toFixed(2)); },
  get speed() { return Number(speed.toFixed(1)); },
  get revived() { return revivedThisRun; },
  get reduceShake() { return !!save.reduceShake; },
  get graphics() { return save.graphics || 'auto'; },
  get activeChar() { return save.activeChar || 'luna'; },
  get activeBoard() { return save.activeBoard || 'neon'; },
  get shopTab() { return shopTab; },
  get upgrades() { return { ...(save.upgrades || {}) }; },
  get achievements() { return (save.achievements || []).slice(); },
  get missions() { return (save.missions || []).map(m => ({ label: m.label, progress: m.progress, target: m.target })); },
  get rendererInfo() {
    return {
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
    };
  },
};

const state = {
  mode: 'menu', lane: 0, prevLane: 0, x: 0, laneVel: 0, y: 0, vy: 0, groundY: 0,
  airborne: false, coyote: 0, rolling: 0, rollDur: ROLL_DUR, rollQueued: false,
  stumble: 0, invuln: 0, guardDist: 4.8, runPhase: 0,
  squashX: 1, squashY: 1,
  board: 0, magnet: 0, sneakers: 0, jetpack: 0, doublePts: 0,
};

// ================== MOEDAS VIA INSTANCEDMESH (ZERO GC) ==================
const MAX_COINS = 140;
const coinInst = new THREE.InstancedMesh(factory.coinGeo, factory.coinMat, MAX_COINS);
coinInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
coinInst.frustumCulled = false;
coinInst.count = 0;
scene.add(coinInst);
const cDummy = new THREE.Object3D();

let obstacles = []; // { type, lane, z, len, mesh, speed, horned, hit, closeCalled, movePhase, moveBase, curX }
let coins = [];     // { x, y, z, rotY, phase, magneted }
let powerups = [];  // { kind, lane, y, z, mesh, phase }

function syncCoinsMesh() {
  let n = 0;
  for (let i = 0; i < coins.length && n < MAX_COINS; i++) {
    const c = coins[i];
    // Não renderiza moedas muito atrás da heroína para evitar discos gigantes na lente da câmera!
    if (c.z > 2.2) continue;
    cDummy.position.set(c.x, c.y + Math.sin(c.phase) * 0.14, c.z);
    cDummy.rotation.set(0, c.rotY, 0);
    cDummy.scale.set(1, 1, 1);
    cDummy.updateMatrix();
    coinInst.setMatrixAt(n++, cDummy.matrix);
  }
  coinInst.count = n;
  coinInst.instanceMatrix.needsUpdate = true;
}

function clearEntities() {
  for (const o of obstacles) {
    scene.remove(o.mesh);
    if (o.type.startsWith('train')) factory.releaseTrain(o.mesh);
    else factory.releaseBarrier(o.mesh);
  }
  for (const p of powerups) { scene.remove(p.mesh); factory.releasePowerup(p.mesh); }
  obstacles = []; coins = []; powerups = [];
  coinInst.count = 0;
}

function addTrauma(amount) {
  trauma = Math.min(1, trauma + Math.max(0, amount));
}

function flashVignette(color = 'rgba(249,115,22,0.42)', dur = 0.28) {
  if (!ui.vignette) return;
  ui.vignette.style.background = `radial-gradient(circle, transparent 48%, ${color} 100%)`;
  ui.vignette.style.opacity = '1';
  vignetteTimer = dur;
}

const popTimers = new WeakMap();
let toastPopTimer = null;
let recordCelebrated = false;
let startBest = 0;

function popEl(el) {
  if (!el) return;
  el.style.transform = 'scale(1.18)';
  const prev = popTimers.get(el);
  if (prev) clearTimeout(prev);
  popTimers.set(el, setTimeout(() => { el.style.transform = 'scale(1)'; popTimers.delete(el); }, 110));
}

function showToast(text, color = '#fde047') {
  ui.toastText.textContent = text;
  ui.toastText.style.color = color;
  ui.toast.style.opacity = '1';
  ui.toast.style.transform = 'translateY(0) scale(1.06)';
  if (toastPopTimer) clearTimeout(toastPopTimer);
  toastPopTimer = setTimeout(() => { ui.toast.style.transform = 'translateY(0) scale(1)'; toastPopTimer = null; }, 120);
  toastTimer = 1.1;
}

// ================== SPAWNER GARANTIDAMENTE JUSTO (SEM REPETIÇÃO) ==================
function addCoinLine(lane, zStart, count, spacing = 2.6, y = 0.95, arc = 0) {
  const cx = lane * LANE_W;
  for (let i = 0; i < count; i++) {
    if (coins.length >= MAX_COINS) break;
    const t = count > 1 ? i / (count - 1) : 0;
    const cy = y + (arc > 0 ? Math.sin(t * Math.PI) * arc : 0);
    const cz = zStart - i * spacing;
    coins.push({ x: cx, y: cy, z: cz, rotY: i * 0.42, phase: i * 0.45, magneted: false });
  }
}

function maybePowerup(lane, z, y = 1.25) {
  if (Math.random() > 0.32) return;
  const r = Math.random();
  const kind = r < 0.22 ? 'magnet' : r < 0.44 ? 'sneakers' : r < 0.62 ? 'double' : r < 0.78 ? 'jetpack' : r < 0.9 ? 'board' : 'mystery';
  const mesh = factory.makePowerup(kind);
  mesh.position.set(lane * LANE_W, y, z);
  scene.add(mesh);
  powerups.push({ kind, lane, y, z, mesh, phase: Math.random() * Math.PI * 2 });
}

function addTrain(type, lane, zFront, len, pal, speedExtra = 0) {
  const mesh = factory.makeTrain(type, len, pal);
  mesh.position.set(lane * LANE_W, 0, zFront);
  scene.add(mesh);
  obstacles.push({ type, lane, z: zFront, len, mesh, speed: speedExtra, horned: false, hit: false, closeCalled: false, curX: lane * LANE_W });
}

function addBarrier(type, lane, z) {
  const mesh = factory.makeBarrier(type);
  const bx = lane * LANE_W;
  mesh.position.set(bx, 0, z);
  scene.add(mesh);
  obstacles.push({
    type, lane, z, len: 0.9, mesh, speed: 0, hit: false, closeCalled: false,
    moveBase: bx, curX: bx, movePhase: Math.random() * Math.PI * 2,
  });
}

function pickPattern() {
  const count = distance > 80 ? 9 : 8;
  let p = Math.floor(Math.random() * count);
  if (p === lastPat) p = (p + 1 + Math.floor(Math.random() * (count - 1))) % count;
  lastPat = p;
  return p;
}

function spawnWave(zBase) {
  const lanes = [-1, 0, 1];
  const shuf = (a) => a.slice().sort(() => Math.random() - 0.5);
  const pat = pickPattern();
  const diff = Math.min(1, distance / 1400);
  const rp = () => Math.floor(Math.random() * 3);

  if (pat === 0) {
    addTrain('train_ramp', 0, zBase - RAMP_LEN, 18, rp());
    addCoinLine(0, zBase - RAMP_LEN - 2, 6, 2.7, TRAIN_H + 1.0);
    maybePowerup(0, zBase - RAMP_LEN - 10, TRAIN_H + 1.35);
    addBarrier('barrier_low', -1, zBase - 6);
    addBarrier('barrier_high', 1, zBase - 6);
    addCoinLine(-1, zBase - 3, 4, 2.4, 0.95, 2.2);
    return 36;
  }
  if (pat === 1) {
    const safe = lanes[Math.floor(Math.random() * 3)];
    for (const l of lanes) if (l !== safe) addTrain('train', l, zBase, 15, rp());
    const bt = Math.random() > 0.45 ? 'barrier_low' : 'barrier_high';
    addBarrier(bt, safe, zBase - 6);
    addCoinLine(safe, zBase - 2, 5, 2.6, 0.95, bt === 'barrier_low' ? 2.2 : 0);
    maybePowerup(safe, zBase - 16, 1.25);
    return 32;
  }
  if (pat === 2) {
    // Expresso com velocidade calibrada + distância extra para nunca invadir a onda anterior
    const [lm, lc, lb] = shuf(lanes);
    const extraSpd = 7 + diff * 8;
    const travelRatio = extraSpd / Math.max(20, speed);
    const safeOffset = 22 + Math.round(travelRatio * 48);
    addTrain('train_moving', lm, zBase - safeOffset, 15, 0, extraSpd);
    addCoinLine(lc, zBase, 6, 2.6, 0.95);
    addBarrier('barrier_low', lb, zBase - 4);
    addBarrier('barrier_high', lb, zBase - 18);
    maybePowerup(lc, zBase - 18, 1.25);
    return 38;
  }
  if (pat === 3) {
    const ord = shuf(lanes);
    addBarrier('barrier_low', ord[0], zBase);
    addBarrier('barrier_low', ord[1], zBase);
    addCoinLine(ord[2], zBase + 2, 5, 2.4, 0.95);
    addBarrier('barrier_high', ord[2], zBase - 14);
    addBarrier('barrier_high', ord[0], zBase - 14);
    addCoinLine(ord[1], zBase - 11, 4, 2.4, 0.95);
    maybePowerup(ord[1], zBase - 22, 1.25);
    return 34;
  }
  if (pat === 4) {
    const side = Math.random() > 0.5 ? 1 : -1;
    addTrain('train_ramp', side, zBase - RAMP_LEN, 14, rp());
    addTrain('train', 0, zBase - RAMP_LEN - 12, 16, rp());
    addTrain('train', -side, zBase - 4, 14, rp());
    addCoinLine(side, zBase - RAMP_LEN - 1, 5, 2.4, TRAIN_H + 1.0);
    addCoinLine(0, zBase - RAMP_LEN - 13, 5, 2.5, TRAIN_H + 1.05, 0.9);
    maybePowerup(0, zBase - RAMP_LEN - 20, TRAIN_H + 1.35);
    return 44;
  }
  if (pat === 5) {
    const rl = lanes[Math.floor(Math.random() * 3)];
    addTrain('train_ramp', rl, zBase - RAMP_LEN, 16, rp());
    addCoinLine(rl, zBase - RAMP_LEN - 2, 5, 2.6, TRAIN_H + 1.0);
    for (const l of lanes) if (l !== rl) {
      if (Math.random() < 0.55) addBarrier('barrier_low', l, zBase - 5);
      else addTrain('train', l, zBase - 4, 14, rp());
    }
    return 35;
  }
  if (pat === 7) {
    // Barreira móvel deslizando entre trilhos + rampa lateral opcional
    addBarrier('barrier_moving', 0, zBase - 8);
    addCoinLine(0, zBase - 5, 4, 2.2, 0.95, 2.2);
    const rSide = Math.random() > 0.5 ? 1 : -1;
    addTrain('train_ramp', rSide, zBase - RAMP_LEN - 10, 14, rp());
    addCoinLine(rSide, zBase - RAMP_LEN - 11, 5, 2.4, TRAIN_H + 1.0);
    maybePowerup(-rSide, zBase - 16, 1.25);
    return 36;
  }
  if (pat === 8) {
    // Corrente de tetos em zig-zag com arcos de moedas guiando cada salto!
    const dir = Math.random() > 0.5 ? 1 : -1;
    addTrain('train_ramp', -dir, zBase - RAMP_LEN, 14, rp());
    addTrain('train', 0, zBase - RAMP_LEN - 15, 14, rp());
    addTrain('train', dir, zBase - RAMP_LEN - 30, 14, rp());
    addCoinLine(-dir, zBase - RAMP_LEN - 1, 5, 2.4, TRAIN_H + 1.0);
    addCoinLine(0, zBase - RAMP_LEN - 16, 5, 2.4, TRAIN_H + 1.0, 1.1);
    addCoinLine(dir, zBase - RAMP_LEN - 31, 5, 2.4, TRAIN_H + 1.0, 1.1);
    maybePowerup(dir, zBase - RAMP_LEN - 36, TRAIN_H + 1.35);
    return 52;
  }
  const free = lanes[Math.floor(Math.random() * 3)];
  addCoinLine(free, zBase, 8, 2.5, 0.95);
  for (const l of lanes) if (l !== free) {
    const moving = diff > 0.3 && Math.random() < 0.4;
    const extraSpd = moving ? 6 + diff * 7 : 0;
    const offset = moving ? 18 + Math.round((extraSpd / Math.max(20, speed)) * 42) : 4;
    addTrain(moving ? 'train_moving' : 'train', l, zBase - offset, 14, rp(), extraSpd);
  }
  maybePowerup(free, zBase - 11, 1.25);
  return 36;
}

function spawnJetpackCoins(zStart) {
  for (let i = 0; i < 3; i++) addCoinLine(i - 1, zStart - i * 15, 6, 2.3, 6.8);
}

// ================== LOJA COM ABAS (PRANCHAS | VISUAL | MELHORIAS | CONQUISTAS) ==================
function renderShop() {
  ui.shopCoins.textContent = save.coins.toLocaleString('pt-BR');
  if (ui.shopTabs) {
    ui.shopTabs.querySelectorAll('button[data-tab]').forEach(btn => {
      const active = btn.dataset.tab === shopTab;
      btn.style.background = active ? '#fbbf24' : 'rgba(15,23,42,0.72)';
      btn.style.color = active ? '#0f172a' : '#e2e8f0';
      btn.style.borderColor = active ? '#fde047' : 'rgba(255,255,255,0.18)';
    });
  }
  if (ui.missionsSection) ui.missionsSection.classList.toggle('hidden', shopTab === 'ach');

  if (shopTab === 'boards') {
    ui.shopGrid.className = 'shop-grid-std';
    ui.shopGrid.innerHTML = BOARD_SKINS.map(s => {
      const owned = save.ownedBoards.includes(s.id);
      const active = save.activeBoard === s.id;
      const hex = '#' + s.deck.toString(16).padStart(6, '0');
      const hex2 = '#' + s.trim.toString(16).padStart(6, '0');
      const badgeStyle = active
        ? 'background:#10b981;color:#fff;'
        : owned
          ? 'background:#0ea5e9;color:#fff;'
          : save.coins >= s.price ? 'background:#fbbf24;color:#0f172a;' : 'background:rgba(255,255,255,0.16);color:rgba(255,255,255,0.65);';
      const label = active ? 'EQUIPADA' : owned ? 'EQUIPAR' : `● ${s.price}`;
      return `
        <button data-board="${s.id}" type="button" class="shop-card" style="border-color:${active ? '#34d399' : 'rgba(255,255,255,0.18)'}">
          <div style="width:64px;height:20px;border-radius:999px;background:linear-gradient(90deg, ${hex}, ${hex2});box-shadow:0 0 14px ${hex}"></div>
          <div style="font-size:12px;font-weight:900;color:#fff;">${s.name}</div>
          <span style="padding:4px 12px;border-radius:999px;font-size:12px;font-weight:900;${badgeStyle}">${label}</span>
        </button>`;
    }).join('');
    ui.shopGrid.querySelectorAll('button[data-board]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.board;
        const sk = BOARD_SKINS.find(x => x.id === id);
        if (!sk) return;
        if (save.ownedBoards.includes(id)) {
          save.activeBoard = id; sfx.lane();
        } else if (save.coins >= sk.price) {
          save.coins -= sk.price;
          save.ownedBoards.push(id);
          save.activeBoard = id;
          sfx.buy();
          showToast(`🛹 ${sk.name}!`, '#4ade80');
          checkAchievements();
        } else {
          sfx.stumble(); return;
        }
        persist(); applyBoardSkin(); renderShop(); syncMeta();
      });
    });
  } else if (shopTab === 'chars') {
    ui.shopGrid.className = 'shop-grid-std';
    ui.shopGrid.innerHTML = CHARACTER_SKINS.map(c => {
      const owned = save.ownedChars.includes(c.id);
      const active = save.activeChar === c.id;
      const badgeStyle = active
        ? 'background:#10b981;color:#fff;'
        : owned
          ? 'background:#0ea5e9;color:#fff;'
          : save.coins >= c.price ? 'background:#fbbf24;color:#0f172a;' : 'background:rgba(255,255,255,0.16);color:rgba(255,255,255,0.65);';
      const label = active ? 'ATIVO' : owned ? 'USAR' : `● ${c.price}`;
      return `
        <button data-char="${c.id}" type="button" class="shop-card" style="border-color:${active ? '#34d399' : 'rgba(255,255,255,0.18)'}">
          <div style="width:44px;height:44px;border-radius:999px;background:${c.preview};border:2px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.35);"></div>
          <div style="font-size:12px;font-weight:900;color:#fff;">${c.name}</div>
          <span style="padding:4px 12px;border-radius:999px;font-size:12px;font-weight:900;${badgeStyle}">${label}</span>
        </button>`;
    }).join('');
    ui.shopGrid.querySelectorAll('button[data-char]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.char;
        const ch = CHARACTER_SKINS.find(x => x.id === id);
        if (!ch) return;
        if (save.ownedChars.includes(id)) {
          save.activeChar = id; sfx.lane();
        } else if (save.coins >= ch.price) {
          save.coins -= ch.price;
          save.ownedChars.push(id);
          save.activeChar = id;
          sfx.buy();
          showToast(`✨ ${ch.name}!`, '#67e8f9');
        } else {
          sfx.stumble(); return;
        }
        persist(); applyCharacterSkin(); renderShop(); syncMeta();
      });
    });
  } else if (shopTab === 'upgrades') {
    ui.shopGrid.className = 'shop-grid-list';
    ui.shopGrid.innerHTML = UPGRADE_DEFS.map(u => {
      const lv = Math.min(5, Math.max(0, (save.upgrades && save.upgrades[u.key]) || 0));
      const cost = lv < 5 ? UPGRADE_COSTS[lv] : 0;
      const canBuy = lv < 5 && save.coins >= cost;
      const pips = Array.from({ length: 5 }, (_, i) =>
        `<span style="display:inline-block;width:14px;height:6px;border-radius:3px;background:${i < lv ? u.color : 'rgba(255,255,255,0.2)'};"></span>`
      ).join('');
      return `
        <button data-upg="${u.key}" type="button" class="shop-card" style="flex-direction:row;justify-content:space-between;align-items:center;padding:10px 12px;text-align:left;width:100%;">
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-size:22px;">${u.icon}</span>
            <div>
              <div style="font-size:13px;font-weight:900;color:#fff;">${u.name} <span style="color:#bae6fd;font-size:11px;">(${powDur(u.key)}s)</span></div>
              <div style="display:flex;gap:3px;margin-top:4px;">${pips}</div>
            </div>
          </div>
          <span style="padding:5px 11px;border-radius:999px;font-size:12px;font-weight:900;white-space:nowrap;${lv >= 5 ? 'background:#10b981;color:#fff;' : canBuy ? 'background:#fbbf24;color:#0f172a;' : 'background:rgba(255,255,255,0.16);color:rgba(255,255,255,0.65);'}">${lv >= 5 ? 'MÁX' : `● ${cost}`}</span>
        </button>`;
    }).join('');
    ui.shopGrid.querySelectorAll('button[data-upg]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.upg;
        const lv = Math.min(5, Math.max(0, (save.upgrades && save.upgrades[key]) || 0));
        if (lv >= 5) return;
        const cost = UPGRADE_COSTS[lv];
        if (save.coins < cost) { sfx.stumble(); return; }
        save.coins -= cost;
        save.upgrades[key] = lv + 1;
        sfx.upgrade();
        showToast(`🔧 Nível ${lv + 1}!`, '#4ade80');
        checkAchievements();
        persist(); renderShop(); syncMeta();
      });
    });
  } else {
    ui.shopGrid.className = 'shop-grid-list';
    ui.shopGrid.innerHTML = ACHIEVEMENTS.map(a => {
      const done = save.achievements.includes(a.id);
      return `
        <div class="mission-row" style="border-color:${done ? '#34d399' : 'rgba(255,255,255,0.14)'};opacity:${done ? '1' : '0.8'};">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="font-size:18px;">${a.icon}</span>
              <div>
                <div style="font-size:12px;font-weight:900;color:#fff;">${a.label}</div>
                <div style="font-size:11px;color:#cbd5e1;">${a.desc}</div>
              </div>
            </div>
            <span class="mono" style="font-size:11px;font-weight:900;white-space:nowrap;padding:3px 8px;border-radius:999px;${done ? 'background:#10b981;color:#fff;' : 'background:rgba(255,255,255,0.14);color:#fde047;'}">${done ? '✓ OK' : `+${a.reward}`}</span>
          </div>
        </div>`;
    }).join('');
  }
}

// ================== FLUXO ==================
function syncMeta() {
  ui.bankCoins.textContent = save.coins.toLocaleString('pt-BR');
  ui.bestStart.textContent = save.best.toLocaleString('pt-BR');
  ui.bestHud.textContent = save.best.toLocaleString('pt-BR');
  ui.boardCount.textContent = boardsLeft;
  updateDailyBtn();
  renderMissions(ui.missionsPanel);
}

function resetRun() {
  if (gameOverTimer) { clearTimeout(gameOverTimer); gameOverTimer = null; }
  if (countUpRaf) { cancelAnimationFrame(countUpRaf); countUpRaf = null; }
  clearEntities();
  distance = 0; score = 0; runCoins = 0; speed = BASE_SPEED; playElapsed = 0;
  revivedThisRun = false; coinsBankedForRun = 0; lastDistMission = 0;
  lastStrideSign = 1; lastWarnSec = -1; lastZoneIdx = 0; tunnelPlayed = false;
  boardsLeft = 3; trauma = 0; hitStop = 0; shockTimer = 0; vignetteTimer = 0;
  camBank = 0; recordCelebrated = false; startBest = save.best;
  bufferedAction = null; bufferTimer = 0; lastPat = -1;
  wasAirborne = false; fastFalling = false;
  if (ui.vignette) ui.vignette.style.opacity = '0';
  if (ui.comboBadge) ui.comboBadge.classList.add('hidden');
  if (ui.distHud) ui.distHud.textContent = '0 m';
  for (let i = 0; i < 3; i++) env.laneWarns[i].visible = false;

  state.lane = 0; state.prevLane = 0; state.x = 0; state.laneVel = 0;
  state.y = 0; state.vy = 0; state.groundY = 0; state.airborne = false; state.coyote = 0;
  state.rolling = 0; state.rollQueued = false; state.stumble = 0; state.invuln = 0;
  state.guardDist = 4.2; state.runPhase = 0;
  state.squashX = 1; state.squashY = 1;
  state.board = 0; state.magnet = 0; state.sneakers = 0; state.jetpack = 0; state.doublePts = 0;
  heroine.setSuperShoes(false);
  shockRing.visible = false;
  sfx.setSpeedRatio(0);
  sfx.reset();

  addCoinLine(0, -14, 5, 2.6, 0.95);
  syncCoinsMesh();
  lastPatternZ = -36;
  while (lastPatternZ > -VIEW_DIST - 30) lastPatternZ -= spawnWave(lastPatternZ);
  syncMeta();
}

function startGame() {
  sfx.ensure();
  resetRun();
  save.totalRuns = (save.totalRuns || 0) + 1;
  mode = 'playing'; state.mode = 'playing';
  sfx.startBeat();
  ui.startOverlay.classList.add('hidden');
  ui.pauseOverlay.classList.add('hidden');
  ui.gameOverOverlay.classList.add('hidden');
  ui.shopOverlay.classList.add('hidden');
  ui.hud.style.opacity = '1';
  checkAchievements();
  showToast('VAI!', '#4ade80');
}

function togglePause() {
  if (mode === 'playing') {
    mode = 'paused'; state.mode = 'paused'; sfx.stopBeat();
    ui.pauseOverlay.classList.remove('hidden');
  } else if (mode === 'paused') {
    mode = 'playing'; state.mode = 'playing'; sfx.startBeat();
    ui.pauseOverlay.classList.add('hidden');
  }
}

function goMenu() {
  if (gameOverTimer) { clearTimeout(gameOverTimer); gameOverTimer = null; }
  if (countUpRaf) { cancelAnimationFrame(countUpRaf); countUpRaf = null; }
  mode = 'menu'; state.mode = 'menu'; sfx.stopBeat();
  ui.hud.style.opacity = '0';
  ui.pauseOverlay.classList.add('hidden'); ui.gameOverOverlay.classList.add('hidden');
  ui.shopOverlay.classList.add('hidden');
  ui.startOverlay.classList.remove('hidden');
  resetRun();
}

function reviveRun() {
  if (mode !== 'gameover' || revivedThisRun || save.coins < 50) return;
  save.coins -= 50;
  revivedThisRun = true;
  persist();
  if (gameOverTimer) { clearTimeout(gameOverTimer); gameOverTimer = null; }
  if (countUpRaf) { cancelAnimationFrame(countUpRaf); countUpRaf = null; }
  ui.gameOverOverlay.classList.add('hidden');
  mode = 'playing'; state.mode = 'playing';
  state.invuln = 2.4; state.stumble = 0; state.guardDist = 4.6;
  state.rolling = 0; state.rollQueued = false; state.vy = 0;
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    if (o.z > -32 && o.z - o.len < 6) {
      scene.remove(o.mesh);
      if (o.type.startsWith('train')) factory.releaseTrain(o.mesh);
      else factory.releaseBarrier(o.mesh);
      obstacles.splice(i, 1);
    }
  }
  shockRing.position.set(state.x, state.y + 0.9, 0);
  shockRing.scale.setScalar(1);
  shockRing.material.opacity = 1;
  shockRing.visible = true;
  shockTimer = 0.52;
  sfx.revive();
  sfx.startBeat();
  confetti(state.x, state.y + 1.1, 0, 24);
  showToast('🛟 SALVO!', '#67e8f9');
  syncMeta();
}

function gameOver(reason) {
  mode = 'gameover'; state.mode = 'gameover';
  sfx.stopBeat(); sfx.crash(); addTrauma(0.9); hitStop = 0.09;
  state.guardDist = Math.min(state.guardDist, 1.45);
  state.squashX = 1.28; state.squashY = 0.74;
  flashVignette('rgba(239,68,68,0.5)', 0.42);
  burst(state.x, state.y + 1.1, 0, 0xfde047, 22, 8.5, 1.0);

  const finalScore = Math.floor(score);
  const finalDist = Math.floor(distance);
  const isRec = finalScore > save.best;
  if (isRec) save.best = finalScore;
  const deltaCoins = Math.max(0, runCoins - coinsBankedForRun);
  save.coins += deltaCoins;
  coinsBankedForRun = runCoins;
  checkAchievements();
  persist();

  ui.endScore.textContent = '0';
  ui.endCoins.textContent = '0';
  ui.endDist.textContent = '0 m';
  ui.endBest.textContent = save.best.toLocaleString('pt-BR');
  ui.endSpeed.textContent = `${Math.round(speed * 2.1)} km/h`;
  ui.endBank.textContent = `Banco: ${save.coins.toLocaleString('pt-BR')}`;
  ui.crashReason.textContent = reason;
  ui.newRecordBadge.classList.toggle('hidden', !isRec);
  if (ui.reviveBtn) {
    const canRevive = !revivedThisRun && save.coins >= 50;
    ui.reviveBtn.classList.toggle('hidden', !canRevive);
  }
  renderMissions(ui.endMissions);
  gameOverTimer = setTimeout(() => {
    if (mode !== 'gameover') return;
    ui.gameOverOverlay.classList.remove('hidden');
    const t0 = performance.now();
    const dur = 520;
    const step = (now) => {
      if (mode !== 'gameover') return;
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      ui.endScore.textContent = Math.round(finalScore * ease).toLocaleString('pt-BR');
      ui.endCoins.textContent = Math.round(runCoins * ease).toLocaleString('pt-BR');
      ui.endDist.textContent = `${Math.round(finalDist * ease)} m`;
      if (p < 1) countUpRaf = requestAnimationFrame(step);
      else countUpRaf = null;
    };
    countUpRaf = requestAnimationFrame(step);
  }, 460);
}

// ================== AÇÕES COM INPUT BUFFER & COYOTE TIME ==================
function queueAction(act) {
  if (mode !== 'playing') return;
  if (hitStop > 0) { bufferedAction = act; bufferTimer = BUFFER_DUR; return; }
  if (act === 'left') moveLane(-1);
  else if (act === 'right') moveLane(1);
  else if (act === 'jump') {
    if (!doJump()) { bufferedAction = 'jump'; bufferTimer = BUFFER_DUR; }
  } else if (act === 'roll') doRoll();
  else if (act === 'board') activateBoard();
}

function moveLane(dir) {
  const next = Math.max(-1, Math.min(1, state.lane + dir));
  if (next !== state.lane) {
    state.prevLane = state.lane;
    state.lane = next;
    state.squashX = 0.92; state.squashY = 1.08;
    sfx.lane();
  }
}

function doJump() {
  if (state.jetpack > 0) return true;
  if (state.y <= state.groundY + 0.2 || state.coyote > 0) {
    state.coyote = 0;
    state.rolling = 0; state.rollQueued = false; fastFalling = false;
    state.vy = state.sneakers > 0 ? SUPER_JUMP_VEL : JUMP_VEL;
    state.squashX = 0.84; state.squashY = 1.22;
    if (state.sneakers > 0) { sfx.superJump(); addTrauma(0.16); }
    else sfx.jump();
    burst(state.x, state.groundY + 0.12, 0.2, state.sneakers > 0 ? 0x4ade80 : 0xe2e8f0, 7, 3.6, 0.72);
    return true;
  }
  return false;
}

function doRoll() {
  if (state.jetpack > 0) return;
  if (state.y > state.groundY + 0.28) {
    state.vy = -36; state.rollQueued = true; fastFalling = true; sfx.roll();
  } else {
    state.rolling = ROLL_DUR;
    state.squashX = 1.18; state.squashY = 0.78;
    sfx.roll();
    burst(state.x, state.groundY + 0.12, 0.2, 0xcbd5e1, 5, 2.8, 0.65);
  }
}

function activateBoard() {
  if (state.board > 0) return;
  if (boardsLeft <= 0) { showToast('Sem pranchas!', '#fca5a5'); return; }
  boardsLeft--; state.board = 26; ui.boardCount.textContent = boardsLeft;
  state.squashX = 0.9; state.squashY = 1.15;
  addTrauma(0.18);
  sfx.board();
  const sk = BOARD_SKINS.find(s => s.id === save.activeBoard) || BOARD_SKINS[0];
  burst(state.x, state.y + 0.4, 0, sk.glow, 16, 6.8, 0.9);
  showToast(`🛹 ${sk.name.toUpperCase()}!`, '#67e8f9');
  recordMission('board', 1);
}

function breakBoard() {
  state.board = 0; state.invuln = 1.6; addTrauma(0.72); hitStop = 0.055;
  sfx.shieldBreak();
  flashVignette('rgba(34,211,238,0.42)', 0.3);
  shockRing.position.set(state.x, state.y + 0.9, 0);
  shockRing.scale.setScalar(1);
  shockRing.material.opacity = 1;
  shockRing.visible = true;
  shockTimer = 0.48;
  burst(state.x, state.y + 1, 0, 0x22d3ee, 24, 9.2, 0.95);
  showToast('SALVO PELA PRANCHA!', '#67e8f9');
  if (state.y > 0.5 && state.jetpack <= 0) state.vy = Math.max(state.vy, 7.5);
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    if (o.z > -26 && o.z - o.len < 2) {
      scene.remove(o.mesh);
      if (o.type.startsWith('train')) factory.releaseTrain(o.mesh);
      else factory.releaseBarrier(o.mesh);
      obstacles.splice(i, 1);
    }
  }
}

function stumble() {
  if (state.invuln > 0 || state.jetpack > 0) return;
  if (state.board > 0) { breakBoard(); return; }
  state.lane = state.prevLane;
  if (state.stumble > 0) { gameOver('O guarda te alcançou!'); return; }
  state.stumble = 4.2; state.invuln = 0.78; state.guardDist = 1.65;
  addTrauma(0.45); hitStop = 0.045;
  state.squashX = 1.2; state.squashY = 0.82;
  flashVignette('rgba(249,115,22,0.42)', 0.28);
  sfx.stumble();
  burst(state.x, state.y + 1.0, 0, 0xfb923c, 12, 5, 0.85);
  showToast('CUIDADO! GUARDA PERTO!', '#fb923c');
}

// ================== CONTROLES ==================
window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if ((mode === 'menu' || mode === 'gameover') && (e.code === 'Space' || e.code === 'Enter')) { startGame(); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') { togglePause(); return; }
  if (e.code === 'KeyM') { ui.muteBtn.click(); return; }
  if (mode !== 'playing') return;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') queueAction('left');
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') queueAction('right');
  else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') queueAction('jump');
  else if (e.code === 'ArrowDown' || e.code === 'KeyS') queueAction('roll');
  else if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') queueAction('board');
});

// Swipe 1:1 estilo Subway Surfers: exatamente 1 ação por gesto (nunca pula 2 faixas!)
const SWIPE_THRESHOLD = 30;
let tx0 = 0, ty0 = 0, activePointerId = null, swipeLocked = false;
window.addEventListener('pointerdown', (e) => {
  if (mode !== 'playing') return;
  if (e.target && e.target.closest && e.target.closest('button')) return;
  tx0 = e.clientX; ty0 = e.clientY; activePointerId = e.pointerId; swipeLocked = false;
});
window.addEventListener('pointermove', (e) => {
  if (mode !== 'playing' || activePointerId === null || e.pointerId !== activePointerId || swipeLocked) return;
  const dx = e.clientX - tx0, dy = e.clientY - ty0;
  if (Math.abs(dx) >= SWIPE_THRESHOLD || Math.abs(dy) >= SWIPE_THRESHOLD) {
    swipeLocked = true;
    if (Math.abs(dx) >= Math.abs(dy)) queueAction(dx > 0 ? 'right' : 'left');
    else queueAction(dy < 0 ? 'jump' : 'roll');
  }
}, { passive: true });
function endGesture(e) {
  if (activePointerId === null || e.pointerId !== activePointerId) return;
  const wasSwipe = swipeLocked;
  activePointerId = null;
  swipeLocked = false;
  if (!wasSwipe && mode === 'playing' && !(e.target && e.target.closest && e.target.closest('button'))) {
    const now = performance.now();
    if (now - lastTapMs < 280) { queueAction('board'); lastTapMs = 0; } else lastTapMs = now;
  }
}
window.addEventListener('pointerup', endGesture);
window.addEventListener('pointercancel', endGesture);

ui.playBtn.addEventListener('click', startGame);
ui.retryBtn.addEventListener('click', startGame);
if (ui.reviveBtn) ui.reviveBtn.addEventListener('click', reviveRun);
ui.pauseBtn.addEventListener('click', togglePause);
ui.resumeBtn.addEventListener('click', togglePause);
ui.restartPauseBtn.addEventListener('click', startGame);
ui.menuBtn.addEventListener('click', goMenu);
ui.boardBtn.addEventListener('click', () => queueAction('board'));
if (ui.shakeToggleBtn) {
  ui.shakeToggleBtn.addEventListener('click', () => {
    save.reduceShake = !save.reduceShake;
    persist();
    applyGraphics();
    sfx.lane();
  });
}
if (ui.gfxToggleBtn) {
  ui.gfxToggleBtn.addEventListener('click', () => {
    const order = ['auto', 'high', 'low'];
    const next = order[(order.indexOf(save.graphics || 'auto') + 1) % order.length];
    save.graphics = next;
    persist();
    applyGraphics();
    resize();
    sfx.lane();
  });
}
ui.muteBtn.addEventListener('click', () => {
  const m = sfx.toggleMute();
  ui.muteBtn.textContent = m ? '🔇' : '🔊';
  if (!m && mode === 'playing') sfx.startBeat();
});
ui.musicBtn.addEventListener('click', () => {
  const on = sfx.toggleMusic();
  ui.musicBtn.textContent = '♪';
  ui.musicBtn.style.color = on ? '#fde047' : '#94a3b8';
  ui.musicBtn.style.opacity = on ? '1' : '0.55';
  if (on && mode === 'playing') sfx.startBeat();
});
ui.openShopBtn.addEventListener('click', () => { renderShop(); ui.shopOverlay.classList.remove('hidden'); });
ui.endShopBtn.addEventListener('click', () => { renderShop(); ui.shopOverlay.classList.remove('hidden'); });
ui.closeShopBtn.addEventListener('click', () => ui.shopOverlay.classList.add('hidden'));
if (ui.shopTabs) {
  ui.shopTabs.querySelectorAll('button[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      shopTab = btn.dataset.tab;
      sfx.lane();
      renderShop();
    });
  });
}
if (ui.dailyBtn) {
  ui.dailyBtn.addEventListener('click', () => {
    if (!canClaimDaily()) return;
    const amt = dailyRewardAmount();
    save.coins += amt;
    save.lastDaily = todayKey();
    save.dailyStreak = (save.dailyStreak || 0) + 1;
    persist();
    sfx.daily();
    confetti(0, 1.4, 0, 28);
    showToast(`🎁 +${amt} MOEDAS!`, '#fde047');
    syncMeta();
  });
}
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'playing') togglePause(); });

// ================== CICLO DE ILUMINAÇÃO (Dia → Pôr do sol → Noite neon) ==================
const cSkyDayTop = new THREE.Color(0x0284c7), cSkySunTop = new THREE.Color(0x581c87), cSkyNightTop = new THREE.Color(0x0f172a);
const cSkyDayMid = new THREE.Color(0x67d4ff), cSkySunMid = new THREE.Color(0xf97316), cSkyNightMid = new THREE.Color(0x1e3a8a);
const cSkyDayBot = new THREE.Color(0xfde68a), cSkySunBot = new THREE.Color(0xfda4af), cSkyNightBot = new THREE.Color(0x312e81);
const cFogDay = new THREE.Color(0x9be0ff), cFogSun = new THREE.Color(0xfdba74), cFogNight = new THREE.Color(0x1e293b);
const cSunDay = new THREE.Color(0xfff6dc), cSunSet = new THREE.Color(0xffb47a), cSunNight = new THREE.Color(0x93c5fd);
const cLampDay = new THREE.Color(0xfef08a), cLampNight = new THREE.Color(0x67e8f9);

function updateAtmosphere() {
  // Ciclo de 2400m: 0..1 Dia->Pôr do sol, 1..2 Pôr do sol->Noite Neon, 2..3 Noite->Dia
  const ph = (distance / 800) % 3;
  if (ph < 1) {
    const t = ph;
    sky.uniforms.topColor.value.copy(cSkyDayTop).lerp(cSkySunTop, t);
    sky.uniforms.midColor.value.copy(cSkyDayMid).lerp(cSkySunMid, t);
    sky.uniforms.botColor.value.copy(cSkyDayBot).lerp(cSkySunBot, t);
    fog.color.copy(cFogDay).lerp(cFogSun, t);
    sunLight.color.copy(cSunDay).lerp(cSunSet, t);
    sunLight.intensity = 1.85 - t * 0.45;
    hemi.intensity = 1.08 - t * 0.16;
    rimLight.intensity = 0.52 + t * 0.28;
    env.sun.position.y = 68 - t * 38;
    env.lampMat.color.copy(cLampDay);
    if (env.moteMat) env.moteMat.color.copy(cLampDay);
    if (env.tunTrimMat) env.tunTrimMat.color.setHex(0x38bdf8);
    for (const bm of env.bMats) bm.emissiveIntensity = 0.08 + t * 0.52;
  } else if (ph < 2) {
    const t = ph - 1;
    sky.uniforms.topColor.value.copy(cSkySunTop).lerp(cSkyNightTop, t);
    sky.uniforms.midColor.value.copy(cSkySunMid).lerp(cSkyNightMid, t);
    sky.uniforms.botColor.value.copy(cSkySunBot).lerp(cSkyNightBot, t);
    fog.color.copy(cFogSun).lerp(cFogNight, t);
    sunLight.color.copy(cSunSet).lerp(cSunNight, t);
    sunLight.intensity = 1.4 - t * 0.35;
    hemi.intensity = 0.92 - t * 0.22;
    rimLight.intensity = 0.8 + t * 0.35;
    env.sun.position.y = 30 - t * 20;
    env.lampMat.color.copy(cLampDay).lerp(cLampNight, t);
    if (env.moteMat) env.moteMat.color.copy(cLampDay).lerp(cLampNight, t);
    if (env.tunTrimMat) env.tunTrimMat.color.setHex(t > 0.5 ? 0xf472b6 : 0xfb923c);
    for (const bm of env.bMats) bm.emissiveIntensity = 0.6 + t * 0.45;
  } else {
    const t = ph - 2;
    sky.uniforms.topColor.value.copy(cSkyNightTop).lerp(cSkyDayTop, t);
    sky.uniforms.midColor.value.copy(cSkyNightMid).lerp(cSkyDayMid, t);
    sky.uniforms.botColor.value.copy(cSkyNightBot).lerp(cSkyDayBot, t);
    fog.color.copy(cFogNight).lerp(cFogDay, t);
    sunLight.color.copy(cSunNight).lerp(cSunDay, t);
    sunLight.intensity = 1.05 + t * 0.8;
    hemi.intensity = 0.7 + t * 0.38;
    rimLight.intensity = 1.15 - t * 0.63;
    env.sun.position.y = 10 + t * 58;
    env.lampMat.color.copy(cLampNight).lerp(cLampDay, t);
    if (env.moteMat) env.moteMat.color.copy(cLampNight).lerp(cLampDay, t);
    if (env.tunTrimMat) env.tunTrimMat.color.setHex(t > 0.5 ? 0x38bdf8 : 0x22d3ee);
    for (const bm of env.bMats) bm.emissiveIntensity = 1.05 - t * 0.97;
  }
  env.sunHalo.position.copy(env.sun.position);
}

function setCamFov(targetFov) {
  if (Math.abs(targetFov - camera.fov) > 0.08) {
    camera.fov = targetFov;
    camera.updateProjectionMatrix();
  }
}

// ================== UPDATE LOOP ==================
function update(rawDt) {
  time += rawDt;
  if (mode === 'paused') return;

  // Trauma, vinheta, toast e partículas decaem em TEMPO REAL (mesmo durante hit-stop!)
  shakeT += rawDt * 34;
  if (trauma > 0) trauma = Math.max(0, trauma - rawDt * 1.95);
  if (toastTimer > 0) { toastTimer -= rawDt; if (toastTimer <= 0) ui.toast.style.opacity = '0'; }
  if (vignetteTimer > 0 && ui.vignette) { vignetteTimer -= rawDt; if (vignetteTimer <= 0) ui.vignette.style.opacity = '0'; }
  if (shockTimer > 0) {
    shockTimer -= rawDt;
    const pr = 1 - Math.max(0, shockTimer / 0.48);
    shockRing.scale.setScalar(1 + pr * 11);
    shockRing.material.opacity = (1 - pr) * 0.9;
    if (shockTimer <= 0) shockRing.visible = false;
  }

  const shakeAmp = save.reduceShake ? 0 : trauma * trauma;
  const shakeX = shakeAmp > 0.001 ? Math.sin(shakeT * 1.7) * shakeAmp * 0.48 : 0;
  const shakeY = shakeAmp > 0.001 ? Math.sin(shakeT * 2.3) * shakeAmp * 0.36 : 0;
  const shakeRoll = shakeAmp > 0.001 ? Math.sin(shakeT * 1.1) * shakeAmp * 0.045 : 0;

  if (hitStop > 0) {
    hitStop = Math.max(0, hitStop - rawDt);
    // Aplica apenas o offset de tremor sobre o rig limpo (nunca acumula deriva!)
    camera.position.set(camRigX + shakeX, camRigY + shakeY, camRigZ);
    return;
  }

  const dt = rawDt;
  // Executa ação pendente do buffer quando sair do hit-stop
  if (mode === 'playing' && bufferedAction && bufferedAction !== 'jump') {
    const act = bufferedAction;
    bufferedAction = null; bufferTimer = 0;
    queueAction(act);
  }

  const spdRatio = (speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED);
  const activeSpd = mode === 'playing' ? speed : (mode === 'menu' ? 8 : 0);
  env.scroll(activeSpd * dt, dt, mode === 'playing' ? spdRatio : 0);
  updateAtmosphere();
  updateParticles(dt, activeSpd);

  // Retorno suave do squash & stretch para (1, 1)
  const sqEase = Math.min(1, dt * 13);
  state.squashX += (1 - state.squashX) * sqEase;
  state.squashY += (1 - state.squashY) * sqEase;

  const portrait = H > W;

  if (mode === 'menu') {
    // Turntable épico da heroína no menu!
    heroine.root.position.set(0, 0, 0);
    heroine.root.visible = true;
    heroine.animate(state, dt, time);
    guard.root.visible = false;
    dog.root.visible = false;

    const camAngle = Math.sin(time * 0.35) * 0.32;
    camRigX = Math.sin(camAngle) * 2.2;
    camRigY = 2.35;
    camRigZ = portrait ? 5.6 : 4.5;
    camFov = portrait ? 58 : 50;
    setCamFov(camFov);
    camera.position.set(camRigX, camRigY, camRigZ);
    camera.lookAt(0, 1.35, 0);
    return;
  }

  if (mode === 'gameover') {
    // Mantém heroína, guarda e cachorrinho no local exato da batida!
    heroine.root.position.set(state.x, state.y, 0);
    heroine.root.visible = true;
    heroine.animate(state, dt, time);
    guard.root.visible = true;
    guard.root.position.set(state.x * 0.9 - 0.35, 0, state.guardDist);
    guard.animate(time * 4.5);
    dog.root.visible = true;
    dog.root.position.set(state.x * 0.92 + 0.72, 0, state.guardDist - 0.45);
    dog.animate(time * 6);

    const tgtX = state.x * 0.75 + 0.4;
    const tgtY = 3.2 + state.y * 0.5;
    const tgtZ = portrait ? 7.8 : 6.2;
    camRigX += (tgtX - camRigX) * Math.min(1, dt * 6);
    camRigY += (tgtY - camRigY) * Math.min(1, dt * 6);
    camRigZ += (tgtZ - camRigZ) * Math.min(1, dt * 6);
    camera.position.set(camRigX + shakeX, camRigY + shakeY, camRigZ);
    camera.lookAt(state.x * 0.6, state.y + 1.1, 0);
    camera.rotation.z += shakeRoll;
    return;
  }

  // ================== GAMEPLAY ATIVO ==================
  playElapsed += dt;
  speed = Math.min(MAX_SPEED, BASE_SPEED + distance * 0.0115);
  sfx.setSpeedRatio(spdRatio);
  distance += speed * dt;
  const distBonus = 1 + Math.floor(distance / 500);
  const mult = Math.min(6, distBonus * (state.doublePts > 0 ? 2 : 1));
  score += speed * dt * 0.65 * mult;

  if (state.rolling > 0) state.rolling = Math.max(0, state.rolling - dt);
  if (state.stumble > 0) state.stumble = Math.max(0, state.stumble - dt);
  if (state.invuln > 0) state.invuln = Math.max(0, state.invuln - dt);
  if (state.board > 0) state.board = Math.max(0, state.board - dt);
  if (state.magnet > 0) state.magnet = Math.max(0, state.magnet - dt);
  if (state.doublePts > 0) state.doublePts = Math.max(0, state.doublePts - dt);
  if (state.sneakers > 0) {
    state.sneakers = Math.max(0, state.sneakers - dt);
    heroine.setSuperShoes(state.sneakers > 0);
  }
  if (state.jetpack > 0) {
    state.jetpack = Math.max(0, state.jetpack - dt);
    if (state.jetpack === 0) state.invuln = 1.65;
    if (Math.random() < 0.85) burst(state.x + (Math.random() - 0.5) * 0.35, state.y + 0.55, 0.4, Math.random() > 0.4 ? 0xfb923c : 0xfde047, 1, 2.2, 0.85);
  }

  // Movimento lateral responsivo com inclinação/cabelo
  const targetX = state.lane * LANE_W;
  const prevX = state.x;
  state.x += (targetX - state.x) * Math.min(1, dt * 18.0);
  state.laneVel = (state.x - prevX) / Math.max(dt, 0.001);
  state.runPhase += dt * (speed * 0.48);

  if (!recordCelebrated && startBest > 0 && Math.floor(score) > startBest) {
    recordCelebrated = true;
    sfx.record();
    burst(state.x, state.y + 1.4, -0.5, 0xfde047, 20, 7.5, 0.95);
    showToast('🏆 NOVO RECORDE!', '#fde047');
  }

  const curDistM = Math.floor(distance);
  if (curDistM >= lastDistMission + 10) {
    recordMission('dist', curDistM - lastDistMission);
    lastDistMission = curDistM;
  }

  // Reseta indicadores aéreos de trem expresso
  const laneExpress = [false, false, false];

  // Obstáculos + física de suporte (rampas, tetos de trem e ledge-mantle!)
  let supportY = 0;
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    const prevZ = o.z;
    o.z += (speed + (o.speed || 0)) * dt;
    o.mesh.position.z = o.z;

    if (o.type === 'train_moving') {
      const pulse = 0.55 + Math.sin(time * 22) * 0.35;
      for (const b of o.mesh.userData.beacons) {
        if (b.material) b.material.opacity = b.isSprite ? pulse : (0.14 + pulse * 0.14);
      }
      if (o.z > -98 && o.z < -12) laneExpress[o.lane + 1] = true;
      if (!o.horned && o.z > -88 && o.z < -24) { o.horned = true; sfx.horn(); }
    }

    if (o.z - o.len > 18) {
      scene.remove(o.mesh);
      if (o.type.startsWith('train')) factory.releaseTrain(o.mesh);
      else factory.releaseBarrier(o.mesh);
      obstacles.splice(i, 1);
      continue;
    }

    // Distance shadow culling: só projeta sombra quem está dentro do frustum!
    if (o.mesh.userData.casters) {
      const inShadow = o.z > -44 && (o.z - o.len) < 8;
      const cs = o.mesh.userData.casters;
      for (let k = 0; k < cs.length; k++) cs[k].castShadow = inShadow;
    }

    const ox = o.lane * LANE_W;
    const dx = Math.abs(state.x - ox);
    if (dx < 1.42) {
      if (o.type === 'train_ramp' && 0 >= o.z && 0 <= o.z + RAMP_LEN) {
        const prog = 1 - (0 - o.z) / RAMP_LEN;
        const ry = Math.max(0, Math.min(TRAIN_H, prog * TRAIN_H));
        if (ry >= supportY - 0.2) supportY = ry;
      }
      if (o.type.startsWith('train') && 0 <= o.z + 0.3 && 0 >= o.z - o.len - 0.15) {
        // Assistência estilo Subway Surfers para subir na borda do vagão ao pular!
        if (state.y >= TRAIN_H - 0.96 && state.vy >= -9) {
          supportY = Math.max(supportY, TRAIN_H);
        } else if (state.y >= TRAIN_H - 0.72) {
          supportY = Math.max(supportY, TRAIN_H);
        }
      }
    }

    // Bônus RASPÃO! em trens e barreiras quando desvia bem perto
    if (!o.closeCalled && prevZ <= 2.4 && o.z >= 0.2 && dx > 1.24 && dx < 3.45 && state.y < 2.9) {
      const worth = o.type === 'train_moving' ? 50 : 25;
      if (o.type === 'train_moving' || (o.type.startsWith('train') && dx < 2.65) || (o.type.startsWith('barrier') && dx < 2.35 && playElapsed > 1.5)) {
        o.closeCalled = true;
        score += worth * mult;
        sfx.closeCall();
        popEl(ui.scoreVal);
        showToast(`⚡ RASPÃO! +${worth * mult}`, '#fde047');
        recordMission('raspao', 1);
      }
    }

    // Colisões contínuas em Z (sem tunelamento em alta velocidade!)
    if (state.jetpack <= 0 && !o.hit && state.invuln <= 0 && dx < 1.24) {
      if (o.type === 'barrier_low') {
        if (prevZ <= 0.55 && o.z >= -0.5 && state.y < 1.05) {
          o.hit = true;
          if (state.board > 0) breakBoard(); else gameOver('Você tropeçou na barreira!');
        }
      } else if (o.type === 'barrier_high') {
        const pTop = state.rolling > 0 ? 0.85 : 2.15;
        if (prevZ <= 0.55 && o.z >= -0.5 && pTop > 1.55 && state.y < 2.95) {
          o.hit = true;
          if (state.board > 0) breakBoard(); else gameOver('Você bateu na placa suspensa!');
        }
      } else if (o.type.startsWith('train')) {
        if (0 <= o.z + 0.45 && 0 >= o.z - o.len - 0.2 && state.y < TRAIN_H - 0.78) {
          const frontal = prevZ <= -0.05 && o.z >= -0.55;
          if (frontal || dx < 0.68) {
            o.hit = true;
            if (state.board > 0) breakBoard();
            else {
              o.z = Math.min(o.z, -0.65);
              o.mesh.position.z = o.z;
              gameOver(o.type === 'train_moving' ? 'O expresso te acertou!' : 'Você bateu de frente no trem!');
            }
          } else {
            stumble();
          }
        }
      }
    }
  }

  state.groundY = supportY;
  wasAirborne = state.airborne;
  if (state.jetpack > 0) {
    state.y += (6.8 - state.y) * Math.min(1, dt * 6);
    state.vy = 0; state.airborne = false; state.coyote = COYOTE_DUR; fastFalling = false;
  } else {
    state.vy -= GRAVITY * dt;
    state.y += state.vy * dt;
    if (state.y <= state.groundY) {
      state.y = state.groundY;
      if (wasAirborne && state.vy < -5) {
        if (fastFalling) {
          state.squashX = 1.32; state.squashY = 0.7;
          addTrauma(0.22);
          sfx.land(true);
          burst(state.x, state.groundY + 0.1, 0.2, 0xe2e8f0, 10, 4.8, 0.8);
        } else {
          state.squashX = 1.18; state.squashY = 0.82;
          addTrauma(0.08);
          sfx.land(false);
          burst(state.x, state.groundY + 0.1, 0.2, 0xdbeafe, 6, 3.2, 0.68);
        }
      }
      fastFalling = false;
      state.vy = 0; state.airborne = false; state.coyote = COYOTE_DUR;
      if (state.rollQueued) { state.rolling = ROLL_DUR; state.rollQueued = false; }
      if (bufferTimer > 0 && bufferedAction === 'jump') {
        bufferedAction = null; bufferTimer = 0; doJump();
      }
    } else {
      state.airborne = true;
      if (state.coyote > 0) state.coyote = Math.max(0, state.coyote - dt);
    }
  }
  if (bufferTimer > 0) { bufferTimer -= dt; if (bufferTimer <= 0) bufferedAction = null; }

  // Atualiza posição & animação 3D dos personagens (nunca some totalmente na invulnerabilidade!)
  heroine.root.position.set(state.x, state.y, 0);
  heroine.root.visible = true;
  heroine.animate(state, dt, time);

  // Guarda + Cachorrinho: ficam mais recuados na corrida normal para liberar a visão da heroína!
  const gTarget = state.stumble > 0 ? 1.85 : (playElapsed < 1.6 ? 3.55 : 5.15);
  state.guardDist += (gTarget - state.guardDist) * Math.min(1, dt * 1.9);
  guard.root.visible = state.guardDist < 7.0;
  guard.root.position.set(state.x * 0.9 - 0.55, state.jetpack > 0 ? 0 : Math.min(state.y * 0.4, 0.2), state.guardDist);
  guard.animate(state.runPhase + 0.8);
  if (guard.beam) {
    guard.beam.visible = state.guardDist < 4.4 && state.jetpack <= 0;
    guard.beamMat.opacity = Math.max(0, Math.min(0.11, (4.4 - state.guardDist) * 0.06));
  }

  dog.root.visible = state.guardDist < 7.0;
  dog.root.position.set(state.x * 0.94 + 0.78, 0, state.guardDist - 0.5);
  dog.animate(state.runPhase + 0.2);

  // Poeira sutil nos pés
  if (!state.airborne && state.jetpack <= 0 && Math.random() < 0.2) {
    const sk = BOARD_SKINS.find(s => s.id === save.activeBoard) || BOARD_SKINS[0];
    burst(state.x + (Math.random() - 0.5) * 0.36, state.groundY + 0.08, 0.25, state.board > 0 ? sk.glow : 0xdbeafe, 1, 1.5, 0.55);
  }

  // Moedas (1 único InstancedMesh draw call + detecção contínua em Z!)
  const magOn = state.magnet > 0;
  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i];
    const prevCZ = c.z;
    c.z += speed * dt;
    c.phase += dt * 4.5;
    c.rotY += dt * 3.6;
    if (magOn && c.z > -26 && c.z < 2) c.magneted = true;
    if (c.magneted) {
      const mPull = Math.min(1, dt * 18);
      c.x += (state.x - c.x) * mPull;
      c.y += (state.y + 1.0 - c.y) * mPull;
      c.z += (0 - c.z) * mPull;
    }
    if (c.z > 12) { coins.splice(i, 1); continue; }
    const hitZ = c.magneted ? (c.z > -2.0 && c.z < 2.0) : (prevCZ <= 1.25 && c.z >= -1.35);
    if (hitZ && Math.abs(state.x - c.x) < 1.4 && Math.abs(state.y + 1.0 - c.y) < 1.9) {
      runCoins++; score += 10 * mult; sfx.coin();
      recordMission('coin', 1);
      popEl(ui.coinsVal);
      ui.coinsVal.style.color = sfx.combo >= 5 ? '#fde047' : '#ffffff';
      burst(c.x, c.y, 0, 0xfde047, 5, 3.6, 0.72);
      coins.splice(i, 1);
    }
  }
  syncCoinsMesh();

  // Power-ups (com pool + detecção contínua em Z!)
  for (let i = powerups.length - 1; i >= 0; i--) {
    const pu = powerups[i];
    const prevPZ = pu.z;
    pu.z += speed * dt; pu.phase += dt * 3.8;
    pu.mesh.position.set(pu.lane * LANE_W, pu.y + Math.sin(pu.phase) * 0.28, pu.z);
    pu.mesh.rotation.y += dt * 2.4;
    if (pu.z > 12) { scene.remove(pu.mesh); factory.releasePowerup(pu.mesh); powerups.splice(i, 1); continue; }
    if (prevPZ <= 1.35 && pu.z >= -1.45 && Math.abs(state.x - pu.lane * LANE_W) < 1.5 && Math.abs(state.y + 1.0 - pu.y) < 2.15) {
      sfx.powerup(); addTrauma(0.14);
      recordMission('powerup', 1);
      burst(pu.lane * LANE_W, pu.y, 0, 0x38bdf8, 14, 5.8, 0.85);
      if (pu.kind === 'magnet') { state.magnet = 11; showToast('🧲 IMÃ DE MOEDAS!', '#f87171'); }
      else if (pu.kind === 'sneakers') { state.sneakers = 11; heroine.setSuperShoes(true); showToast('👟 SUPER TÊNIS!', '#4ade80'); }
      else if (pu.kind === 'double') { state.doublePts = 13; showToast('⭐ PONTOS 2x!', '#fde047'); }
      else if (pu.kind === 'jetpack') { state.jetpack = 7.5; state.rolling = 0; spawnJetpackCoins(-18); showToast('🚀 JETPACK!', '#fb923c'); }
      else if (pu.kind === 'board') { boardsLeft++; ui.boardCount.textContent = boardsLeft; showToast('🛹 +1 PRANCHA!', '#67e8f9'); }
      scene.remove(pu.mesh); factory.releasePowerup(pu.mesh); powerups.splice(i, 1);
    }
  }

  // Chevrons aéreos de alerta de trem expresso por faixa
  const warnPulse = 0.4 + Math.abs(Math.sin(time * 14)) * 0.55;
  for (let l = 0; l < 3; l++) {
    const show = laneExpress[l];
    env.laneWarns[l].visible = show;
    if (show) {
      env.laneWarns[l].position.y = 4.95 + Math.sin(time * 16) * 0.16;
      env.laneWarnMats[l].opacity = warnPulse;
    }
  }

  // Passos sutis sincronizados ao ritmo quando no chão (sem poluir durante prancha/jetpack/rolamento)
  if (!state.airborne && state.jetpack <= 0 && state.board <= 0 && state.rolling <= 0) {
    const strideSign = Math.sin(state.runPhase) >= 0 ? 1 : -1;
    if (strideSign !== lastStrideSign) {
      lastStrideSign = strideSign;
      sfx.footstep();
    }
  }

  // Aviso sonoro discreto nos últimos 2 segundos de Jetpack ou Prancha
  const expT = state.jetpack > 0 && state.jetpack <= 2.1 ? state.jetpack : (state.board > 0 && state.board <= 2.1 ? state.board : 0);
  if (expT > 0) {
    const sec = Math.ceil(expT);
    if (sec !== lastWarnSec && sec <= 2) { lastWarnSec = sec; sfx.warnTick(); }
  } else {
    lastWarnSec = -1;
  }

  // Spawn contínuo
  lastPatternZ += speed * dt;
  while (lastPatternZ > -VIEW_DIST - 15) {
    if (state.jetpack > 1.8) { lastPatternZ -= 30; spawnJetpackCoins(lastPatternZ + 20); }
    else lastPatternZ -= spawnWave(lastPatternZ);
  }

  // Câmera limpa (rig separado do offset de tremor!) com swoop suave + FOV Warp + Banking
  const desiredFov = (portrait ? 70 : 60) + spdRatio * 12 + (state.jetpack > 0 ? 7 : 0);
  camFov += (desiredFov - camFov) * Math.min(1, dt * 6);
  setCamFov(camFov);

  const targetBank = -Math.max(-0.08, Math.min(0.08, state.laneVel * 0.007));
  camBank += (targetBank - camBank) * Math.min(1, dt * 9);

  const targetCamX = state.x * 0.68;
  const targetCamY = Math.min(9.9, (portrait ? 5.25 : 4.9) + state.y * 0.62 + (state.jetpack > 0 ? 1.2 : 0));
  const targetCamZ = portrait ? 9.1 : 7.5;
  camRigX += (targetCamX - camRigX) * Math.min(1, dt * 10);
  camRigY += (targetCamY - camRigY) * Math.min(1, dt * 9);
  camRigZ += (targetCamZ - camRigZ) * Math.min(1, dt * 6);

  camera.position.set(camRigX + shakeX, camRigY + shakeY, camRigZ);
  camera.lookAt(state.x * 0.44, 1.9 + state.y * 0.55, -14);
  camera.rotation.z += camBank + shakeRoll;

  // HUD
  ui.scoreVal.textContent = Math.floor(score).toLocaleString('pt-BR');
  ui.coinsVal.textContent = runCoins.toLocaleString('pt-BR');
  ui.multBadge.textContent = `x${mult}`;
  if (ui.distHud) ui.distHud.textContent = `${Math.floor(distance)} m`;
  if (ui.comboBadge) {
    const comboActive = sfx.combo >= 4 && (performance.now() - sfx.lastCoinMs) < 750;
    ui.comboBadge.classList.toggle('hidden', !comboActive);
    if (comboActive) ui.comboBadge.textContent = `🔥 x${sfx.combo}`;
  }
  renderPowHud();
}

function diffSpeedRatio(spd) { return Math.max(0, Math.min(1, (spd - BASE_SPEED) / (MAX_SPEED - BASE_SPEED))); }

let lastPowSig = '';
function renderPowHud() {
  const items = [
    { k: 'jet', i: '🚀', l: 'JET', t: state.jetpack, m: powDur('jetpack'), c: 'bg-orange-400' },
    { k: 'mag', i: '🧲', l: 'IMÃ', t: state.magnet, m: powDur('magnet'), c: 'bg-rose-400' },
    { k: 'snk', i: '👟', l: 'TÊNIS', t: state.sneakers, m: powDur('sneakers'), c: 'bg-emerald-400' },
    { k: 'dbl', i: '⭐', l: '2x', t: state.doublePts, m: powDur('double'), c: 'bg-amber-300' },
    { k: 'brd', i: '🛡️', l: 'PRANCHA', t: state.board, m: 26, c: 'bg-cyan-300' },
  ].filter(x => x.t > 0);
  const sig = items.map(x => `${x.k}:${Math.ceil(x.t * 4)}`).join('|');
  if (sig === lastPowSig) return;
  lastPowSig = sig;
  ui.powerupBar.innerHTML = items.map(it => `
    <div class="hud-glass pow-pill">
      <span style="font-size:14px;line-height:1;">${it.i}</span>
      <div style="flex:1;min-width:0;">
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;line-height:1;">
          <span>${it.l}</span>
          <span class="mono" style="color:#e0f2fe;">${Math.ceil(it.t)}s</span>
        </div>
        <div class="pow-track">
          <div class="pow-fill ${it.c}" style="width:${Math.max(0, Math.min(100, (it.t / it.m) * 100))}%"></div>
        </div>
      </div>
    </div>`).join('');
}

// Loop principal com THREE.Timer (r183+) e fallback seguro
const timer = new THREE.Timer();
timer.connect(document);

renderer.setAnimationLoop(() => {
  if (contextLost) return;
  timer.update();
  const dt = Math.min(0.05, Math.max(0.001, timer.getDelta()));
  update(dt);
  renderer.render(scene, camera);
});

resetRun();
