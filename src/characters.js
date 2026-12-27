import * as THREE from 'three';

export const BOARD_SKINS = [
  { id: 'neon',   name: 'Ciano Neon',   price: 0,   deck: 0x06b6d4, trim: 0x67e8f9, glow: 0x22d3ee },
  { id: 'brasil', name: 'Verde Brasil', price: 100, deck: 0x10b981, trim: 0xfacc15, glow: 0x4ade80 },
  { id: 'fogo',   name: 'Chama Turbo',  price: 250, deck: 0xef4444, trim: 0xf97316, glow: 0xfb923c },
  { id: 'galaxy', name: 'Roxa Galaxy',  price: 350, deck: 0x9333ea, trim: 0xe879f9, glow: 0xc084fc },
  { id: 'ouro',   name: 'Ouro Real',    price: 500, deck: 0xeab308, trim: 0xfef08a, glow: 0xfde047 },
  { id: 'gelo',   name: 'Gelo Ártico',  price: 650, deck: 0x38bdf8, trim: 0xe0f2fe, glow: 0x7dd3fc },
];

export const CHARACTER_SKINS = [
  { id: 'luna', name: 'Luna Clássica', price: 0,   shirt: 0xd1902d, showPrint: true,  hair: 0x2a1e1a, hairHi: 0x47332b, pants: 0xffffff, cuff: 0x1f3f63, shoe: 0x2563eb, stripe: 0xfacc15, pack: 0x0ea5e9, accent: 0xfde047, preview: 'linear-gradient(135deg,#dfa039,#2563eb)' },
  { id: 'bia',  name: 'Bia Cyber',     price: 220, shirt: 0x0891b2, showPrint: false, hair: 0x3b1d5e, hairHi: 0x9333ea, pants: 0x1e293b, cuff: 0x06b6d4, shoe: 0xec4899, stripe: 0x67e8f9, pack: 0xdb2777, accent: 0x22d3ee, preview: 'linear-gradient(135deg,#06b6d4,#ec4899)' },
  { id: 'kai',  name: 'Kai Solar',     price: 380, shirt: 0xdc2626, showPrint: false, hair: 0x1c1917, hairHi: 0x44403c, pants: 0x334155, cuff: 0xf97316, shoe: 0xf59e0b, stripe: 0xfef08a, pack: 0xfacc15, accent: 0xf87171, preview: 'linear-gradient(135deg,#ef4444,#facc15)' },
];

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.52,
    metalness: opts.metalness ?? 0.06,
    ...opts,
  });
}

function makeCapsuleLimb(topR, botR, len, material, cast = true) {
  const geo = new THREE.CylinderGeometry(topR, botR, len, 12);
  const m = new THREE.Mesh(geo, material);
  m.position.y = -len * 0.5;
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

/**
 * Heroína 3D articulada inspirada fielmente na foto enviada:
 * - Pele morena clara quente, olhos castanhos expressivos, bochechas rosadas
 * - Cabelo liso longo escuro com brilho sedoso suave (sem aspecto plástico!) + mochila estilosa
 * - Regata mostarda "Fé, hoje e sempre." + florzinha amarela (skins alternativas na loja!)
 * - Calça jeans azul escura jogger, tênis branco/azul/amarelo e unhas azul-ardósia
 * - Jetpack duplo com chamas + Prancha 3D personalizável!
 */
export function buildHeroine(tex) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = mat(0xd89d72, { roughness: 0.62 });
  const hairMat = mat(0x2a1e1a, { roughness: 0.72, metalness: 0.04 });
  const hairHiMat = mat(0x47332b, { roughness: 0.66, metalness: 0.06 });
  const nailMat = mat(0x4b6e8c, { roughness: 0.25, metalness: 0.22 });
  const jeansMat = mat(0xffffff, { map: tex.denim, roughness: 0.8 });
  const cuffMat = mat(0x1f3f63, { roughness: 0.82 });
  const shirtPlainMat = mat(0xd1902d, { roughness: 0.76 });
  const shirtFrontMat = mat(0xffffff, { map: tex.shirtFront, roughness: 0.72 });
  const shoeWhite = mat(0xf8fafc, { roughness: 0.42 });
  const shoeBlue = mat(0x2563eb, { roughness: 0.4 });
  const shoeYellow = mat(0xfacc15, { roughness: 0.35 });
  const packBodyMat = mat(0x0ea5e9, { roughness: 0.48, metalness: 0.14 });
  const packAccentMat = mat(0xfde047, { roughness: 0.34, metalness: 0.2, emissive: 0xfde047, emissiveIntensity: 0.18 });
  const sneakerGlowMat = mat(0x4ade80, { emissive: 0x22c55e, emissiveIntensity: 0.8, roughness: 0.2 });

  // Quadril (origem da animação vertical/giro)
  const hips = new THREE.Group();
  hips.position.y = 0.92;
  bodyPivot.add(hips);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.21, 0.24, 16), jeansMat);
  pelvis.scale.set(1.04, 1, 0.8);
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Tronco / Regata mostarda com "Fé, hoje e sempre." bem visível na frente
  const torso = new THREE.Group();
  torso.position.y = 0.1;
  hips.add(torso);

  const torsoGeo = new THREE.CylinderGeometry(0.22, 0.2, 0.56, 18);
  const torsoMesh = new THREE.Mesh(torsoGeo, shirtPlainMat);
  torsoMesh.position.y = 0.28;
  torsoMesh.scale.set(1.05, 1, 0.78);
  torsoMesh.castShadow = true;
  torso.add(torsoMesh);

  // Painel frontal curvado com "Fé, hoje e sempre." abraçando o tronco
  const shirtPatch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.224, 0.204, 0.52, 18, 1, true, -Math.PI * 0.34, Math.PI * 0.68),
    shirtFrontMat
  );
  shirtPatch.position.set(0, 0.28, 0.002);
  shirtPatch.scale.set(1.055, 1, 0.79);
  torso.add(shirtPatch);

  // Mochila urbana compacta nas costas (dá silhueta rica durante a corrida!)
  const backpack = new THREE.Group();
  backpack.position.set(0, 0.3, -0.2);
  const packMain = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.14), packBodyMat);
  packMain.castShadow = true;
  backpack.add(packMain);
  const packPocket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.05), packAccentMat);
  packPocket.position.set(0, -0.07, -0.085);
  backpack.add(packPocket);
  for (const s of [-0.14, 0.14]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.24), packBodyMat);
    strap.position.set(s, 0.06, 0.14);
    backpack.add(strap);
  }
  torso.add(backpack);

  // Pescoço
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.18, 12), skinMat);
  neck.position.y = 0.6;
  torso.add(neck);

  // Cabeça cartoon arredondada com rosto mapeado diretamente em +Z (sem cobrir os olhos!)
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.89;
  torso.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.305, 24, 18);
  const headBase = new THREE.Mesh(headGeo, skinMat);
  headBase.scale.set(0.98, 1.02, 0.94);
  headBase.castShadow = true;
  headGroup.add(headBase);

  // Rosto mapeado exatamente no hemisfério +Z (phi = PI/2 no Three.js!)
  const faceGeo = new THREE.SphereGeometry(0.312, 22, 16, Math.PI * 0.22, Math.PI * 0.56, Math.PI * 0.26, Math.PI * 0.5);
  const faceMesh = new THREE.Mesh(faceGeo, mat(0xffffff, { map: tex.face, roughness: 0.52 }));
  faceMesh.scale.set(0.98, 1.02, 0.94);
  headGroup.add(faceMesh);

  // Pálpebra para piscar natural
  const blinkGeo = new THREE.SphereGeometry(0.318, 16, 10, Math.PI * 0.28, Math.PI * 0.44, Math.PI * 0.4, 0.2);
  const blinkMesh = new THREE.Mesh(blinkGeo, skinMat);
  blinkMesh.scale.set(0.98, 1.02, 0.94);
  blinkMesh.visible = false;
  headGroup.add(blinkMesh);

  // Topo do cabelo bem arredondado sem frestas na lateral/trás (fosco sedoso!)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.326, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hairMat
  );
  hairCap.position.set(0, 0.048, -0.052);
  hairCap.rotation.x = -0.36;
  hairCap.scale.set(1.03, 1.0, 1.05);
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  // Cobertura traseira do crânio (elimina qualquer fresta cinza vista de costas!)
  const hairBackCrown = new THREE.Mesh(new THREE.SphereGeometry(0.305, 18, 14), hairMat);
  hairBackCrown.position.set(0, 0.0, -0.085);
  hairBackCrown.scale.set(1.02, 1.0, 0.96);
  hairBackCrown.castShadow = true;
  headGroup.add(hairBackCrown);

  // Tiara/faixa estilosa sobre o topo do cabelo (quebra o visual escuro de costas sem atravessar o cabelo!)
  const hairAccent = new THREE.Mesh(new THREE.TorusGeometry(0.312, 0.026, 8, 24, Math.PI * 1.15), packAccentMat);
  hairAccent.position.set(0, 0.04, 0.01);
  hairAccent.rotation.set(Math.PI * 0.42, 0, -Math.PI * 0.075);
  headGroup.add(hairAccent);

  // Mechas laterais suaves afinando em direção aos ombros
  for (const s of [-1, 1]) {
    const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.34, 6, 10), hairMat);
    sideLock.position.set(s * 0.268, -0.1, 0.04);
    sideLock.rotation.z = s * -0.16;
    sideLock.scale.set(0.84, 1.0, 0.78);
    sideLock.castShadow = false;
    headGroup.add(sideLock);

    const earLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.3, 6, 10), hairHiMat);
    earLock.position.set(s * 0.23, -0.13, -0.095);
    earLock.rotation.z = s * -0.08;
    earLock.scale.set(0.92, 1.0, 0.85);
    headGroup.add(earLock);
  }

  // Cabelo traseiro liso e contínuo em 3 segmentos sobrepostos
  const hairSegs = [];
  let hairParent = headGroup;
  const segSpecs = [
    { rx: 0.265, ry: 0.25, rz: 0.125, y: -0.04, z: -0.19 },
    { rx: 0.23,  ry: 0.23, rz: 0.105, y: -0.21, z: -0.02 },
    { rx: 0.175, ry: 0.19, rz: 0.085, y: -0.19, z: -0.012 },
  ];
  for (let i = 0; i < segSpecs.length; i++) {
    const sp = segSpecs[i];
    const piv = new THREE.Group();
    piv.position.set(0, sp.y, sp.z);
    hairParent.add(piv);

    const drape = new THREE.Mesh(
      new THREE.SphereGeometry(1, 16, 12),
      i === 1 ? hairHiMat : hairMat
    );
    drape.scale.set(sp.rx, sp.ry, sp.rz);
    drape.position.y = -sp.ry * 0.55;
    drape.castShadow = i === 0;
    piv.add(drape);

    if (i < 2) {
      for (const s of [-1, 1]) {
        const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.052 - i * 0.01, 0.24, 5, 8), i === 0 ? hairMat : hairHiMat);
        strand.position.set(s * (0.15 - i * 0.03), -sp.ry * 0.65, 0.01);
        strand.rotation.z = s * -0.05;
        piv.add(strand);
      }
    }

    hairSegs.push(piv);
    hairParent = piv;
  }

  // Braços articulados conectados ao tronco com unhas azuis!
  function buildArm(side) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.255, 0.5, 0);
    torso.add(sh);

    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), skinMat);
    shoulderBall.castShadow = true;
    sh.add(shoulderBall);

    sh.add(makeCapsuleLimb(0.076, 0.068, 0.31, skinMat));

    const elbow = new THREE.Group();
    elbow.position.y = -0.31;
    sh.add(elbow);
    elbow.add(makeCapsuleLimb(0.068, 0.058, 0.28, skinMat));

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat);
    hand.position.y = -0.29;
    hand.castShadow = true;
    elbow.add(hand);

    // Unhas azuis pintadas!
    const nails = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.024, 0.042), nailMat);
    nails.position.set(0, -0.34, 0.045);
    elbow.add(nails);

    return { sh, elbow };
  }
  const armL = buildArm(-1);
  const armR = buildArm(1);

  // Pernas articuladas com calça jeans jogger e tênis branco/azul/amarelo
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.14, -0.04, 0);
    hips.add(hip);

    hip.add(makeCapsuleLimb(0.115, 0.095, 0.44, jeansMat));

    const knee = new THREE.Group();
    knee.position.y = -0.44;
    hip.add(knee);

    const kBall = new THREE.Mesh(new THREE.SphereGeometry(0.094, 10, 8), jeansMat);
    knee.add(kBall);
    knee.add(makeCapsuleLimb(0.092, 0.074, 0.36, jeansMat));

    // Punho elástico da jogger
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.07, 10), cuffMat);
    cuff.position.y = -0.36;
    knee.add(cuff);

    // Tornozelo
    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.08, 10), skinMat);
    ankle.position.y = -0.41;
    knee.add(ankle);

    // Tênis chunky branco + azul + amarelo
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.47, 0.075);
    knee.add(shoeGroup);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.065, 0.31), shoeWhite);
    sole.castShadow = true;
    shoeGroup.add(sole);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.1, 0.24), shoeBlue);
    upper.position.set(0, 0.065, -0.02);
    upper.castShadow = true;
    shoeGroup.add(upper);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.036, 0.16), shoeYellow);
    stripe.position.set(0, 0.06, -0.04);
    shoeGroup.add(stripe);

    const glowPad = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 0.34), sneakerGlowMat);
    glowPad.position.y = -0.04;
    glowPad.visible = false;
    shoeGroup.add(glowPad);

    return { hip, knee, glowPad };
  }
  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // Jetpack duplo nas costas (visível quando ativo)
  const jetpack = new THREE.Group();
  jetpack.position.set(0, 0.32, -0.26);
  jetpack.visible = false;
  torso.add(jetpack);

  const packMat = mat(0xf97316, { metalness: 0.45, roughness: 0.3 });
  const chromeMat = mat(0xe2e8f0, { metalness: 0.85, roughness: 0.2 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92 });
  const flameOuterMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.72 });
  const flames = [];
  for (const s of [-0.14, 0.14]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.095, 0.48, 12), packMat);
    tank.position.x = s;
    tank.castShadow = true;
    jetpack.add(tank);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), chromeMat);
    cap.position.set(s, 0.24, 0);
    jetpack.add(cap);
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.1, 10), chromeMat);
    noz.position.set(s, -0.28, 0);
    jetpack.add(noz);

    const fIn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.55, 10), flameMat);
    fIn.rotation.x = Math.PI;
    fIn.position.set(s, -0.58, 0);
    jetpack.add(fIn);
    const fOut = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.85, 10), flameOuterMat);
    fOut.rotation.x = Math.PI;
    fOut.position.set(s, -0.72, 0);
    jetpack.add(fOut);
    flames.push(fIn, fOut);
  }

  // Prancha 3D Hoverboard debaixo dos pés
  const board = new THREE.Group();
  board.position.y = 0.09;
  board.visible = false;
  root.add(board);

  const deckMat = mat(0x06b6d4, { roughness: 0.25, metalness: 0.4, emissive: 0x0891b2, emissiveIntensity: 0.35 });
  const trimMat = mat(0x67e8f9, { roughness: 0.2, metalness: 0.6, emissive: 0x22d3ee, emissiveIntensity: 0.65 });
  const boardGlowMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.5, side: THREE.DoubleSide });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 1.85), deckMat);
  deck.castShadow = true;
  board.add(deck);
  for (const z of [-0.95, 0.95]) {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.08, 14), trimMat);
    tip.position.z = z;
    board.add(tip);
  }
  const underGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.3), boardGlowMat);
  underGlow.rotation.x = -Math.PI * 0.5;
  underGlow.position.y = -0.06;
  board.add(underGlow);

  // Sombra de contato projetada no chão (essencial para leitura precisa de pulo e rampa!)
  const shadowBlobMat = new THREE.MeshBasicMaterial({
    map: tex.glow,
    color: 0x0f172a,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const shadowBlob = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), shadowBlobMat);
  shadowBlob.rotation.x = -Math.PI * 0.5;
  shadowBlob.position.y = 0.04;
  root.add(shadowBlob);

  // Anel suave de invulnerabilidade (mantém heroína visível em vez de piscar apagando!)
  const invulnRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.055, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.72 })
  );
  invulnRing.rotation.x = Math.PI * 0.5;
  invulnRing.position.y = 0.9;
  invulnRing.visible = false;
  root.add(invulnRing);

  // Aura magnética pulsante 3D quando o Imã está ativo!
  const magnetRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.05, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.65, depthWrite: false })
  );
  magnetRing.rotation.x = Math.PI * 0.5;
  magnetRing.position.y = 1.05;
  magnetRing.visible = false;
  root.add(magnetRing);

  function setBoardSkin(skin) {
    deckMat.color.setHex(skin.deck);
    deckMat.emissive.setHex(skin.deck);
    trimMat.color.setHex(skin.trim);
    trimMat.emissive.setHex(skin.glow);
    boardGlowMat.color.setHex(skin.glow);
  }

  function setCharacterSkin(skin) {
    shirtPlainMat.color.setHex(skin.shirt);
    shirtPatch.visible = !!skin.showPrint;
    hairMat.color.setHex(skin.hair);
    hairHiMat.color.setHex(skin.hairHi);
    jeansMat.color.setHex(skin.pants);
    cuffMat.color.setHex(skin.cuff);
    shoeBlue.color.setHex(skin.shoe);
    shoeYellow.color.setHex(skin.stripe);
    packBodyMat.color.setHex(skin.pack);
    packAccentMat.color.setHex(skin.accent);
    packAccentMat.emissive.setHex(skin.accent);
  }

  return {
    root, bodyPivot, hips, torso, headGroup, blinkMesh, backpack,
    hairSegs, armL, armR, legL, legR,
    jetpack, flames, board, shadowBlob, invulnRing, magnetRing, setBoardSkin, setCharacterSkin,
    setSuperShoes(on) {
      legL.glowPad.visible = on;
      legR.glowPad.visible = on;
    },
    animate(state, dt, time) {
      // Piscar natural
      const blinkOn = (time % 4.2) > 4.06;
      blinkMesh.visible = blinkOn;

      // Sombra de contato acompanha o chão abaixo da heroína
      const heightAbove = Math.max(0, state.y - state.groundY);
      const blobScale = Math.max(0.35, 1.0 - heightAbove * 0.14);
      shadowBlob.position.y = state.groundY - state.y + 0.04;
      shadowBlob.scale.setScalar(blobScale);
      shadowBlobMat.opacity = Math.max(0.12, 0.44 - heightAbove * 0.055);
      shadowBlob.visible = state.mode !== 'menu';

      // Anel de proteção (invulnerabilidade)
      if (state.invuln > 0 && state.mode === 'playing') {
        invulnRing.visible = true;
        const pulse = 1 + Math.sin(time * 20) * 0.12;
        invulnRing.scale.setScalar(pulse);
        invulnRing.material.opacity = 0.35 + Math.sin(time * 18) * 0.25;
      } else {
        invulnRing.visible = false;
      }

      // Aura pulsante do Imã
      if (state.magnet > 0 && state.mode === 'playing') {
        magnetRing.visible = true;
        const mp = (time * 2.2) % 1;
        magnetRing.scale.setScalar(0.65 + mp * 0.9);
        magnetRing.material.opacity = (1 - mp) * 0.65;
      } else {
        magnetRing.visible = false;
      }

      // Squash & stretch visual (não altera hitbox!)
      bodyPivot.scale.set(state.squashX || 1, state.squashY || 1, state.squashX || 1);

      const phase = state.runPhase;
      const sway = Math.max(-0.34, Math.min(0.34, state.laneVel * 0.028));

      if (state.mode === 'menu') {
        // Apresentação carismática girando suavemente de frente pro jogador!
        bodyPivot.rotation.set(0, Math.sin(time * 0.85) * 0.42, 0);
        hips.position.y = 0.92 + Math.abs(Math.sin(time * 3.2)) * 0.04;
        torso.rotation.set(0.05, Math.sin(time * 1.6) * 0.08, 0);
        headGroup.rotation.set(0, Math.sin(time * 1.1) * 0.12, 0);
        armL.sh.rotation.set(-0.2 + Math.sin(time * 3.2) * 0.15, 0, -0.2);
        armL.elbow.rotation.x = -0.5;
        // Acena levemente com a mão direita!
        armR.sh.rotation.set(-0.55, 0, 2.15 + Math.sin(time * 5.4) * 0.25);
        armR.elbow.rotation.x = -0.3;
        legL.hip.rotation.set(0, 0, 0.04); legL.knee.rotation.x = 0.08;
        legR.hip.rotation.set(0, 0, -0.04); legR.knee.rotation.x = 0.08;
        for (let i = 0; i < hairSegs.length; i++) {
          hairSegs[i].rotation.x = 0.08 + Math.sin(time * 3 - i * 0.8) * 0.06;
          hairSegs[i].rotation.z = Math.sin(time * 2 - i * 0.6) * 0.05;
        }
        jetpack.visible = false;
        backpack.visible = true;
        board.visible = false;
        return;
      }

      if (state.mode === 'gameover') {
        // Pose de susto/tropeço dramática no lugar da batida
        bodyPivot.rotation.set(-0.25, Math.PI, Math.sin(time * 18) * 0.05);
        hips.position.y = 0.68;
        torso.rotation.set(0.35, 0, 0);
        headGroup.rotation.set(-0.2, Math.sin(time * 14) * 0.12, 0);
        legL.hip.rotation.set(-0.5, 0, 0.18); legL.knee.rotation.x = 0.85;
        legR.hip.rotation.set(0.25, 0, -0.18); legR.knee.rotation.x = 0.65;
        armL.sh.rotation.set(-0.9, 0, -0.65); armL.elbow.rotation.x = -0.6;
        armR.sh.rotation.set(-0.9, 0, 0.65); armR.elbow.rotation.x = -0.6;
        jetpack.visible = false;
        backpack.visible = true;
        board.visible = false;
        return;
      }

      // Em jogo, vira de costas correndo para -Z!
      jetpack.visible = state.jetpack > 0;
      backpack.visible = state.jetpack <= 0;
      board.visible = state.board > 0;
      if (state.jetpack > 0) {
        flames.forEach((fl, idx) => {
          const k = 0.8 + Math.sin(time * 38 + idx * 1.7) * 0.35;
          fl.scale.set(1, k, 1);
        });
      }

      headGroup.rotation.set(0, -sway * 0.55, 0);

      if (state.rolling > 0) {
        // Rolamento atlético 360° para frente!
        const p = 1 - state.rolling / state.rollDur;
        bodyPivot.rotation.set(-p * Math.PI * 2, Math.PI, sway);
        hips.position.y = 0.56;
        torso.rotation.set(0.65, 0, 0);
        legL.hip.rotation.x = -1.2; legL.knee.rotation.x = 1.6;
        legR.hip.rotation.x = -1.2; legR.knee.rotation.x = 1.6;
        armL.sh.rotation.x = -1.1; armL.elbow.rotation.x = -1.2;
        armR.sh.rotation.x = -1.1; armR.elbow.rotation.x = -1.2;
        hairSegs.forEach(s => { s.rotation.x = 0.55; s.rotation.z = 0; });
        return;
      }

      if (state.board > 0) {
        // Pose estilosa surfando na prancha!
        bodyPivot.rotation.set(0.08, Math.PI - 0.58, sway * 1.35);
        hips.position.y = 1.04 + Math.sin(time * 6) * 0.04;
        torso.rotation.set(0.14, 0.35, -state.laneVel * 0.032);
        legL.hip.rotation.set(-0.25, 0, 0.16); legL.knee.rotation.x = 0.5;
        legR.hip.rotation.set(0.22, 0, -0.16); legR.knee.rotation.x = 0.42;
        armL.sh.rotation.set(0.1, 0, -0.9); armL.elbow.rotation.x = -0.35;
        armR.sh.rotation.set(-0.1, 0, 0.9); armR.elbow.rotation.x = -0.35;
        for (let i = 0; i < hairSegs.length; i++) {
          hairSegs[i].rotation.x = 0.35 + Math.sin(time * 9 - i) * 0.1;
          hairSegs[i].rotation.z = sway * 1.4;
        }
        return;
      }

      if (state.jetpack > 0) {
        bodyPivot.rotation.set(-0.42, Math.PI, sway * 1.2);
        hips.position.y = 0.96 + Math.sin(time * 5) * 0.06;
        torso.rotation.set(0.22, 0, 0);
        legL.hip.rotation.x = 0.35; legL.knee.rotation.x = 0.48;
        legR.hip.rotation.x = 0.18; legR.knee.rotation.x = 0.38;
        armL.sh.rotation.set(-0.35, 0, -0.75);
        armR.sh.rotation.set(-0.35, 0, 0.75);
        hairSegs.forEach((s, i) => { s.rotation.x = 0.52 + Math.sin(time * 16 - i) * 0.14; s.rotation.z = sway * 1.2; });
        return;
      }

      // Corrida normal ou pulo
      bodyPivot.rotation.set(0, Math.PI, sway);
      if (state.airborne) {
        hips.position.y = 0.96;
        torso.rotation.set(0.22, 0, 0);
        legL.hip.rotation.x = -0.72; legL.knee.rotation.x = 1.15;
        legR.hip.rotation.x = 0.38; legR.knee.rotation.x = 0.8;
        armL.sh.rotation.set(-0.85, 0, -0.52); armL.elbow.rotation.x = -0.6;
        armR.sh.rotation.set(0.42, 0, 0.52); armR.elbow.rotation.x = -0.55;
        hairSegs.forEach((s, i) => { s.rotation.x = 0.55 + Math.sin(time * 12 - i) * 0.12; s.rotation.z = sway * 1.1; });
      } else {
        const s = Math.sin(phase);
        const c = Math.cos(phase);
        hips.position.y = 0.9 + Math.abs(c) * 0.1;
        torso.rotation.set(0.2, s * 0.12, state.stumble > 0 ? Math.sin(time * 28) * 0.12 : 0);
        legL.hip.rotation.x = s * 0.88;
        legL.knee.rotation.x = Math.max(0.05, -s * 0.92 + 0.35);
        legR.hip.rotation.x = -s * 0.88;
        legR.knee.rotation.x = Math.max(0.05, s * 0.92 + 0.35);
        armL.sh.rotation.set(-s * 0.85, 0, -0.14);
        armL.elbow.rotation.x = -0.85 - Math.max(0, s) * 0.3;
        armR.sh.rotation.set(s * 0.85, 0, 0.14);
        armR.elbow.rotation.x = -0.85 - Math.max(0, -s) * 0.3;
        // Física orgânica do cabelo liso!
        for (let i = 0; i < hairSegs.length; i++) {
          hairSegs[i].rotation.x = 0.28 + Math.abs(c) * 0.18 + Math.sin(phase * 1.1 - i * 0.85) * 0.1;
          hairSegs[i].rotation.z = -s * 0.06 + sway * (0.9 + i * 0.35);
        }
      }
    },
  };
}

/**
 * Guarda de metrô 3D caricato perseguindo com lanterna iluminada!
 */
export function buildGuard() {
  const root = new THREE.Group();
  root.rotation.y = Math.PI; // correndo para -Z
  const navy = mat(0x1e3a8a, { roughness: 0.72 });
  const darkNavy = mat(0x0f172a, { roughness: 0.78 });
  const skin = mat(0xe2b18c, { roughness: 0.6 });
  const yellow = mat(0xfacc15, { roughness: 0.4 });
  const boot = mat(0x3f2a1d, { roughness: 0.7 });

  const hips = new THREE.Group();
  hips.position.y = 0.88;
  root.add(hips);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), navy);
  belly.scale.set(1.06, 1.12, 1.0);
  belly.position.y = 0.42;
  belly.castShadow = true;
  hips.add(belly);

  // Cinto amarelo utilitário
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.365, 0.1, 16), yellow);
  belt.position.y = 0.16;
  hips.add(belt);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), skin);
  head.position.y = 0.96;
  head.castShadow = true;
  hips.add(head);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.15, 16), darkNavy);
  cap.position.y = 1.18;
  hips.add(cap);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.24), darkNavy);
  brim.position.set(0, 1.12, 0.2);
  hips.add(brim);

  function mkLeg(s) {
    const h = new THREE.Group();
    h.position.set(s * 0.17, 0, 0);
    hips.add(h);
    h.add(makeCapsuleLimb(0.14, 0.11, 0.62, darkNavy));
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.32), boot);
    b.position.set(0, -0.68, 0.06);
    b.castShadow = true;
    h.add(b);
    return h;
  }
  const legL = mkLeg(-1);
  const legR = mkLeg(1);

  const armL = new THREE.Group(); armL.position.set(-0.42, 0.64, 0); hips.add(armL);
  const shL = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), navy); shL.castShadow = true; armL.add(shL);
  armL.add(makeCapsuleLimb(0.1, 0.085, 0.52, navy));
  const armR = new THREE.Group(); armR.position.set(0.46, 0.64, 0); hips.add(armR);
  const shR = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), navy); shR.castShadow = true; armR.add(shR);
  armR.add(makeCapsuleLimb(0.1, 0.085, 0.52, navy));

  // Lanterna com cone de luz volumétrico suave
  const flashBody = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 10), mat(0x334155, { metalness: 0.7 }));
  flashBody.rotation.x = Math.PI * 0.5;
  flashBody.position.set(0.06, -0.48, 0.16);
  armR.add(flashBody);

  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false });
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 2.2, 12, 1, true),
    beamMat
  );
  beam.rotation.x = -Math.PI * 0.5;
  beam.position.set(0.06, -0.48, 1.38);
  armR.add(beam);

  return {
    root, beam, beamMat,
    animate(phase) {
      const s = Math.sin(phase);
      hips.position.y = 0.86 + Math.abs(Math.cos(phase)) * 0.09;
      belly.rotation.z = s * 0.07;
      legL.rotation.x = s * 0.75;
      legR.rotation.x = -s * 0.75;
      armL.rotation.x = -s * 0.7;
      armR.rotation.x = -0.9 + s * 0.25;
    },
  };
}

/**
 * Cachorrinho caramelo/policial fofo correndo atrás junto com o guarda!
 */
export function buildDog() {
  const root = new THREE.Group();
  root.rotation.y = Math.PI;
  const fur = mat(0xc68642, { roughness: 0.75 });
  const dark = mat(0x4a2c15, { roughness: 0.8 });
  const collar = mat(0xef4444, { roughness: 0.4 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.72), fur);
  body.position.y = 0.42;
  body.castShadow = true;
  root.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.32), fur);
  head.position.set(0, 0.64, 0.36);
  head.castShadow = true;
  root.add(head);

  const col = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.14), collar);
  col.position.set(0, 0.55, 0.24);
  root.add(col);

  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.1), dark);
    ear.position.set(s * 0.18, 0.62, 0.34);
    root.add(ear);
  }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.07), dark);
  tail.position.set(0, 0.58, -0.36);
  tail.rotation.x = -0.5;
  root.add(tail);

  const paws = [];
  for (const [x, z] of [[-0.13, 0.24], [0.13, 0.24], [-0.13, -0.24], [0.13, -0.24]]) {
    const pw = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.11), fur);
    pw.position.set(x, 0.16, z);
    pw.castShadow = true;
    root.add(pw);
    paws.push(pw);
  }

  return {
    root,
    animate(phase) {
      body.position.y = 0.42 + Math.abs(Math.sin(phase * 1.4)) * 0.1;
      tail.rotation.z = Math.sin(phase * 3.5) * 0.55;
      paws[0].rotation.x = Math.sin(phase * 1.4) * 0.85;
      paws[1].rotation.x = -Math.sin(phase * 1.4) * 0.85;
      paws[2].rotation.x = -Math.sin(phase * 1.4) * 0.85;
      paws[3].rotation.x = Math.sin(phase * 1.4) * 0.85;
    },
  };
}
