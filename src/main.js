import * as THREE from 'three';
import { ASSETS } from './assets.js';
import { createTextures } from './textures.js';
import { SoundEngine } from './audio.js';
import { buildHeroine, buildGuard, buildDog, BOARD_SKINS } from './characters.js';
import { createSkyDome, createEnvironment, createAssetFactories, LANE_W, TRAIN_W, TRAIN_H, RAMP_LEN } from './world.js';

// ================== UI & SAVE ==================
const $ = (id) => document.getElementById(id);
const ui = {
  hud: $('hud'), scoreVal: $('scoreVal'), coinsVal: $('coinsVal'), bestHud: $('bestHud'), multBadge: $('multBadge'),
  boardBtn: $('boardBtn'), boardCount: $('boardCount'),
  musicBtn: $('musicBtn'), muteBtn: $('muteBtn'), pauseBtn: $('pauseBtn'),
  powerupBar: $('powerupBar'), touchControls: $('touchControls'),
  btnLeft: $('btnLeft'), btnRight: $('btnRight'), btnRoll: $('btnRoll'), btnJump: $('btnJump'),
  toast: $('toast'), toastText: $('toastText'),
  startOverlay: $('startOverlay'), pauseOverlay: $('pauseOverlay'), gameOverOverlay: $('gameOverOverlay'),
  shopOverlay: $('shopOverlay'), shopGrid: $('shopGrid'), shopCoins: $('shopCoins'),
  bankCoins: $('bankCoins'), bestStart: $('bestStart'), portraitChip: $('portraitChip'),
  playBtn: $('playBtn'), openShopBtn: $('openShopBtn'), closeShopBtn: $('closeShopBtn'),
  resumeBtn: $('resumeBtn'), restartPauseBtn: $('restartPauseBtn'), menuBtn: $('menuBtn'),
  retryBtn: $('retryBtn'), endShopBtn: $('endShopBtn'),
  newRecordBadge: $('newRecordBadge'), crashReason: $('crashReason'),
  endScore: $('endScore'), endCoins: $('endCoins'), endBest: $('endBest'),
  endDist: $('endDist'), endSpeed: $('endSpeed'), endBank: $('endBank'),
};

ui.portraitChip.innerHTML = `<img src="${ASSETS.portrait}" alt="Retrato cartoon" class="w-full h-full object-cover object-top" />`;

const STORE_KEY = 'trilho_rush_pro_v1';
let save = { best: 0, coins: 0, ownedBoards: ['neon'], activeBoard: 'neon' };
try {
  const raw = localStorage.getItem(STORE_KEY);
  if (raw) save = { ...save, ...JSON.parse(raw) };
} catch (_) {}
function persist() { try { localStorage.setItem(STORE_KEY, JSON.stringify(save)); } catch (_) {} }

const sfx = new SoundEngine();

// ================== SETUP THREE.JS ==================
const canvas = $('gameCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const fog = new THREE.FogExp2(0x8fd8ff, 0.0068);
scene.fog = fog;

const camera = new THREE.PerspectiveCamera(62, 1, 0.4, 340);

// Iluminação vibrante com sombras suaves reais
const hemi = new THREE.HemisphereLight(0xdff6ff, 0x64748b, 1.05);
scene.add(hemi);

const sunLight = new THREE.DirectionalLight(0xfff6dc, 1.85);
sunLight.position.set(16, 28, 18);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 90;
sunLight.shadow.camera.left = -22;
sunLight.shadow.camera.right = 22;
sunLight.shadow.camera.top = 24;
sunLight.shadow.camera.bottom = -24;
sunLight.shadow.bias = -0.0006;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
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
applyBoardSkin();

// Onda de choque 3D ao quebrar prancha
const shockRing = new THREE.Mesh(
  new THREE.TorusGeometry(1.0, 0.14, 10, 28),
  new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0 })
);
shockRing.rotation.x = Math.PI * 0.5;
shockRing.visible = false;
scene.add(shockRing);
let shockTimer = 0;

// ================== POOL DE PARTÍCULAS 3D ==================
const pGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
const particles = [];
function burst(x, y, z, color, count = 10, spread = 6) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 }));
    m.position.set(x, y, z);
    const s = 0.7 + Math.random() * 1.1;
    m.scale.setScalar(s);
    scene.add(m);
    const a = Math.random() * Math.PI * 2;
    const sp = (0.35 + Math.random() * 0.8) * spread;
    particles.push({
      mesh: m,
      vx: Math.cos(a) * sp,
      vy: (0.4 + Math.random() * 1.1) * spread,
      vz: Math.sin(a) * sp,
      life: 0, max: 0.35 + Math.random() * 0.35,
    });
  }
}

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
const MAX_SPEED = 52;
const GRAVITY = 48;
const JUMP_VEL = 17.5;
const SUPER_JUMP_VEL = 24.2;
const VIEW_DIST = 165;
const ROLL_DUR = 0.68;

let mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'
let time = 0, distance = 0, score = 0, runCoins = 0, speed = BASE_SPEED;
let boardsLeft = 3, shake = 0, toastTimer = 0, lastPatternZ = -35;
let lastTapMs = 0, hitStop = 0, camBank = 0, camFov = 62;
let bufferedAction = null, bufferTimer = 0;

const state = {
  mode: 'menu', lane: 0, prevLane: 0, x: 0, laneVel: 0, y: 0, vy: 0, groundY: 0,
  airborne: false, rolling: 0, rollDur: ROLL_DUR, rollQueued: false,
  stumble: 0, invuln: 0, guardDist: 3.1, runPhase: 0,
  board: 0, magnet: 0, sneakers: 0, jetpack: 0, doublePts: 0,
};

let obstacles = []; // { type, lane, z, len, mesh, speed, horned, hit, closeCalled }
let coins = [];     // { x, y, z, mesh, phase, magneted }
let powerups = [];  // { kind, lane, y, z, mesh, phase }

function clearEntities() {
  for (const o of obstacles) scene.remove(o.mesh);
  for (const c of coins) scene.remove(c.mesh);
  for (const p of powerups) scene.remove(p.mesh);
  obstacles = []; coins = []; powerups = [];
}

function showToast(text, color = '#fde047') {
  ui.toastText.textContent = text;
  ui.toastText.style.color = color;
  ui.toast.style.opacity = '1';
  toastTimer = 1.15;
}

// ================== SPAWNER GARANTIDAMENTE JUSTO ==================
function addCoinLine(lane, zStart, count, spacing = 2.6, y = 0.95, arc = 0) {
  const cx = lane * LANE_W;
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0;
    const mesh = factory.makeCoin();
    const cy = y + (arc > 0 ? Math.sin(t * Math.PI) * arc : 0);
    const cz = zStart - i * spacing;
    mesh.position.set(cx, cy, cz);
    scene.add(mesh);
    coins.push({ x: cx, y: cy, z: cz, mesh, phase: i * 0.45, magneted: false });
  }
}

function maybePowerup(lane, z, y = 1.25) {
  if (Math.random() > 0.28) return;
  const r = Math.random();
  const kind = r < 0.26 ? 'magnet' : r < 0.52 ? 'sneakers' : r < 0.72 ? 'double' : r < 0.9 ? 'jetpack' : 'board';
  const mesh = factory.makePowerup(kind);
  mesh.position.set(lane * LANE_W, y, z);
  scene.add(mesh);
  powerups.push({ kind, lane, y, z, mesh, phase: Math.random() * Math.PI * 2 });
}

function addTrain(type, lane, zFront, len, pal, speedExtra = 0) {
  const mesh = factory.makeTrain(type, len, pal);
  mesh.position.set(lane * LANE_W, 0, zFront);
  scene.add(mesh);
  obstacles.push({ type, lane, z: zFront, len, mesh, speed: speedExtra, horned: false, hit: false, closeCalled: false });
}

function addBarrier(type, lane, z) {
  const mesh = factory.makeBarrier(type);
  mesh.position.set(lane * LANE_W, 0, z);
  scene.add(mesh);
  obstacles.push({ type, lane, z, len: 0.9, mesh, speed: 0, hit: false, closeCalled: false });
}

function spawnWave(zBase) {
  // zBase é negativo (longe em -Z)
  const lanes = [-1, 0, 1];
  const shuf = (a) => a.slice().sort(() => Math.random() - 0.5);
  const pat = Math.floor(Math.random() * 7);
  const diff = Math.min(1, distance / 1300);
  const rp = () => Math.floor(Math.random() * 3);

  if (pat === 0) {
    addTrain('train_ramp', 0, zBase - RAMP_LEN, 18, rp());
    addCoinLine(0, zBase - RAMP_LEN - 2, 6, 2.7, TRAIN_H + 1.0);
    maybePowerup(0, zBase - RAMP_LEN - 10, TRAIN_H + 1.35);
    addBarrier('barrier_low', -1, zBase - 6);
    addBarrier('barrier_high', 1, zBase - 6);
    addCoinLine(-1, zBase - 3, 4, 2.4, 0.95, 2.2);
    return 34;
  }
  if (pat === 1) {
    const safe = lanes[Math.floor(Math.random() * 3)];
    for (const l of lanes) if (l !== safe) addTrain('train', l, zBase, 15, rp());
    const bt = Math.random() > 0.45 ? 'barrier_low' : 'barrier_high';
    addBarrier(bt, safe, zBase - 6);
    addCoinLine(safe, zBase - 2, 5, 2.6, 0.95, bt === 'barrier_low' ? 2.2 : 0);
    maybePowerup(safe, zBase - 16, 1.25);
    return 30;
  }
  if (pat === 2) {
    const [lm, lc, lb] = shuf(lanes);
    addTrain('train_moving', lm, zBase - 24, 15, 0, 16 + diff * 15);
    addCoinLine(lc, zBase, 6, 2.6, 0.95);
    addBarrier('barrier_low', lb, zBase - 4);
    addBarrier('barrier_high', lb, zBase - 16);
    maybePowerup(lc, zBase - 18, 1.25);
    return 32;
  }
  if (pat === 3) {
    const ord = shuf(lanes);
    addBarrier('barrier_low', ord[0], zBase);
    addBarrier('barrier_low', ord[1], zBase);
    addCoinLine(ord[2], zBase + 2, 5, 2.4, 0.95);
    addBarrier('barrier_high', ord[2], zBase - 13);
    addBarrier('barrier_high', ord[0], zBase - 13);
    addCoinLine(ord[1], zBase - 11, 4, 2.4, 0.95);
    maybePowerup(ord[1], zBase - 22, 1.25);
    return 30;
  }
  if (pat === 4) {
    const side = Math.random() > 0.5 ? 1 : -1;
    addTrain('train_ramp', side, zBase - RAMP_LEN, 14, rp());
    addTrain('train', 0, zBase - RAMP_LEN - 12, 16, rp());
    addTrain('train', -side, zBase - 4, 14, rp());
    addCoinLine(side, zBase - RAMP_LEN - 1, 5, 2.5, TRAIN_H + 1.0);
    addCoinLine(0, zBase - RAMP_LEN - 14, 5, 2.6, TRAIN_H + 1.0);
    maybePowerup(0, zBase - RAMP_LEN - 20, TRAIN_H + 1.35);
    return 42;
  }
  if (pat === 5) {
    const rl = lanes[Math.floor(Math.random() * 3)];
    addTrain('train_ramp', rl, zBase - RAMP_LEN, 16, rp());
    addCoinLine(rl, zBase - RAMP_LEN - 2, 5, 2.6, TRAIN_H + 1.0);
    for (const l of lanes) if (l !== rl) {
      if (Math.random() < 0.55) addBarrier('barrier_low', l, zBase - 5);
      else addTrain('train', l, zBase - 4, 14, rp());
    }
    return 33;
  }
  const free = lanes[Math.floor(Math.random() * 3)];
  addCoinLine(free, zBase, 8, 2.5, 0.95);
  for (const l of lanes) if (l !== free) {
    addTrain(diff > 0.25 && Math.random() < 0.5 ? 'train_moving' : 'train', l, zBase - (diff > 0.25 ? 18 : 4), 14, rp(), diff > 0.25 ? 14 + diff * 12 : 0);
  }
  maybePowerup(free, zBase - 10, 1.25);
  return 30;
}

function spawnJetpackCoins(zStart) {
  for (let i = 0; i < 3; i++) addCoinLine(i - 1, zStart - i * 15, 6, 2.3, 6.8);
}

// ================== LOJA DE PRANCHAS ==================
function renderShop() {
  ui.shopCoins.textContent = save.coins.toLocaleString('pt-BR');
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
      } else {
        sfx.stumble(); return;
      }
      persist(); applyBoardSkin(); renderShop(); syncMeta();
    });
  });
}

// ================== FLUXO ==================
function syncMeta() {
  ui.bankCoins.textContent = save.coins.toLocaleString('pt-BR');
  ui.bestStart.textContent = save.best.toLocaleString('pt-BR');
  ui.bestHud.textContent = save.best.toLocaleString('pt-BR');
  ui.boardCount.textContent = boardsLeft;
}

function resetRun() {
  clearEntities();
  distance = 0; score = 0; runCoins = 0; speed = BASE_SPEED;
  boardsLeft = 3; shake = 0; hitStop = 0; shockTimer = 0;
  bufferedAction = null; bufferTimer = 0;

  state.lane = 0; state.prevLane = 0; state.x = 0; state.laneVel = 0;
  state.y = 0; state.vy = 0; state.groundY = 0; state.airborne = false;
  state.rolling = 0; state.rollQueued = false; state.stumble = 0; state.invuln = 0;
  state.guardDist = 3.0; state.runPhase = 0;
  state.board = 0; state.magnet = 0; state.sneakers = 0; state.jetpack = 0; state.doublePts = 0;
  heroine.setSuperShoes(false);
  shockRing.visible = false;

  addCoinLine(0, -14, 5, 2.6, 0.95);
  lastPatternZ = -34;
  while (lastPatternZ > -VIEW_DIST - 30) lastPatternZ -= spawnWave(lastPatternZ);
  syncMeta();
}

function startGame() {
  sfx.ensure();
  resetRun();
  mode = 'playing'; state.mode = 'playing';
  sfx.startBeat();
  ui.startOverlay.classList.add('hidden');
  ui.pauseOverlay.classList.add('hidden');
  ui.gameOverOverlay.classList.add('hidden');
  ui.shopOverlay.classList.add('hidden');
  ui.touchControls.classList.remove('hidden');
  ui.hud.style.opacity = '1';
  showToast('VAI!', '#4ade80');
}

function togglePause() {
  if (mode === 'playing') {
    mode = 'paused'; state.mode = 'paused'; sfx.stopBeat();
    ui.pauseOverlay.classList.remove('hidden'); ui.touchControls.classList.add('hidden');
  } else if (mode === 'paused') {
    mode = 'playing'; state.mode = 'playing'; sfx.startBeat();
    ui.pauseOverlay.classList.add('hidden'); ui.touchControls.classList.remove('hidden');
  }
}

function goMenu() {
  mode = 'menu'; state.mode = 'menu'; sfx.stopBeat();
  ui.hud.style.opacity = '0';
  ui.pauseOverlay.classList.add('hidden'); ui.gameOverOverlay.classList.add('hidden');
  ui.shopOverlay.classList.add('hidden'); ui.touchControls.classList.add('hidden');
  ui.startOverlay.classList.remove('hidden');
  resetRun();
}

function gameOver(reason) {
  mode = 'gameover'; state.mode = 'gameover';
  sfx.stopBeat(); sfx.crash(); shake = 0.72; hitStop = 0.08;
  burst(state.x, state.y + 1.1, 0, 0xfde047, 22, 8.5);
  ui.touchControls.classList.add('hidden');

  const finalScore = Math.floor(score);
  const isRec = finalScore > save.best;
  if (isRec) save.best = finalScore;
  save.coins += runCoins;
  persist();

  ui.endScore.textContent = finalScore.toLocaleString('pt-BR');
  ui.endCoins.textContent = runCoins.toLocaleString('pt-BR');
  ui.endBest.textContent = save.best.toLocaleString('pt-BR');
  ui.endDist.textContent = `${Math.floor(distance)} m`;
  ui.endSpeed.textContent = `${Math.round(speed * 2.1)} km/h`;
  ui.endBank.textContent = `Banco: ${save.coins.toLocaleString('pt-BR')}`;
  ui.crashReason.textContent = reason;
  ui.newRecordBadge.classList.toggle('hidden', !isRec);
  setTimeout(() => { if (mode === 'gameover') ui.gameOverOverlay.classList.remove('hidden'); }, 420);
}

// ================== AÇÕES COM INPUT BUFFER ==================
function queueAction(act) {
  if (mode !== 'playing') return;
  if (act === 'left') moveLane(-1);
  else if (act === 'right') moveLane(1);
  else if (act === 'jump') {
    if (!doJump()) { bufferedAction = 'jump'; bufferTimer = 0.16; }
  } else if (act === 'roll') doRoll();
  else if (act === 'board') activateBoard();
}

function moveLane(dir) {
  const next = Math.max(-1, Math.min(1, state.lane + dir));
  if (next !== state.lane) {
    state.prevLane = state.lane;
    state.lane = next;
    sfx.lane();
  }
}

function doJump() {
  if (state.jetpack > 0) return true;
  if (state.y <= state.groundY + 0.18) {
    state.rolling = 0; state.rollQueued = false;
    state.vy = state.sneakers > 0 ? SUPER_JUMP_VEL : JUMP_VEL;
    if (state.sneakers > 0) sfx.superJump(); else sfx.jump();
    burst(state.x, state.groundY + 0.12, 0.2, state.sneakers > 0 ? 0x4ade80 : 0xe2e8f0, 8, 3.8);
    return true;
  }
  return false;
}

function doRoll() {
  if (state.jetpack > 0) return;
  if (state.y > state.groundY + 0.28) {
    state.vy = -34; state.rollQueued = true; sfx.roll();
  } else {
    state.rolling = ROLL_DUR; sfx.roll();
    burst(state.x, state.groundY + 0.12, 0.2, 0xcbd5e1, 6, 2.8);
  }
}

function activateBoard() {
  if (state.board > 0) return;
  if (boardsLeft <= 0) { showToast('Sem pranchas!', '#fca5a5'); return; }
  boardsLeft--; state.board = 26; ui.boardCount.textContent = boardsLeft;
  sfx.board();
  const sk = BOARD_SKINS.find(s => s.id === save.activeBoard) || BOARD_SKINS[0];
  burst(state.x, state.y + 0.4, 0, sk.glow, 18, 7);
  showToast(`🛹 ${sk.name.toUpperCase()}!`, '#67e8f9');
}

function breakBoard() {
  state.board = 0; state.invuln = 1.5; shake = 0.6;
  sfx.shieldBreak();
  shockRing.position.set(state.x, state.y + 0.9, 0);
  shockRing.scale.setScalar(1);
  shockRing.material.opacity = 1;
  shockRing.visible = true;
  shockTimer = 0.48;
  burst(state.x, state.y + 1, 0, 0x22d3ee, 26, 9.5);
  showToast('SALVO PELA PRANCHA!', '#67e8f9');
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    if (o.z > -24 && o.z - o.len < 2) { scene.remove(o.mesh); obstacles.splice(i, 1); }
  }
}

function stumble() {
  if (state.invuln > 0 || state.jetpack > 0) return;
  if (state.board > 0) { breakBoard(); return; }
  state.lane = state.prevLane;
  if (state.stumble > 0) { gameOver('O guarda te alcançou!'); return; }
  state.stumble = 4.2; state.invuln = 0.55; state.guardDist = 1.25; shake = 0.4; hitStop = 0.04;
  sfx.stumble();
  burst(state.x, state.y + 1.0, 0, 0xfb923c, 12, 5);
  showToast('CUIDADO! GUARDA PERTO!', '#fb923c');
}

// ================== CONTROLES ==================
window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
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

let tx0 = 0, ty0 = 0, swiped = false;
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'playing') return;
  tx0 = e.clientX; ty0 = e.clientY; swiped = false;
  const now = performance.now();
  if (now - lastTapMs < 260) { queueAction('board'); lastTapMs = 0; } else lastTapMs = now;
});
canvas.addEventListener('pointermove', (e) => {
  if (mode !== 'playing' || swiped || !(e.buttons || e.pointerType === 'touch')) return;
  const dx = e.clientX - tx0, dy = e.clientY - ty0;
  if (Math.abs(dx) > 26 || Math.abs(dy) > 26) {
    swiped = true;
    if (Math.abs(dx) > Math.abs(dy)) queueAction(dx > 0 ? 'right' : 'left');
    else queueAction(dy < 0 ? 'jump' : 'roll');
  }
});

function bindPad(el, act) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.classList.add('pressed'); queueAction(act); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, () => el.classList.remove('pressed')));
}
bindPad(ui.btnLeft, 'left');
bindPad(ui.btnRight, 'right');
bindPad(ui.btnRoll, 'roll');
bindPad(ui.btnJump, 'jump');

ui.playBtn.addEventListener('click', startGame);
ui.retryBtn.addEventListener('click', startGame);
ui.pauseBtn.addEventListener('click', togglePause);
ui.resumeBtn.addEventListener('click', togglePause);
ui.restartPauseBtn.addEventListener('click', startGame);
ui.menuBtn.addEventListener('click', goMenu);
ui.boardBtn.addEventListener('click', () => queueAction('board'));
ui.muteBtn.addEventListener('click', () => {
  const m = sfx.toggleMute();
  ui.muteBtn.textContent = m ? '🔇' : '🔊';
  if (!m && mode === 'playing') sfx.startBeat();
});
ui.musicBtn.addEventListener('click', () => {
  const on = sfx.toggleMusic();
  ui.musicBtn.textContent = on ? '🎵' : '🎶';
  ui.musicBtn.style.opacity = on ? '1' : '0.5';
  if (on && mode === 'playing') sfx.startBeat();
});
ui.openShopBtn.addEventListener('click', () => { renderShop(); ui.shopOverlay.classList.remove('hidden'); });
ui.endShopBtn.addEventListener('click', () => { renderShop(); ui.shopOverlay.classList.remove('hidden'); });
ui.closeShopBtn.addEventListener('click', () => ui.shopOverlay.classList.add('hidden'));
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'playing') togglePause(); });

// ================== CICLO DE ILUMINAÇÃO (Dia → Pôr do sol → Noite neon) ==================
const cSkyDayTop = new THREE.Color(0x0284c7), cSkySunTop = new THREE.Color(0x4c1d95);
const cSkyDayMid = new THREE.Color(0x67d4ff), cSkySunMid = new THREE.Color(0xf97316);
const cSkyDayBot = new THREE.Color(0xfde68a), cSkySunBot = new THREE.Color(0xfda4af);
const cFogDay = new THREE.Color(0x9be0ff), cFogSun = new THREE.Color(0xfdba74);
const cSunDay = new THREE.Color(0xfff6dc), cSunSet = new THREE.Color(0xffb47a);

function updateAtmosphere() {
  const cyc = (distance / 800) % 2;
  const dusk = cyc < 1 ? cyc : 2 - cyc;
  sky.uniforms.topColor.value.copy(cSkyDayTop).lerp(cSkySunTop, dusk * 0.72);
  sky.uniforms.midColor.value.copy(cSkyDayMid).lerp(cSkySunMid, dusk * 0.85);
  sky.uniforms.botColor.value.copy(cSkyDayBot).lerp(cSkySunBot, dusk * 0.65);
  fog.color.copy(cFogDay).lerp(cFogSun, dusk * 0.65);
  sunLight.color.copy(cSunDay).lerp(cSunSet, dusk * 0.75);
  sunLight.intensity = 1.85 - dusk * 0.45;
  env.sun.position.y = 68 - dusk * 44;
  env.sunHalo.position.copy(env.sun.position);
  for (const bm of env.bMats) bm.emissiveIntensity = 0.08 + dusk * 0.62;
}

// ================== UPDATE LOOP ==================
function update(dt) {
  time += dt;
  if (mode === 'paused') return;
  if (hitStop > 0) { hitStop = Math.max(0, hitStop - dt); return; }

  const activeSpd = mode === 'playing' ? speed : (mode === 'menu' ? 8 : 0);
  env.scroll(activeSpd * dt, dt);
  updateAtmosphere();

  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) ui.toast.style.opacity = '0'; }
  if (shake > 0) shake = Math.max(0, shake - dt * 1.9);

  if (shockTimer > 0) {
    shockTimer -= dt;
    const pr = 1 - Math.max(0, shockTimer / 0.48);
    shockRing.scale.setScalar(1 + pr * 11);
    shockRing.material.opacity = (1 - pr) * 0.9;
    if (shockTimer <= 0) shockRing.visible = false;
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life += dt;
    if (pt.life >= pt.max) { scene.remove(pt.mesh); pt.mesh.material.dispose(); particles.splice(i, 1); continue; }
    pt.mesh.position.x += pt.vx * dt;
    pt.mesh.position.y += pt.vy * dt;
    pt.mesh.position.z += (pt.vz + activeSpd * 0.25) * dt;
    pt.mesh.rotation.x += dt * 7;
    pt.mesh.rotation.y += dt * 5;
    pt.vy -= 22 * dt;
    pt.mesh.material.opacity = Math.max(0, 1 - pt.life / pt.max);
  }

  if (mode !== 'playing') {
    // Turntable épico da heroína no menu!
    heroine.root.position.set(0, 0, 0);
    heroine.root.visible = true;
    heroine.animate(state, dt, time);
    guard.root.visible = false;
    dog.root.visible = false;

    const camAngle = Math.sin(time * 0.35) * 0.32;
    const portrait = H > W;
    camera.fov = portrait ? 58 : 50;
    camera.updateProjectionMatrix();
    camera.position.set(Math.sin(camAngle) * 2.2, 2.35, portrait ? 5.6 : 4.5);
    camera.lookAt(0, 1.35, 0);
    return;
  }

  // Aceleração e pontuação
  speed = Math.min(MAX_SPEED, BASE_SPEED + distance * 0.0115);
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
    if (Math.random() < 0.85) burst(state.x + (Math.random() - 0.5) * 0.35, state.y + 0.55, 0.4, Math.random() > 0.4 ? 0xfb923c : 0xfde047, 1, 2.2);
  }

  // Movimento lateral suave com velocidade para inclinação/cabelo
  const targetX = state.lane * LANE_W;
  const prevX = state.x;
  state.x += (targetX - state.x) * Math.min(1, dt * 16.5);
  state.laneVel = (state.x - prevX) / Math.max(dt, 0.001);
  state.runPhase += dt * (speed * 0.48);

  // Obstáculos + física de suporte (rampas e tetos de trem)
  let supportY = 0;
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    const prevZ = o.z;
    o.z += (speed + (o.speed || 0)) * dt;
    o.mesh.position.z = o.z;

    if (o.type === 'train_moving') {
      const pulse = 0.55 + Math.sin(time * 22) * 0.35;
      for (const b of o.mesh.userData.beacons) if (b.material) b.material.opacity = b.isSprite ? pulse : 0.14;
      if (!o.horned && o.z > -62 && o.z < -20) { o.horned = true; sfx.horn(); }
    }

    if (o.z - o.len > 18) { scene.remove(o.mesh); obstacles.splice(i, 1); continue; }

    const ox = o.lane * LANE_W;
    const dx = Math.abs(state.x - ox);
    if (dx < 1.38) {
      // Rampa: local z ∈ [0, RAMP_LEN] -> mundo z ∈ [o.z, o.z + RAMP_LEN]
      if (o.type === 'train_ramp' && 0 >= o.z && 0 <= o.z + RAMP_LEN) {
        const prog = 1 - (0 - o.z) / RAMP_LEN;
        const ry = Math.max(0, Math.min(TRAIN_H, prog * TRAIN_H));
        if (ry >= supportY - 0.2) supportY = ry;
      }
      // Teto do trem: mundo z ∈ [o.z - len, o.z]
      if (o.type.startsWith('train') && 0 <= o.z + 0.25 && 0 >= o.z - o.len - 0.1) {
        if (state.y >= TRAIN_H - 0.72) supportY = Math.max(supportY, TRAIN_H);
      }
    }

    // Bônus RASPÃO! quando desvia rente de um trem expresso
    if (o.type === 'train_moving' && !o.closeCalled && o.z > 0.2 && o.z < 2.2 && dx > 1.25 && dx < 3.6 && state.y < 2.8) {
      o.closeCalled = true;
      score += 50 * mult;
      sfx.closeCall();
      showToast(`⚡ RASPÃO! +${50 * mult}`, '#fde047');
    }

    // Colisões
    if (state.jetpack <= 0 && !o.hit && state.invuln <= 0 && dx < 1.24) {
      if (o.type === 'barrier_low') {
        if (o.z > -0.5 && o.z < 0.55 && state.y < 1.05) {
          o.hit = true;
          if (state.board > 0) breakBoard(); else gameOver('Você tropeçou na barreira!');
        }
      } else if (o.type === 'barrier_high') {
        const pTop = state.rolling > 0 ? 0.85 : 2.15;
        if (o.z > -0.5 && o.z < 0.55 && pTop > 1.52 && state.y < 2.95) {
          o.hit = true;
          if (state.board > 0) breakBoard(); else gameOver('Você bateu na placa suspensa!');
        }
      } else if (o.type.startsWith('train')) {
        if (0 <= o.z + 0.4 && 0 >= o.z - o.len - 0.2 && state.y < TRAIN_H - 0.72) {
          const frontal = prevZ <= -0.15 && o.z > -0.45;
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
  if (state.jetpack > 0) {
    state.y += (6.8 - state.y) * Math.min(1, dt * 6);
    state.vy = 0; state.airborne = false;
  } else {
    state.vy -= GRAVITY * dt;
    state.y += state.vy * dt;
    if (state.y <= state.groundY) {
      state.y = state.groundY; state.vy = 0; state.airborne = false;
      if (state.rollQueued) { state.rolling = ROLL_DUR; state.rollQueued = false; }
      if (bufferTimer > 0 && bufferedAction === 'jump') {
        bufferedAction = null; bufferTimer = 0; doJump();
      }
    } else {
      state.airborne = true;
    }
  }
  if (bufferTimer > 0) { bufferTimer -= dt; if (bufferTimer <= 0) bufferedAction = null; }

  // Atualiza posição & animação 3D dos personagens
  heroine.root.position.set(state.x, state.y, 0);
  heroine.root.visible = !(state.invuln > 0 && Math.floor(time * 18) % 2 === 0);
  heroine.animate(state, dt, time);

  // Guarda + Cachorrinho perseguindo!
  const gTarget = state.stumble > 0 ? 1.55 : 3.6;
  state.guardDist += (gTarget - state.guardDist) * Math.min(1, dt * 1.8);
  guard.root.visible = true;
  guard.root.position.set(state.x * 0.92 - 0.3, state.jetpack > 0 ? 0 : Math.min(state.y * 0.4, 0.2), state.guardDist);
  guard.animate(state.runPhase + 0.8);

  dog.root.visible = true;
  dog.root.position.set(state.x * 0.94 + 0.72, 0, state.guardDist - 0.45);
  dog.animate(state.runPhase + 0.2);

  // Poeira nos pés
  if (!state.airborne && state.jetpack <= 0 && Math.random() < 0.26) {
    const sk = BOARD_SKINS.find(s => s.id === save.activeBoard) || BOARD_SKINS[0];
    burst(state.x + (Math.random() - 0.5) * 0.4, state.groundY + 0.08, 0.25, state.board > 0 ? sk.glow : 0xdbeafe, 1, 1.8);
  }

  // Moedas
  const magOn = state.magnet > 0;
  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i];
    c.z += speed * dt;
    c.phase += dt * 4.5;
    if (magOn && c.z > -26 && c.z < 2) c.magneted = true;
    if (c.magneted) {
      c.x += (state.x - c.x) * Math.min(1, dt * 16);
      c.y += (state.y + 1.0 - c.y) * Math.min(1, dt * 16);
      c.z += (0 - c.z) * Math.min(1, dt * 16);
    }
    c.mesh.position.set(c.x, c.y + Math.sin(c.phase) * 0.14, c.z);
    c.mesh.rotation.y += dt * 3.8;
    if (c.z > 12) { scene.remove(c.mesh); coins.splice(i, 1); continue; }
    if (Math.abs(state.x - c.x) < 1.38 && Math.abs(state.y + 1.0 - c.y) < 1.85 && c.z > -1.3 && c.z < 1.2) {
      runCoins++; score += 10 * mult; sfx.coin();
      burst(c.x, c.y, 0, 0xfde047, 5, 3.8);
      scene.remove(c.mesh); coins.splice(i, 1);
    }
  }

  // Power-ups
  for (let i = powerups.length - 1; i >= 0; i--) {
    const pu = powerups[i];
    pu.z += speed * dt; pu.phase += dt * 3.8;
    pu.mesh.position.set(pu.lane * LANE_W, pu.y + Math.sin(pu.phase) * 0.28, pu.z);
    pu.mesh.rotation.y += dt * 2.4;
    if (pu.z > 12) { scene.remove(pu.mesh); powerups.splice(i, 1); continue; }
    if (Math.abs(state.x - pu.lane * LANE_W) < 1.48 && Math.abs(state.y + 1.0 - pu.y) < 2.1 && pu.z > -1.4 && pu.z < 1.3) {
      sfx.powerup(); burst(pu.lane * LANE_W, pu.y, 0, 0x38bdf8, 14, 6);
      if (pu.kind === 'magnet') { state.magnet = 11; showToast('🧲 IMÃ DE MOEDAS!', '#f87171'); }
      else if (pu.kind === 'sneakers') { state.sneakers = 11; heroine.setSuperShoes(true); showToast('👟 SUPER TÊNIS!', '#4ade80'); }
      else if (pu.kind === 'double') { state.doublePts = 13; showToast('⭐ PONTOS 2x!', '#fde047'); }
      else if (pu.kind === 'jetpack') { state.jetpack = 7.5; state.rolling = 0; spawnJetpackCoins(-18); showToast('🚀 JETPACK!', '#fb923c'); }
      else if (pu.kind === 'board') { boardsLeft++; ui.boardCount.textContent = boardsLeft; showToast('🛹 +1 PRANCHA!', '#67e8f9'); }
      scene.remove(pu.mesh); powerups.splice(i, 1);
    }
  }

  // Spawn contínuo
  lastPatternZ += speed * dt;
  while (lastPatternZ > -VIEW_DIST - 15) {
    if (state.jetpack > 1.8) { lastPatternZ -= 30; spawnJetpackCoins(lastPatternZ + 20); }
    else lastPatternZ -= spawnWave(lastPatternZ);
  }

  // Câmera dinâmica com FOV Warp + Banking + Shake!
  const portrait = H > W;
  const spdRatio = (speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED);
  const desiredFov = (portrait ? 70 : 60) + spdRatio * 12 + (state.jetpack > 0 ? 7 : 0);
  camFov += (desiredFov - camFov) * Math.min(1, dt * 6);
  camera.fov = camFov;
  camera.updateProjectionMatrix();

  const targetBank = -state.laneVel * 0.008;
  camBank += (targetBank - camBank) * Math.min(1, dt * 8);

  const sx = shake > 0 ? (Math.random() - 0.5) * shake * 0.9 : 0;
  const sy = shake > 0 ? (Math.random() - 0.5) * shake * 0.75 : 0;
  const targetCamX = state.x * 0.68;
  const targetCamY = 4.95 + state.y * 0.62 + (state.jetpack > 0 ? 1.4 : 0);
  camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 9) + sx;
  camera.position.y += (targetCamY - camera.position.y) * Math.min(1, dt * 8) + sy;
  camera.position.z = portrait ? 8.6 : 7.4;
  camera.lookAt(state.x * 0.42, 1.9 + state.y * 0.55, -14);
  camera.rotation.z += camBank;

  // HUD
  ui.scoreVal.textContent = Math.floor(score).toLocaleString('pt-BR');
  ui.coinsVal.textContent = runCoins.toLocaleString('pt-BR');
  ui.multBadge.textContent = `x${mult}`;
  renderPowHud();
}

let lastPowSig = '';
function renderPowHud() {
  const items = [
    { k: 'jet', i: '🚀', l: 'JET', t: state.jetpack, m: 7.5, c: 'bg-orange-400' },
    { k: 'mag', i: '🧲', l: 'IMÃ', t: state.magnet, m: 11, c: 'bg-rose-400' },
    { k: 'snk', i: '👟', l: 'TÊNIS', t: state.sneakers, m: 11, c: 'bg-emerald-400' },
    { k: 'dbl', i: '⭐', l: '2x', t: state.doublePts, m: 13, c: 'bg-amber-300' },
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

// Loop principal
let lastTs = 0;
function animate(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  update(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

resetRun();
requestAnimationFrame(animate);
