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

  // Montanhas estilizadas no horizonte (vibe Pão de Açúcar!)
  const mtnMat = new THREE.MeshBasicMaterial({ color: 0x3b82b6, fog: true });
  for (let i = -3; i <= 3; i++) {
    const h = 38 + Math.abs(Math.sin(i * 1.6)) * 48;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(42 + Math.abs(i) * 6, h, 8), mtnMat);
    cone.position.set(i * 58, h * 0.42 - 6, -235);
    cone.scale.set(1.2, 1, 0.6);
    group.add(cone);
  }

  // Nuvens 3D fofas flutuando
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
  for (let i = 0; i < 10; i++) {
    const cg = new THREE.Group();
    const parts = 3 + (i % 2);
    for (let k = 0; k < parts; k++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(4 + (k === 1 ? 2 : 0), 10, 8), cloudMat);
      s.position.set((k - 1) * 4.8, (k === 1 ? 1.5 : 0), 0);
      s.scale.set(1.3, 0.85, 0.85);
      cg.add(s);
    }
    cg.position.set((Math.random() - 0.5) * 180, 38 + Math.random() * 28, -40 - Math.random() * 190);
    group.add(cg);
    clouds.push({ mesh: cg, speed: 1.5 + Math.random() * 2.5 });
  }

  // Leito dos 3 trilhos com textura PBR procedural infinita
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

  // Muros grafitados em ambos os lados (recicláveis infinitamente!)
  const wallSegLen = 14;
  const wallSegments = [];
  const wallMat = new THREE.MeshStandardMaterial({ map: tex.wallGraffiti, roughness: 0.8 });
  const wallCapMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  for (let i = 0; i < 16; i++) {
    const segZ = 14 - i * wallSegLen;
    for (const side of [-1, 1]) {
      const wg = new THREE.Group();
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.45, WALL_H, wallSegLen), wallMat);
      panel.position.y = WALL_H * 0.5;
      panel.receiveShadow = true;
      wg.add(panel);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.25, wallSegLen), wallCapMat);
      cap.position.y = WALL_H + 0.12;
      wg.add(cap);
      wg.position.set(side * (WALL_X + 0.22), 0, segZ);
      group.add(wg);
      wallSegments.push(wg);
    }
  }

  // Pórticos aéreos metálicos + cabos elétricos + lâmpadas quentes
  const arches = [];
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x26323f, roughness: 0.45, metalness: 0.65 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let i = 0; i < 7; i++) {
    const ag = new THREE.Group();
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.42, 8.8, 0.42), steelMat);
      p.position.set(s * (WALL_X + 0.22), 4.4, 0);
      p.castShadow = true;
      ag.add(p);
    }
    const cross = new THREE.Mesh(new THREE.BoxGeometry(WALL_X * 2 + 0.9, 0.36, 0.36), steelMat);
    cross.position.set(0, 8.6, 0);
    ag.add(cross);
    for (const lx of [-LANE_W, 0, LANE_W]) {
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.24), lampMat);
      bulb.position.set(lx, 8.38, 0);
      ag.add(bulb);
    }
    ag.position.z = 8 - i * 32;
    group.add(ag);
    arches.push(ag);
  }

  // Prédios urbanos coloridos + palmeiras + caixas d'água
  const buildings = [];
  const bMats = tex.buildingPalettes.map((bp) => new THREE.MeshStandardMaterial({
    map: bp.map,
    emissive: 0xffffff,
    emissiveMap: bp.emissiveMap,
    emissiveIntensity: 0.12,
    roughness: 0.78,
  }));
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
  const waterTankMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 });

  function buildCityBlock(side, z) {
    const g = new THREE.Group();
    const w = 6.5 + Math.random() * 4.5;
    const h = 9 + Math.random() * 19;
    const d = 11 + Math.random() * 4.5;
    const bm = bMats[Math.floor(Math.random() * bMats.length)];
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bm);
    box.position.y = h * 0.5;
    g.add(box);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.45, d + 0.35), roofMat);
    roof.position.y = h + 0.2;
    g.add(roof);
    if (Math.random() > 0.4) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 1.6, 10), waterTankMat);
      tank.position.set((Math.random() - 0.5) * 2.5, h + 1.2, (Math.random() - 0.5) * 2.5);
      g.add(tank);
    }
    // Palmeira estilizada na calçada do muro
    if (Math.random() > 0.45) {
      const pg = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 5.2, 7), trunkMat);
      trunk.position.y = 2.6;
      pg.add(trunk);
      for (let a = 0; a < 5; a++) {
        const ang = (a / 5) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.4, 5), leafMat);
        leaf.position.set(Math.cos(ang) * 0.85, 5.2, Math.sin(ang) * 0.85);
        leaf.rotation.z = -Math.cos(ang) * 1.1;
        leaf.rotation.x = Math.sin(ang) * 1.1;
        pg.add(leaf);
      }
      pg.position.set(-side * (w * 0.5 + 0.9), 0, 0);
      g.add(pg);
    }
    g.position.set(side * (WALL_X + 2.4 + w * 0.5), 0, z);
    return g;
  }

  for (let i = 0; i < 15; i++) {
    for (const s of [-1, 1]) {
      const bg = buildCityBlock(s, 14 - i * 16);
      group.add(bg);
      buildings.push(bg);
    }
  }

  return {
    sun, sunHalo, mtnMat, bMats, trackMat,
    scroll(dz, dt) {
      // Scrolling infinito do leito dos trilhos
      tex.track.offset.y -= dz * 0.066;

      for (const wg of wallSegments) {
        wg.position.z += dz;
        if (wg.position.z > 24) wg.position.z -= 16 * wallSegLen;
      }
      for (const ag of arches) {
        ag.position.z += dz;
        if (ag.position.z > 22) ag.position.z -= 7 * 32;
      }
      for (const bg of buildings) {
        bg.position.z += dz;
        if (bg.position.z > 28) bg.position.z -= 15 * 16;
      }
      for (const cl of clouds) {
        cl.mesh.position.x += cl.speed * dt;
        if (cl.mesh.position.x > 110) cl.mesh.position.x = -110;
      }
    },
  };
}

/**
 * Fábrica de vagões 3D texturizados, barreiras, moedas e power-ups
 */
export function createAssetFactories(tex) {
  const trainSideMats = TRAIN_META.map(m => new THREE.MeshStandardMaterial({
    map: tex.trains[m.texIdx], roughness: 0.42, metalness: 0.22,
  }));
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.85 });
  const rampMat = new THREE.MeshStandardMaterial({ map: tex.ramp, roughness: 0.65 });
  const lowBarMat = new THREE.MeshStandardMaterial({ map: tex.lowBar, roughness: 0.55 });
  const highBarMat = new THREE.MeshStandardMaterial({ map: tex.highBar, roughness: 0.45, emissive: 0x0369a1, emissiveIntensity: 0.22 });
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.82, roughness: 0.22, emissive: 0xca8a04, emissiveIntensity: 0.25 });
  const coinGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.12, 16);
  coinGeo.rotateZ(Math.PI * 0.5);

  const glowMat = (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.35 });

  return {
    makeTrain(type, len, palIdx) {
      const m = TRAIN_META[palIdx % TRAIN_META.length];
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: m.body, roughness: 0.4, metalness: 0.2 });
      const roofMat = new THREE.MeshStandardMaterial({ color: m.roof, roughness: 0.45, metalness: 0.25 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: m.stripe, roughness: 0.35 });
      const sideMat = trainSideMats[m.texIdx];

      // Corpo central com laterais texturizadas reais!
      // A frente voltada para a câmera é +Z!
      const mats = [sideMat, sideMat, roofMat, darkMetal, bodyMat, bodyMat];
      const car = new THREE.Mesh(new THREE.BoxGeometry(TRAIN_W, TRAIN_H - 0.32, len), mats);
      car.position.set(0, 0.32 + (TRAIN_H - 0.32) * 0.5, -len * 0.5);
      car.castShadow = true;
      car.receiveShadow = true;
      g.add(car);

      // Chassi e rodas 3D
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(TRAIN_W * 0.9, 0.34, len - 0.4), darkMetal);
      chassis.position.set(0, 0.22, -len * 0.5);
      g.add(chassis);
      for (const wz of [-1.8, -len + 1.8]) {
        for (const wx of [-TRAIN_W * 0.42, TRAIN_W * 0.42]) {
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12), darkMetal);
          wh.rotation.z = Math.PI * 0.5;
          wh.position.set(wx, 0.32, wz);
          g.add(wh);
        }
      }

      // Unidades de AC salientes no teto
      const acCount = Math.max(2, Math.floor(len / 5));
      for (let i = 0; i < acCount; i++) {
        const ac = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 2.2), roofMat);
        ac.position.set(0, TRAIN_H + 0.08, -2.5 - i * (len - 4.5) / acCount);
        g.add(ac);
      }

      // Detalhes da frente (+Z)
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(TRAIN_W + 0.04, 0.4, 0.08), stripeMat);
      stripe.position.set(0, 1.15, 0.03);
      g.add(stripe);

      const wind = new THREE.Mesh(new THREE.BoxGeometry(TRAIN_W * 0.8, 1.05, 0.09), glassMat);
      wind.position.set(0, 2.25, 0.03);
      g.add(wind);

      const glint = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 1.02),
        new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.34 })
      );
      glint.position.set(-0.35, 2.25, 0.082);
      glint.rotation.z = -0.35;
      g.add(glint);

      const led = new THREE.Mesh(
        new THREE.PlaneGeometry(1.55, 0.34),
        new THREE.MeshBasicMaterial({ map: tex.leds[m.texIdx] })
      );
      led.position.set(0, 3.0, 0.06);
      g.add(led);

      // Faróis frontais brilhantes (+ cone de luz em trens expressos!)
      const hlColor = type === 'train_moving' ? 0xfde047 : 0xfef9c3;
      const hlMat = new THREE.MeshBasicMaterial({ color: hlColor });
      const beacons = [];
      for (const lx of [-0.88, 0.88]) {
        const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12), hlMat);
        hl.rotation.x = Math.PI * 0.5;
        hl.position.set(lx, 0.72, 0.05);
        g.add(hl);
        if (type === 'train_moving') {
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: 0xfde047, transparent: true, opacity: 0.7, depthWrite: false }));
          sp.position.set(lx, 0.72, 0.22);
          sp.scale.set(1.8, 1.8, 1);
          g.add(sp);
          beacons.push(sp);
        }
      }
      if (type === 'train_moving') {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(2.2, 10, 14, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
        );
        cone.rotation.x = -Math.PI * 0.5;
        cone.position.set(0, 0.75, 5.1);
        g.add(cone);
        beacons.push(cone);
      }

      // Rampa amarela/preta inclinada na frente (+Z -> z=0)
      if (type === 'train_ramp') {
        const slopeLen = Math.hypot(RAMP_LEN, TRAIN_H);
        const angle = Math.atan2(TRAIN_H, RAMP_LEN);
        const ramp = new THREE.Mesh(new THREE.BoxGeometry(TRAIN_W * 0.96, 0.22, slopeLen), rampMat);
        ramp.position.set(0, TRAIN_H * 0.5 - 0.05, RAMP_LEN * 0.5);
        ramp.rotation.x = angle;
        ramp.receiveShadow = true;
        ramp.castShadow = true;
        g.add(ramp);
      }

      g.userData.beacons = beacons;
      return g;
    },

    makeBarrier(type) {
      const g = new THREE.Group();
      if (type === 'barrier_low') {
        for (const lx of [-1.05, 1.05]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.32, 0.22), darkMetal);
          leg.position.set(lx, 0.66, 0);
          leg.castShadow = true;
          g.add(leg);
        }
        const board = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.72, 0.24), lowBarMat);
        board.position.set(0, 0.98, 0);
        board.castShadow = true;
        g.add(board);
        for (const bx of [-0.95, 0.95]) {
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
          bulb.position.set(bx, 1.4, 0);
          g.add(bulb);
        }
      } else {
        for (const lx of [-1.24, 1.24]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 0.26), darkMetal);
          post.position.set(lx, 1.6, 0);
          post.castShadow = true;
          g.add(post);
        }
        const sign = new THREE.Mesh(new THREE.BoxGeometry(2.74, 1.35, 0.28), highBarMat);
        sign.position.set(0, 2.32, 0);
        sign.castShadow = true;
        g.add(sign);
      }
      return g;
    },

    makeCoin() {
      const m = new THREE.Mesh(coinGeo, coinMat);
      m.castShadow = true;
      return m;
    },

    makePowerup(kind) {
      const g = new THREE.Group();
      const ringCol = { magnet: 0xf43f5e, sneakers: 0x10b981, jetpack: 0xf97316, double: 0xfacc15, board: 0x22d3ee }[kind];
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.06, 8, 22),
        new THREE.MeshBasicMaterial({ color: ringCol, transparent: true, opacity: 0.72 })
      );
      g.add(halo);

      if (kind === 'magnet') {
        const m = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.12, 10, 18, Math.PI), glowMat(0xef4444));
        m.rotation.z = Math.PI;
        m.position.y = 0.08;
        g.add(m);
        for (const x of [-0.32, 0.32]) {
          const tip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), glowMat(0xe2e8f0));
          tip.position.set(x, 0.18, 0);
          g.add(tip);
        }
      } else if (kind === 'sneakers') {
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.8), glowMat(0x4ade80));
        g.add(s);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 0.35), glowMat(0xffffff));
        wing.position.y = 0.18;
        g.add(wing);
      } else if (kind === 'jetpack') {
        for (const x of [-0.18, 0.18]) {
          const t = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.72, 10), glowMat(0xf97316));
          t.position.x = x;
          g.add(t);
        }
      } else if (kind === 'double') {
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), glowMat(0xfacc15));
        g.add(star);
      } else {
        const brd = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.95), glowMat(0x22d3ee));
        brd.rotation.x = 0.4;
        g.add(brd);
      }
      return g;
    },
  };
}
