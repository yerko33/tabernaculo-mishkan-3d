import * as THREE from 'three';

function createCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function makeTexture(canvas, { repeatX = 1, repeatY = 1, colorSpace = THREE.SRGBColorSpace } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = colorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Pequeño PRNG determinista para evitar variaciones aleatorias raras
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawCherub(ctx, cx, cy, scale, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;

  // Cuerpo estilizado
  ctx.beginPath();
  ctx.ellipse(0, 6, 7, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cabeza
  ctx.beginPath();
  ctx.arc(0, -16, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // Halo / corona fina
  ctx.beginPath();
  ctx.arc(0, -16, 11, 0, Math.PI * 2);
  ctx.stroke();

  // Alas extendidas izquierda y derecha
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 5, -2);
    ctx.quadraticCurveTo(dir * 26, -24, dir * 48, -10);
    ctx.quadraticCurveTo(dir * 38, 6, dir * 24, 10);
    ctx.quadraticCurveTo(dir * 12, 14, dir * 5, 8);
    ctx.closePath();
    ctx.fill();

    // Líneas de plumas
    ctx.strokeStyle = 'rgba(255, 240, 190, 0.45)';
    ctx.lineWidth = 1.2;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(dir * (10 + i * 4), 2);
      ctx.quadraticCurveTo(dir * (22 + i * 6), -8, dir * (30 + i * 5), -5 + i * 3);
      ctx.stroke();
    }
    ctx.strokeStyle = color;
  }

  // Base inferior / pies alados
  ctx.beginPath();
  ctx.moveTo(-10, 24);
  ctx.lineTo(10, 24);
  ctx.lineTo(0, 32);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function createLinenTextures() {
  const size = 256;
  const c = createCanvas(size, size);
  const ctx = c.getContext('2d');
  const b = createCanvas(size, size);
  const bctx = b.getContext('2d');

  ctx.fillStyle = '#efe6d2';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  const rand = mulberry32(101);
  // Trama de lino tejido
  for (let y = 0; y < size; y += 4) {
    const shade = 228 + Math.floor(rand() * 18);
    ctx.fillStyle = `rgb(${shade}, ${shade - 8}, ${shade - 25})`;
    ctx.fillRect(0, y, size, 2);
    bctx.fillStyle = y % 8 === 0 ? '#989898' : '#6c6c6c';
    bctx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 4) {
    const shade = 230 + Math.floor(rand() * 16);
    ctx.fillStyle = `rgba(${shade}, ${shade - 10}, ${shade - 28}, 0.52)`;
    ctx.fillRect(x, 0, 2, size);
    bctx.fillStyle = x % 8 === 0 ? 'rgba(170,170,170,0.45)' : 'rgba(95,95,95,0.45)';
    bctx.fillRect(x, 0, 2, size);
  }

  // Pliegues verticales suaves
  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, 'rgba(120,100,72,0.12)');
  grad.addColorStop(0.25, 'rgba(255,250,240,0.1)');
  grad.addColorStop(0.5, 'rgba(120,100,72,0.14)');
  grad.addColorStop(0.75, 'rgba(255,250,240,0.08)');
  grad.addColorStop(1, 'rgba(120,100,72,0.12)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return {
    map: makeTexture(c, { repeatX: 2, repeatY: 1 }),
    bumpMap: makeTexture(b, { repeatX: 2, repeatY: 1, colorSpace: THREE.NoColorSpace }),
  };
}

function createEmbroideredTexture({ withCherubim = true, repeatX = 1, repeatY = 1 } = {}) {
  const w = 512;
  const h = 512;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d');

  // Fondo azul, púrpura y carmesí tejido
  const stripes = [
    '#1b467a', // Azul (tekhelet)
    '#4f215f', // Púrpura (argaman)
    '#8c1f28', // Carmesí (tolaat shani)
    '#e8dcc2', // Lino fino
  ];

  const bandH = h / 8;
  for (let i = 0; i < 8; i++) {
    const col = stripes[i % stripes.length];
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bandH, w, bandH);

    // Filigrana dorada entre franjas
    ctx.fillStyle = '#d4af59';
    ctx.fillRect(0, i * bandH, w, 4);
    ctx.fillRect(0, (i + 1) * bandH - 4, w, 4);

    // Borde geométrico de rombos
    ctx.fillStyle = 'rgba(232, 198, 118, 0.55)';
    for (let x = 16; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, i * bandH + 8);
      ctx.lineTo(x + 6, i * bandH + 14);
      ctx.lineTo(x, i * bandH + 20);
      ctx.lineTo(x - 6, i * bandH + 14);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Textura sutil de tejido vertical
  for (let x = 0; x < w; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, 0, 2, h);
  }

  // Pliegues suaves
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  for (let i = 0; i <= 8; i++) {
    grad.addColorStop(i / 8, i % 2 === 0 ? 'rgba(0,0,0,0.18)' : 'rgba(255,240,210,0.08)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (withCherubim) {
    const positions = [
      [128, 128],
      [384, 128],
      [256, 256],
      [128, 384],
      [384, 384],
    ];
    for (const [cx, cy] of positions) {
      drawCherub(ctx, cx, cy, 1.35, '#e2be68');
    }
  }

  return makeTexture(c, { repeatX, repeatY });
}

function createHammeredMetalTextures(baseHex, darkHex, highlightHex, seed) {
  const size = 256;
  const c = createCanvas(size, size);
  const ctx = c.getContext('2d');
  const b = createCanvas(size, size);
  const bctx = b.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  const rand = mulberry32(seed);
  // Marcas sutiles de martillado
  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 16;

    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, highlightHex);
    g.addColorStop(0.7, baseHex);
    g.addColorStop(1, darkHex);
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bg = bctx.createRadialGradient(x, y, 0, x, y, r);
    bg.addColorStop(0, '#5a5a5a');
    bg.addColorStop(0.75, '#999999');
    bg.addColorStop(1, '#787878');
    bctx.globalAlpha = 0.35;
    bctx.fillStyle = bg;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }
  ctx.globalAlpha = 1;
  bctx.globalAlpha = 1;

  return {
    map: makeTexture(c, { repeatX: 1, repeatY: 1 }),
    bumpMap: makeTexture(b, { repeatX: 1, repeatY: 1, colorSpace: THREE.NoColorSpace }),
  };
}

function createWoodTexture() {
  const c = createCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6f482b';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(303);
  for (let y = 0; y < 256; y += 3) {
    const delta = Math.floor((rand() - 0.5) * 28);
    ctx.fillStyle = `rgb(${112 + delta}, ${72 + Math.floor(delta * 0.7)}, ${42 + Math.floor(delta * 0.5)})`;
    ctx.fillRect(0, y, 256, 3);
  }
  return makeTexture(c, { repeatX: 1, repeatY: 2 });
}

function createGoatHairTexture() {
  const c = createCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#241e19';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(404);
  for (let i = 0; i < 650; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const len = 10 + rand() * 24;
    const shade = 22 + Math.floor(rand() * 34);
    ctx.strokeStyle = `rgb(${shade + 8}, ${shade + 4}, ${shade})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 4, y + len);
    ctx.stroke();
  }
  return makeTexture(c, { repeatX: 3, repeatY: 2 });
}

function createRamSkinTexture() {
  const c = createCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6f231e';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(505);
  for (let i = 0; i < 320; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 8 + rand() * 22;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(136, 42, 34, 0.25)');
    g.addColorStop(1, 'rgba(72, 18, 16, 0.2)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeTexture(c, { repeatX: 2, repeatY: 2 });
}

function createOuterLeatherTexture() {
  const c = createCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#332924';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(606);
  for (let i = 0; i < 420; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 5 + rand() * 14;
    const s = 35 + Math.floor(rand() * 35);
    ctx.fillStyle = `rgba(${s + 14}, ${s + 8}, ${s + 4}, 0.25)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Costuras sutiles de paños de cuero
  ctx.strokeStyle = 'rgba(20, 14, 12, 0.55)';
  ctx.lineWidth = 2;
  for (let x = 64; x < 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  return makeTexture(c, { repeatX: 3, repeatY: 2 });
}

function createSandTextures() {
  const size = 512;
  const c = createCanvas(size, size);
  const ctx = c.getContext('2d');
  const b = createCanvas(size, size);
  const bctx = b.getContext('2d');

  ctx.fillStyle = '#c8a779';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Ondulaciones suaves de viento
  for (let y = 0; y < size; y++) {
    const wave = Math.sin((y / size) * Math.PI * 16) * 0.5 + Math.sin((y / size) * Math.PI * 6) * 0.3;
    const tone = Math.floor(wave * 10);
    ctx.fillStyle = `rgba(${204 + tone}, ${171 + tone}, ${124 + tone}, 0.22)`;
    ctx.fillRect(0, y, size, 1);

    const bt = 128 + Math.floor(wave * 34);
    bctx.fillStyle = `rgb(${bt},${bt},${bt})`;
    bctx.fillRect(0, y, size, 1);
  }

  const rand = mulberry32(707);
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const dark = rand() > 0.5;
    ctx.fillStyle = dark ? 'rgba(130, 98, 60, 0.16)' : 'rgba(242, 224, 186, 0.18)';
    ctx.fillRect(x, y, 2, 2);
  }

  return {
    map: makeTexture(c, { repeatX: 26, repeatY: 26 }),
    bumpMap: makeTexture(b, { repeatX: 26, repeatY: 26, colorSpace: THREE.NoColorSpace }),
  };
}

function createEmbersTexture() {
  const c = createCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b110d';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(808);
  for (let i = 0; i < 120; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 8 + rand() * 22;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, '#ffcf6e');
    g.addColorStop(0.45, '#e85a17');
    g.addColorStop(1, 'rgba(35, 16, 10, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeTexture(c, { repeatX: 1, repeatY: 1 });
}

export function createMaterials() {
  const linen = createLinenTextures();
  const goldTex = createHammeredMetalTextures('#cfa24b', '#966c23', '#f5d98e', 201);
  const bronzeTex = createHammeredMetalTextures('#8b5b34', '#52321b', '#c98e57', 202);
  const silverTex = createHammeredMetalTextures('#c2c5ca', '#7e848d', '#ebedf0', 203);
  const sand = createSandTextures();
  const embersMap = createEmbersTexture();

  const embroideredCeilingTex = createEmbroideredTexture({ withCherubim: true, repeatX: 3, repeatY: 1 });
  const veilTex = createEmbroideredTexture({ withCherubim: true, repeatX: 1, repeatY: 1 });
  const screenTex = createEmbroideredTexture({ withCherubim: false, repeatX: 1, repeatY: 1 });
  const gateTex = createEmbroideredTexture({ withCherubim: false, repeatX: 2, repeatY: 1 });

  return {
    linen: new THREE.MeshStandardMaterial({
      map: linen.map,
      bumpMap: linen.bumpMap,
      bumpScale: 0.02,
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    gateCurtain: new THREE.MeshStandardMaterial({
      map: gateTex,
      roughness: 0.88,
      metalness: 0.06,
      side: THREE.DoubleSide,
    }),
    holyScreen: new THREE.MeshStandardMaterial({
      map: screenTex,
      roughness: 0.85,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }),
    veil: new THREE.MeshStandardMaterial({
      map: veilTex,
      roughness: 0.82,
      metalness: 0.14,
      side: THREE.DoubleSide,
    }),
    ceilingCherubim: new THREE.MeshStandardMaterial({
      map: embroideredCeilingTex,
      roughness: 0.8,
      metalness: 0.15,
      side: THREE.DoubleSide,
    }),
    gold: new THREE.MeshStandardMaterial({
      map: goldTex.map,
      bumpMap: goldTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.28,
      metalness: 0.92,
    }),
    goldInner: new THREE.MeshStandardMaterial({
      map: goldTex.map,
      bumpMap: goldTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.25,
      metalness: 0.94,
      side: THREE.DoubleSide,
    }),
    bronze: new THREE.MeshStandardMaterial({
      map: bronzeTex.map,
      bumpMap: bronzeTex.bumpMap,
      bumpScale: 0.022,
      roughness: 0.38,
      metalness: 0.82,
    }),
    silver: new THREE.MeshStandardMaterial({
      map: silverTex.map,
      bumpMap: silverTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.32,
      metalness: 0.88,
    }),
    acacia: new THREE.MeshStandardMaterial({
      map: createWoodTexture(),
      roughness: 0.84,
      metalness: 0.04,
    }),
    goatHair: new THREE.MeshStandardMaterial({
      map: createGoatHairTexture(),
      roughness: 0.97,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    ramSkin: new THREE.MeshStandardMaterial({
      map: createRamSkinTexture(),
      roughness: 0.88,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    outerLeather: new THREE.MeshStandardMaterial({
      map: createOuterLeatherTexture(),
      roughness: 0.86,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
    sand: new THREE.MeshStandardMaterial({
      map: sand.map,
      bumpMap: sand.bumpMap,
      bumpScale: 0.05,
      roughness: 0.95,
      metalness: 0.0,
    }),
    rope: new THREE.MeshStandardMaterial({
      color: 0xbda176,
      roughness: 0.95,
      metalness: 0.0,
    }),
    bread: new THREE.MeshStandardMaterial({
      color: 0xc99658,
      roughness: 0.85,
      metalness: 0.02,
    }),
    water: new THREE.MeshPhysicalMaterial({
      color: 0x3b7684,
      roughness: 0.06,
      metalness: 0.38,
      transparent: true,
      opacity: 0.84,
      reflectivity: 0.95,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
    embers: new THREE.MeshStandardMaterial({
      map: embersMap,
      emissiveMap: embersMap,
      emissive: new THREE.Color(0xff6b1a),
      emissiveIntensity: 1.8,
      roughness: 0.9,
    }),
    flame: new THREE.MeshBasicMaterial({
      color: 0xffd27a,
    }),
  };
}
