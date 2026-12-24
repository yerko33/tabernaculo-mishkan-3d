import * as THREE from 'three';
import { FURNITURE } from './dimensions.js';
import { tagInspectable } from './courtyard.js';

// Textura del Pectoral del Juicio (12 piedras preciosas, Éxodo 28:17-21)
function createBreastplateTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  // Fondo tejido en oro, azul, púrpura y carmesí
  ctx.fillStyle = '#c89b3c';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#6f4e18';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 120, 120);

  const gems = [
    ['#b52a2a', '#d8a532', '#2f8a57'], // Rubí, topacio, esmeralda
    ['#2b8a82', '#1e4a9e', '#d6dde6'], // Turquesa, zafiro, diamante
    ['#c96228', '#8a6b52', '#7a319c'], // Jacinto, ágata, amatista
    ['#c4a62d', '#4c5259', '#3b7345'], // Berilo, ónice, jaspe
  ];

  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 3; col++) {
      const gx = 20 + col * 34;
      const gy = 16 + r * 26;
      ctx.fillStyle = '#f2d488';
      ctx.fillRect(gx - 2, gy - 2, 24, 20);
      ctx.fillStyle = gems[r][col];
      ctx.fillRect(gx, gy, 20, 16);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(gx + 2, gy + 2, 7, 4);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Textura de la faja / efod bordado en azul, púrpura, carmesí y oro
function createEphodTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const cols = ['#1a4678', '#522263', '#8c1f28', '#d4ad52'];
  for (let y = 0; y < 128; y += 8) {
    ctx.fillStyle = cols[(y / 8) % cols.length];
    ctx.fillRect(0, y, 128, 8);
  }
  ctx.fillStyle = 'rgba(255,220,140,0.35)';
  for (let x = 0; x < 128; x += 16) {
    ctx.fillRect(x, 0, 2, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkinMat(hex = 0xc6936c) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78, metalness: 0.0 });
}

function createClothTexture(hexColor) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = `#${hexColor.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, 128, 128);

  // Pliegues verticales suaves para dar realismo a la túnica
  for (let x = 0; x < 128; x += 2) {
    const fold = Math.sin((x / 128) * Math.PI * 10) * 0.08 + Math.sin((x / 128) * Math.PI * 22) * 0.03;
    ctx.fillStyle = fold >= 0 ? `rgba(255,248,235,${fold})` : `rgba(0,0,0,${-fold * 1.15})`;
    ctx.fillRect(x, 0, 2, 128);
  }
  // Trama horizontal sutil de lino/lana
  for (let y = 0; y < 128; y += 6) {
    ctx.fillStyle = 'rgba(0,0,0,0.035)';
    ctx.fillRect(0, y, 128, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeClothMat(hex) {
  return new THREE.MeshStandardMaterial({
    map: createClothTexture(hex),
    roughness: 0.9,
    metalness: 0.0,
  });
}

// Figura humana proporcional con atuendo bíblico antiguo
export function createBiblicalFigure({
  tunicColor = 0xe8dfd0,
  mantleColor = null,
  sashColor = 0x7c4f2b,
  headColor = 0xd9cdb8,
  skinColor = 0xc28f68,
  heightScale = 1.0,
  hasBeard = true,
  isWoman = false,
  isPriest = false,
  isHighPriest = false,
  ephodMat = null,
  breastplateMat = null,
  goldMat = null,
} = {}) {
  const group = new THREE.Group();
  const skinMat = makeSkinMat(skinColor);
  const tunicMat = makeClothMat(tunicColor);
  const sashMat = isPriest || isHighPriest ? ephodMat || makeClothMat(sashColor) : makeClothMat(sashColor);
  const sandalMat = new THREE.MeshStandardMaterial({ color: 0x4b311e, roughness: 0.92 });

  // Sandalias de cuero visibles bajo el borde de la túnica
  for (const sx of [-0.085, 0.085]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.042, 0.21), sandalMat);
    foot.position.set(sx, 0.021, 0.05);
    group.add(foot);
  }

  // Túnica principal (ketonet) con proporciones anatómicas naturales
  const robeProfile = [
    new THREE.Vector2(0.001, 0.04),
    new THREE.Vector2(0.225, 0.04),
    new THREE.Vector2(0.212, 0.16),
    new THREE.Vector2(0.175, 0.52),
    new THREE.Vector2(0.145, 0.92),
    new THREE.Vector2(0.155, 1.08),
    new THREE.Vector2(0.195, 1.32),
    new THREE.Vector2(0.145, 1.445),
    new THREE.Vector2(0.058, 1.49),
    new THREE.Vector2(0.001, 1.49),
  ];
  const robe = new THREE.Mesh(new THREE.LatheGeometry(robeProfile, 22), tunicMat);
  robe.scale.set(1.02, 1.0, 0.72);
  robe.castShadow = true;
  robe.receiveShadow = true;
  group.add(robe);

  // Hombros redondeados para mejor silueta
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12), tunicMat);
  shoulderCap.scale.set(1.22, 0.42, 0.72);
  shoulderCap.position.set(0, 1.39, 0);
  group.add(shoulderCap);

  // Cinto / faja bordada (avnet)
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.154, 0.158, 0.11, 18), sashMat);
  sash.scale.set(1.02, 1.0, 0.75);
  sash.position.y = 0.98;
  group.add(sash);

  // Manto exterior (simlah) drapeado en diagonal sobre los hombros para el pueblo
  if (mantleColor && !isHighPriest && !isPriest) {
    const mantleMat = makeClothMat(mantleColor);
    mantleMat.side = THREE.DoubleSide;
    const mantle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.185, 0.242, 0.78, 16, 1, true, 0, Math.PI * 1.45),
      mantleMat
    );
    mantle.rotation.y = Math.PI * 0.28;
    mantle.position.y = 1.05;
    mantle.scale.set(1.02, 1.0, 0.78);
    mantle.castShadow = true;
    group.add(mantle);
  }

  // Vestiduras específicas del Sumo Sacerdote (Éxodo 28)
  if (isHighPriest) {
    const blueRobeMat = makeClothMat(0x1b4785);
    const blueRobe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.195, 0.235, 1.12, 20),
      blueRobeMat
    );
    blueRobe.scale.set(1.02, 1.0, 0.76);
    blueRobe.position.y = 0.87;
    blueRobe.castShadow = true;
    group.add(blueRobe);

    // Borde inferior: granadas (púrpura, carmesí, azul) y campanillas de oro
    const pomColors = [0x6e246e, 0x8f1f2b, 0x1b4785];
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const rx = Math.cos(ang) * 0.232;
      const rz = Math.sin(ang) * 0.174;
      const pom = new THREE.Mesh(
        new THREE.SphereGeometry(0.021, 8, 8),
        makeClothMat(pomColors[i % 3])
      );
      pom.position.set(rx, 0.31, rz);
      group.add(pom);

      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.028, 6), goldMat);
      bell.position.set(rx * 1.01, 0.275, rz * 1.01);
      group.add(bell);
    }

    // Efod tejido en oro, azul, púrpura y carmesí (delantal frontal y trasero)
    const ephodFront = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.045), ephodMat);
    ephodFront.position.set(0, 1.14, 0.125);
    ephodFront.castShadow = true;
    const ephodBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.54, 0.045), ephodMat);
    ephodBack.position.set(0, 1.15, -0.12);
    group.add(ephodFront, ephodBack);

    // Hombreras y piedras de ónice en oro
    for (const sx of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.04, 0.28), ephodMat);
      strap.position.set(sx * 0.125, 1.425, 0);
      const shoulderStone = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.028, 0.065), goldMat);
      shoulderStone.position.set(sx * 0.125, 1.45, 0);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), goldMat);
      chain.position.set(sx * 0.09, 1.35, 0.135);
      chain.rotation.z = sx * -0.18;
      group.add(strap, shoulderStone, chain);
    }

    // Pectoral del juicio con las 12 piedras preciosas
    const breastplate = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.205, 0.03), breastplateMat);
    breastplate.position.set(0, 1.24, 0.155);
    group.add(breastplate);
  }

  // Brazos articulados con manga amplia y codo natural
  const armPivots = [];
  const sleeveMat = isHighPriest ? makeClothMat(0x1b4785) : tunicMat;
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.215, 1.375, 0);

    const upperArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.058, 0.29, 12),
      sleeveMat
    );
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    pivot.add(upperArm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), sleeveMat);
    elbow.position.y = -0.285;
    pivot.add(elbow);

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.042, 0.24, 10),
      skinMat
    );
    forearm.position.set(0, -0.39, 0.045);
    forearm.rotation.x = -0.34;
    pivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), skinMat);
    hand.scale.set(0.85, 1.05, 0.65);
    hand.position.set(0, -0.5, 0.088);
    pivot.add(hand);

    group.add(pivot);
    armPivots.push(pivot);
  }

  // Cuello y cabeza con proporción realista (~1:7.2)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.095, 12), skinMat);
  neck.position.y = 1.495;
  group.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.098, 16, 16), skinMat);
  head.scale.set(0.88, 1.08, 0.96);
  head.position.y = 1.605;
  head.castShadow = true;
  group.add(head);

  // Puente nasal sutil para dar perfil humano real
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.042, 0.034), skinMat);
  nose.position.set(0, 1.6, 0.092);
  nose.rotation.x = -0.22;
  group.add(nose);

  // Ojos discretos bajo el arco superciliar
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.4 });
  for (const sx of [-0.03, 0.03]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), eyeMat);
    eye.position.set(sx, 1.615, 0.084);
    group.add(eye);
  }

  // Barba esculpida integrada a la mandíbula (hombres y sacerdotes)
  if (hasBeard && !isWoman) {
    const beardMat = makeClothMat(0x3a2a1d);
    const beardProfile = [
      new THREE.Vector2(0.001, -0.055),
      new THREE.Vector2(0.048, -0.035),
      new THREE.Vector2(0.072, 0.015),
      new THREE.Vector2(0.068, 0.05),
      new THREE.Vector2(0.001, 0.05),
    ];
    const beard = new THREE.Mesh(new THREE.LatheGeometry(beardProfile, 12, -Math.PI * 0.6, Math.PI * 1.2), beardMat);
    beard.position.set(0, 1.545, 0.028);
    beard.scale.set(1.05, 1.0, 0.92);
    group.add(beard);
  }

  // Tocado según rol
  if (isHighPriest || isPriest) {
    // Mitra / turbante escalonado de lino fino blanco
    const whiteMat = makeClothMat(0xf4eee2);
    const turbanBase = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.098, 0.095, 18), whiteMat);
    turbanBase.position.y = 1.67;
    const turbanTop = new THREE.Mesh(new THREE.SphereGeometry(0.106, 16, 12), whiteMat);
    turbanTop.scale.set(1.02, isHighPriest ? 0.78 : 0.65, 1.02);
    turbanTop.position.y = isHighPriest ? 1.725 : 1.7;
    group.add(turbanBase, turbanTop);

    if (isHighPriest) {
      // Lámina de oro en la frente ("Santidad a Jehová", Éxodo 28:36)
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.034, 0.022), goldMat);
      plate.position.set(0, 1.662, 0.102);
      group.add(plate);
    }
  } else if (isWoman) {
    const veilMat = makeClothMat(headColor);
    const veil = new THREE.Mesh(
      new THREE.SphereGeometry(0.112, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      veilMat
    );
    veil.position.y = 1.62;
    const backDrape = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.13, 0.42, 10), veilMat);
    backDrape.position.set(0, 1.44, -0.065);
    backDrape.scale.set(1.0, 1.0, 0.45);
    group.add(veil, backDrape);
  } else {
    const clothMat = makeClothMat(headColor);
    const cloth = new THREE.Mesh(
      new THREE.SphereGeometry(0.108, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
      clothMat
    );
    cloth.position.y = 1.625;
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.011, 6, 18), makeClothMat(0x3a2a1e));
    cord.rotation.x = Math.PI / 2;
    cord.position.y = 1.655;
    const sideDrop = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.12, 0.28, 10), clothMat);
    sideDrop.position.set(0, 1.51, -0.055);
    sideDrop.scale.set(1.05, 1.0, 0.42);
    group.add(cloth, cord, sideDrop);
  }

  group.scale.setScalar(heightScale);

  return { group, leftArm: armPivots[0], rightArm: armPivots[1] };
}

export function buildPriestsAndHighPriest(materials) {
  const group = new THREE.Group();
  group.name = 'Priests';

  const ephodMat = new THREE.MeshStandardMaterial({
    map: createEphodTexture(),
    roughness: 0.72,
    metalness: 0.22,
  });
  const breastplateMat = new THREE.MeshStandardMaterial({
    map: createBreastplateTexture(),
    roughness: 0.35,
    metalness: 0.55,
  });

  const actors = [];

  // 1. Sacerdote en el Altar del Holocausto (atendiendo el sacrificio junto al lado oeste/sur de la rampa)
  const altarPriest = createBiblicalFigure({
    tunicColor: 0xf1eadb,
    isPriest: true,
    ephodMat,
    skinColor: 0xbe8962,
  });
  altarPriest.group.position.set(FURNITURE.altar.x + 2.85, 0.05, 0.0);
  altarPriest.group.rotation.y = -Math.PI / 2; // mirando hacia el altar
  // Pequeña pala/incensario de bronce en mano derecha
  const shovel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.42), materials.bronze);
  shovel.position.set(0, -0.52, 0.18);
  altarPriest.rightArm.add(shovel);
  tagInspectable(altarPriest.group, {
    title: 'Sacerdote en el Altar',
    ref: 'Éxodo 28:40-43 · Levítico 1:9',
    measure: 'Túnica de lino fino, cinto bordado y mitra',
    desc: 'Los hijos de Aarón ofrecían los holocaustos y mantenían encendido el fuego continuo sobre el altar de bronce.',
  });
  group.add(altarPriest.group);
  actors.push({ type: 'altar', ...altarPriest });

  // 2. Sacerdote lavándose en la Fuente de Bronce
  const laverPriest = createBiblicalFigure({
    tunicColor: 0xf1eadb,
    isPriest: true,
    ephodMat,
    skinColor: 0xc8956e,
    heightScale: 0.98,
  });
  laverPriest.group.position.set(FURNITURE.laver.x + 1.18, 0, 0.35);
  laverPriest.group.rotation.y = -Math.PI / 2 - 0.25;
  tagInspectable(laverPriest.group, {
    title: 'Sacerdote en la Fuente de Bronce',
    ref: 'Éxodo 30:17-21',
    measure: 'Purificación antes de entrar al Lugar Santo',
    desc: 'Antes de acercarse al altar o entrar a la tienda, los sacerdotes se lavaban las manos y los pies en la fuente de bronce.',
  });
  group.add(laverPriest.group);
  actors.push({ type: 'laver', ...laverPriest });

  // 3. Sacerdote atendiendo la Menorá en el Lugar Santo (lado Sur)
  const menorahPriest = createBiblicalFigure({
    tunicColor: 0xf1eadb,
    isPriest: true,
    ephodMat,
    skinColor: 0xb98560,
  });
  menorahPriest.group.position.set(FURNITURE.menorah.x + 0.05, 0, FURNITURE.menorah.z - 0.68);
  menorahPriest.group.rotation.y = 0; // mirando al Sur (+Z) hacia la Menorá
  const oilFlask = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.055, 0.14, 10), materials.gold);
  oilFlask.position.set(0, -0.5, 0.06);
  menorahPriest.rightArm.add(oilFlask);
  tagInspectable(menorahPriest.group, {
    title: 'Sacerdote atendiendo la Menorá',
    ref: 'Éxodo 27:20-21 · Levítico 24:2-4',
    measure: 'Aceite puro de oliva prensado',
    desc: 'Cada mañana y cada tarde el sacerdote limpiaba las mechas y reponía el aceite puro para mantener las siete lámparas encendidas.',
  });
  group.add(menorahPriest.group);
  actors.push({ type: 'menorah', ...menorahPriest });

  // 4. Sacerdote junto a la Mesa de los Panes (lado Norte)
  const tablePriest = createBiblicalFigure({
    tunicColor: 0xf1eadb,
    isPriest: true,
    ephodMat,
    skinColor: 0xc2906a,
    heightScale: 1.02,
  });
  tablePriest.group.position.set(FURNITURE.table.x + 0.0, 0, FURNITURE.table.z + 0.62);
  tablePriest.group.rotation.y = Math.PI; // mirando al Norte (-Z) hacia la Mesa
  tagInspectable(tablePriest.group, {
    title: 'Sacerdote en la Mesa de los Panes',
    ref: 'Levítico 24:5-9',
    measure: '12 panes renovados cada día de reposo',
    desc: 'Los sacerdotes disponían los doce panes de la proposición en dos hileras de seis sobre la mesa de oro, como ofrenda continua ante Dios.',
  });
  group.add(tablePriest.group);
  actors.push({ type: 'table', ...tablePriest });

  // 5. Sumo Sacerdote frente al Altar del Incienso y el Velo
  const highPriest = createBiblicalFigure({
    tunicColor: 0xf5efe3,
    isHighPriest: true,
    ephodMat,
    breastplateMat,
    goldMat: materials.gold,
    skinColor: 0xbd8962,
    heightScale: 1.03,
  });
  highPriest.group.position.set(FURNITURE.incenseAltar.x + 0.72, 0, 0);
  highPriest.group.rotation.y = -Math.PI / 2; // mirando al Oeste (-X) hacia el velo
  // Incensario de oro en la mano derecha
  const censer = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), materials.gold);
  censer.position.set(0, -0.56, 0.08);
  highPriest.rightArm.add(censer);
  tagInspectable(highPriest.group, {
    title: 'Sumo Sacerdote (Cohem Gadol)',
    ref: 'Éxodo 28:4-39 · 30:7-8',
    measure: 'Manto azul, efod, pectoral con 12 piedras y lámina de oro',
    desc: 'Vestido con las vestiduras sagradas de gloria y hermosura: túnica blanca, manto azul con granadas y campanillas, efod bordado, pectoral con las 12 tribus y turbante con la lámina de oro "Santidad a Jehová".',
  });
  group.add(highPriest.group);
  actors.push({ type: 'highPriest', ...highPriest });

  return {
    group,
    update(elapsed) {
      for (const a of actors) {
        if (a.type === 'altar') {
          a.rightArm.rotation.x = -0.95 + Math.sin(elapsed * 1.8) * 0.14;
          a.leftArm.rotation.x = -0.55 + Math.sin(elapsed * 1.8 + 0.5) * 0.06;
        } else if (a.type === 'laver') {
          a.rightArm.rotation.x = -1.05 + Math.sin(elapsed * 3.1) * 0.16;
          a.leftArm.rotation.x = -1.05 + Math.cos(elapsed * 3.1) * 0.16;
          a.group.position.y = Math.sin(elapsed * 1.6) * 0.01;
        } else if (a.type === 'menorah') {
          a.rightArm.rotation.x = -1.35 + Math.sin(elapsed * 1.4) * 0.12;
          a.leftArm.rotation.x = -0.5 + Math.sin(elapsed * 0.9) * 0.04;
        } else if (a.type === 'table') {
          a.rightArm.rotation.x = -0.82 + Math.sin(elapsed * 1.3) * 0.1;
          a.leftArm.rotation.x = -0.82 + Math.cos(elapsed * 1.3) * 0.1;
        } else if (a.type === 'highPriest') {
          // Eleva suavemente el incensario frente al velo
          a.rightArm.rotation.x = -1.15 + Math.sin(elapsed * 1.1) * 0.12;
          a.leftArm.rotation.x = -0.68 + Math.sin(elapsed * 0.8) * 0.05;
        }
      }
    },
  };
}
