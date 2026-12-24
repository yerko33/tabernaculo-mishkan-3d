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

function makeClothMat(hex) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness: 0.92, metalness: 0.0 });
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

  // Túnica principal (ketonet) con forma natural de tela hasta los tobillos
  const robeProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.16),
    new THREE.Vector2(0.18, 0.56),
    new THREE.Vector2(0.155, 0.96),
    new THREE.Vector2(0.2, 1.3),
    new THREE.Vector2(0.15, 1.44),
    new THREE.Vector2(0.06, 1.48),
    new THREE.Vector2(0.001, 1.48),
  ];
  const robe = new THREE.Mesh(new THREE.LatheGeometry(robeProfile, 16), tunicMat);
  robe.scale.set(1.0, 1.0, 0.78);
  robe.castShadow = true;
  robe.receiveShadow = true;
  group.add(robe);

  // Cinto / faja bordada (avnet)
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.166, 0.12, 14), sashMat);
  sash.scale.set(1.0, 1.0, 0.8);
  sash.position.y = 0.98;
  group.add(sash);

  // Manto exterior para personas del pueblo
  if (mantleColor && !isHighPriest && !isPriest) {
    const mantle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.25, 0.72, 12, 1, true, 0, Math.PI * 1.4),
      makeClothMat(mantleColor)
    );
    mantle.rotation.y = Math.PI * 0.3;
    mantle.position.y = 1.06;
    mantle.material.side = THREE.DoubleSide;
    mantle.castShadow = true;
    group.add(mantle);
  }

  // Vestiduras específicas del Sumo Sacerdote (Éxodo 28)
  if (isHighPriest) {
    // Manto azul (Me'il)
    const blueRobeMat = makeClothMat(0x1b4785);
    const blueRobe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.245, 1.12, 16),
      blueRobeMat
    );
    blueRobe.scale.set(1.0, 1.0, 0.82);
    blueRobe.position.y = 0.86;
    blueRobe.castShadow = true;
    group.add(blueRobe);

    // Borde inferior: granadas (púrpura, carmesí, azul) y campanillas de oro
    const pomColors = [0x6e246e, 0x8f1f2b, 0x1b4785];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const rx = Math.cos(ang) * 0.238;
      const rz = Math.sin(ang) * 0.195;
      const pom = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 8, 8),
        makeClothMat(pomColors[i % 3])
      );
      pom.position.set(rx, 0.3, rz);
      group.add(pom);

      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.032, 6), goldMat);
      bell.position.set(rx * 1.01, 0.26, rz * 1.01);
      group.add(bell);
    }

    // Efod tejido en oro, azul, púrpura y carmesí
    const ephodBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 0.29), ephodMat);
    ephodBody.position.set(0, 1.15, 0);
    ephodBody.castShadow = true;
    group.add(ephodBody);

    // Piedras de ónice sobre los hombros
    for (const sx of [-1, 1]) {
      const shoulderStone = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.07), goldMat);
      shoulderStone.position.set(sx * 0.14, 1.44, 0);
      group.add(shoulderStone);
    }

    // Pectoral del juicio con las 12 piedras preciosas
    const breastplate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.035), breastplateMat);
    breastplate.position.set(0, 1.24, 0.16);
    group.add(breastplate);
  }

  // Brazos articulados (pivotes en hombros para poder animar acciones!)
  const armPivots = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.21, 1.38, 0);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.062, 0.42, 10),
      isHighPriest ? makeClothMat(0x1b4785) : tunicMat
    );
    sleeve.position.y = -0.2;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.2, 8), skinMat);
    forearm.position.y = -0.44;
    pivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), skinMat);
    hand.position.y = -0.54;
    pivot.add(hand);

    group.add(pivot);
    armPivots.push(pivot);
  }

  // Cabeza y cuello
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.1, 10), skinMat);
  neck.position.y = 1.49;
  group.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 14), skinMat);
  head.scale.set(0.92, 1.05, 0.96);
  head.position.y = 1.6;
  head.castShadow = true;
  group.add(head);

  if (hasBeard && !isWoman) {
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.078, 10, 8),
      makeClothMat(0x3a2a1e)
    );
    beard.scale.set(0.95, 1.1, 0.72);
    beard.position.set(0, 1.54, 0.062);
    group.add(beard);
  }

  // Tocado según rol
  if (isHighPriest || isPriest) {
    // Mitra / turbante de lino fino blanco
    const turban = new THREE.Mesh(
      new THREE.SphereGeometry(0.128, 16, 12),
      makeClothMat(0xf4eee2)
    );
    turban.scale.set(1.06, isHighPriest ? 0.95 : 0.78, 1.06);
    turban.position.y = isHighPriest ? 1.69 : 1.67;
    group.add(turban);

    if (isHighPriest) {
      // Lámina de oro en la frente ("Santidad a Jehová", Éxodo 28:36)
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.042, 0.025), goldMat);
      plate.position.set(0, 1.665, 0.118);
      group.add(plate);
    }
  } else if (isWoman) {
    // Velo draped sobre la cabeza y hombros
    const veil = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
      makeClothMat(headColor)
    );
    veil.position.y = 1.62;
    group.add(veil);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.08), makeClothMat(headColor));
    tail.position.set(0, 1.44, -0.09);
    group.add(tail);
  } else {
    // Pañuelo / kefiyeh bíblico
    const cloth = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      makeClothMat(headColor)
    );
    cloth.position.y = 1.62;
    group.add(cloth);
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 6, 16), makeClothMat(0x3a2a1e));
    cord.rotation.x = Math.PI / 2;
    cord.position.y = 1.655;
    group.add(cord);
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
