import * as THREE from 'three';
import { TENT } from './dimensions.js';
import { makeSplitCurtain, tagInspectable } from './courtyard.js';

export function buildTent(materials, collisions) {
  const group = new THREE.Group();
  group.name = 'TabernacleTent';

  const {
    eastX,
    veilX,
    westX,
    lengthX,
    widthZ,
    halfWidthZ,
    height,
    boardWidth,
    boardThickness,
    socketHeight,
  } = TENT;

  const centerX = (eastX + westX) * 0.5; // -9.0

  const tentInfo = {
    title: 'Tabernáculo (Mishkán)',
    ref: 'Éxodo 26:15-30 · 36:20-34',
    measure: '30 × 10 × 10 codos · 13.5 × 4.5 × 4.5 m',
    desc: 'Estructura portátil de 48 tablas de madera de acacia revestidas de oro sobre 96 basas de plata, unidas por 5 barras horizontales por lado.',
  };

  // --- 48 Tablas de acacia revestidas de oro + 96 basas de plata ---
  // 20 tablas lado norte + 20 lado sur + 6 fondo oeste + 2 esquinas = 48
  const boardGeoLong = new THREE.BoxGeometry(boardWidth - 0.02, height - socketHeight, boardThickness);
  const boardGeoWest = new THREE.BoxGeometry(boardThickness, height - socketHeight, boardWidth - 0.02);
  const socketGeo = new THREE.BoxGeometry(0.28, socketHeight, 0.3);

  const boardsGroup = new THREE.Group();
  const socketsGroup = new THREE.Group();

  const longCount = 20;
  const socketMatrices = [];
  const dummy = new THREE.Object3D();

  // Norte (-Z) y Sur (+Z)
  for (let i = 0; i < longCount; i++) {
    const bx = westX + boardWidth * 0.5 + i * boardWidth;
    for (const side of [-1, 1]) {
      const bz = side * halfWidthZ;
      const board = new THREE.Mesh(boardGeoLong, materials.gold);
      board.position.set(bx, socketHeight + (height - socketHeight) * 0.5, bz);
      board.castShadow = true;
      board.receiveShadow = true;
      boardsGroup.add(board);

      // 2 basas de plata por tabla
      for (const offset of [-boardWidth * 0.26, boardWidth * 0.26]) {
        dummy.position.set(bx + offset, socketHeight * 0.5, bz);
        dummy.updateMatrix();
        socketMatrices.push(dummy.matrix.clone());
      }
    }
  }

  // Pared Oeste: 6 tablas + 2 de esquina (total 8)
  const westCount = 6;
  const westStepZ = (widthZ - 0.2) / westCount;
  for (let i = 0; i < westCount; i++) {
    const bz = -halfWidthZ + 0.1 + westStepZ * 0.5 + i * westStepZ;
    const board = new THREE.Mesh(boardGeoWest, materials.gold);
    board.position.set(westX, socketHeight + (height - socketHeight) * 0.5, bz);
    board.scale.z = westStepZ / (boardWidth - 0.02);
    board.castShadow = true;
    board.receiveShadow = true;
    boardsGroup.add(board);

    for (const offset of [-westStepZ * 0.26, westStepZ * 0.26]) {
      dummy.position.set(westX, socketHeight * 0.5, bz + offset);
      dummy.updateMatrix();
      socketMatrices.push(dummy.matrix.clone());
    }
  }

  // 2 tablas esquineras reforzadas
  for (const side of [-1, 1]) {
    const corner = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, height - socketHeight, 0.24),
      materials.gold
    );
    corner.position.set(westX - 0.05, socketHeight + (height - socketHeight) * 0.5, side * (halfWidthZ + 0.05));
    corner.castShadow = true;
    boardsGroup.add(corner);

    for (const off of [-0.08, 0.08]) {
      dummy.position.set(westX - 0.05, socketHeight * 0.5, side * (halfWidthZ + 0.05) + off);
      dummy.updateMatrix();
      socketMatrices.push(dummy.matrix.clone());
    }
  }

  const socketsMesh = new THREE.InstancedMesh(socketGeo, materials.silver, socketMatrices.length);
  for (let i = 0; i < socketMatrices.length; i++) {
    socketsMesh.setMatrixAt(i, socketMatrices[i]);
  }
  socketsMesh.instanceMatrix.needsUpdate = true;
  socketsMesh.receiveShadow = true;
  socketsGroup.add(socketsMesh);

  tagInspectable(boardsGroup, tentInfo);
  group.add(boardsGroup, socketsGroup);

  // --- 5 Barras horizontales de oro por lado ---
  const barHeights = [0.75, 1.45, 2.25, 3.05, 3.85];
  const barRadius = 0.045;
  const sideBarGeo = new THREE.CylinderGeometry(barRadius, barRadius, lengthX + 0.1, 8);
  const westBarGeo = new THREE.CylinderGeometry(barRadius, barRadius, widthZ + 0.2, 8);

  barHeights.forEach((by, idx) => {
    const lenFactor = idx === 2 ? 1.0 : 0.48; // la barra central recorre todo el largo
    for (const side of [-1, 1]) {
      const bz = side * (halfWidthZ + 0.11);
      if (lenFactor === 1.0) {
        const bar = new THREE.Mesh(sideBarGeo, materials.gold);
        bar.rotation.z = Math.PI / 2;
        bar.position.set(centerX, by, bz);
        group.add(bar);
      } else {
        for (const seg of [-1, 1]) {
          const bar = new THREE.Mesh(sideBarGeo, materials.gold);
          bar.rotation.z = Math.PI / 2;
          bar.scale.y = lenFactor;
          bar.position.set(centerX + seg * lengthX * 0.25, by, bz);
          group.add(bar);
        }
      }
    }
    const wBar = new THREE.Mesh(westBarGeo, materials.gold);
    wBar.rotation.x = Math.PI / 2;
    wBar.position.set(westX - 0.11, by, 0);
    group.add(wBar);
  });

  // --- 5 Columnas de entrada al Lugar Santo (basas de bronce) ---
  const entryPillarGeo = new THREE.CylinderGeometry(0.085, 0.095, height, 12);
  const entryBaseGeo = new THREE.BoxGeometry(0.32, 0.2, 0.32);
  for (let i = 0; i < 5; i++) {
    const pz = -halfWidthZ + 0.22 + i * ((widthZ - 0.44) / 4);
    const p = new THREE.Mesh(entryPillarGeo, materials.gold);
    p.position.set(eastX + 0.05, height * 0.5, pz);
    p.castShadow = true;
    const b = new THREE.Mesh(entryBaseGeo, materials.bronze);
    b.position.set(eastX + 0.05, 0.1, pz);
    group.add(p, b);
  }

  // --- Cortina de entrada al Lugar Santo (interactiva) ---
  const holyScreen = makeSplitCurtain(widthZ - 0.2, height - 0.05, materials.holyScreen, {
    x: eastX + 0.02,
    z: 0,
    orientation: 'east',
    id: 'holy-screen',
    name: 'Entrada al Lugar Santo',
    inspectInfo: {
      title: 'Cortina de entrada al Lugar Santo',
      ref: 'Éxodo 26:36-37 · 36:37-38',
      measure: '10 × 10 codos · 4.5 × 4.5 m',
      desc: 'Colgadura de azul, púrpura, carmesí y lino fino sobre 5 columnas de acacia revestidas de oro con basas de bronce.',
    },
  });
  group.add(holyScreen.group);

  // --- 4 Columnas del Velo interior (basas de plata) ---
  for (let i = 0; i < 4; i++) {
    const pz = -halfWidthZ + 0.4 + i * ((widthZ - 0.8) / 3);
    const p = new THREE.Mesh(entryPillarGeo, materials.gold);
    p.position.set(veilX + 0.04, height * 0.5, pz);
    p.castShadow = true;
    const b = new THREE.Mesh(entryBaseGeo, materials.silver);
    b.position.set(veilX + 0.04, 0.1, pz);
    group.add(p, b);
  }

  // --- Velo del Lugar Santísimo (interactivo, con querubines bordados) ---
  const veilCurtain = makeSplitCurtain(widthZ - 0.2, height - 0.04, materials.veil, {
    x: veilX,
    z: 0,
    orientation: 'east',
    id: 'veil',
    name: 'Velo del Lugar Santísimo',
    inspectInfo: {
      title: 'El Velo del Lugar Santísimo',
      ref: 'Éxodo 26:31-35 · 36:35-36',
      measure: '10 × 10 codos · 4.5 × 4.5 m',
      desc: 'Velo de azul, púrpura, carmesí y lino fino con querubines bordados en oro, colgado de 4 columnas de oro sobre basas de plata.',
    },
  });
  group.add(veilCurtain.group);

  // --- Suelo interior sutilmente compactado ---
  const floorGeo = new THREE.PlaneGeometry(lengthX + 0.1, widthZ + 0.1);
  const floor = new THREE.Mesh(floorGeo, materials.sand);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(centerX, 0.01, 0);
  floor.receiveShadow = true;
  group.add(floor);

  // --- 4 Cubiertas superpuestas del techo (agrupadas para toggles en ESC) ---
  const layers = {};

  function buildCoverLayer(key, material, offsetY, dropDown, overhangX = 0.08, sidePad = 0.14) {
    const layer = new THREE.Group();
    layer.name = `Cover_${key}`;
    const topW = widthZ + sidePad * 2;
    const topL = lengthX + overhangX * 2;

    const topGeo = new THREE.PlaneGeometry(topL, topW);
    const top = new THREE.Mesh(topGeo, material);
    top.rotation.x = Math.PI / 2; // normal hacia abajo / doble cara visible
    top.position.set(centerX, height + offsetY, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    layer.add(top);

    if (dropDown > 0) {
      const sideGeo = new THREE.PlaneGeometry(topL, dropDown);
      for (const side of [-1, 1]) {
        const s = new THREE.Mesh(sideGeo, material);
        s.position.set(centerX, height + offsetY - dropDown * 0.5, side * (halfWidthZ + sidePad));
        s.castShadow = true;
        s.receiveShadow = true;
        layer.add(s);
      }

      const backGeo = new THREE.PlaneGeometry(topW, dropDown);
      const back = new THREE.Mesh(backGeo, material);
      back.rotation.y = Math.PI / 2;
      back.position.set(westX - overhangX, height + offsetY - dropDown * 0.5, 0);
      back.castShadow = true;
      back.receiveShadow = true;
      layer.add(back);
    }

    layers[key] = layer;
    group.add(layer);
  }

  // 1. Lino fino con querubines (interior visible como techo)
  buildCoverLayer('lino', materials.ceilingCherubim, 0.02, 0.65, 0.02, 0.09);
  // 2. Pelo de cabra oscuro
  buildCoverLayer('peloCabra', materials.goatHair, 0.08, 1.85, 0.12, 0.18);
  // 3. Piel de carnero teñida de rojo
  buildCoverLayer('pielCarnero', materials.ramSkin, 0.14, 2.55, 0.18, 0.25);
  // 4. Cuero oscuro exterior (tajash)
  buildCoverLayer('cuero', materials.outerLeather, 0.2, 3.25, 0.24, 0.32);

  // Pequeña visera frontal superior para bloquear la luz solar directa
  const headerLip = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.26, widthZ + 0.5),
    materials.outerLeather
  );
  headerLip.position.set(eastX + 0.08, height + 0.12, 0);
  group.add(headerLip);

  // --- Colisiones de las paredes del Tabernáculo ---
  const t = 0.22;
  collisions.addCenterSize('tent-north', centerX, -halfWidthZ, lengthX + t, t);
  collisions.addCenterSize('tent-south', centerX, halfWidthZ, lengthX + t, t);
  collisions.addCenterSize('tent-west', westX, 0, t, widthZ + t);

  // En ambos velos interiores (4.5 m), solo se permite entrar por la abertura central (-0.9 a +0.9 m)
  collisions.addCenterSize('holy-screen-n', eastX + 0.02, -1.575, t, 1.35);
  collisions.addCenterSize('holy-screen-s', eastX + 0.02, 1.575, t, 1.35);
  collisions.addCenterSize('veil-n', veilX, -1.575, t, 1.35);
  collisions.addCenterSize('veil-s', veilX, 1.575, t, 1.35);

  return { group, layers, holyScreen, veilCurtain };
}
