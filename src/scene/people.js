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

const _skinMatCache = new Map();
const _clothMatCache = new Map();
const _clothDSMatCache = new Map();
let _sharedSandalMat = null;
let _sharedEyeMat = null;
let _figGeos = null;

function makeSkinMat(hex = 0xc6936c) {
  let m = _skinMatCache.get(hex);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78, metalness: 0.0 });
    _skinMatCache.set(hex, m);
  }
  return m;
}

function createClothTexture(hexColor) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = `#${hexColor.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, 64, 64);

  // Pliegues verticales suaves para dar realismo a la túnica
  for (let x = 0; x < 64; x += 2) {
    const fold = Math.sin((x / 64) * Math.PI * 10) * 0.08 + Math.sin((x / 64) * Math.PI * 22) * 0.03;
    ctx.fillStyle = fold >= 0 ? `rgba(255,248,235,${fold})` : `rgba(0,0,0,${-fold * 1.15})`;
    ctx.fillRect(x, 0, 2, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeClothMat(hex, doubleSide = false) {
  const cache = doubleSide ? _clothDSMatCache : _clothMatCache;
  let m = cache.get(hex);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      map: createClothTexture(hex),
      roughness: 0.9,
      metalness: 0.0,
      side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    });
    cache.set(hex, m);
  }
  return m;
}

function getFigGeos() {
  if (_figGeos) return _figGeos;
  _figGeos = {
    leg: new THREE.CylinderGeometry(0.044, 0.036, 0.22, 8),
    footSkin: new THREE.SphereGeometry(0.046, 8, 6),
    sole: new THREE.BoxGeometry(0.092, 0.024, 0.205),
    strap: new THREE.TorusGeometry(0.042, 0.008, 5, 10, Math.PI),
    ankleStrap: new THREE.TorusGeometry(0.039, 0.007, 5, 10),
    adultRobe: new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0.095),
        new THREE.Vector2(0.222, 0.095),
        new THREE.Vector2(0.212, 0.19),
        new THREE.Vector2(0.175, 0.52),
        new THREE.Vector2(0.145, 0.92),
        new THREE.Vector2(0.155, 1.08),
        new THREE.Vector2(0.195, 1.32),
        new THREE.Vector2(0.145, 1.445),
        new THREE.Vector2(0.058, 1.49),
        new THREE.Vector2(0.001, 1.49),
      ],
      14
    ),
    childRobe: new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0.24),
        new THREE.Vector2(0.205, 0.24),
        new THREE.Vector2(0.195, 0.42),
        new THREE.Vector2(0.175, 0.72),
        new THREE.Vector2(0.165, 1.02),
        new THREE.Vector2(0.195, 1.26),
        new THREE.Vector2(0.145, 1.42),
        new THREE.Vector2(0.06, 1.48),
        new THREE.Vector2(0.001, 1.48),
      ],
      12
    ),
    shoulderCap: new THREE.SphereGeometry(0.175, 12, 8),
    sash: new THREE.CylinderGeometry(0.154, 0.158, 0.11, 12),
    cordBelt: new THREE.TorusGeometry(0.152, 0.016, 6, 14),
    capeShoulder: new THREE.SphereGeometry(0.205, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.44),
    shawlBack: new THREE.CylinderGeometry(0.192, 0.232, 0.74, 12, 1, true, Math.PI * 0.62, Math.PI * 0.76),
    manMantle: new THREE.CylinderGeometry(0.19, 0.228, 0.66, 12, 1, true, 0, Math.PI * 1.25),
    shoulderJoint: new THREE.SphereGeometry(0.056, 8, 8),
    upperArm: new THREE.CylinderGeometry(0.05, 0.058, 0.29, 8),
    elbowJoint: new THREE.SphereGeometry(0.048, 8, 8),
    cuff: new THREE.CylinderGeometry(0.052, 0.046, 0.05, 8),
    forearm: new THREE.CylinderGeometry(0.04, 0.032, 0.24, 8),
    wrist: new THREE.SphereGeometry(0.031, 6, 6),
    palm: new THREE.BoxGeometry(0.046, 0.068, 0.028),
    fingers: new THREE.BoxGeometry(0.042, 0.048, 0.022),
    thumb: new THREE.CylinderGeometry(0.009, 0.011, 0.044, 5),
    neck: new THREE.CylinderGeometry(0.044, 0.052, 0.095, 8),
    head: new THREE.SphereGeometry(0.098, 10, 10),
    nose: new THREE.BoxGeometry(0.02, 0.042, 0.03),
    eye: new THREE.SphereGeometry(0.011, 6, 6),
    beard: new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, -0.055),
        new THREE.Vector2(0.048, -0.035),
        new THREE.Vector2(0.072, 0.015),
        new THREE.Vector2(0.068, 0.05),
        new THREE.Vector2(0.001, 0.05),
      ],
      10,
      -Math.PI * 0.6,
      Math.PI * 1.2
    ),
    hairTop: new THREE.SphereGeometry(0.118, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    napeHair: new THREE.SphereGeometry(0.095, 8, 6),
    ribbon: new THREE.TorusGeometry(0.112, 0.012, 5, 14),
    veil: new THREE.SphereGeometry(0.116, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
    headBand: new THREE.TorusGeometry(0.104, 0.011, 5, 14),
    backDrape: new THREE.CylinderGeometry(0.1, 0.165, 0.36, 10, 1, true, Math.PI * 0.6, Math.PI * 0.8),
    manCloth: new THREE.SphereGeometry(0.108, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.54),
    manCord: new THREE.TorusGeometry(0.102, 0.011, 5, 14),
    manDrop: new THREE.CylinderGeometry(0.088, 0.12, 0.28, 8),
  };
  return _figGeos;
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
  isChild = false,
  isPriest = false,
  isHighPriest = false,
  ephodMat = null,
  breastplateMat = null,
  goldMat = null,
} = {}) {
  const group = new THREE.Group();
  const g = getFigGeos();
  const skinMat = makeSkinMat(skinColor);
  const tunicMat = makeClothMat(tunicColor);
  const sashMat = isPriest || isHighPriest ? ephodMat || makeClothMat(sashColor) : makeClothMat(sashColor);
  if (!_sharedSandalMat) {
    _sharedSandalMat = new THREE.MeshStandardMaterial({ color: 0x4b311e, roughness: 0.92 });
  }
  if (!_sharedEyeMat) {
    _sharedEyeMat = new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.4 });
  }
  const sandalMat = _sharedSandalMat;
  const eyeMat = _sharedEyeMat;

  // Piernas, tobillos y sandalias conectadas sin cortes bajo la túnica
  for (const sx of [-0.088, 0.088]) {
    const leg = new THREE.Mesh(g.leg, skinMat);
    leg.position.set(sx, 0.135, 0.01);
    const footSkin = new THREE.Mesh(g.footSkin, skinMat);
    footSkin.scale.set(0.86, 0.62, 1.85);
    footSkin.position.set(sx, 0.042, 0.055);
    const sole = new THREE.Mesh(g.sole, sandalMat);
    sole.position.set(sx, 0.012, 0.055);
    const strap = new THREE.Mesh(g.strap, sandalMat);
    strap.position.set(sx, 0.038, 0.068);
    const ankleStrap = new THREE.Mesh(g.ankleStrap, sandalMat);
    ankleStrap.rotation.x = Math.PI / 2;
    ankleStrap.position.set(sx, 0.075, 0.012);
    group.add(leg, footSkin, sole, strap, ankleStrap);
  }

  // Túnica principal (ketonet): geometría compartida
  const robe = new THREE.Mesh(isChild ? g.childRobe : g.adultRobe, tunicMat);
  robe.scale.set(1.02, 1.0, 0.72);
  robe.castShadow = isPriest || isHighPriest;
  robe.receiveShadow = true;
  group.add(robe);

  // Hombros redondeados para mejor silueta
  const shoulderCap = new THREE.Mesh(g.shoulderCap, tunicMat);
  shoulderCap.scale.set(isChild ? 1.1 : 1.22, 0.42, 0.72);
  shoulderCap.position.set(0, 1.39, 0);
  group.add(shoulderCap);

  // Cinto / cordón en la cintura
  if (isChild) {
    const cordBelt = new THREE.Mesh(g.cordBelt, sashMat);
    cordBelt.rotation.x = Math.PI / 2;
    cordBelt.scale.set(1.12, 0.8, 1.0);
    cordBelt.position.y = 0.94;
    group.add(cordBelt);
  } else {
    const sash = new THREE.Mesh(g.sash, sashMat);
    sash.scale.set(1.02, 1.0, 0.75);
    sash.position.y = 0.98;
    group.add(sash);
  }

  // Chal / manto exterior bien ajustado sobre los hombros y espalda
  if (mantleColor && !isHighPriest && !isPriest && !isChild) {
    const mantleMat = makeClothMat(mantleColor, true);
    if (isWoman) {
      const capeShoulder = new THREE.Mesh(g.capeShoulder, mantleMat);
      capeShoulder.scale.set(1.08, 0.65, 0.82);
      capeShoulder.position.set(0, 1.32, -0.01);
      const shawlBack = new THREE.Mesh(g.shawlBack, mantleMat);
      shawlBack.scale.set(1.05, 1.0, 0.78);
      shawlBack.position.set(0, 1.0, -0.012);
      group.add(capeShoulder, shawlBack);
    } else {
      const mantle = new THREE.Mesh(g.manMantle, mantleMat);
      mantle.rotation.y = Math.PI * 0.38;
      mantle.position.y = 1.08;
      mantle.scale.set(1.04, 1.0, 0.78);
      group.add(mantle);
    }
  }

  // Vestiduras específicas del Sumo Sacerdote (Éxodo 28) — capas bien separadas sin cortes
  if (isHighPriest) {
    const blueRobeMat = makeClothMat(0x1b4785);
    const blueProfile = [
      new THREE.Vector2(0.001, 0.3),
      new THREE.Vector2(0.242, 0.3),
      new THREE.Vector2(0.232, 0.48),
      new THREE.Vector2(0.2, 0.78),
      new THREE.Vector2(0.18, 0.98),
      new THREE.Vector2(0.214, 1.24),
      new THREE.Vector2(0.19, 1.42),
      new THREE.Vector2(0.072, 1.465),
      new THREE.Vector2(0.001, 1.465),
    ];
    const blueRobe = new THREE.Mesh(new THREE.LatheGeometry(blueProfile, 26), blueRobeMat);
    // Siempre ligeramente más amplio que la túnica interior (scale z = 0.72)
    blueRobe.scale.set(1.06, 1.0, 0.79);
    blueRobe.castShadow = true;
    blueRobe.receiveShadow = true;
    group.add(blueRobe);

    // Borde inferior: granadas (púrpura, carmesí, azul) y campanillas de oro
    const pomColors = [0x6e246e, 0x8f1f2b, 0x1b4785];
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const rx = Math.cos(ang) * 0.252;
      const rz = Math.sin(ang) * 0.192;
      const pom = new THREE.Mesh(
        new THREE.SphereGeometry(0.021, 8, 8),
        makeClothMat(pomColors[i % 3])
      );
      pom.position.set(rx, 0.292, rz);
      group.add(pom);

      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.028, 6), goldMat);
      bell.position.set(rx * 1.01, 0.258, rz * 1.01);
      group.add(bell);
    }

    // Efod curvo drapeado claramente POR FUERA del manto azul (sin atravesar la tela)
    const ephodWrapMat = ephodMat.clone();
    ephodWrapMat.side = THREE.DoubleSide;
    const ephodGeoF = new THREE.CylinderGeometry(0.228, 0.205, 0.56, 22, 1, true, -0.88, 1.76);
    const ephodFront = new THREE.Mesh(ephodGeoF, ephodWrapMat);
    ephodFront.position.set(0, 1.15, 0.02);
    ephodFront.scale.set(1.06, 1.0, 0.8);
    ephodFront.castShadow = true;

    const ephodGeoB = new THREE.CylinderGeometry(0.228, 0.205, 0.54, 22, 1, true, Math.PI - 0.88, 1.76);
    const ephodBack = new THREE.Mesh(ephodGeoB, ephodWrapMat);
    ephodBack.position.set(0, 1.16, -0.02);
    ephodBack.scale.set(1.06, 1.0, 0.8);
    group.add(ephodFront, ephodBack);

    // Cinturón bordado curvo envolviendo el exterior del efod
    const girdle = new THREE.Mesh(
      new THREE.TorusGeometry(0.202, 0.032, 10, 26),
      ephodMat
    );
    girdle.rotation.x = Math.PI / 2;
    girdle.scale.set(1.08, 0.86, 1.0);
    girdle.position.y = 0.96;
    group.add(girdle);

    // Hombreras redondeadas con piedras de ónice y cadenas de oro
    for (const sx of [-1, 1]) {
      const strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.12, 1.39, 0.14),
        new THREE.Vector3(sx * 0.132, 1.465, 0.0),
        new THREE.Vector3(sx * 0.12, 1.39, -0.14),
      ]);
      const strap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 12, 0.026, 8, false), ephodMat);
      const shoulderStone = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), goldMat);
      shoulderStone.scale.set(1.2, 0.55, 1.0);
      shoulderStone.position.set(sx * 0.132, 1.482, 0);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.14, 6), goldMat);
      chain.position.set(sx * 0.088, 1.35, 0.18);
      chain.rotation.z = sx * -0.18;
      group.add(strap, shoulderStone, chain);
    }

    // Pectoral del juicio suavemente curvado POR DELANTE del efod (12 piedras preciosas)
    const bpGeo = new THREE.PlaneGeometry(0.195, 0.195, 6, 2);
    const bpPos = bpGeo.attributes.position;
    for (let i = 0; i < bpPos.count; i++) {
      const bx = bpPos.getX(i);
      bpPos.setZ(i, -bx * bx * 1.1);
    }
    bpGeo.computeVertexNormals();
    const breastplate = new THREE.Mesh(bpGeo, breastplateMat);
    breastplate.position.set(0, 1.24, 0.212);
    group.add(breastplate);
  }

  // Brazos articulados en 2 pivotes (hombro -> codo -> muñeca -> mano) sin cortes
  const armPivots = [];
  const elbowPivots = [];
  const handAnchors = [];
  const sleeveMat = isHighPriest ? makeClothMat(0x1b4785) : tunicMat;
  for (const sx of [-1, 1]) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(sx * 0.205, 1.375, 0);

    const shoulderJoint = new THREE.Mesh(g.shoulderJoint, sleeveMat);
    const upperArm = new THREE.Mesh(g.upperArm, sleeveMat);
    upperArm.position.y = -0.145;
    shoulderPivot.add(shoulderJoint, upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.285, 0);
    elbowPivot.rotation.x = -0.32;

    const elbowJoint = new THREE.Mesh(g.elbowJoint, sleeveMat);
    const cuff = new THREE.Mesh(g.cuff, sleeveMat);
    cuff.position.y = -0.025;
    const forearm = new THREE.Mesh(g.forearm, skinMat);
    forearm.position.y = -0.14;
    const wrist = new THREE.Mesh(g.wrist, skinMat);
    wrist.position.y = -0.26;

    const handAnchor = new THREE.Group();
    handAnchor.position.set(0, -0.285, 0);

    const palm = new THREE.Mesh(g.palm, skinMat);
    palm.position.y = -0.022;
    const fingers = new THREE.Mesh(g.fingers, skinMat);
    fingers.position.set(0, -0.065, 0.008);
    fingers.rotation.x = -0.25;
    const thumb = new THREE.Mesh(g.thumb, skinMat);
    thumb.position.set(sx * -0.028, -0.022, 0.014);
    thumb.rotation.z = sx * 0.45;
    handAnchor.add(palm, fingers, thumb);

    elbowPivot.add(elbowJoint, cuff, forearm, wrist, handAnchor);
    shoulderPivot.add(elbowPivot);

    group.add(shoulderPivot);
    armPivots.push(shoulderPivot);
    elbowPivots.push(elbowPivot);
    handAnchors.push(handAnchor);
  }

  // Cuello y cabeza con proporción natural (cabeza ligeramente más grande en niños)
  const headScale = isChild ? 1.18 : 1.0;
  const neck = new THREE.Mesh(g.neck, skinMat);
  neck.position.y = 1.495;
  group.add(neck);

  const head = new THREE.Mesh(g.head, skinMat);
  head.scale.set(0.9 * headScale, (isChild ? 1.02 : 1.08) * headScale, 0.96 * headScale);
  head.position.y = isChild ? 1.615 : 1.605;
  group.add(head);

  const nose = new THREE.Mesh(g.nose, skinMat);
  nose.scale.set(1.0, isChild ? 0.72 : 1.0, 1.0);
  nose.position.set(0, isChild ? 1.612 : 1.6, 0.092 * headScale);
  nose.rotation.x = -0.22;
  group.add(nose);

  for (const sx of [-0.03, 0.03]) {
    const eye = new THREE.Mesh(g.eye, eyeMat);
    eye.scale.setScalar(isChild ? 1.18 : 1.0);
    eye.position.set(sx * headScale, isChild ? 1.628 : 1.615, 0.084 * headScale);
    group.add(eye);
  }

  if (hasBeard && !isWoman && !isChild) {
    const beard = new THREE.Mesh(g.beard, makeClothMat(0x3a2a1d));
    beard.position.set(0, 1.545, 0.028);
    beard.scale.set(1.05, 1.0, 0.92);
    group.add(beard);
  }

  // Tocado según rol
  if (isHighPriest || isPriest) {
    const whiteMat = makeClothMat(0xf4eee2);
    const turbanBase = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.098, 0.095, 16), whiteMat);
    turbanBase.position.y = 1.67;
    const turbanTop = new THREE.Mesh(new THREE.SphereGeometry(0.106, 14, 10), whiteMat);
    turbanTop.scale.set(1.02, isHighPriest ? 0.78 : 0.65, 1.02);
    turbanTop.position.y = isHighPriest ? 1.725 : 1.7;
    group.add(turbanBase, turbanTop);

    if (isHighPriest) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.034, 0.022), goldMat);
      plate.position.set(0, 1.662, 0.102);
      group.add(plate);
    }
  } else if (isChild) {
    const hairMat = makeClothMat(0x2f2117);
    const hairTop = new THREE.Mesh(g.hairTop, hairMat);
    hairTop.position.set(0, 1.632, -0.01);
    const napeHair = new THREE.Mesh(g.napeHair, hairMat);
    napeHair.scale.set(1.08, 0.88, 0.72);
    napeHair.position.set(0, 1.568, -0.058);
    group.add(hairTop, napeHair);

    if (isWoman) {
      const ribbon = new THREE.Mesh(g.ribbon, makeClothMat(headColor));
      ribbon.rotation.x = Math.PI / 2 - 0.16;
      ribbon.position.set(0, 1.675, 0);
      group.add(ribbon);
    }
  } else if (isWoman) {
    const veilMat = makeClothMat(headColor, true);
    const veil = new THREE.Mesh(g.veil, veilMat);
    veil.position.set(0, 1.622, -0.004);
    const headBand = new THREE.Mesh(g.headBand, makeClothMat(mantleColor || 0x7c4f2b));
    headBand.rotation.x = Math.PI / 2 - 0.16;
    headBand.position.set(0, 1.662, 0);
    const backDrape = new THREE.Mesh(g.backDrape, veilMat);
    backDrape.position.set(0, 1.46, -0.02);
    backDrape.scale.set(1.04, 1.0, 0.82);
    group.add(veil, headBand, backDrape);
  } else {
    const clothMat = makeClothMat(headColor);
    const cloth = new THREE.Mesh(g.manCloth, clothMat);
    cloth.position.y = 1.625;
    const cord = new THREE.Mesh(g.manCord, makeClothMat(0x3a2a1e));
    cord.rotation.x = Math.PI / 2;
    cord.position.y = 1.655;
    const sideDrop = new THREE.Mesh(g.manDrop, clothMat);
    sideDrop.position.set(0, 1.51, -0.055);
    sideDrop.scale.set(1.05, 1.0, 0.42);
    group.add(cloth, cord, sideDrop);
  }

  group.scale.setScalar(heightScale);

  return {
    group,
    leftArm: armPivots[0],
    rightArm: armPivots[1],
    leftElbow: elbowPivots[0],
    rightElbow: elbowPivots[1],
    leftHand: handAnchors[0],
    rightHand: handAnchors[1],
  };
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

  // 1. Sacerdote en el Altar del Holocausto (de pie sobre la arena junto a la rampa, cuerpo completo visible)
  const altarPriest = createBiblicalFigure({
    tunicColor: 0xf1eadb,
    isPriest: true,
    ephodMat,
    skinColor: 0xbe8962,
  });
  altarPriest.group.position.set(FURNITURE.altar.x + 2.35, 0, 1.52);
  altarPriest.group.rotation.y = Math.PI - 0.55; // mirando hacia el altar y la rampa
  // Pequeña pala de bronce sujeta directamente en la mano derecha
  const shovel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.018, 0.36), materials.bronze);
  shovel.position.set(0, -0.05, 0.16);
  altarPriest.rightHand.add(shovel);
  tagInspectable(altarPriest.group, {
    title: 'Sacerdote en el Altar',
    ref: 'Éxodo 28:40-43 · Levítico 1:9',
    measure: 'Túnica de lino fino, cinto bordado y mitra',
    desc: 'Los hijos de Aarón ofrecían los holocaustos y mantenían encendido el fuego continuo sobre el altar de bronce.',
  });
  group.add(altarPriest.group);
  actors.push({ type: 'altar', ...altarPriest });

  // 2. Sacerdote lavándose en la Fuente de Bronce (manos claramente sumergidas en el agua)
  const laverPriest = createBiblicalFigure({
    tunicColor: 0xf1eadb,
    isPriest: true,
    ephodMat,
    skinColor: 0xc8956e,
    heightScale: 0.98,
  });
  laverPriest.group.position.set(FURNITURE.laver.x + 0.94, 0, 0.0);
  laverPriest.group.rotation.y = -Math.PI / 2; // mirando directamente al centro de la fuente (-X)
  tagInspectable(laverPriest.group, {
    title: 'Sacerdote en la Fuente de Bronce',
    ref: 'Éxodo 30:17-21',
    measure: 'Purificación antes de entrar al Lugar Santo',
    desc: 'Antes de acercarse al altar o entrar a la tienda, los sacerdotes se lavaban las manos y los pies en la fuente de bronce.',
  });
  group.add(laverPriest.group);
  actors.push({ type: 'laver', ...laverPriest });

  // Ondas suaves en el agua donde el sacerdote sumerge sus manos
  const rippleGeo = new THREE.RingGeometry(0.06, 0.22, 20);
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xdff2f5,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  const ripple = new THREE.Mesh(rippleGeo, rippleMat);
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.set(FURNITURE.laver.x + 0.48, 1.036, 0);
  group.add(ripple);

  // 3. Sacerdote atendiendo la Menorá en el Lugar Santo (lado Sur)
  const menorahPriest = createBiblicalFigure({
    tunicColor: 0xf1eadb,
    isPriest: true,
    ephodMat,
    skinColor: 0xb98560,
  });
  menorahPriest.group.position.set(FURNITURE.menorah.x, 0, FURNITURE.menorah.z - 0.54);
  menorahPriest.group.rotation.y = 0; // mirando al Sur (+Z) hacia la Menorá
  const oilFlask = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.048, 0.13, 10), materials.gold);
  oilFlask.position.set(0, -0.04, 0.045);
  menorahPriest.rightHand.add(oilFlask);
  tagInspectable(menorahPriest.group, {
    title: 'Sacerdote atendiendo la Menorá',
    ref: 'Éxodo 27:20-21 · Levítico 24:2-4',
    measure: 'Aceite puro de oliva prensado',
    desc: 'Cada mañana y cada tarde el sacerdote limpiaba las mechas y reponía el aceite puro para mantener las siete lámparas encendidas.',
  });
  group.add(menorahPriest.group);
  actors.push({ type: 'menorah', ...menorahPriest });

  // 4. Sacerdote junto a la Mesa de los Panes (manipulando activamente los panes)
  const tablePriest = createBiblicalFigure({
    tunicColor: 0xf1eadb,
    isPriest: true,
    ephodMat,
    skinColor: 0xc2906a,
    heightScale: 1.0,
  });
  tablePriest.group.position.set(FURNITURE.table.x, 0, FURNITURE.table.z + 0.48);
  tablePriest.group.rotation.y = Math.PI; // mirando al Norte (-Z) hacia la Mesa
  // Pan de la proposición que el sacerdote levanta y acomoda sobre las hileras
  const heldLoaf = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.074, 0.032, 14),
    materials.bread
  );
  heldLoaf.position.set(0, -0.045, 0.055);
  tablePriest.rightHand.add(heldLoaf);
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
  // Incensario de oro sujeto directamente en la mano derecha
  const censer = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), materials.gold);
  censer.position.set(0, -0.05, 0.04);
  highPriest.rightHand.add(censer);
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
          a.rightArm.rotation.x = -0.82 + Math.sin(elapsed * 1.8) * 0.12;
          a.rightElbow.rotation.x = -0.45;
          a.leftArm.rotation.x = -0.4 + Math.sin(elapsed * 1.8 + 0.5) * 0.06;
        } else if (a.type === 'laver') {
          // Manos sumergidas dentro del agua (y ≈ 0.97 m, bajo la superficie en 1.03 m)
          a.rightArm.rotation.x = -0.92 + Math.sin(elapsed * 2.8) * 0.07;
          a.rightArm.rotation.z = -0.22;
          a.rightElbow.rotation.x = -0.05 + Math.cos(elapsed * 2.8) * 0.08;
          a.leftArm.rotation.x = -0.92 + Math.cos(elapsed * 2.8) * 0.07;
          a.leftArm.rotation.z = 0.22;
          a.leftElbow.rotation.x = -0.05 + Math.sin(elapsed * 2.8) * 0.08;
          const s = 0.85 + Math.sin(elapsed * 3.5) * 0.22;
          ripple.scale.set(s, s, 1);
          ripple.material.opacity = 0.28 + Math.cos(elapsed * 3.5) * 0.14;
        } else if (a.type === 'menorah') {
          // Giro suave hacia cada brazo para verter aceite y arreglar las mechas
          const sweep = Math.sin(elapsed * 0.72);
          a.group.rotation.y = sweep * 0.34;
          const pour = Math.max(0, Math.sin(elapsed * 1.44));
          a.rightArm.rotation.x = -1.42 - pour * 0.18;
          a.rightArm.rotation.z = -0.14 + sweep * 0.18;
          a.rightElbow.rotation.x = -0.35 - pour * 0.22;
          a.leftArm.rotation.x = -1.18 + Math.sin(elapsed * 1.1) * 0.06;
          a.leftElbow.rotation.x = -0.45;
        } else if (a.type === 'table') {
          // Movimiento realista alternando ambas manos: levanta un pan y lo coloca sobre la hilera
          const cycle = elapsed * 1.15;
          const lift = Math.sin(cycle) * 0.14;
          a.group.rotation.y = Math.PI + Math.sin(cycle * 0.5) * 0.14;
          a.rightArm.rotation.x = -0.62 + lift;
          a.rightArm.rotation.z = -0.08 + Math.cos(cycle) * 0.1;
          a.rightElbow.rotation.x = -0.65 - lift * 0.7;
          a.leftArm.rotation.x = -0.6 - lift * 0.55;
          a.leftArm.rotation.z = 0.08;
          a.leftElbow.rotation.x = -0.58 + lift * 0.4;
        } else if (a.type === 'highPriest') {
          // Eleva suavemente el incensario frente al velo
          a.rightArm.rotation.x = -1.05 + Math.sin(elapsed * 1.1) * 0.1;
          a.rightElbow.rotation.x = -0.45;
          a.leftArm.rotation.x = -0.55 + Math.sin(elapsed * 0.8) * 0.05;
        }
      }
    },
  };
}
