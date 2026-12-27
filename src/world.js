import * as THREE from 'three';

export const LANE_W = 3.2;
export const TRAIN_W = 2.62;
export const TRAIN_H = 3.38;
export const RAMP_LEN = 6.2;
export const WALL_X = LANE_W * 1.78;
export const WALL_H = 3.7;

const TRAIN_META = [
  { body: 0xdc2626, roof: 0xfca5a5, stripe: 0xfacc15, texIdx: 0 },
  { body: 0x2563eb, roof: 0x93c5fd, stripe: 0x38bdf8, texIdx: 1 },
  { body: 0x059669, roof: 0x6ee7b7, stripe: 0xfde047, texIdx: 2 },
];

/**
 * Sky Dome com shader GLSL suave para transição dinâmica Dia → Pôr do sol → Noite neon
 */
export function createSkyDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0284c7) },
      midColor: { value: new THREE.Color(0x67d4ff) },
      botColor: { value: new THREE.Color(0xfde68a) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 botColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(botColor, midColor, smoothstep(-0.08, 0.24, h));
        col = mix(col, topColor, smoothstep(0.22, 0.85, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(290, 20, 14), mat);
  return { mesh, uniforms: mat.uniforms };
}

export function createEnvironment(scene, tex) {
  const group = new THREE.Group();
  scene.add(group);
  const dummy = new THREE.Object3D();

  // Sol brilhante distante
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(14, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0xfffbeb })
  );
  sun.position.set(55, 68, -220);
  group.add(sun);

  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex.glow, color: 0xfef08a, transparent: true, opacity: 0.65, depthWrite: false })
  );
  sunHalo.position.copy(sun.position);
  sunHalo.scale.set(95, 95, 1);
  group.add(sunHalo);

  // Montanhas estilizadas no horizonte (flanqueiam a pista sem bloquear o ponto de fuga!)
  const mtnMat = new THREE.MeshBasicMaterial({ color: 0x5c94c4, fog: true });
  const mtnPos = [-180, -118, -66, 66, 118, 178, 232];
  const mtnInst = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 9), mtnMat, mtnPos.length);
  for (let i = 0; i < mtnPos.length; i++) {
    const mx = mtnPos[i];
    const h = 34 + Math.abs(Math.sin(i * 1.9 + 0.6)) * 46;
    const r = 44 + (i % 3) * 12;
    dummy.position.set(mx, h * 0.36 - 8, -238);
    dummy.rotation.set(0, i * 0.5, 0);
    dummy.scale.set(r * 1.25, h, r * 0.55);
    dummy.updateMatrix();
    mtnInst.setMatrixAt(i, dummy.matrix);
  }
  mtnInst.instanceMatrix.needsUpdate = true;
  group.add(mtnInst);

  // Nuvens 3D em 1 InstancedMesh (~35 esferas → 1 draw call!)
  const cloudData = [];
  const cloudPuffs = [];
  for (let i = 0; i < 10; i++) {
    const cx = (Math.random() - 0.5) * 180;
    const cy = 38 + Math.random() * 28;
    const cz = -40 - Math.random() * 190;
    const spd = 1.5 + Math.random() * 2.5;
    const parts = 3 + (i % 2);
    const cd = { x: cx, y: cy, z: cz, speed: spd };
    cloudData.push(cd);
    for (let k = 0; k < parts; k++) {
      const r = 4 + (k === 1 ? 2 : 0);
      cloudPuffs.push({ cd, ox: (k - 1) * 4.8, oy: k === 1 ? 1.5 : 0, sx: r * 1.3, sy: r * 0.85, sz: r * 0.85 });
    }
  }
  const cloudInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 }),
    cloudPuffs.length
  );
  cloudInst.frustumCulled = false;
  group.add(cloudInst);

  // Leito dos 3 trilhos com textura procedural infinita
  const trackGeo = new THREE.PlaneGeometry(WALL_X * 2, 240);
  const trackMat = new THREE.MeshStandardMaterial({
    map: tex.track,
    roughness: 0.82,
    metalness: 0.12,
  });
  const track = new THREE.Mesh(trackGeo, trackMat);
  track.rotation.x = -Math.PI * 0.5;
  track.position.set(0, 0, -90);
  track.receiveShadow = true;
  group.add(track);

  // Chão lateral estendido sob prédios
  const sideGround = new THREE.Mesh(
    new THREE.PlaneGeometry(220, 260),
    new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.95 })
  );
  sideGround.rotation.x = -Math.PI * 0.5;
  sideGround.position.set(0, -0.05, -90);
  group.add(sideGround);

  // Muros grafitados em 2 InstancedMeshes (64 draw calls → 2!)
  const wallSegLen = 14;
  const wallData = [];
  const wallMat = new THREE.MeshStandardMaterial({ map: tex.wallGraffiti, roughness: 0.8 });
  const wallCapMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  const wallCount = 16 * 2;
  const wallPanelInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, WALL_H, wallSegLen), wallMat, wallCount);
  const wallCapInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.68, 0.25, wallSegLen), wallCapMat, wallCount);
  wallPanelInst.receiveShadow = true;
  wallPanelInst.frustumCulled = false;
  wallCapInst.frustumCulled = false;
  for (let i = 0; i < 16; i++) {
    const segZ = 14 - i * wallSegLen;
    for (const side of [-1, 1]) {
      wallData.push({ x: side * (WALL_X + 0.22), z: segZ });
    }
  }
  group.add(wallPanelInst);
  group.add(wallCapInst);

  // Pórticos aéreos metálicos + lâmpadas em 3 InstancedMeshes (elevados acima da câmera em pulo duplo!)
  const archZ = [];
  const archCount = 7;
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x26323f, roughness: 0.45, metalness: 0.65 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const archPostInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 11.4, 0.42), steelMat, archCount * 2);
  const archCrossInst = new THREE.InstancedMesh(new THREE.BoxGeometry(WALL_X * 2 + 0.9, 0.36, 0.36), steelMat, archCount);
  const archBulbInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.14, 0.24), lampMat, archCount * 3);
  archPostInst.frustumCulled = false;
  archCrossInst.frustumCulled = false;
  archBulbInst.frustumCulled = false;
  for (let i = 0; i < archCount; i++) archZ.push(8 - i * 32);
  group.add(archPostInst);
  group.add(archCrossInst);
  group.add(archBulbInst);

  // Fios catenários aéreos sobre os 3 trilhos (1 InstancedMesh → visual autêntico de pátio ferroviário!)
  const wireInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.045, 0.045, 240), steelMat, 3);
  [-LANE_W, 0, LANE_W].forEach((wx, idx) => {
    dummy.position.set(wx, 10.82, -95);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    wireInst.setMatrixAt(idx, dummy.matrix);
  });
  wireInst.instanceMatrix.needsUpdate = true;
  group.add(wireInst);

  // Indicadores aéreos de alerta de trem expresso por faixa (3 chevrons discretos!)
  const warnChevronGeo = new THREE.ConeGeometry(0.45, 0.72, 3);
  warnChevronGeo.rotateX(Math.PI);
  const laneWarnMats = [
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0, depthWrite: false }),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0, depthWrite: false }),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0, depthWrite: false }),
  ];
  const laneWarns = [-1, 0, 1].map((l, idx) => {
    const cm = new THREE.Mesh(warnChevronGeo, laneWarnMats[idx]);
    cm.position.set(l * LANE_W, 4.95, -24);
    cm.visible = false;
    group.add(cm);
    return cm;
  });

  // Speed streaks nas laterais em 1 InstancedMesh (16 draw calls → 1!)
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0, depthWrite: false });
  const streakData = [];
  const streakInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.06, 6.5), streakMat, 16);
  streakInst.frustumCulled = false;
  for (let i = 0; i < 16; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    streakData.push({
      x: side * (WALL_X - 0.18 - Math.random() * 0.4),
      y: 1.4 + Math.random() * 5.2,
      z: -Math.random() * 90,
    });
  }
  group.add(streakInst);

  // Prédios agrupados por paleta + telhados, caixas d'água e palmeiras em InstancedMeshes (~270 draw calls → ~12!)
  const bMats = tex.buildingPalettes.map((bp) => new THREE.MeshStandardMaterial({
    map: bp.map,
    emissive: 0xffffff,
    emissiveMap: bp.emissiveMap,
    emissiveIntensity: 0.12,
    roughness: 0.78,
  }));
  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const bLists = bMats.map(() => []);
  const roofList = [];
  const tankList = [];
  const trunkList = [];
  const leafList = [];

  for (let i = 0; i < 15; i++) {
    for (const side of [-1, 1]) {
      const z = 14 - i * 16;
      const w = 6.5 + Math.random() * 4.5;
      const h = 9 + Math.random() * 19;
      const d = 11 + Math.random() * 4.5;
      const bx = side * (WALL_X + 2.4 + w * 0.5);
      const palIdx = Math.floor(Math.random() * bMats.length);
      const bItem = { x: bx, y: h * 0.5, z, w, h, d };
      bLists[palIdx].push(bItem);
      roofList.push({ b: bItem, y: h + 0.2, w: w + 0.35, h: 0.45, d: d + 0.35 });
      if (Math.random() > 0.4) {
        tankList.push({ b: bItem, ox: (Math.random() - 0.5) * 2.5, y: h + 1.2, oz: (Math.random() - 0.5) * 2.5 });
      }
      if (Math.random() > 0.45) {
        const tx = -side * (w * 0.5 + 0.9);
        trunkList.push({ b: bItem, ox: tx });
        for (let a = 0; a < 5; a++) {
          const ang = (a / 5) * Math.PI * 2;
          leafList.push({ b: bItem, ox: tx + Math.cos(ang) * 0.85, oy: 5.2, oz: Math.sin(ang) * 0.85, rx: Math.sin(ang) * 1.1, rz: -Math.cos(ang) * 1.1 });
        }
      }
    }
  }

  const allBlocks = [];
  const bInsts = bLists.map((list, idx) => {
    list.forEach(item => allBlocks.push(item));
    const inst = new THREE.InstancedMesh(unitBoxGeo, bMats[idx], Math.max(1, list.length));
    inst.count = list.length;
    inst.frustumCulled = false;
    group.add(inst);
    return { inst, list };
  });
  const roofInst = new THREE.InstancedMesh(unitBoxGeo, new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }), Math.max(1, roofList.length));
  roofInst.count = roofList.length; roofInst.frustumCulled = false; group.add(roofInst);
  const tankInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.9, 1.05, 1.6, 8), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 }), Math.max(1, tankList.length));
  tankInst.count = tankList.length; tankInst.frustumCulled = false; group.add(tankInst);
  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.22, 5.2, 6), new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.9 }), Math.max(1, trunkList.length));
  trunkInst.count = trunkList.length; trunkInst.frustumCulled = false; group.add(trunkInst);
  const leafInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.6, 2.4, 5), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 }), Math.max(1, leafList.length));
  leafInst.count = leafList.length; leafInst.frustumCulled = false; group.add(leafInst);

  // Outdoors urbanos luminosos fixados nas fachadas (3 InstancedMeshes → visual de metrópole viva!)
  const bbGeo = new THREE.PlaneGeometry(5.8, 2.9);
  const bbMats = tex.billboards.map(bt => new THREE.MeshBasicMaterial({ map: bt, fog: true }));
  const bbLists = bbMats.map(() => []);
  let bbCount = 0;
  for (let i = 0; i < bInsts.length; i++) {
    for (const bItem of bInsts[i].list) {
      if (bItem.h > 13 && bbCount % 3 === 0) {
        const side = bItem.x > 0 ? 1 : -1;
        const idx = bbCount % bbMats.length;
        bbLists[idx].push({
          b: bItem,
          ox: -side * (bItem.w * 0.5 + 0.14),
          y: Math.min(bItem.h - 2.6, 9.4 + (bbCount % 2) * 2.4),
          ry: side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5,
        });
      }
      bbCount++;
    }
  }
  const bbInsts = bbLists.map((list, idx) => {
    const inst = new THREE.InstancedMesh(bbGeo, bbMats[idx], Math.max(1, list.length));
    inst.count = list.length;
    inst.frustumCulled = false;
    group.add(inst);
    return { inst, list };
  });

  // Partículas atmosféricas flutuantes (poeira dourada de dia / vaga-lumes neon à noite!)
  const moteMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.55, depthWrite: false });
  const moteData = [];
  const moteInst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.08, 0), moteMat, 26);
  moteInst.frustumCulled = false;
  for (let i = 0; i < 26; i++) {
    moteData.push({
      x: (Math.random() - 0.5) * 14,
      y: 1.2 + Math.random() * 7.2,
      z: -Math.random() * 95,
      ph: Math.random() * Math.PI * 2,
      s: 0.65 + Math.random() * 1.15,
    });
  }
  group.add(moteInst);

  // Viaduto / túnel metálico aéreo periódico para variar o ritmo visual da corrida!
  const tunnelGroup = new THREE.Group();
  const tunMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.4 });
  const tunDeck = new THREE.Mesh(new THREE.BoxGeometry(WALL_X * 2 + 2.4, 1.4, 24), tunMat);
  tunDeck.position.set(0, 10.6, 0);
  tunnelGroup.add(tunDeck);
  const tunStripMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  for (const lx of [-LANE_W, 0, LANE_W]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 22), tunStripMat);
    strip.position.set(lx, 9.85, 0);
    tunnelGroup.add(strip);
  }
  const tunTrimMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const tunTrimF = new THREE.Mesh(new THREE.BoxGeometry(WALL_X * 2 + 2.5, 0.24, 0.26), tunTrimMat);
  tunTrimF.position.set(0, 9.95, 12.05);
  tunnelGroup.add(tunTrimF);
  tunnelGroup.position.set(0, 0, -145);
  group.add(tunnelGroup);

  function syncMatrices(speedRatio) {
    // Muros
    for (let i = 0; i < wallData.length; i++) {
      const wd = wallData[i];
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.position.set(wd.x, WALL_H * 0.5, wd.z);
      dummy.updateMatrix();
      wallPanelInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(wd.x, WALL_H + 0.12, wd.z);
      dummy.updateMatrix();
      wallCapInst.setMatrixAt(i, dummy.matrix);
    }
    wallPanelInst.instanceMatrix.needsUpdate = true;
    wallCapInst.instanceMatrix.needsUpdate = true;

    // Pórticos
    for (let i = 0; i < archCount; i++) {
      const az = archZ[i];
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.position.set(-(WALL_X + 0.22), 5.7, az);
      dummy.updateMatrix();
      archPostInst.setMatrixAt(i * 2, dummy.matrix);
      dummy.position.set(WALL_X + 0.22, 5.7, az);
      dummy.updateMatrix();
      archPostInst.setMatrixAt(i * 2 + 1, dummy.matrix);
      dummy.position.set(0, 11.2, az);
      dummy.updateMatrix();
      archCrossInst.setMatrixAt(i, dummy.matrix);
      const lxs = [-LANE_W, 0, LANE_W];
      for (let k = 0; k < 3; k++) {
        dummy.position.set(lxs[k], 10.98, az);
        dummy.updateMatrix();
        archBulbInst.setMatrixAt(i * 3 + k, dummy.matrix);
      }
    }
    archPostInst.instanceMatrix.needsUpdate = true;
    archCrossInst.instanceMatrix.needsUpdate = true;
    archBulbInst.instanceMatrix.needsUpdate = true;

    // Nuvens
    for (let i = 0; i < cloudPuffs.length; i++) {
      const p = cloudPuffs[i];
      dummy.position.set(p.cd.x + p.ox, p.cd.y + p.oy, p.cd.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(p.sx, p.sy, p.sz);
      dummy.updateMatrix();
      cloudInst.setMatrixAt(i, dummy.matrix);
    }
    cloudInst.instanceMatrix.needsUpdate = true;

    // Prédios
    for (let bi = 0; bi < bInsts.length; bi++) {
      const { inst, list } = bInsts[bi];
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(it.w, it.h, it.d);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < roofList.length; i++) {
      const r = roofList[i];
      dummy.position.set(r.b.x, r.y, r.b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(r.w, r.h, r.d);
      dummy.updateMatrix();
      roofInst.setMatrixAt(i, dummy.matrix);
    }
    roofInst.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < tankList.length; i++) {
      const t = tankList[i];
      dummy.position.set(t.b.x + t.ox, t.y, t.b.z + t.oz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tankInst.setMatrixAt(i, dummy.matrix);
    }
    tankInst.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < trunkList.length; i++) {
      const tr = trunkList[i];
      dummy.position.set(tr.b.x + tr.ox, 2.6, tr.b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < leafList.length; i++) {
      const lf = leafList[i];
      dummy.position.set(lf.b.x + lf.ox, lf.oy, lf.b.z + lf.oz);
      dummy.rotation.set(lf.rx, 0, lf.rz);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      leafInst.setMatrixAt(i, dummy.matrix);
    }
    leafInst.instanceMatrix.needsUpdate = true;

    // Outdoors
    for (let bi = 0; bi < bbInsts.length; bi++) {
      const { inst, list } = bbInsts[bi];
      for (let i = 0; i < list.length; i++) {
        const bb = list[i];
        dummy.position.set(bb.b.x + bb.ox, bb.y, bb.b.z);
        dummy.rotation.set(0, bb.ry, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    }

    // Partículas atmosféricas flutuantes
    for (let i = 0; i < moteData.length; i++) {
      const mt = moteData[i];
      dummy.position.set(mt.x + Math.sin(mt.ph) * 0.45, mt.y + Math.cos(mt.ph * 0.8) * 0.28, mt.z);
      dummy.rotation.set(mt.ph, mt.ph * 0.7, 0);
      dummy.scale.setScalar(mt.s);
      dummy.updateMatrix();
      moteInst.setMatrixAt(i, dummy.matrix);
    }
    moteInst.instanceMatrix.needsUpdate = true;

    // Linhas de velocidade
    if (streakMat.opacity > 0.01 || speedRatio > 0.35) {
      for (let i = 0; i < streakData.length; i++) {
        const s = streakData[i];
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        streakInst.setMatrixAt(i, dummy.matrix);
      }
      streakInst.instanceMatrix.needsUpdate = true;
    }
  }
  syncMatrices(0);

  return {
    sun, sunHalo, mtnMat, bMats, trackMat, streakMat, lampMat, moteMat, tunStripMat, tunTrimMat,
    tunnelGroup, laneWarns, laneWarnMats,
    scroll(dz, dt, speedRatio = 0) {
      tex.track.offset.y -= dz * 0.066;

      for (let i = 0; i < wallData.length; i++) {
        wallData[i].z += dz;
        if (wallData[i].z > 24) wallData[i].z -= 16 * wallSegLen;
      }
      for (let i = 0; i < archCount; i++) {
        archZ[i] += dz;
        if (archZ[i] > 22) archZ[i] -= archCount * 32;
      }
      for (let i = 0; i < allBlocks.length; i++) {
        allBlocks[i].z += dz;
        if (allBlocks[i].z > 28) allBlocks[i].z -= 15 * 16;
      }
      for (let i = 0; i < cloudData.length; i++) {
        cloudData[i].x += cloudData[i].speed * dt;
        if (cloudData[i].x > 110) cloudData[i].x = -110;
      }
      for (let i = 0; i < moteData.length; i++) {
        const mt = moteData[i];
        mt.z += dz * 0.85;
        mt.ph += dt * 1.9;
        if (mt.z > 12) { mt.z -= 105; mt.x = (Math.random() - 0.5) * 14; }
      }
      tunnelGroup.position.z += dz;
      if (tunnelGroup.position.z > 42) tunnelGroup.position.z = -210;

      const targetOp = Math.max(0, (speedRatio - 0.35) * 0.58);
      streakMat.opacity += (targetOp - streakMat.opacity) * Math.min(1, dt * 5);
      if (streakMat.opacity > 0.01) {
        const sdz = dz * 2.15;
        for (let i = 0; i < streakData.length; i++) {
          streakData[i].z += sdz;
          if (streakData[i].z > 14) streakData[i].z -= 96;
        }
      }
      syncMatrices(speedRatio);
    },
  };
}

/**
 * Fábrica otimizada de vagões 3D, barreiras, moedas e power-ups com reuso de geometrias/materiais
 */
export function createAssetFactories(tex) {
  const trainSideMats = TRAIN_META.map(m => new THREE.MeshStandardMaterial({
    map: tex.trains[m.texIdx], roughness: 0.42, metalness: 0.22,
  }));
  const trainPalMats = TRAIN_META.map(m => ({
    body: new THREE.MeshStandardMaterial({ color: m.body, roughness: 0.4, metalness: 0.2 }),
    roof: new THREE.MeshStandardMaterial({ color: m.roof, roughness: 0.45, metalness: 0.25 }),
    stripe: new THREE.MeshStandardMaterial({ color: m.stripe, roughness: 0.35 }),
    side: trainSideMats[m.texIdx],
    led: new THREE.MeshBasicMaterial({ map: tex.leds[m.texIdx] }),
  }));

  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.85 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.34 });
  const hlNormalMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const hlMovingMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const rampMat = new THREE.MeshStandardMaterial({ map: tex.ramp, roughness: 0.65 });
  const lowBarMat = new THREE.MeshStandardMaterial({ map: tex.lowBar, roughness: 0.55 });
  const moveBarMat = new THREE.MeshStandardMaterial({ map: tex.moveBar, roughness: 0.45, emissive: 0x9a3412, emissiveIntensity: 0.22 });
  const highBarMat = new THREE.MeshStandardMaterial({ map: tex.highBar, roughness: 0.45, emissive: 0x0369a1, emissiveIntensity: 0.24 });
  const mysteryMat = new THREE.MeshStandardMaterial({ map: tex.mysteryBox, roughness: 0.3, metalness: 0.25, emissive: 0x7e22ce, emissiveIntensity: 0.35 });
  const warnGroundMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.36, depthWrite: false });
  const warnHighGroundMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.32, depthWrite: false });
  const warnMoveGroundMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.34, depthWrite: false });
  const bulbYellowMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const coinEdgeMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.85, roughness: 0.22, emissive: 0xa16207, emissiveIntensity: 0.25 });
  const coinFaceMat = new THREE.MeshStandardMaterial({ map: tex.coinFace, metalness: 0.72, roughness: 0.2, emissive: 0xfacc15, emissiveIntensity: 0.2 });
  const coinMat = [coinEdgeMat, coinFaceMat, coinFaceMat];

  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10);
  wheelGeo.rotateZ(Math.PI * 0.5);
  const hlGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.08, 10);
  hlGeo.rotateX(Math.PI * 0.5);
  const glintGeo = new THREE.PlaneGeometry(0.42, 1.02);
  const ledGeo = new THREE.PlaneGeometry(1.55, 0.34);
  const coneGeo = new THREE.ConeGeometry(2.2, 10, 12, 1, true);
  coneGeo.rotateX(-Math.PI * 0.5);
  const slopeLen = Math.hypot(RAMP_LEN, TRAIN_H);
  const rampAngle = Math.atan2(TRAIN_H, RAMP_LEN);
  const rampGeo = new THREE.BoxGeometry(TRAIN_W * 0.96, 0.22, slopeLen);
  const warnPadGeo = new THREE.PlaneGeometry(2.65, 0.72);
  warnPadGeo.rotateX(-Math.PI * 0.5);

  const lowLegGeo = new THREE.BoxGeometry(0.18, 1.32, 0.22);
  const lowBoardGeo = new THREE.BoxGeometry(2.55, 0.72, 0.24);
  const lowBulbGeo = new THREE.SphereGeometry(0.12, 8, 6);
  const highPostGeo = new THREE.BoxGeometry(0.22, 3.2, 0.26);
  const highSignGeo = new THREE.BoxGeometry(2.74, 1.35, 0.28);
  const highStripeGeo = new THREE.BoxGeometry(2.78, 0.12, 0.31);

  const coinGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.08, 16);
  coinGeo.rotateZ(Math.PI * 0.5);

  const puHaloGeo = new THREE.TorusGeometry(0.68, 0.06, 8, 20);
  const puMagGeo = new THREE.TorusGeometry(0.32, 0.12, 8, 16, Math.PI);
  const puTipGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
  const puShoeGeo = new THREE.BoxGeometry(0.55, 0.3, 0.8);
  const puWingGeo = new THREE.BoxGeometry(0.85, 0.1, 0.35);
  const puJetGeo = new THREE.CylinderGeometry(0.14, 0.15, 0.72, 8);
  const puStarGeo = new THREE.OctahedronGeometry(0.45, 0);
  const puBoardGeo = new THREE.BoxGeometry(0.45, 0.12, 0.95);
  const puBoxGeo = new THREE.BoxGeometry(0.72, 0.72, 0.72);

  const glowMats = {
    red: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.35 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0xe2e8f0, emissiveIntensity: 0.3, roughness: 0.25, metalness: 0.45 }),
    green: new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x4ade80, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.35 }),
    white: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.35 }),
    orange: new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.35 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.35 }),
    cyan: new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.35 }),
  };

  const haloMats = {
    magnet: new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.72 }),
    sneakers: new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.72 }),
    jetpack: new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.72 }),
    double: new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.72 }),
    board: new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.72 }),
    mystery: new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.8 }),
  };

  const trainPool = [];
  const barrierPool = { barrier_low: [], barrier_high: [], barrier_moving: [] };
  const powerupPool = { magnet: [], sneakers: [], jetpack: [], double: [], board: [], mystery: [] };

  // Mescla múltiplas geometrias não-indexadas (pos/normal/uv) sem dependências extras
  function mergeGeos(list) {
    let total = 0;
    const normed = list.map(g => {
      const n = g.index ? g.toNonIndexed() : g.clone();
      total += n.attributes.position.count;
      return n;
    });
    const pos = new Float32Array(total * 3);
    const norm = new Float32Array(total * 3);
    const uv = new Float32Array(total * 2);
    let off = 0;
    for (const g of normed) {
      const p = g.attributes.position.array;
      const n = g.attributes.normal.array;
      const u = g.attributes.uv.array;
      pos.set(p, off * 3);
      norm.set(n, off * 3);
      uv.set(u, off * 2);
      off += g.attributes.position.count;
      g.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return merged;
  }

  // Geometrias mescladas cacheadas por comprimento de vagão (corta 6+ draw calls do multi-material!)
  const trainMergedCache = new Map();
  function getTrainMerged(len) {
    if (trainMergedCache.has(len)) return trainMergedCache.get(len);
    const dmParts = [];
    const ch = new THREE.BoxGeometry(TRAIN_W * 0.9, 0.34, len - 0.4);
    ch.translate(0, 0.22, -len * 0.5);
    dmParts.push(ch);
    for (const wz of [-1.8, -len + 1.8]) {
      for (const wx of [-TRAIN_W * 0.42, TRAIN_W * 0.42]) {
        const w = wheelGeo.clone();
        w.translate(wx, 0.32, wz);
        dmParts.push(w);
      }
    }
    // Teto + unidades de AC mesclados em 1 único draw call!
    const roofParts = [];
    const roofTop = new THREE.PlaneGeometry(TRAIN_W, len);
    roofTop.rotateX(-Math.PI * 0.5);
    roofTop.translate(0, TRAIN_H + 0.006, -len * 0.5);
    roofParts.push(roofTop);
    const acCount = Math.max(2, Math.floor(len / 5));
    for (let i = 0; i < acCount; i++) {
      const ac = new THREE.BoxGeometry(1.5, 0.24, 2.2);
      ac.translate(0, TRAIN_H + 0.08, -2.5 - i * (len - 4.5) / acCount);
      roofParts.push(ac);
    }
    // Laterais ±X mescladas em 1 único draw call!
    const sideParts = [];
    const sideL = new THREE.PlaneGeometry(len, TRAIN_H - 0.32);
    sideL.rotateY(-Math.PI * 0.5);
    sideL.translate(-TRAIN_W * 0.5 - 0.006, 0.32 + (TRAIN_H - 0.32) * 0.5, -len * 0.5);
    const sideR = new THREE.PlaneGeometry(len, TRAIN_H - 0.32);
    sideR.rotateY(Math.PI * 0.5);
    sideR.translate(TRAIN_W * 0.5 + 0.006, 0.32 + (TRAIN_H - 0.32) * 0.5, -len * 0.5);
    sideParts.push(sideL, sideR);

    const hlParts = [];
    for (const lx of [-0.88, 0.88]) {
      const h = hlGeo.clone();
      h.translate(lx, 0.72, 0.05);
      hlParts.push(h);
    }
    const pack = {
      darkMetalGeo: mergeGeos(dmParts),
      roofGeo: mergeGeos(roofParts),
      sidesGeo: mergeGeos(sideParts),
      hlGeoMerged: mergeGeos(hlParts),
      carGeo: new THREE.BoxGeometry(TRAIN_W, TRAIN_H - 0.32, len),
    };
    dmParts.forEach(g => g.dispose());
    roofParts.forEach(g => g.dispose());
    sideParts.forEach(g => g.dispose());
    hlParts.forEach(g => g.dispose());
    trainMergedCache.set(len, pack);
    return pack;
  }

  // Geometrias mescladas cacheadas para barreiras (pernas, postes e lâmpadas)
  const lowLegsGeo = (() => {
    const a = lowLegGeo.clone(); a.translate(-1.05, 0.66, 0);
    const b = lowLegGeo.clone(); b.translate(1.05, 0.66, 0);
    const m = mergeGeos([a, b]); a.dispose(); b.dispose(); return m;
  })();
  const lowBulbsGeo = (() => {
    const a = lowBulbGeo.clone(); a.translate(-0.95, 1.4, 0);
    const b = lowBulbGeo.clone(); b.translate(0.95, 1.4, 0);
    const m = mergeGeos([a, b]); a.dispose(); b.dispose(); return m;
  })();
  const highPostsGeo = (() => {
    const a = highPostGeo.clone(); a.translate(-1.24, 1.6, 0);
    const b = highPostGeo.clone(); b.translate(1.24, 1.6, 0);
    const m = mergeGeos([a, b]); a.dispose(); b.dispose(); return m;
  })();
  const railWarnGeo = new THREE.PlaneGeometry(TRAIN_W * 0.92, 10);
  railWarnGeo.rotateX(-Math.PI * 0.5);

  function buildTrainMesh(type, len, palIdx) {
    const pIdx = palIdx % TRAIN_META.length;
    const pm = trainPalMats[pIdx];
    const mg = getTrainMerged(len);
    const g = new THREE.Group();
    const casters = [];

    // Corpo principal 1 único material (1 shadow call em vez de 6!)
    const car = new THREE.Mesh(mg.carGeo, pm.body);
    car.position.set(0, 0.32 + (TRAIN_H - 0.32) * 0.5, -len * 0.5);
    car.castShadow = true;
    car.receiveShadow = true;
    g.add(car);
    casters.push(car);

    const sidesMesh = new THREE.Mesh(mg.sidesGeo, pm.side);
    sidesMesh.receiveShadow = true;
    g.add(sidesMesh);

    const roofAndAc = new THREE.Mesh(mg.roofGeo, pm.roof);
    roofAndAc.receiveShadow = true;
    g.add(roofAndAc);

    const chassisAndWheels = new THREE.Mesh(mg.darkMetalGeo, darkMetal);
    g.add(chassisAndWheels);

    const stripe = new THREE.Mesh(unitBoxGeo, pm.stripe);
    stripe.scale.set(TRAIN_W + 0.04, 0.4, 0.08);
    stripe.position.set(0, 1.15, 0.03);
    g.add(stripe);

    const wind = new THREE.Mesh(unitBoxGeo, glassMat);
    wind.scale.set(TRAIN_W * 0.8, 1.05, 0.09);
    wind.position.set(0, 2.25, 0.03);
    g.add(wind);

    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(-0.35, 2.25, 0.082);
    glint.rotation.z = -0.35;
    g.add(glint);

    const led = new THREE.Mesh(ledGeo, pm.led);
    led.position.set(0, 3.0, 0.06);
    g.add(led);

    const hlMat = type === 'train_moving' ? hlMovingMat : hlNormalMat;
    const hls = new THREE.Mesh(mg.hlGeoMerged, hlMat);
    g.add(hls);

    const beacons = [];
    if (type === 'train_moving') {
      for (const lx of [-0.88, 0.88]) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: 0xfde047, transparent: true, opacity: 0.78, depthWrite: false }));
        sp.position.set(lx, 0.72, 0.24);
        sp.scale.set(2.3, 2.3, 1);
        g.add(sp);
        beacons.push(sp);
      }
      const cone = new THREE.Mesh(
        coneGeo,
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
      );
      cone.position.set(0, 0.75, 5.1);
      g.add(cone);
      beacons.push(cone);
      const railWarn = new THREE.Mesh(
        railWarnGeo,
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.22, depthWrite: false })
      );
      railWarn.position.set(0, 0.04, 5.2);
      g.add(railWarn);
      beacons.push(railWarn);
    }

    if (type === 'train_ramp') {
      const ramp = new THREE.Mesh(rampGeo, rampMat);
      ramp.position.set(0, TRAIN_H * 0.5 - 0.05, RAMP_LEN * 0.5);
      ramp.rotation.x = rampAngle;
      ramp.receiveShadow = true;
      ramp.castShadow = true;
      g.add(ramp);
      casters.push(ramp);
    }

    g.userData.beacons = beacons;
    g.userData.casters = casters;
    g.userData.poolKey = `${type}:${len}:${pIdx}`;
    return g;
  }

  function buildBarrierMesh(type) {
    const g = new THREE.Group();
    const casters = [];
    if (type === 'barrier_low') {
      const warn = new THREE.Mesh(warnPadGeo, warnGroundMat);
      warn.position.set(0, 0.03, 0.2);
      g.add(warn);
      const legs = new THREE.Mesh(lowLegsGeo, darkMetal);
      legs.castShadow = false;
      g.add(legs);
      const board = new THREE.Mesh(lowBoardGeo, lowBarMat);
      board.position.set(0, 0.98, 0);
      board.castShadow = true;
      g.add(board);
      casters.push(board);
      const bulbs = new THREE.Mesh(lowBulbsGeo, bulbYellowMat);
      g.add(bulbs);
    } else if (type === 'barrier_moving') {
      const warn = new THREE.Mesh(warnPadGeo, warnMoveGroundMat);
      warn.position.set(0, 0.03, 0.15);
      warn.scale.set(1.05, 1, 1);
      g.add(warn);
      const legs = new THREE.Mesh(lowLegsGeo, darkMetal);
      g.add(legs);
      const board = new THREE.Mesh(lowBoardGeo, moveBarMat);
      board.position.set(0, 1.0, 0);
      board.castShadow = true;
      g.add(board);
      casters.push(board);
      const bulbs = new THREE.Mesh(lowBulbsGeo, glowMats.orange);
      g.add(bulbs);
    } else {
      const warn = new THREE.Mesh(warnPadGeo, warnHighGroundMat);
      warn.position.set(0, 0.03, 0.2);
      g.add(warn);
      const posts = new THREE.Mesh(highPostsGeo, darkMetal);
      posts.castShadow = false;
      g.add(posts);
      const sign = new THREE.Mesh(highSignGeo, highBarMat);
      sign.position.set(0, 2.32, 0);
      sign.castShadow = true;
      g.add(sign);
      casters.push(sign);
      const bottomEdge = new THREE.Mesh(highStripeGeo, bulbYellowMat);
      bottomEdge.position.set(0, 1.65, 0);
      g.add(bottomEdge);
    }
    g.userData.casters = casters;
    g.userData.poolKey = type;
    return g;
  }

  function buildPowerupMesh(kind) {
    const g = new THREE.Group();
    const halo = new THREE.Mesh(puHaloGeo, haloMats[kind]);
    g.add(halo);

    if (kind === 'magnet') {
      const m = new THREE.Mesh(puMagGeo, glowMats.red);
      m.rotation.z = Math.PI;
      m.position.y = 0.08;
      g.add(m);
      for (const x of [-0.32, 0.32]) {
        const tip = new THREE.Mesh(puTipGeo, glowMats.silver);
        tip.position.set(x, 0.18, 0);
        g.add(tip);
      }
    } else if (kind === 'sneakers') {
      const s = new THREE.Mesh(puShoeGeo, glowMats.green);
      g.add(s);
      const wing = new THREE.Mesh(puWingGeo, glowMats.white);
      wing.position.y = 0.18;
      g.add(wing);
    } else if (kind === 'jetpack') {
      for (const x of [-0.18, 0.18]) {
        const t = new THREE.Mesh(puJetGeo, glowMats.orange);
        t.position.x = x;
        g.add(t);
      }
    } else if (kind === 'double') {
      const star = new THREE.Mesh(puStarGeo, glowMats.yellow);
      g.add(star);
    } else if (kind === 'mystery') {
      const bx = new THREE.Mesh(puBoxGeo, mysteryMat);
      bx.rotation.set(0.25, 0.45, 0.15);
      g.add(bx);
    } else {
      const brd = new THREE.Mesh(puBoardGeo, glowMats.cyan);
      brd.rotation.x = 0.4;
      g.add(brd);
    }
    g.userData.poolKey = kind;
    return g;
  }

  return {
    coinGeo,
    coinMat,
    makeTrain(type, len, palIdx) {
      const pIdx = palIdx % TRAIN_META.length;
      const key = `${type}:${len}:${pIdx}`;
      const idx = trainPool.findIndex(m => m.userData.poolKey === key);
      if (idx !== -1) {
        const m = trainPool.splice(idx, 1)[0];
        m.visible = true;
        return m;
      }
      return buildTrainMesh(type, len, pIdx);
    },
    releaseTrain(m) {
      m.visible = false;
      if (trainPool.length < 24) trainPool.push(m);
    },

    makeBarrier(type) {
      const pool = barrierPool[type];
      if (pool && pool.length) {
        const m = pool.pop();
        m.visible = true;
        return m;
      }
      return buildBarrierMesh(type);
    },
    releaseBarrier(m) {
      m.visible = false;
      const pool = barrierPool[m.userData.poolKey];
      if (pool && pool.length < 18) pool.push(m);
    },

    makePowerup(kind) {
      const pool = powerupPool[kind];
      if (pool && pool.length) {
        const m = pool.pop();
        m.visible = true;
        return m;
      }
      return buildPowerupMesh(kind);
    },
    releasePowerup(m) {
      m.visible = false;
      const pool = powerupPool[m.userData.poolKey];
      if (pool && pool.length < 12) pool.push(m);
    },
  };
}
