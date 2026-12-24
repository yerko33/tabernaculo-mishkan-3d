import * as THREE from 'three';
import { FURNITURE } from './dimensions.js';
import { tagInspectable } from './courtyard.js';

function addPoles(parent, y, zOffset, length, radius, material, alongAxis = 'x') {
  const poleGeo = new THREE.CylinderGeometry(radius, radius, length, 8);
  const ringGeo = new THREE.TorusGeometry(radius * 1.9, radius * 0.42, 8, 16);

  for (const s of [-1, 1]) {
    const pole = new THREE.Mesh(poleGeo, material);
    if (alongAxis === 'x') {
      pole.rotation.z = Math.PI / 2;
      pole.position.set(0, y, s * zOffset);
    } else {
      pole.rotation.x = Math.PI / 2;
      pole.position.set(s * zOffset, y, 0);
    }
    pole.castShadow = true;
    parent.add(pole);

    // 2 anillos por lado
    for (const rOff of [-length * 0.25, length * 0.25]) {
      const ring = new THREE.Mesh(ringGeo, material);
      if (alongAxis === 'x') {
        ring.rotation.y = Math.PI / 2;
        ring.position.set(rOff, y, s * (zOffset - radius * 0.5));
      } else {
        ring.position.set(s * (zOffset - radius * 0.5), y, rOff);
      }
      parent.add(ring);
    }
  }
}

function createFlameTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  // Resplandor principal orgánico en forma de gota de fuego
  const g = ctx.createRadialGradient(64, 86, 4, 64, 72, 56);
  g.addColorStop(0.0, 'rgba(255, 252, 220, 1.0)');
  g.addColorStop(0.28, 'rgba(255, 208, 92, 0.92)');
  g.addColorStop(0.58, 'rgba(242, 102, 24, 0.65)');
  g.addColorStop(0.84, 'rgba(180, 38, 12, 0.22)');
  g.addColorStop(1.0, 'rgba(90, 12, 4, 0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(64, 6);
  ctx.bezierCurveTo(106, 42, 114, 92, 64, 122);
  ctx.bezierCurveTo(14, 92, 22, 42, 64, 6);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSparkTexture() {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 14);
  g.addColorStop(0, 'rgba(255, 245, 190, 1)');
  g.addColorStop(0.45, 'rgba(255, 145, 35, 0.75)');
  g.addColorStop(1, 'rgba(255, 70, 10, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

export function buildFurniture(materials, collisions) {
  const group = new THREE.Group();
  group.name = 'Furniture';

  const flames = []; // Para animar las 7 llamas de la Menorá
  const fireUpdaters = []; // Para fuego volumétrico y chispas del altar

  // =========================================================
  // 1. ALTAR DEL HOLOCAUSTO (Éxodo 27:1-8)
  // =========================================================
  const altar = new THREE.Group();
  const aDim = FURNITURE.altar;
  altar.position.set(aDim.x, 0, aDim.z);

  // Cuerpo de bronce
  const altarBody = new THREE.Mesh(
    new THREE.BoxGeometry(aDim.width, aDim.height, aDim.depth),
    materials.bronze
  );
  altarBody.position.y = aDim.height * 0.5;
  altarBody.castShadow = true;
  altarBody.receiveShadow = true;
  altar.add(altarBody);

  // Cornisa superior
  const altarRim = new THREE.Mesh(
    new THREE.BoxGeometry(aDim.width + 0.14, 0.08, aDim.depth + 0.14),
    materials.bronze
  );
  altarRim.position.y = aDim.height - 0.04;
  altar.add(altarRim);

  // Lecho interior de brasas encendidas
  const embersMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(aDim.width - 0.26, aDim.depth - 0.26),
    materials.embers
  );
  embersMesh.rotation.x = -Math.PI / 2;
  embersMesh.position.y = aDim.height + 0.01;
  altar.add(embersMesh);

  // 4 cuernos en las esquinas
  const hornGeo = new THREE.ConeGeometry(0.11, 0.34, 8);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const horn = new THREE.Mesh(hornGeo, materials.bronze);
      horn.position.set(
        sx * (aDim.width * 0.5 - 0.1),
        aDim.height + 0.16,
        sz * (aDim.depth * 0.5 - 0.1)
      );
      horn.castShadow = true;
      altar.add(horn);
    }
  }

  // Rejilla / enrejado de bronce alrededor a media altura
  const grateBand = new THREE.Mesh(
    new THREE.BoxGeometry(aDim.width + 0.06, 0.55, aDim.depth + 0.06),
    new THREE.MeshStandardMaterial({
      color: 0x6e4728,
      metalness: 0.78,
      roughness: 0.45,
      wireframe: true,
    })
  );
  grateBand.position.y = aDim.height * 0.45;
  altar.add(grateBand);

  // Anillos y varas
  addPoles(altar, aDim.height * 0.5, aDim.depth * 0.5 + 0.1, aDim.width + 1.4, 0.05, materials.bronze, 'x');

  // Rampa de bronce orientada al Este (+X) — alineada exactamente con getGroundHeight()
  const rampTopY = aDim.height - 0.05;
  const rampLen = Math.hypot(aDim.rampLength, rampTopY);
  const rampAngle = Math.atan2(rampTopY, aDim.rampLength);
  const rampGeo = new THREE.BoxGeometry(rampLen, 0.14, 1.3);
  const ramp = new THREE.Mesh(rampGeo, materials.bronze);
  ramp.position.set(
    aDim.width * 0.5 + aDim.rampLength * 0.5,
    rampTopY * 0.5 - 0.05,
    0
  );
  ramp.rotation.z = -rampAngle;
  ramp.castShadow = true;
  ramp.receiveShadow = true;
  altar.add(ramp);

  // Bordes laterales de la rampa para mayor solidez visual
  const curbGeo = new THREE.BoxGeometry(rampLen, 0.09, 0.08);
  for (const sz of [-1, 1]) {
    const curb = new THREE.Mesh(curbGeo, materials.bronze);
    curb.position.set(
      aDim.width * 0.5 + aDim.rampLength * 0.5,
      rampTopY * 0.5 + 0.03,
      sz * 0.65
    );
    curb.rotation.z = -rampAngle;
    curb.castShadow = true;
    altar.add(curb);
  }

  // Cuña sólida bajo la rampa para que no parezca flotar
  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(0, 0);
  wedgeShape.lineTo(aDim.rampLength, 0);
  wedgeShape.lineTo(0, rampTopY);
  wedgeShape.closePath();
  const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, { depth: 1.24, bevelEnabled: false });
  const wedge = new THREE.Mesh(wedgeGeo, materials.bronze);
  wedge.position.set(aDim.width * 0.5, 0, -0.62);
  wedge.castShadow = true;
  wedge.receiveShadow = true;
  altar.add(wedge);

  // Leños carbonizados sobre las brasas
  const charMat = new THREE.MeshStandardMaterial({
    color: 0x241610,
    emissive: new THREE.Color(0x521906),
    emissiveIntensity: 0.65,
    roughness: 0.96,
  });
  const logGeo = new THREE.CylinderGeometry(0.065, 0.08, 1.18, 9);
  const logConfigs = [
    { x: 0, z: 0.08, rotY: 0.35, rotZ: Math.PI / 2 - 0.1 },
    { x: 0.06, z: -0.1, rotY: -0.52, rotZ: Math.PI / 2 + 0.12 },
    { x: -0.1, z: -0.02, rotY: 1.18, rotZ: Math.PI / 2 - 0.08 },
    { x: 0.12, z: 0.16, rotY: -1.15, rotZ: Math.PI / 2 + 0.06 },
  ];
  for (const l of logConfigs) {
    const log = new THREE.Mesh(logGeo, charMat);
    log.position.set(l.x, aDim.height + 0.075, l.z);
    log.rotation.set(0, l.rotY, l.rotZ);
    log.castShadow = true;
    altar.add(log);
  }

  // Fuego volumétrico por capas con partículas suaves ascendentes (sin cono sólido)
  const flameTex = createFlameTexture();
  const flameCount = 52;
  const fPos = new Float32Array(flameCount * 3);
  const fLife = new Float32Array(flameCount);
  const fSpeed = new Float32Array(flameCount);
  const fOrigin = new Float32Array(flameCount * 2);

  for (let i = 0; i < flameCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const rad = Math.pow(Math.random(), 0.75) * 0.56;
    fOrigin[i * 2] = Math.cos(angle) * rad;
    fOrigin[i * 2 + 1] = Math.sin(angle) * rad;
    fLife[i] = Math.random();
    fSpeed[i] = 0.75 + Math.random() * 0.65;
    fPos[i * 3] = fOrigin[i * 2];
    fPos[i * 3 + 1] = aDim.height + 0.12 + fLife[i] * 0.9;
    fPos[i * 3 + 2] = fOrigin[i * 2 + 1];
  }

  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const fMat = new THREE.PointsMaterial({
    map: flameTex,
    size: 0.76,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    color: 0xffb357,
  });
  const firePoints = new THREE.Points(fGeo, fMat);
  altar.add(firePoints);

  // Núcleo interior brillante más compacto y cálido
  const coreCount = 22;
  const cPos = new Float32Array(coreCount * 3);
  const cLife = new Float32Array(coreCount);
  for (let i = 0; i < coreCount; i++) {
    cLife[i] = Math.random();
    cPos[i * 3] = (Math.random() - 0.5) * 0.36;
    cPos[i * 3 + 1] = aDim.height + 0.1 + cLife[i] * 0.52;
    cPos[i * 3 + 2] = (Math.random() - 0.5) * 0.36;
  }
  const cGeo = new THREE.BufferGeometry();
  cGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
  const cMat = new THREE.PointsMaterial({
    map: flameTex,
    size: 0.5,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    color: 0xffe49c,
  });
  altar.add(new THREE.Points(cGeo, cMat));

  // Chispas / pavesas encendidas ascendentes
  const sparkCount = 26;
  const sPos = new Float32Array(sparkCount * 3);
  const sLife = new Float32Array(sparkCount);
  const sOrigin = new Float32Array(sparkCount * 2);
  for (let i = 0; i < sparkCount; i++) {
    sLife[i] = Math.random();
    sOrigin[i * 2] = (Math.random() - 0.5) * 0.75;
    sOrigin[i * 2 + 1] = (Math.random() - 0.5) * 0.75;
    sPos[i * 3] = sOrigin[i * 2];
    sPos[i * 3 + 1] = aDim.height + 0.25 + sLife[i] * 1.9;
    sPos[i * 3 + 2] = sOrigin[i * 2 + 1];
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const sMat = new THREE.PointsMaterial({
    map: createSparkTexture(),
    size: 0.085,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  altar.add(new THREE.Points(sGeo, sMat));

  fireUpdaters.push((dt, elapsed) => {
    const fArr = fGeo.attributes.position.array;
    for (let i = 0; i < flameCount; i++) {
      fLife[i] += dt * fSpeed[i];
      if (fLife[i] >= 1) {
        fLife[i] = 0;
      }
      const p = fLife[i];
      const converge = 1 - p * 0.58;
      fArr[i * 3] = fOrigin[i * 2] * converge + Math.sin(elapsed * 5.2 + i * 1.7) * 0.09 * p;
      fArr[i * 3 + 1] = aDim.height + 0.1 + p * 0.95;
      fArr[i * 3 + 2] = fOrigin[i * 2 + 1] * converge + Math.cos(elapsed * 4.4 + i * 1.3) * 0.08 * p;
    }
    fGeo.attributes.position.needsUpdate = true;
    fMat.size = 0.72 + Math.sin(elapsed * 9.0) * 0.05;

    const cArr = cGeo.attributes.position.array;
    for (let i = 0; i < coreCount; i++) {
      cLife[i] += dt * (1.05 + (i % 5) * 0.1);
      if (cLife[i] >= 1) cLife[i] = 0;
      const p = cLife[i];
      cArr[i * 3] = Math.sin(elapsed * 6.8 + i * 2.1) * 0.18 * (1 - p * 0.5);
      cArr[i * 3 + 1] = aDim.height + 0.1 + p * 0.58;
      cArr[i * 3 + 2] = Math.cos(elapsed * 5.9 + i * 1.9) * 0.18 * (1 - p * 0.5);
    }
    cGeo.attributes.position.needsUpdate = true;

    const sArr = sGeo.attributes.position.array;
    for (let i = 0; i < sparkCount; i++) {
      sLife[i] += dt * (0.42 + (i % 4) * 0.09);
      if (sLife[i] >= 1) {
        sLife[i] = 0;
        sOrigin[i * 2] = (Math.random() - 0.5) * 0.72;
        sOrigin[i * 2 + 1] = (Math.random() - 0.5) * 0.72;
      }
      const p = sLife[i];
      sArr[i * 3] = sOrigin[i * 2] + Math.sin(elapsed * 3.1 + i * 1.4) * 0.24 * p;
      sArr[i * 3 + 1] = aDim.height + 0.2 + p * 2.25;
      sArr[i * 3 + 2] = sOrigin[i * 2 + 1] + Math.cos(elapsed * 2.6 + i * 1.1) * 0.22 * p;
    }
    sGeo.attributes.position.needsUpdate = true;
  });

  tagInspectable(altar, {
    title: 'Altar del Holocausto',
    ref: 'Éxodo 27:1-8 · 38:1-7',
    measure: '5 × 5 × 3 codos · 2.25 × 2.25 × 1.35 m',
    desc: 'Altar cuadrado de madera de acacia revestida de bronce con 4 cuernos en sus esquinas, enrejado de bronce, anillos y varas para su traslado.',
  });
  collisions.addCenterSize('altar', aDim.x, aDim.z, aDim.width + 0.15, aDim.depth + 0.15);
  group.add(altar);

  // =========================================================
  // 2. FUENTE DE BRONCE (Éxodo 30:17-21)
  // =========================================================
  const laver = new THREE.Group();
  const lDim = FURNITURE.laver;
  laver.position.set(lDim.x, 0, lDim.z);

  const profile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.5, 0.1),
    new THREE.Vector2(0.22, 0.22),
    new THREE.Vector2(0.18, 0.58),
    new THREE.Vector2(0.26, 0.68),
    new THREE.Vector2(0.76, 0.82),
    new THREE.Vector2(0.86, 1.06),
    new THREE.Vector2(0.82, 1.12),
    new THREE.Vector2(0.74, 1.02),
    new THREE.Vector2(0.25, 0.82),
    new THREE.Vector2(0.01, 0.8),
  ];
  const laverGeo = new THREE.LatheGeometry(profile, 32);
  const laverMesh = new THREE.Mesh(laverGeo, materials.bronze);
  laverMesh.castShadow = true;
  laverMesh.receiveShadow = true;
  laver.add(laverMesh);

  // Agua reflectante
  const waterMesh = new THREE.Mesh(new THREE.CircleGeometry(0.77, 32), materials.water);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = 1.03;
  laver.add(waterMesh);

  tagInspectable(laver, {
    title: 'Fuente de Bronce',
    ref: 'Éxodo 30:17-21 · 38:8',
    measure: 'Sin medidas especificadas · ~1.7 m de diámetro',
    desc: 'Lavacro circular hecho de los espejos de bronce de las mujeres, lleno de agua para la purificación de los sacerdotes antes de entrar a la tienda.',
  });
  collisions.addCenterSize('laver', lDim.x, lDim.z, lDim.radius * 2, lDim.radius * 2);
  group.add(laver);

  // =========================================================
  // 3. MESA DE LOS PANES (Norte del Lugar Santo, -Z)
  // =========================================================
  const table = new THREE.Group();
  const tDim = FURNITURE.table;
  table.position.set(tDim.x, 0, tDim.z);

  const legGeo = new THREE.BoxGeometry(0.055, tDim.height - 0.06, 0.055);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, materials.gold);
      leg.position.set(
        sx * (tDim.lengthX * 0.5 - 0.05),
        (tDim.height - 0.06) * 0.5,
        sz * (tDim.widthZ * 0.5 - 0.05)
      );
      leg.castShadow = true;
      table.add(leg);
    }
  }

  // Tablero y moldura / corona
  const tableTop = new THREE.Mesh(
    new THREE.BoxGeometry(tDim.lengthX, 0.06, tDim.widthZ),
    materials.gold
  );
  tableTop.position.y = tDim.height - 0.03;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  table.add(tableTop);

  const crown = new THREE.Mesh(
    new THREE.BoxGeometry(tDim.lengthX + 0.03, 0.05, tDim.widthZ + 0.03),
    materials.gold
  );
  crown.position.y = tDim.height + 0.01;
  table.add(crown);

  // 12 panes de la proposición en dos hileras de 6
  const loafGeo = new THREE.CylinderGeometry(0.075, 0.082, 0.035, 16);
  for (const row of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const loaf = new THREE.Mesh(loafGeo, materials.bread);
      loaf.position.set(row * 0.16, tDim.height + 0.038 + i * 0.036, 0);
      loaf.castShadow = true;
      table.add(loaf);
    }
  }

  addPoles(table, tDim.height - 0.14, tDim.widthZ * 0.5 + 0.04, tDim.lengthX + 0.9, 0.02, materials.gold, 'x');

  tagInspectable(table, {
    title: 'Mesa de los Panes de la Proposición',
    ref: 'Éxodo 25:23-30 · 37:10-16',
    measure: '2 × 1 × 1.5 codos · 0.90 × 0.45 × 0.68 m',
    desc: 'Mesa de madera de acacia revestida de oro puro en el lado norte del Lugar Santo, con moldura alrededor y 12 panes en dos hileras de seis.',
  });
  collisions.addCenterSize('table', tDim.x, tDim.z, tDim.lengthX + 0.08, tDim.widthZ + 0.08);
  group.add(table);

  // =========================================================
  // 4. MENORÁ / CANDELERO DE ORO (Sur del Lugar Santo, +Z)
  // =========================================================
  const menorah = new THREE.Group();
  const mDim = FURNITURE.menorah;
  menorah.position.set(mDim.x, 0, mDim.z);

  // Base escalonada de oro martillado
  const mBase1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.09, 16), materials.gold);
  mBase1.position.y = 0.045;
  const mBase2 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.21, 0.12, 16), materials.gold);
  mBase2.position.y = 0.15;
  menorah.add(mBase1, mBase2);

  // Caña central
  const stemHeight = mDim.height - 0.2;
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.042, stemHeight, 12),
    materials.gold
  );
  stem.position.y = 0.2 + stemHeight * 0.5;
  stem.castShadow = true;
  menorah.add(stem);

  const cupPositions = [{ x: 0, y: mDim.height - 0.02 }];

  // 6 brazos curvos (3 a cada lado) usando TubeGeometry
  const branchConfigs = [
    { startY: 0.66, reachX: 0.44, topY: mDim.height - 0.02 },
    { startY: 0.82, reachX: 0.31, topY: mDim.height - 0.02 },
    { startY: 0.98, reachX: 0.18, topY: mDim.height - 0.02 },
  ];

  const knopGeo = new THREE.SphereGeometry(0.044, 12, 12);
  const cupGeo = new THREE.CylinderGeometry(0.048, 0.026, 0.075, 12);
  const flameGeo = new THREE.ConeGeometry(0.024, 0.095, 8);

  for (const cfg of branchConfigs) {
    // Bulbo / flor de almendro en la caña central
    const centerKnop = new THREE.Mesh(knopGeo, materials.gold);
    centerKnop.position.set(0, cfg.startY, 0);
    menorah.add(centerKnop);

    for (const dir of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, cfg.startY, 0),
        new THREE.Vector3(dir * cfg.reachX * 0.58, cfg.startY + 0.03, 0),
        new THREE.Vector3(dir * cfg.reachX * 0.96, cfg.startY + (cfg.topY - cfg.startY) * 0.45, 0),
        new THREE.Vector3(dir * cfg.reachX, cfg.topY, 0),
      ]);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.022, 10, false), materials.gold);
      tube.castShadow = true;
      menorah.add(tube);

      // Copas ornamentales en el brazo
      const midPt = curve.getPoint(0.55);
      const bKnop = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), materials.gold);
      bKnop.position.copy(midPt);
      menorah.add(bKnop);

      cupPositions.push({ x: dir * cfg.reachX, y: cfg.topY });
    }
  }

  // 7 lámparas con llamas animadas
  cupPositions.forEach((pt, idx) => {
    const cup = new THREE.Mesh(cupGeo, materials.gold);
    cup.position.set(pt.x, pt.y + 0.035, 0);
    menorah.add(cup);

    const flame = new THREE.Mesh(flameGeo, materials.flame);
    flame.position.set(pt.x, pt.y + 0.115, 0);
    menorah.add(flame);

    flames.push({ mesh: flame, baseScaleY: 1, phase: idx * 1.17, isAltar: false });
  });

  tagInspectable(menorah, {
    title: 'Menorá (Candelero de Oro)',
    ref: 'Éxodo 25:31-40 · 37:17-24',
    measure: 'Labrada de 1 talento de oro puro · ~1.52 m de alto',
    desc: 'Única fuente de luz dentro del Lugar Santo. Consta de una caña central y seis brazos curvos adornados con copas de flor de almendro y siete lámparas encendidas.',
  });
  collisions.addCenterSize('menorah', mDim.x, mDim.z, mDim.spanX + 0.1, 0.65);
  group.add(menorah);

  // =========================================================
  // 5. ALTAR DEL INCIENSO (Frente al Velo)
  // =========================================================
  const incense = new THREE.Group();
  const iDim = FURNITURE.incenseAltar;
  incense.position.set(iDim.x, 0, iDim.z);

  const iBody = new THREE.Mesh(
    new THREE.BoxGeometry(iDim.width, iDim.height, iDim.depth),
    materials.gold
  );
  iBody.position.y = iDim.height * 0.5;
  iBody.castShadow = true;
  incense.add(iBody);

  const iCrown = new THREE.Mesh(
    new THREE.BoxGeometry(iDim.width + 0.05, 0.06, iDim.depth + 0.05),
    materials.gold
  );
  iCrown.position.y = iDim.height - 0.01;
  incense.add(iCrown);

  const iHornGeo = new THREE.ConeGeometry(0.04, 0.12, 8);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const h = new THREE.Mesh(iHornGeo, materials.gold);
      h.position.set(
        sx * (iDim.width * 0.5 - 0.04),
        iDim.height + 0.06,
        sz * (iDim.depth * 0.5 - 0.04)
      );
      incense.add(h);
    }
  }

  // Brasero superior sutil
  const iBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.05, 16), materials.embers);
  iBowl.position.y = iDim.height + 0.03;
  incense.add(iBowl);

  addPoles(incense, iDim.height * 0.62, iDim.depth * 0.5 + 0.035, 1.05, 0.018, materials.gold, 'x');

  tagInspectable(incense, {
    title: 'Altar del Incienso',
    ref: 'Éxodo 30:1-10 · 37:25-28',
    measure: '1 × 1 × 2 codos · 0.45 × 0.45 × 0.90 m',
    desc: 'Situado directamente frente al velo del Lugar Santísimo. Revestido de oro puro con cuatro cuernos, moldura superior y brasas para quemar incienso aromático.',
  });
  collisions.addCenterSize('incense', iDim.x, iDim.z, iDim.width + 0.12, iDim.depth + 0.12);
  group.add(incense);

  // =========================================================
  // 6. ARCA DEL PACTO (Centro del Lugar Santísimo)
  // =========================================================
  const ark = new THREE.Group();
  const kDim = FURNITURE.ark;
  ark.position.set(kDim.x, 0, kDim.z);

  const arkBody = new THREE.Mesh(
    new THREE.BoxGeometry(kDim.depthX, kDim.height, kDim.lengthZ),
    materials.gold
  );
  arkBody.position.y = kDim.height * 0.5;
  arkBody.castShadow = true;
  arkBody.receiveShadow = true;
  ark.add(arkBody);

  // Moldura superior / corona de oro
  const arkCrown = new THREE.Mesh(
    new THREE.BoxGeometry(kDim.depthX + 0.06, 0.06, kDim.lengthZ + 0.06),
    materials.gold
  );
  arkCrown.position.y = kDim.height;
  ark.add(arkCrown);

  // Propiciatorio (tapa de oro puro)
  const mercySeat = new THREE.Mesh(
    new THREE.BoxGeometry(kDim.depthX + 0.04, 0.05, kDim.lengthZ + 0.04),
    materials.gold
  );
  mercySeat.position.y = kDim.height + 0.05;
  ark.add(mercySeat);

  // Dos querubines esculpidos enfrentados con alas extendidas sobre el propiciatorio
  function createWingGeometry() {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.06, 0.14, 0.16, 0.28, 0.34, 0.33);
    s.bezierCurveTo(0.41, 0.34, 0.46, 0.30, 0.43, 0.24);
    // Borde inferior festoneado simulando plumas largas
    s.quadraticCurveTo(0.36, 0.22, 0.34, 0.16);
    s.quadraticCurveTo(0.28, 0.17, 0.25, 0.11);
    s.quadraticCurveTo(0.19, 0.13, 0.16, 0.06);
    s.quadraticCurveTo(0.10, 0.08, 0.06, 0.02);
    s.closePath();

    return new THREE.ExtrudeGeometry(s, {
      depth: 0.018,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.006,
      bevelThickness: 0.006,
    });
  }

  function createCherub(material) {
    const c = new THREE.Group();

    // Túnica drapeada arrodillada / base esculpida
    const robeProfile = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.125, 0.0),
      new THREE.Vector2(0.115, 0.045),
      new THREE.Vector2(0.088, 0.12),
      new THREE.Vector2(0.068, 0.19),
      new THREE.Vector2(0.082, 0.26),
      new THREE.Vector2(0.066, 0.31),
      new THREE.Vector2(0.032, 0.335),
      new THREE.Vector2(0.001, 0.335),
    ];
    const robe = new THREE.Mesh(new THREE.LatheGeometry(robeProfile, 20), material);
    robe.scale.set(1.0, 1.0, 0.85);
    robe.castShadow = true;
    c.add(robe);

    // Ceñidor / faja dorada en la cintura
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.012, 8, 18), material);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 0.19;
    c.add(sash);

    // Manto en los hombros
    const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), material);
    shoulders.scale.set(1.18, 0.52, 0.78);
    shoulders.position.set(0, 0.29, 0);
    c.add(shoulders);

    // Cuello y cabeza inclinada mirando reverentemente el propiciatorio
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.33, 0.01);
    headPivot.rotation.x = 0.34;

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.055, 10), material);
    neck.position.y = 0.02;
    headPivot.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 16), material);
    head.scale.set(0.92, 1.06, 0.98);
    head.position.y = 0.075;
    head.castShadow = true;
    headPivot.add(head);

    // Corona / cabellera estilizada
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.054, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), material);
    hair.position.set(0, 0.08, -0.008);
    headPivot.add(hair);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.049, 0.007, 8, 18), material);
    band.rotation.x = Math.PI / 2 - 0.18;
    band.position.set(0, 0.092, 0);
    headPivot.add(band);

    c.add(headPivot);

    // Brazos recogidos en actitud reverente hacia el frente (+Z)
    for (const sx of [-1, 1]) {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.082, 0.285, 0.0),
        new THREE.Vector3(sx * 0.092, 0.22, 0.045),
        new THREE.Vector3(sx * 0.042, 0.195, 0.085),
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.017, 8, false), material);
      c.add(arm);
    }

    // Par de alas esculpidas naciendo claramente desde los omóplatos en la ESPALDA (-Z)
    const wingGeo = createWingGeometry();
    const featherGeo = new THREE.BoxGeometry(0.16, 0.018, 0.012);
    const wingRootGeo = new THREE.SphereGeometry(0.026, 10, 10);

    for (const sx of [-1, 1]) {
      // Articulación visible del ala en la espalda (detrás del torso)
      const root = new THREE.Mesh(wingRootGeo, material);
      root.scale.set(0.85, 1.25, 0.9);
      root.position.set(sx * 0.036, 0.272, -0.056);
      c.add(root);

      const wingGroup = new THREE.Group();
      wingGroup.position.set(sx * 0.036, 0.272, -0.064);
      // Nacen hacia atrás/arriba desde la espalda y se arquean hacia el centro (+Z)
      wingGroup.rotation.y = -Math.PI / 2 + sx * 0.26;
      wingGroup.rotation.x = sx * -0.14;
      wingGroup.rotation.z = 0.14;

      const wingMesh = new THREE.Mesh(wingGeo, material);
      wingMesh.position.set(-0.02, -0.01, -0.009);
      wingMesh.castShadow = true;
      wingGroup.add(wingMesh);

      // Relieve de plumas largas sobre cada ala
      for (let f = 0; f < 5; f++) {
        const feather = new THREE.Mesh(featherGeo, material);
        const angle = 0.22 + f * 0.15;
        const len = 0.13 + f * 0.035;
        feather.scale.x = len / 0.16;
        feather.position.set(0.06 + f * 0.045, 0.05 + f * 0.048, sx * 0.012);
        feather.rotation.z = angle;
        wingGroup.add(feather);
      }

      c.add(wingGroup);
    }

    return c;
  }

  for (const dir of [-1, 1]) {
    const cherub = createCherub(materials.gold);
    cherub.position.set(0, kDim.height + 0.075, dir * (kDim.lengthZ * 0.4));
    // Enfrentados mirando al centro del propiciatorio
    cherub.rotation.y = dir === -1 ? 0 : Math.PI;
    ark.add(cherub);
  }

  // Varas permanentes orientadas Norte-Sur (a lo largo de Z)
  addPoles(ark, 0.22, kDim.depthX * 0.5 + 0.04, kDim.lengthZ + 1.15, 0.024, materials.gold, 'z');

  tagInspectable(ark, {
    title: 'Arca del Pacto y Propiciatorio',
    ref: 'Éxodo 25:10-22 · 37:1-9',
    measure: '2.5 × 1.5 × 1.5 codos · 1.12 × 0.68 × 0.68 m',
    desc: 'Cofre sagrado de acacia revestido de oro puro por dentro y fuera, con varas permanentes y el propiciatorio coronado por dos querubines enfrentados con alas extendidas.',
  });
  collisions.addCenterSize('ark', kDim.x, kDim.z, kDim.depthX + 0.18, kDim.lengthZ + 0.22);
  group.add(ark);

  return {
    group,
    flames,
    update(dt, elapsed) {
      for (const fn of fireUpdaters) {
        fn(dt, elapsed);
      }
    },
  };
}
