import * as THREE from 'three';
import { createBiblicalFigure } from './people.js';
import { tagInspectable } from './courtyard.js';

// Posiciones de las 12 tribus según Números 2:
// +X = Este (frente a la entrada), -X = Oeste, -Z = Norte, +Z = Sur
const TRIBES = [
  // ESTE (+X) — Estandarte principal: Judá
  { name: 'Judá', side: 'Este (Centro)', x: 38.5, z: 0, color: '#2b4f8c', accent: '#e0bc66', main: true, ref: 'Números 2:3' },
  { name: 'Isacar', side: 'Este (Norte)', x: 38.5, z: -13.5, color: '#3f5a78', accent: '#d9c38e', main: false, ref: 'Números 2:5' },
  { name: 'Zabulón', side: 'Este (Sur)', x: 38.5, z: 13.5, color: '#476e85', accent: '#d6dce2', main: false, ref: 'Números 2:7' },

  // SUR (+Z) — Estandarte principal: Rubén
  { name: 'Rubén', side: 'Sur (Centro)', x: 0, z: 26.5, color: '#8f2929', accent: '#e8c474', main: true, ref: 'Números 2:10' },
  { name: 'Simeón', side: 'Sur (Este)', x: 15.5, z: 26.5, color: '#3d6e4c', accent: '#d8c28c', main: false, ref: 'Números 2:12' },
  { name: 'Gad', side: 'Sur (Oeste)', x: -15.5, z: 26.5, color: '#7a5233', accent: '#e6d3ad', main: false, ref: 'Números 2:14' },

  // OESTE (-X) — Estandarte principal: Efraín
  { name: 'Efraín', side: 'Oeste (Centro)', x: -37.5, z: 0, color: '#5c3b28', accent: '#e5be6c', main: true, ref: 'Números 2:18' },
  { name: 'Manasés', side: 'Oeste (Norte)', x: -37.5, z: -13.5, color: '#3b4f45', accent: '#d8be82', main: false, ref: 'Números 2:20' },
  { name: 'Benjamín', side: 'Oeste (Sur)', x: -37.5, z: 13.5, color: '#523463', accent: '#e0c57e', main: false, ref: 'Números 2:22' },

  // NORTE (-Z) — Estandarte principal: Dan
  { name: 'Dan', side: 'Norte (Centro)', x: 0, z: -26.5, color: '#245269', accent: '#e5c678', main: true, ref: 'Números 2:25' },
  { name: 'Aser', side: 'Norte (Oeste)', x: -15.5, z: -26.5, color: '#6b6f38', accent: '#ede0b9', main: false, ref: 'Números 2:27' },
  { name: 'Neftalí', side: 'Norte (Este)', x: 15.5, z: -26.5, color: '#2c5f58', accent: '#e2cc92', main: false, ref: 'Números 2:29' },
];

function createBannerTexture(name, side, bgHex, accentHex, isMain) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Fondo de tela del estandarte
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 256);

  // Marco ornamental dorado/claro
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = isMain ? 12 : 8;
  ctx.strokeRect(14, 14, 484, 228);

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, 456, 200);

  // Pequeña estrella / emblema superior
  if (isMain) {
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(256, 58, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nombre de la tribu en gran tamaño legible
  ctx.fillStyle = '#fff8ea';
  ctx.font = 'bold 74px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.toUpperCase(), 256, isMain ? 132 : 118);

  // Subtítulo con posición bíblica
  ctx.fillStyle = accentHex;
  ctx.font = '600 26px sans-serif';
  ctx.fillText(side, 256, isMain ? 196 : 186);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createTentFabricTexture(baseHex, stripeHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Franjas horizontales tejidas típicas de tiendas de pelo de cabra
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = stripeHex;
    ctx.fillRect(0, y, 256, 9);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, y + 10, 256, 2);
  }
  // Trama sutil
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(255,245,230,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, 0, 2, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function createCampTent(x, z, rotY, colorPair, shared) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const w = 4.6;
  const d = 3.4;
  const ridgeH = 3.15;
  const eaveH = 2.15;

  const roofMat = shared.roofMats[colorPair];
  const wallMat = shared.wallMats[colorPair];

  const roof = new THREE.Mesh(shared.roofGeo, roofMat);
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Pared trasera y paredes laterales
  const backWall = new THREE.Mesh(shared.backGeo, wallMat);
  backWall.position.set(0, eaveH * 0.5, -d * 0.5);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  g.add(backWall);

  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(shared.sideGeo, wallMat);
    side.rotation.y = Math.PI / 2;
    side.position.set(sx * w * 0.5, eaveH * 0.5, 0);
    side.castShadow = true;
    side.receiveShadow = true;
    g.add(side);
  }

  // Cortinas frontales CERRADAS por defecto, con abertura central al acercarse
  const flapW = w * 0.5;
  const leftPivot = new THREE.Group();
  leftPivot.position.set(-w * 0.5, eaveH * 0.5, d * 0.5);
  const leftFlap = new THREE.Mesh(shared.flapGeo, wallMat);
  leftFlap.position.set(flapW * 0.5, 0, 0);
  leftFlap.castShadow = true;
  leftPivot.add(leftFlap);

  const rightPivot = new THREE.Group();
  rightPivot.position.set(w * 0.5, eaveH * 0.5, d * 0.5);
  const rightFlap = new THREE.Mesh(shared.flapGeo, wallMat);
  rightFlap.position.set(-flapW * 0.5, 0, 0);
  rightFlap.castShadow = true;
  rightPivot.add(rightFlap);

  g.add(leftPivot, rightPivot);

  // --- Interior con utensilios propios de la época ---
  const rug = new THREE.Mesh(shared.rugGeo, shared.rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.015;
  g.add(rug);

  // Mesa baja de madera
  const lowTable = new THREE.Mesh(shared.tableTopGeo, shared.woodMat);
  lowTable.position.set(-0.85, 0.34, -0.55);
  g.add(lowTable);

  // Cuenco, platos, taza y lámpara de aceite de barro sobre la mesa
  const bowl = new THREE.Mesh(shared.bowlGeo, shared.clayMat);
  bowl.position.set(-1.05, 0.4, -0.52);
  const plate1 = new THREE.Mesh(shared.plateGeo, shared.clayMat);
  plate1.position.set(-0.78, 0.388, -0.42);
  const plate2 = new THREE.Mesh(shared.plateGeo, shared.clayDarkMat);
  plate2.position.set(-0.78, 0.405, -0.42);
  const cup = new THREE.Mesh(shared.cupGeo, shared.clayDarkMat);
  cup.position.set(-0.56, 0.42, -0.45);
  const oilLamp = new THREE.Mesh(shared.lampGeo, shared.clayDarkMat);
  oilLamp.position.set(-0.66, 0.39, -0.62);
  const lampFlame = new THREE.Mesh(shared.lampFlameGeo, shared.lampFlameMat);
  lampFlame.position.set(-0.62, 0.43, -0.62);
  g.add(bowl, plate1, plate2, cup, oilLamp, lampFlame);

  // Cesta de mimbre con panes planos junto a la mesa
  const basket = new THREE.Mesh(shared.basketGeo, shared.wickerMat);
  basket.position.set(-1.58, 0.12, -0.35);
  const bLoaf1 = new THREE.Mesh(shared.flatBreadGeo, shared.breadMat);
  bLoaf1.position.set(-1.56, 0.25, -0.33);
  const bLoaf2 = new THREE.Mesh(shared.flatBreadGeo, shared.breadMat);
  bLoaf2.position.set(-1.61, 0.275, -0.38);
  g.add(basket, bLoaf1, bLoaf2);

  // Molino manual de piedra (mortero y mano) para moler harina
  const millBase = new THREE.Mesh(shared.millGeo, shared.stoneMat);
  millBase.position.set(-1.52, 0.08, 0.48);
  const millTop = new THREE.Mesh(shared.millTopGeo, shared.stoneDarkMat);
  millTop.position.set(-1.52, 0.19, 0.48);
  const pestle = new THREE.Mesh(shared.pestleGeo, shared.stoneDarkMat);
  pestle.position.set(-1.46, 0.25, 0.46);
  pestle.rotation.z = -0.35;
  g.add(millBase, millTop, pestle);

  // Arcón / cofre de madera con herraje de bronce junto a la pared trasera
  const chest = new THREE.Mesh(shared.chestGeo, shared.chestWoodMat);
  chest.position.set(-0.08, 0.24, -1.26);
  chest.castShadow = true;
  const chestLid = new THREE.Mesh(shared.chestLidGeo, shared.woodMat);
  chestLid.position.set(-0.08, 0.49, -1.26);
  const clasp = new THREE.Mesh(shared.claspGeo, shared.bronzeMat);
  clasp.position.set(-0.08, 0.44, -1.03);
  g.add(chest, chestLid, clasp);

  // Fogón pequeño de piedras con olla de bronce cerca del costado derecho
  const hearth = new THREE.Mesh(shared.hearthRingGeo, shared.stoneMat);
  hearth.rotation.x = Math.PI / 2;
  hearth.position.set(1.52, 0.05, 0.56);
  const embers = new THREE.Mesh(shared.emberDiscGeo, shared.emberMat);
  embers.rotation.x = -Math.PI / 2;
  embers.position.set(1.52, 0.03, 0.56);
  const pot = new THREE.Mesh(shared.potGeo, shared.bronzeMat);
  pot.position.set(1.52, 0.16, 0.56);
  g.add(hearth, embers, pot);

  // Segunda estera enrollada de reserva en el rincón trasero derecho
  const roll = new THREE.Mesh(shared.rollMatGeo, shared.blanketAltMat);
  roll.rotation.z = Math.PI / 2;
  roll.position.set(1.62, 0.11, -1.16);
  g.add(roll);

  // Esteras / mantas enrolladas para dormir en el lado derecho
  const bedMat = new THREE.Mesh(shared.bedGeo, shared.blanketMat);
  bedMat.rotation.x = -Math.PI / 2;
  bedMat.position.set(1.05, 0.05, -0.45);
  const pillow = new THREE.Mesh(shared.pillowGeo, shared.linenMat);
  pillow.rotation.z = Math.PI / 2;
  pillow.position.set(1.05, 0.12, -1.0);
  g.add(bedMat, pillow);

  // Tinajas de agua de barro dentro y junto a la entrada
  const jar1 = new THREE.Mesh(shared.jarGeo, shared.clayMat);
  jar1.position.set(-1.55, 0, -1.02);
  const jar2 = new THREE.Mesh(shared.jarGeo, shared.clayDarkMat);
  jar2.scale.setScalar(0.82);
  jar2.position.set(-1.22, 0, -1.08);
  const jarOut = new THREE.Mesh(shared.jarGeo, shared.clayMat);
  jarOut.position.set(w * 0.39, 0, d * 0.5 + 0.36);
  jarOut.castShadow = true;
  g.add(jar1, jar2, jarOut);

  // Postes de madera interiores y de las esquinas
  for (const px of [-w * 0.28, w * 0.28]) {
    const p = new THREE.Mesh(shared.ridgePoleGeo, shared.woodMat);
    p.position.set(px, ridgeH * 0.5, 0);
    g.add(p);
  }
  const ropeVerts = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx * w * 0.5;
      const cz = sz * d * 0.5;
      const cp = new THREE.Mesh(shared.cornerPoleGeo, shared.woodMat);
      cp.position.set(cx, eaveH * 0.5, cz);
      g.add(cp);

      const stakeX = cx + sx * 1.05;
      const stakeZ = cz + sz * 0.85;
      const stake = new THREE.Mesh(shared.stakeGeo, shared.woodMat);
      stake.rotation.x = Math.PI;
      stake.position.set(stakeX, 0.08, stakeZ);
      g.add(stake);

      ropeVerts.push(cx, eaveH, cz, stakeX, 0.14, stakeZ);
    }
  }
  const ropeGeo = new THREE.BufferGeometry();
  ropeGeo.setAttribute('position', new THREE.Float32BufferAttribute(ropeVerts, 3));
  g.add(new THREE.LineSegments(ropeGeo, shared.ropeMat));

  // Posición mundial de la puerta para abrirla al acercarse
  const doorLocal = new THREE.Vector3(0, 0, d * 0.5);
  doorLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);

  return {
    group: g,
    doorX: x + doorLocal.x,
    doorZ: z + doorLocal.z,
    leftPivot,
    rightPivot,
    open: 0,
  };
}

export function buildCampAndTribes(collisions) {
  const group = new THREE.Group();
  group.name = 'TribesCamp';

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.88 });
  const finialMat = new THREE.MeshStandardMaterial({ color: 0xd4af5a, metalness: 0.85, roughness: 0.3 });
  const tentColors = [
    ['#362b22', '#261d17'],
    ['#4b3b2d', '#33271e'],
    ['#5d4937', '#3f3125'],
    ['#2f2720', '#44362b'],
  ];

  const banners = [];
  const villagers = [];
  const tents = [];

  // Geometrías y materiales compartidos para las 72 tiendas (óptimo rendimiento en móvil)
  const tw = 4.6;
  const td = 3.4;
  const ridgeH = 3.15;
  const eaveH = 2.15;
  const roofGeo = new THREE.PlaneGeometry(tw, td, 12, 8);
  roofGeo.rotateX(-Math.PI / 2);
  const rPos = roofGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const px = rPos.getX(i);
    const pz = rPos.getZ(i);
    const normZ = Math.abs(pz) / (td * 0.5);
    const normX = Math.abs(px) / (tw * 0.5);
    let y = THREE.MathUtils.lerp(ridgeH, eaveH, Math.pow(normZ, 0.85));
    y -= Math.sin(normX * Math.PI) * 0.09 * normZ;
    y += Math.cos(normX * Math.PI * 1.5) * 0.06 * (1 - normZ);
    rPos.setY(i, y);
  }
  roofGeo.computeVertexNormals();

  const jarProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.16, 0.2),
    new THREE.Vector2(0.12, 0.38),
    new THREE.Vector2(0.06, 0.45),
    new THREE.Vector2(0.08, 0.52),
  ];

  const shared = {
    roofGeo,
    backGeo: new THREE.PlaneGeometry(tw, eaveH + 0.06),
    sideGeo: new THREE.PlaneGeometry(td, eaveH + 0.06),
    flapGeo: new THREE.PlaneGeometry(tw * 0.5, eaveH + 0.04),
    rugGeo: new THREE.PlaneGeometry(tw - 0.55, td - 0.45),
    tableTopGeo: new THREE.BoxGeometry(0.95, 0.08, 0.55),
    bowlGeo: new THREE.CylinderGeometry(0.13, 0.07, 0.08, 10),
    lampGeo: new THREE.CylinderGeometry(0.06, 0.08, 0.04, 8),
    lampFlameGeo: new THREE.SphereGeometry(0.025, 6, 6),
    bedGeo: new THREE.PlaneGeometry(1.15, 1.55),
    pillowGeo: new THREE.CylinderGeometry(0.09, 0.09, 0.55, 8),
    jarGeo: new THREE.LatheGeometry(jarProfile, 10),
    ridgePoleGeo: new THREE.CylinderGeometry(0.045, 0.055, ridgeH + 0.04, 6),
    cornerPoleGeo: new THREE.CylinderGeometry(0.036, 0.044, eaveH + 0.04, 5),
    stakeGeo: new THREE.ConeGeometry(0.04, 0.22, 5),
    roofMats: tentColors.map(
      (cp) =>
        new THREE.MeshStandardMaterial({
          map: createTentFabricTexture(cp[0], cp[1]),
          roughness: 0.96,
          side: THREE.DoubleSide,
        })
    ),
    wallMats: tentColors.map(
      (cp) =>
        new THREE.MeshStandardMaterial({
          map: createTentFabricTexture(cp[1], cp[0]),
          roughness: 0.97,
          side: THREE.DoubleSide,
        })
    ),
    woodMat: new THREE.MeshStandardMaterial({ color: 0x573b24, roughness: 0.9 }),
    ropeMat: new THREE.LineBasicMaterial({ color: 0xbda27a, transparent: true, opacity: 0.7 }),
    rugMat: new THREE.MeshStandardMaterial({ color: 0x5e3022, roughness: 0.98 }),
    clayMat: new THREE.MeshStandardMaterial({ color: 0xa46b47, roughness: 0.88 }),
    clayDarkMat: new THREE.MeshStandardMaterial({ color: 0x7a4e33, roughness: 0.9 }),
    blanketMat: new THREE.MeshStandardMaterial({ color: 0xc2aa86, roughness: 0.95 }),
    linenMat: new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.94 }),
    // Geometrías y materiales compartidos de los utensilios adicionales
    plateGeo: new THREE.CylinderGeometry(0.11, 0.085, 0.018, 12),
    cupGeo: new THREE.CylinderGeometry(0.042, 0.032, 0.085, 10),
    basketGeo: new THREE.CylinderGeometry(0.22, 0.17, 0.24, 14),
    flatBreadGeo: new THREE.CylinderGeometry(0.1, 0.1, 0.024, 12),
    millGeo: new THREE.CylinderGeometry(0.2, 0.23, 0.16, 12),
    millTopGeo: new THREE.CylinderGeometry(0.14, 0.17, 0.08, 12),
    pestleGeo: new THREE.CylinderGeometry(0.025, 0.036, 0.22, 8),
    chestGeo: new THREE.BoxGeometry(0.86, 0.46, 0.46),
    chestLidGeo: new THREE.BoxGeometry(0.9, 0.06, 0.5),
    claspGeo: new THREE.BoxGeometry(0.08, 0.08, 0.03),
    hearthRingGeo: new THREE.TorusGeometry(0.22, 0.055, 8, 12),
    emberDiscGeo: new THREE.CircleGeometry(0.18, 12),
    potGeo: new THREE.SphereGeometry(0.16, 12, 10, 0, Math.PI * 2, Math.PI * 0.28, Math.PI * 0.72),
    rollMatGeo: new THREE.CylinderGeometry(0.11, 0.11, 0.92, 10),
    wickerMat: new THREE.MeshStandardMaterial({ color: 0xb69058, roughness: 0.95 }),
    breadMat: new THREE.MeshStandardMaterial({ color: 0xc99658, roughness: 0.88 }),
    stoneMat: new THREE.MeshStandardMaterial({ color: 0x7b756c, roughness: 0.96 }),
    stoneDarkMat: new THREE.MeshStandardMaterial({ color: 0x57524b, roughness: 0.96 }),
    chestWoodMat: new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.9 }),
    bronzeMat: new THREE.MeshStandardMaterial({ color: 0x7e5330, metalness: 0.78, roughness: 0.42 }),
    emberMat: new THREE.MeshStandardMaterial({ color: 0x3b1709, emissive: 0xd94b14, emissiveIntensity: 0.9 }),
    blanketAltMat: new THREE.MeshStandardMaterial({ color: 0x997960, roughness: 0.95 }),
    lampFlameMat: new THREE.MeshBasicMaterial({ color: 0xffc663 }),
  };

  TRIBES.forEach((tribe, idx) => {
    const tribeGroup = new THREE.Group();
    tribeGroup.position.set(tribe.x, 0, tribe.z);

    // Orientar limpiamente según el lado cardinal (Números 2: campamento cuadrado hacia el Tabernáculo)
    const isEastWest = Math.abs(tribe.x) > Math.abs(tribe.z);
    let cardinalAngle = 0;
    let outX = 0;
    let outZ = 0;
    if (isEastWest) {
      if (tribe.x > 0) {
        // Este -> mirando al Oeste (-X)
        cardinalAngle = -Math.PI / 2;
        outX = 1;
      } else {
        // Oeste -> mirando al Este (+X)
        cardinalAngle = Math.PI / 2;
        outX = -1;
      }
    } else if (tribe.z > 0) {
      // Sur -> mirando al Norte (-Z)
      cardinalAngle = Math.PI;
      outZ = 1;
    } else {
      // Norte -> mirando al Sur (+Z)
      cardinalAngle = 0;
      outZ = -1;
    }
    const lookAngle = cardinalAngle;

    // Grupo girado hacia el Tabernáculo para que el mástil quede SIEMPRE por detrás del estandarte
    const bannerRig = new THREE.Group();
    bannerRig.rotation.y = lookAngle;

    // Mástil alto del estandarte (desplazado hacia atrás en -Z local)
    const poleH = tribe.main ? 6.2 : 5.1;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, poleH, 8), poleMat);
    pole.position.set(0, poleH * 0.5, -0.11);
    pole.castShadow = true;
    bannerRig.add(pole);

    // Remate dorado sobre el mástil
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), finialMat);
    finial.position.set(0, poleH + 0.14, -0.11);
    bannerRig.add(finial);

    // Travesaño horizontal delante del mástil
    const bannerW = tribe.main ? 3.2 : 2.55;
    const bannerH = tribe.main ? 1.6 : 1.28;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, bannerW + 0.28, 8), poleMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, poleH - 0.16, 0.02);
    bannerRig.add(bar);

    // Estandarte doble cara claramente por DELANTE del palo (+Z local)
    const bTex = createBannerTexture(tribe.name, tribe.side, tribe.color, tribe.accent, tribe.main);
    const bMat = new THREE.MeshStandardMaterial({
      map: bTex,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    const bannerGeo = new THREE.PlaneGeometry(bannerW, bannerH, 8, 2);
    const bannerMesh = new THREE.Mesh(bannerGeo, bMat);
    bannerMesh.position.set(0, poleH - 0.16 - bannerH * 0.5, 0.06);
    bannerMesh.castShadow = true;

    tagInspectable(bannerMesh, {
      title: `Tribu de ${tribe.name}`,
      ref: tribe.ref,
      measure: `Campamento · ${tribe.side}`,
      desc: tribe.main
        ? `Estandarte principal del campamento de ${tribe.name}, dispuesto por mandato de Dios alrededor del Tabernáculo.`
        : `Tribu acampada junto al estandarte principal en el sector ${tribe.side.toLowerCase()} del Tabernáculo.`,
    });
    bannerRig.add(bannerMesh);
    tribeGroup.add(bannerRig);
    banners.push({ mesh: bannerRig, baseRotY: lookAngle, phase: idx * 0.7 });

    // 6 tiendas por tribu en 2 filas paralelas de 3 tiendas (una detrás de la otra), alineadas cardinalmente
    const perpX = outZ !== 0 ? 1 : 0;
    const perpZ = outX !== 0 ? 1 : 0;
    const tentOffsets = [
      { depth: 5.8, side: -3.4 },
      { depth: 12.0, side: -3.4 },
      { depth: 18.2, side: -3.4 },
      { depth: 5.8, side: 3.4 },
      { depth: 12.0, side: 3.4 },
      { depth: 18.2, side: 3.4 },
    ];
    tentOffsets.forEach((off, tIdx) => {
      const tx = tribe.x + outX * off.depth + perpX * off.side;
      const tz = tribe.z + outZ * off.depth + perpZ * off.side;
      const tentObj = createCampTent(
        tx,
        tz,
        cardinalAngle,
        (idx + tIdx) % tentColors.length,
        shared
      );
      group.add(tentObj.group);
      tents.push(tentObj);

      // Mujer israelita dentro de cada tienda atendiendo el hogar (mesa/cesta/fogón)
      const wife = createBiblicalFigure({
        tunicColor: tPalette(idx + tIdx + 1),
        mantleColor: mPalette(idx + tIdx + 3),
        headColor: hPalette(idx + tIdx),
        isWoman: true,
        heightScale: 0.92 + ((idx + tIdx) % 3) * 0.02,
      });
      wife.group.position.set(-0.32, 0, -0.05);
      wife.group.rotation.y = Math.PI * 0.78; // orientada hacia la mesa y la cesta
      tagInspectable(wife.group, {
        title: `Mujer de la tribu de ${tribe.name}`,
        ref: 'Éxodo 35:25-26 · Números 2',
        measure: `Interior de tienda · ${tribe.side}`,
        desc: 'Las mujeres israelitas preparaban el pan, hilaban lino y lana y cuidaban el hogar en el campamento alrededor del Tabernáculo.',
      });
      tentObj.group.add(wife.group);
      villagers.push({ ...wife, phase: (idx * 6 + tIdx) * 0.9, isWorker: true });

      // Niño o niña realista dentro de la tienda (en 2 de cada 3 tiendas, variando edades)
      if ((idx + tIdx) % 3 !== 2) {
        const isGirl = (idx + tIdx) % 2 === 1;
        const child = createBiblicalFigure({
          tunicColor: tPalette(idx + tIdx + 4),
          sashColor: isGirl ? 0x8f453b : 0x6b5239,
          headColor: hPalette(idx + tIdx + 2),
          isChild: true,
          isWoman: isGirl,
          hasBeard: false,
          heightScale: 0.56 + ((idx + tIdx) % 3) * 0.07,
        });
        child.group.position.set(0.62, 0, 0.25);
        child.group.rotation.y = -Math.PI * 0.35; // mirando hacia su madre / la entrada
        tagInspectable(child.group, {
          title: isGirl ? `Niña de la tribu de ${tribe.name}` : `Niño de la tribu de ${tribe.name}`,
          ref: 'Éxodo 12:37 · Números 2',
          measure: `Familia en el campamento · ${tribe.side}`,
          desc: 'Familias enteras habitaban las tiendas de cada tribu en el desierto del Sinaí, reunidas alrededor del Tabernáculo.',
        });
        tentObj.group.add(child.group);
        villagers.push({ ...child, phase: (idx * 6 + tIdx) * 1.4 + 0.5, isChild: true });
      }

      // Colisiones AABB exactas: cerrada por atrás, lados y bordes frontales; solo entrada central abierta
      if (collisions) {
        const wallT = 0.2;
        const doorHalf = 0.85;
        const flankW = tw * 0.5 - doorHalf; // 1.45 m cada lado de la entrada central
        const tId = `tent-${idx}-${tIdx}`;

        // helper para transformar punto local (lx, lz) de la tienda al mundo
        const cosA = Math.cos(cardinalAngle);
        const sinA = Math.sin(cardinalAngle);
        const addLocalBox = (suffix, lx, lz, sizeLX, sizeLZ) => {
          const wx = tx + lx * cosA + lz * sinA;
          const wz = tz - lx * sinA + lz * cosA;
          const rot90 = Math.abs(sinA) > 0.5;
          collisions.addCenterSize(
            `${tId}-${suffix}`,
            wx,
            wz,
            rot90 ? sizeLZ : sizeLX,
            rot90 ? sizeLX : sizeLZ
          );
        };

        // Pared trasera y paredes laterales
        addLocalBox('back', 0, -td * 0.5, tw + wallT, wallT);
        addLocalBox('left', -tw * 0.5, 0, wallT, td + wallT);
        addLocalBox('right', tw * 0.5, 0, wallT, td + wallT);
        // Paños frontales dejando libre solo el centro (-0.85 a +0.85 m)
        addLocalBox('front-l', -(doorHalf + flankW * 0.5), td * 0.5, flankW, wallT);
        addLocalBox('front-r', doorHalf + flankW * 0.5, td * 0.5, flankW, wallT);
      }
    });

    // 1 persona de la tribu cerca del estandarte
    const citizen = createBiblicalFigure({
      tunicColor: tPalette(idx),
      mantleColor: mPalette(idx),
      headColor: hPalette(idx),
      isWoman: idx % 3 === 1,
      heightScale: idx % 3 === 1 ? 0.93 : 1.0,
    });
    citizen.group.position.set(outX * 1.4 + (tOff(idx)), 0, outZ * 1.4 + (tOff(idx + 2)));
    citizen.group.rotation.y = lookAngle;
    tribeGroup.add(citizen.group);
    villagers.push({ ...citizen, phase: idx * 1.1 });

    group.add(tribeGroup);
  });

  // --- Personas del pueblo fuera de la entrada oriental del Tabernáculo ---
  const crowdSpots = [
    { x: 26.8, z: -3.8, rotY: -Math.PI / 2 - 0.25, isWoman: false },
    { x: 27.6, z: -5.2, rotY: -Math.PI / 2 - 0.1, isWoman: true },
    { x: 26.2, z: 3.9, rotY: -Math.PI / 2 + 0.3, isWoman: false },
    { x: 28.4, z: 4.8, rotY: -Math.PI / 2 + 0.15, isWoman: true },
    { x: 30.2, z: -6.4, rotY: -Math.PI / 2 - 0.35, isWoman: false },
    { x: 31.0, z: 6.2, rotY: -Math.PI / 2 + 0.4, isWoman: false },
    { x: 25.0, z: -14.0, rotY: -Math.PI * 0.7, isWoman: true },
    { x: 25.2, z: 14.2, rotY: -Math.PI * 0.3, isWoman: false },
    { x: -26.5, z: 6.5, rotY: Math.PI * 0.42, isWoman: true },
    { x: -26.5, z: -6.5, rotY: Math.PI * 0.58, isWoman: false },
  ];

  crowdSpots.forEach((spot, i) => {
    const person = createBiblicalFigure({
      tunicColor: tPalette(i + 4),
      mantleColor: mPalette(i + 2),
      headColor: hPalette(i + 1),
      isWoman: spot.isWoman,
      heightScale: spot.isWoman ? 0.93 : 1.0 + (i % 3) * 0.025,
    });
    person.group.position.set(spot.x, 0, spot.z);
    person.group.rotation.y = spot.rotY;
    tagInspectable(person.group, {
      title: spot.isWoman ? 'Mujer israelita' : 'Hombre israelita',
      ref: 'Éxodo 35:21-29 · Números 2',
      measure: 'Pueblo reunido fuera del atrio',
      desc: 'El pueblo acampaba alrededor del Tabernáculo según sus tribus, con túnicas y mantos tejidos de lino y lana en tonos tierra.',
    });
    group.add(person.group);
    villagers.push({ ...person, phase: i * 0.85 + 2.0 });
  });

  return {
    group,
    update(dt, elapsed, camX = 999, camZ = 999) {
      // Suave ondeo de los 12 estandartes al viento del desierto
      for (const b of banners) {
        b.mesh.rotation.y = b.baseRotY + Math.sin(elapsed * 1.45 + b.phase) * 0.07;
      }
      // Movimiento sutil de respiración/espera y actividad en mujeres/niños
      for (const v of villagers) {
        if (v.isWorker) {
          v.leftArm.rotation.x = -0.58 + Math.sin(elapsed * 1.5 + v.phase) * 0.08;
          v.rightArm.rotation.x = -0.62 + Math.cos(elapsed * 1.5 + v.phase) * 0.1;
        } else if (v.isChild) {
          v.leftArm.rotation.x = Math.sin(elapsed * 1.8 + v.phase) * 0.12;
          v.rightArm.rotation.x = Math.cos(elapsed * 1.6 + v.phase) * 0.12;
        } else {
          v.leftArm.rotation.x = Math.sin(elapsed * 0.9 + v.phase) * 0.05;
          v.rightArm.rotation.x = Math.cos(elapsed * 0.85 + v.phase) * 0.05;
        }
      }
      // Abrir suavemente las cortinas de la entrada de cualquier tienda al acercarse
      for (const t of tents) {
        const dist = Math.hypot(camX - t.doorX, camZ - t.doorZ);
        const target = dist < 2.9 ? 1 : 0;
        if (Math.abs(t.open - target) > 0.005) {
          t.open += (target - t.open) * Math.min(1, dt * 3.8);
          const sc = THREE.MathUtils.lerp(1, 0.56, t.open);
          t.leftPivot.scale.x = sc;
          t.rightPivot.scale.x = sc;
        }
      }
    },
  };
}

function tOff(n) {
  return (n % 2 === 0 ? -1 : 1) * 1.6;
}
function tPalette(i) {
  const c = [0xdfd2ba, 0xcab08d, 0xd8c3a5, 0xb89674, 0xe3dac6, 0xa88f76];
  return c[i % c.length];
}
function mPalette(i) {
  const c = [0x6f4a32, 0x3b4e63, 0x7c3b32, 0x4f5a3e, 0x5c4632, 0x4a3d52];
  return c[i % c.length];
}
function hPalette(i) {
  const c = [0xe6dcc8, 0xcbb89d, 0x8f775d, 0xd9cdb8];
  return c[i % c.length];
}
