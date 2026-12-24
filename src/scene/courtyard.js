import * as THREE from 'three';
import { COURTYARD } from './dimensions.js';

function tagInspectable(obj, info) {
  obj.userData.inspect = info;
  obj.traverse((child) => {
    if (child.isMesh) {
      child.userData.inspect = info;
    }
  });
}

function makeSplitCurtain(width, height, material, { x, z, orientation = 'east', name, id, inspectInfo }) {
  // Dos paños (izquierdo y derecho) que se apartan lateralmente
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const halfW = width * 0.5;
  const panelGeo = new THREE.PlaneGeometry(halfW, height, 10, 2);

  // Suaves ondas de tela para dar volumen
  const pos = panelGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const wave = Math.sin((px / halfW) * Math.PI * 5) * 0.045;
    pos.setZ(i, wave);
  }
  panelGeo.computeVertexNormals();

  const leftPanel = new THREE.Mesh(panelGeo, material);
  const rightPanel = new THREE.Mesh(panelGeo, material);
  leftPanel.castShadow = true;
  leftPanel.receiveShadow = true;
  rightPanel.castShadow = true;
  rightPanel.receiveShadow = true;

  // Pivotes en los extremos exteriores para que se recojan hacia los lados
  const leftPivot = new THREE.Group();
  const rightPivot = new THREE.Group();

  if (orientation === 'east') {
    group.rotation.y = Math.PI / 2;
  }

  leftPivot.position.set(-halfW, height * 0.5, 0);
  leftPanel.position.set(halfW * 0.5, 0, 0);
  leftPivot.add(leftPanel);

  rightPivot.position.set(halfW, height * 0.5, 0);
  rightPanel.position.set(-halfW * 0.5, 0, 0);
  rightPivot.add(rightPanel);

  group.add(leftPivot, rightPivot);

  if (inspectInfo) {
    tagInspectable(group, inspectInfo);
  }

  return {
    id,
    name,
    group,
    x,
    z,
    leftPivot,
    rightPivot,
    open: 0, // 0 = cerrado, 1 = abierto
    targetOpen: 0,
    manualLock: false,
    update(dt) {
      const speed = 3.2;
      this.open += (this.targetOpen - this.open) * Math.min(1, dt * speed);
      // Dejar una abertura central clara al recogerse hacia los lados
      const scaleX = THREE.MathUtils.lerp(1, 0.56, this.open);
      leftPivot.scale.x = scaleX;
      rightPivot.scale.x = scaleX;
      leftPivot.position.x = -halfW;
      rightPivot.position.x = halfW;
    },
  };
}

export { makeSplitCurtain, tagInspectable };

export function buildCourtyard(materials, collisions) {
  const group = new THREE.Group();
  group.name = 'Courtyard';

  const { halfX, halfZ, wallHeight, gateHalfWidth, gateWidth, gateX } = COURTYARD;

  const courtyardInfo = {
    title: 'Atrio del Tabernáculo',
    ref: 'Éxodo 27:9-19 · 38:9-20',
    measure: '100 × 50 codos · 45.0 × 22.5 m (cortinas de 2.25 m)',
    desc: 'Recinto sagrado rodeado por cortinas de lino fino blanco sostenidas por 60 columnas sobre basas de bronce con ganchos y molduras de plata.',
  };

  // --- Cortinas perimetrales de lino ---
  const wallGeoNS = new THREE.PlaneGeometry(COURTYARD.lengthX, wallHeight, 32, 1);
  const northWall = new THREE.Mesh(wallGeoNS, materials.linen);
  northWall.position.set(0, wallHeight * 0.5, -halfZ);
  northWall.castShadow = true;
  northWall.receiveShadow = true;
  tagInspectable(northWall, courtyardInfo);
  group.add(northWall);

  const southWall = new THREE.Mesh(wallGeoNS, materials.linen);
  southWall.position.set(0, wallHeight * 0.5, halfZ);
  southWall.castShadow = true;
  southWall.receiveShadow = true;
  tagInspectable(southWall, courtyardInfo);
  group.add(southWall);

  const wallGeoW = new THREE.PlaneGeometry(COURTYARD.widthZ, wallHeight, 16, 1);
  const westWall = new THREE.Mesh(wallGeoW, materials.linen);
  westWall.rotation.y = Math.PI / 2;
  westWall.position.set(-halfX, wallHeight * 0.5, 0);
  westWall.castShadow = true;
  westWall.receiveShadow = true;
  tagInspectable(westWall, courtyardInfo);
  group.add(westWall);

  // Lado Este: dos tramos laterales a cada lado de la puerta de 9 m
  const eastFlankLen = (COURTYARD.widthZ - gateWidth) * 0.5; // 6.75 m
  const eastFlankGeo = new THREE.PlaneGeometry(eastFlankLen, wallHeight, 6, 1);

  const eastNorth = new THREE.Mesh(eastFlankGeo, materials.linen);
  eastNorth.rotation.y = Math.PI / 2;
  eastNorth.position.set(gateX, wallHeight * 0.5, -(gateHalfWidth + eastFlankLen * 0.5));
  eastNorth.castShadow = true;
  eastNorth.receiveShadow = true;
  tagInspectable(eastNorth, courtyardInfo);
  group.add(eastNorth);

  const eastSouth = new THREE.Mesh(eastFlankGeo, materials.linen);
  eastSouth.rotation.y = Math.PI / 2;
  eastSouth.position.set(gateX, wallHeight * 0.5, gateHalfWidth + eastFlankLen * 0.5);
  eastSouth.castShadow = true;
  eastSouth.receiveShadow = true;
  tagInspectable(eastSouth, courtyardInfo);
  group.add(eastSouth);

  // --- Puerta Oriental interactiva (9 m) ---
  const gateCurtain = makeSplitCurtain(gateWidth, wallHeight, materials.gateCurtain, {
    x: gateX,
    z: 0,
    orientation: 'east',
    id: 'gate',
    name: 'Puerta del Atrio',
    inspectInfo: {
      title: 'Puerta del Atrio (Entrada Oriental)',
      ref: 'Éxodo 27:16 · 38:18',
      measure: '20 × 5 codos · 9.0 × 2.25 m',
      desc: 'Cortina de lino fino torcido bordada en azul, púrpura y carmesí sostenida por 4 columnas. Es el único acceso al atrio desde el Este.',
    },
  });
  group.add(gateCurtain.group);

  // --- 60 Columnas con InstancedMesh (basas de bronce + fuste + ganchos/capiteles de plata) ---
  const pillarPositions = [];

  // 19 espacios en lados largos => 20 columnas norte y 20 sur (incluyendo esquinas)
  const stepX = COURTYARD.lengthX / 19;
  for (let i = 0; i < 20; i++) {
    const x = -halfX + i * stepX;
    pillarPositions.push([x, -halfZ, 0, -1]); // [x, z, nx, nz] hacia afuera
    pillarPositions.push([x, halfZ, 0, 1]);
  }
  // 10 columnas oeste (entre esquinas) y 10 columnas este (incluyendo 4 en la puerta)
  const stepW = COURTYARD.widthZ / 11;
  for (let i = 1; i <= 10; i++) {
    const z = -halfZ + i * stepW;
    pillarPositions.push([-halfX, z, -1, 0]);
  }
  // 10 columnas en el lado Este: 3 norte, 4 puerta, 3 sur
  const eastZs = [-9.0, -6.75, -4.5, -1.5, 1.5, 4.5, 6.75, 9.0, -10.125, 10.125];
  for (const z of eastZs) {
    pillarPositions.push([gateX, z, 1, 0]);
  }

  const count = pillarPositions.length; // 60 exactas
  const shaftGeo = new THREE.CylinderGeometry(0.06, 0.065, wallHeight + 0.14, 10);
  const baseGeo = new THREE.BoxGeometry(0.24, 0.16, 0.24);
  const capGeo = new THREE.CylinderGeometry(0.095, 0.08, 0.12, 10);
  const pegGeo = new THREE.ConeGeometry(0.045, 0.24, 6);

  const shafts = new THREE.InstancedMesh(shaftGeo, materials.acacia, count);
  const bases = new THREE.InstancedMesh(baseGeo, materials.bronze, count);
  const caps = new THREE.InstancedMesh(capGeo, materials.silver, count);
  const pegs = new THREE.InstancedMesh(pegGeo, materials.bronze, count);

  shafts.castShadow = true;
  bases.castShadow = true;
  bases.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const ropeVerts = [];

  for (let i = 0; i < count; i++) {
    const [px, pz, nx, nz] = pillarPositions[i];

    // Fuste
    dummy.position.set(px, (wallHeight + 0.14) * 0.5, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    shafts.setMatrixAt(i, dummy.matrix);

    // Basa de bronce
    dummy.position.set(px, 0.08, pz);
    dummy.updateMatrix();
    bases.setMatrixAt(i, dummy.matrix);

    // Capitel / gancho de plata
    dummy.position.set(px, wallHeight + 0.08, pz);
    dummy.updateMatrix();
    caps.setMatrixAt(i, dummy.matrix);

    // Estaca de bronce y cuerda tensora hacia el exterior
    const pegX = px + nx * 1.9;
    const pegZ = pz + nz * 1.9;
    dummy.position.set(pegX, 0.08, pegZ);
    dummy.rotation.set(Math.PI, 0, 0);
    dummy.updateMatrix();
    pegs.setMatrixAt(i, dummy.matrix);

    ropeVerts.push(px, wallHeight, pz, pegX, 0.14, pegZ);
  }

  shafts.instanceMatrix.needsUpdate = true;
  bases.instanceMatrix.needsUpdate = true;
  caps.instanceMatrix.needsUpdate = true;
  pegs.instanceMatrix.needsUpdate = true;

  const ropeGeo = new THREE.BufferGeometry();
  ropeGeo.setAttribute('position', new THREE.Float32BufferAttribute(ropeVerts, 3));
  const ropeMat = new THREE.LineBasicMaterial({ color: 0xbda176, transparent: true, opacity: 0.65 });
  const ropes = new THREE.LineSegments(ropeGeo, ropeMat);

  group.add(shafts, bases, caps, pegs, ropes);

  // --- Colisiones del perímetro del Atrio ---
  const wallT = 0.24;
  collisions.addCenterSize('cy-north', 0, -halfZ, COURTYARD.lengthX + wallT, wallT);
  collisions.addCenterSize('cy-south', 0, halfZ, COURTYARD.lengthX + wallT, wallT);
  collisions.addCenterSize('cy-west', -halfX, 0, wallT, COURTYARD.widthZ + wallT);
  collisions.addCenterSize(
    'cy-east-n',
    gateX,
    -(gateHalfWidth + eastFlankLen * 0.5),
    wallT,
    eastFlankLen + 0.1
  );
  collisions.addCenterSize(
    'cy-east-s',
    gateX,
    gateHalfWidth + eastFlankLen * 0.5,
    wallT,
    eastFlankLen + 0.1
  );

  // En la puerta oriental (9 m), solo se puede pasar por la abertura central (-1.6 a +1.6 m)
  collisions.addCenterSize('gate-flank-n', gateX, -3.05, wallT, 2.9);
  collisions.addCenterSize('gate-flank-s', gateX, 3.05, wallT, 2.9);

  return { group, gateCurtain };
}
