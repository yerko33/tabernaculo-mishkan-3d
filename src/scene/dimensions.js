// Medidas exactas del Tabernáculo (Mishkán) en metros
// Escala: 1 unidad = 1 metro | 1 codo bíblico = 0.45 m
// Orientación: +X = Este (entrada), -X = Oeste, -Z = Norte, +Z = Sur, +Y = Arriba

export const CUBIT = 0.45;

export const PLAYER = {
  eyeHeight: 1.68,
  radius: 0.34,
  walkSpeed: 4.2,
  fastSpeed: 7.4,
  headBobFreq: 9.5,
  headBobAmp: 0.045,
};

export const COURTYARD = {
  lengthX: 100 * CUBIT, // 45.0 m (Este-Oeste)
  widthZ: 50 * CUBIT, // 22.5 m (Norte-Sur)
  halfX: 50 * CUBIT, // 22.5 m
  halfZ: 25 * CUBIT, // 11.25 m
  wallHeight: 5 * CUBIT, // 2.25 m
  gateWidth: 20 * CUBIT, // 9.0 m
  gateHalfWidth: 10 * CUBIT, // 4.5 m
  gateX: 50 * CUBIT, // +22.5 m (lado oriental)
  pillarRadius: 0.075,
  pillarCountSide: 20,
  pillarCountEnd: 10,
  // Total columnas alrededor del atrio: 20 norte + 20 sur + 10 oeste + 10 este = 60
};

export const TENT = {
  lengthX: 30 * CUBIT, // 13.5 m
  widthZ: 10 * CUBIT, // 4.5 m
  height: 10 * CUBIT, // 4.5 m
  halfWidthZ: 5 * CUBIT, // 2.25 m
  boardThickness: 0.14,
  boardWidth: 1.5 * CUBIT, // 0.675 m
  socketHeight: 0.24,
  // Ubicada en la mitad occidental del atrio
  eastX: -2.25, // Entrada al Lugar Santo (cortina con 5 columnas)
  veilX: -11.25, // Velo al Lugar Santísimo (4 columnas)
  westX: -15.75, // Pared posterior occidental
  holyPlaceLength: 20 * CUBIT, // 9.0 m (-11.25 a -2.25)
  holyOfHoliesLength: 10 * CUBIT, // 4.5 m (-15.75 a -11.25)
  doorHalfWidth: 2.0, // Paso central despejado al abrirse la cortina
};

export const FURNITURE = {
  altar: {
    x: 12.2,
    z: 0,
    width: 5 * CUBIT, // 2.25 m
    depth: 5 * CUBIT, // 2.25 m
    height: 3 * CUBIT, // 1.35 m
    rampLength: 3.0,
  },
  laver: {
    x: 4.5,
    z: 0,
    radius: 0.85,
    height: 1.15,
  },
  table: {
    // Lado norte del Lugar Santo (-Z)
    x: -6.75,
    z: -1.42,
    lengthX: 2 * CUBIT, // 0.90 m
    widthZ: 1 * CUBIT, // 0.45 m
    height: 1.5 * CUBIT, // 0.675 m
  },
  menorah: {
    // Lado sur del Lugar Santo (+Z)
    x: -6.75,
    z: 1.42,
    height: 1.52,
    spanX: 0.92,
  },
  incenseAltar: {
    // Frente al velo, centro del Lugar Santo
    x: -10.1,
    z: 0,
    width: 1 * CUBIT, // 0.45 m
    depth: 1 * CUBIT, // 0.45 m
    height: 2 * CUBIT, // 0.90 m
  },
  ark: {
    // Centro del Lugar Santísimo
    x: -13.5,
    z: 0,
    lengthZ: 2.5 * CUBIT, // 1.125 m (orientado norte-sur frente al visitante)
    depthX: 1.5 * CUBIT, // 0.675 m
    height: 1.5 * CUBIT, // 0.675 m
  },
};

export const WORLD_BOUNDS = {
  minX: -80,
  maxX: 80,
  minZ: -72,
  maxZ: 72,
};

// Puntos de teletransporte (teclas 1–4)
export const TELEPORTS = {
  1: {
    name: 'Entrada del Atrio',
    x: 31.5,
    z: 0,
    yaw: Math.PI / 2, // mirando al Oeste (-X)
    pitch: -0.02,
  },
  2: {
    name: 'Centro del Atrio',
    x: 17.5,
    z: 2.4,
    yaw: Math.PI / 2 + 0.16,
    pitch: -0.03,
  },
  3: {
    name: 'Lugar Santo',
    x: -4.2,
    z: 0,
    yaw: Math.PI / 2,
    pitch: -0.04,
  },
  4: {
    name: 'Lugar Santísimo',
    x: -11.95,
    z: 0,
    yaw: Math.PI / 2,
    pitch: -0.08,
  },
};

export function getZoneName(x, z) {
  const inCourtyard =
    x >= -COURTYARD.halfX &&
    x <= COURTYARD.halfX &&
    z >= -COURTYARD.halfZ &&
    z <= COURTYARD.halfZ;

  const inTentZ = Math.abs(z) <= TENT.halfWidthZ;

  if (inTentZ && x >= TENT.westX && x < TENT.veilX) {
    return 'Lugar Santísimo';
  }
  if (inTentZ && x >= TENT.veilX && x <= TENT.eastX) {
    return 'Lugar Santo';
  }
  if (inCourtyard) {
    return 'Atrio';
  }
  return 'Desierto';
}

// Calcula la altura del suelo transitable (incluyendo la rampa del Altar del Holocausto)
export function getGroundHeight(x, z) {
  const a = FURNITURE.altar;
  const halfW = a.width * 0.5;
  const rampTopX = a.x + halfW;
  const rampStartX = rampTopX + a.rampLength;
  const rampHalfZ = 0.72; // ancho visual de 1.3 m + pequeño margen de paso

  if (Math.abs(z - a.z) <= rampHalfZ && x >= rampTopX - 0.35 && x <= rampStartX) {
    const t = Math.max(0, Math.min(1, (rampStartX - x) / a.rampLength));
    return t * (a.height - 0.05);
  }

  return 0;
}
