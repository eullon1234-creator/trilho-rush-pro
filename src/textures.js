import * as THREE from 'three';
import { ASSETS } from './assets.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, ctx: c.getContext('2d') };
}

function finalizeTex(canvas, { repeatX = 1, repeatY = 1, srgb = true, maxAniso = 4, clamp = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (clamp) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  } else {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function loadImageTex(dataUrl, { repeatX = 1, repeatY = 1, clamp = false, maxAniso = 4 } = {}) {
  const tex = new THREE.Texture();
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  if (clamp) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  } else {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  const img = new Image();
  img.onload = () => { tex.image = img; tex.needsUpdate = true; };
  img.src = dataUrl;
  return tex;
}

export function createTextures(maxAniso = 4) {
  // 1. Texturas reais geradas (muro grafitado + vagões em 3 cores)
  const wallGraffiti = loadImageTex(ASSETS.wall, { repeatX: 1, repeatY: 1, maxAniso });
  const trains = [
    loadImageTex(ASSETS.train_0, { clamp: true, maxAniso }),
    loadImageTex(ASSETS.train_1, { clamp: true, maxAniso }),
    loadImageTex(ASSETS.train_2, { clamp: true, maxAniso }),
  ];

  // 2. Leito dos 3 trilhos (brita, passarelas de concreto, dormentes de madeira e trilhos metálicos)
  const track = (() => {
    const { c, ctx } = makeCanvas(512, 512);
    // Base brita cinza quente
    ctx.fillStyle = '#5c616a';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      const v = 70 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgb(${v + 4},${v},${v - 3})`;
      const s = 2 + Math.random() * 4;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, s, s);
    }

    // Passarelas entre pistas
    const walkways = [0, 152, 336, 488];
    for (const wx of walkways) {
      ctx.fillStyle = '#9aa3af';
      ctx.fillRect(wx, 0, 24, 512);
      ctx.fillStyle = '#d6dde6';
      ctx.fillRect(wx + 2, 0, 3, 512);
    }

    // 3 pistas: centros aproximados
    const centers = [88, 256, 424];
    for (const cx of centers) {
      // Faixa mais escura sob os dormentes
      ctx.fillStyle = 'rgba(20,22,28,0.34)';
      ctx.fillRect(cx - 58, 0, 116, 512);

      // Dormentes de madeira (8 por tile)
      for (let y = 0; y < 512; y += 64) {
        ctx.fillStyle = '#4e3422';
        ctx.fillRect(cx - 52, y + 10, 104, 24);
        ctx.fillStyle = '#6b4930';
        ctx.fillRect(cx - 50, y + 12, 100, 16);
        ctx.fillStyle = '#332013';
        ctx.fillRect(cx - 46, y + 29, 92, 5);
        // Chapas de fixação
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(cx - 40, y + 15, 12, 10);
        ctx.fillRect(cx + 28, y + 15, 12, 10);
      }

      // Trilhos de aço brilhante
      for (const rx of [-34, 34]) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(cx + rx - 6, 0, 12, 512);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(cx + rx - 3.5, 0, 7, 512);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx + rx - 1, 0, 2, 512);
      }
    }

    return finalizeTex(c, { repeatX: 1, repeatY: 16, maxAniso });
  })();

  // 3. Regata mostarda exata da foto: "Fé, hoje e sempre." + florzinha amarela
  const shirtFront = (() => {
    const { c, ctx } = makeCanvas(512, 512);
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#dfa039');
    g.addColorStop(0.55, '#c98727');
    g.addColorStop(1, '#a96c18');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Sombras sutis horizontais de tecido
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, 420, 512, 92);

    // Decote ribana
    ctx.strokeStyle = '#9e6518';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(256, 18, 118, 0.1, Math.PI - 0.1);
    ctx.stroke();

    // Frase em script branco de alto contraste + florzinha
    ctx.save();
    ctx.translate(256, 250);
    ctx.font = 'italic bold 56px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(60,30,5,0.42)';
    ctx.fillText('Fé, hoje e sempre.', 3, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Fé, hoje e sempre.', 0, 0);

    // Florzinha amarela delicada ao lado
    ctx.translate(185, -38);
    ctx.fillStyle = '#fef08a';
    for (let a = 0; a < 5; a++) {
      const ang = (a / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(ang) * 14, Math.sin(ang) * 14, 9, 13, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ca8a04';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    return finalizeTex(c, { clamp: true, maxAniso });
  })();

  // 4. Rosto cartoon estilizado da personagem
  const face = (() => {
    const { c, ctx } = makeCanvas(512, 512);
    ctx.fillStyle = '#d89d72';
    ctx.fillRect(0, 0, 512, 512);

    // Leve rubor rosado nas bochechas
    for (const cx of [148, 364]) {
      const rg = ctx.createRadialGradient(cx, 315, 8, cx, 315, 62);
      rg.addColorStop(0, 'rgba(244, 114, 114, 0.34)');
      rg.addColorStop(1, 'rgba(244, 114, 114, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, 315, 62, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sobrancelhas escuras bem desenhadas
    ctx.strokeStyle = '#241a16';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(132, 198); ctx.quadraticCurveTo(175, 174, 214, 196);
    ctx.moveTo(298, 196); ctx.quadraticCurveTo(337, 174, 380, 198);
    ctx.stroke();

    // Olhos grandes expressivos
    for (const ex of [176, 336]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, 250, 40, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1f1714';
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.fillStyle = '#3b2416';
      ctx.beginPath();
      ctx.arc(ex, 252, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#120b07';
      ctx.beginPath();
      ctx.arc(ex, 252, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 9, 239, 9, 0, Math.PI * 2);
      ctx.arc(ex + 9, 261, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nariz suave
    ctx.strokeStyle = '#9c6644';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(256, 304, 18, 0.25, Math.PI - 0.25);
    ctx.stroke();

    // Sorriso simpático
    ctx.strokeStyle = '#7c3f2c';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(206, 360);
    ctx.quadraticCurveTo(256, 404, 306, 360);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(216, 365);
    ctx.quadraticCurveTo(256, 394, 296, 365);
    ctx.quadraticCurveTo(256, 376, 216, 365);
    ctx.fill();

    return finalizeTex(c, { clamp: true, maxAniso });
  })();

  // 5. Jeans suave realista (sem linha tracejada vertical)
  const denim = (() => {
    const { c, ctx } = makeCanvas(256, 256);
    ctx.fillStyle = '#2d5785';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.055)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 12);
    }
    return finalizeTex(c, { repeatX: 1, repeatY: 1, maxAniso });
  })();

  // 6. Rampa amarela/preta listrada antiderrapante
  const ramp = (() => {
    const { c, ctx } = makeCanvas(256, 512);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = '#1e293b';
    for (let y = -64; y < 580; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y + 28);
      ctx.lineTo(128, y);
      ctx.lineTo(256, y + 28);
      ctx.lineTo(256, y + 48);
      ctx.lineTo(128, y + 20);
      ctx.lineTo(0, y + 48);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 242, 498);
    return finalizeTex(c, { clamp: true, maxAniso });
  })();

  // 7. Barreira baixa vermelha/branca
  const lowBar = (() => {
    const { c, ctx } = makeCanvas(512, 160);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = '#ffffff';
    for (let x = -80; x < 560; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, 160);
      ctx.lineTo(x + 42, 0);
      ctx.lineTo(x + 86, 0);
      ctx.lineTo(x + 44, 160);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, 500, 148);
    return finalizeTex(c, { clamp: true, maxAniso });
  })();

  // 8. Placa suspensa azul com setas amarelas "ABAIXE"
  const highBar = (() => {
    const { c, ctx } = makeCanvas(512, 256);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 20;
    ctx.strokeRect(10, 10, 492, 236);
    // 3 setas para baixo
    ctx.fillStyle = '#fde047';
    for (const ax of [128, 256, 384]) {
      ctx.beginPath();
      ctx.moveTo(ax - 38, 92);
      ctx.lineTo(ax + 38, 92);
      ctx.lineTo(ax, 178);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(ax - 16, 48, 32, 48);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ROLE!', 256, 224);
    return finalizeTex(c, { clamp: true, maxAniso });
  })();

  // 9. Janelas de prédios urbanos coloridos (emissive map separado para brilhar à noite!)
  function makeBuildingTex(baseHex) {
    const { c, ctx } = makeCanvas(256, 512);
    const { c: ec, ctx: ectx } = makeCanvas(256, 512);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 512);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, 256, 512);

    // Sombras de lajes
    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, y, 256, 6);
    }
    // Grade de janelas
    for (let y = 16; y < 512; y += 64) {
      for (let x = 18; x < 240; x += 58) {
        const lit = Math.random() > 0.42;
        ctx.fillStyle = lit ? '#fef08a' : '#1e293b';
        ctx.fillRect(x, y, 36, 36);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(x + 4, y + 4, 8, 28);
        if (lit) {
          ectx.fillStyle = Math.random() > 0.25 ? '#fde047' : '#7dd3fc';
          ectx.fillRect(x, y, 36, 36);
        }
      }
    }
    return {
      map: finalizeTex(c, { clamp: true, maxAniso }),
      emissiveMap: finalizeTex(ec, { clamp: true, maxAniso }),
    };
  }

  const buildingPalettes = [
    '#e07a5f', '#3d7ea6', '#f2a65a', '#4ea8de',
    '#e63946', '#2a9d8f', '#f4a261', '#6d597a',
  ].map(makeBuildingTex);

  // 10. Letreiro frontal do trem
  function makeLedTex(label, color = '#fde047') {
    const { c, ctx } = makeCanvas(256, 64);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = color;
    ctx.font = '900 30px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 34);
    return finalizeTex(c, { clamp: true, maxAniso });
  }
  const leds = [
    makeLedTex('EXPRESSO BR', '#fde047'),
    makeLedTex('CENTRO • L1', '#38bdf8'),
    makeLedTex('PRAIA • L2', '#4ade80'),
  ];

  // 11. Glow radial suave para partículas / faróis / halos
  const glow = (() => {
    const { c, ctx } = makeCanvas(128, 128);
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return finalizeTex(c, { clamp: true, maxAniso });
  })();

  // 12. Face gravada da moeda (aro + estrela brilhante)
  const coinFace = (() => {
    const { c, ctx } = makeCanvas(128, 128);
    const g = ctx.createRadialGradient(48, 42, 6, 64, 64, 62);
    g.addColorStop(0, '#fef9c3');
    g.addColorStop(0.45, '#facc15');
    g.addColorStop(0.82, '#eab308');
    g.addColorStop(1, '#a16207');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(64, 64, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(64, 64, 50, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(64, 64, 45, 0, Math.PI * 2);
    ctx.stroke();
    // Estrela central em relevo
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 28 : 12;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = 64 + Math.cos(a) * r;
      const y = 64 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 2;
    ctx.stroke();
    return finalizeTex(c, { clamp: true, maxAniso });
  })();

  // 13. Outdoors urbanos neon para fachadas de prédios
  function makeBillboard(title, sub, bg1, bg2, accent) {
    const { c, ctx } = makeCanvas(256, 128);
    const g = ctx.createLinearGradient(0, 0, 256, 128);
    g.addColorStop(0, bg1);
    g.addColorStop(1, bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(10, 10, 236, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 128, 54);
    ctx.fillStyle = accent;
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.fillText(sub, 128, 96);
    return finalizeTex(c, { clamp: true, maxAniso });
  }
  const billboards = [
    makeBillboard('TRILHO', 'RUSH 3D', '#0f172a', '#0284c7', '#fde047'),
    makeBillboard('METRO', 'EXPRESSO', '#1e1b4b', '#db2777', '#67e8f9'),
    makeBillboard('TURBO', 'PRANCHA+', '#064e3b', '#059669', '#fde047'),
  ];

  // 14. Barreira móvel listrada laranja/preta
  const moveBar = (() => {
    const { c, ctx } = makeCanvas(512, 160);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = '#0f172a';
    for (let x = -80; x < 560; x += 84) {
      ctx.beginPath();
      ctx.moveTo(x, 160);
      ctx.lineTo(x + 36, 0);
      ctx.lineTo(x + 70, 0);
      ctx.lineTo(x + 34, 160);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 146);
    return finalizeTex(c, { clamp: true, maxAniso });
  })();

  // 15. Caixa surpresa dourada
  const mysteryBox = (() => {
    const { c, ctx } = makeCanvas(128, 128);
    const g = ctx.createLinearGradient(0, 0, 128, 128);
    g.addColorStop(0, '#c084fc');
    g.addColorStop(0.5, '#7e22ce');
    g.addColorStop(1, '#3b0764');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 118, 118);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 78px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 64, 68);
    return finalizeTex(c, { clamp: true, maxAniso });
  })();

  return {
    wallGraffiti, trains, track, shirtFront, face, denim,
    ramp, lowBar, highBar, buildingPalettes, leds, glow,
    coinFace, billboards, moveBar, mysteryBox,
  };
}
