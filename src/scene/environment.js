import * as THREE from 'three';
import { COURTYARD, FURNITURE } from './dimensions.js';

function createSoftParticleTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.5, 'rgba(255,245,225,0.35)');
  g.addColorStop(1, 'rgba(255,245,225,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

function createSmokeSystem(originX, originY, originZ, count, spread, maxH, speed, opacity, color) {
  const positions = new Float32Array(count * 3);
  const life = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    life[i] = Math.random();
    positions[i * 3] = originX + (Math.random() - 0.5) * spread;
    positions[i * 3 + 1] = originY + life[i] * maxH;
    positions[i * 3 + 2] = originZ + (Math.random() - 0.5) * spread;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    map: createSoftParticleTexture(),
    color,
    size: spread * 1.4,
    transparent: true,
    opacity,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);

  return {
    points,
    update(dt, t) {
      const arr = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        life[i] += dt * speed;
        if (life[i] >= 1) {
          life[i] = 0;
          arr[i * 3] = originX + (Math.random() - 0.5) * spread * 0.6;
          arr[i * 3 + 2] = originZ + (Math.random() - 0.5) * spread * 0.6;
        } else {
          arr[i * 3] += Math.sin(t * 0.8 + i) * dt * 0.08;
          arr[i * 3 + 2] += Math.cos(t * 0.6 + i) * dt * 0.06;
        }
        arr[i * 3 + 1] = originY + life[i] * maxH;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

export function buildEnvironment(materials) {
  const group = new THREE.Group();
  group.name = 'Environment';

  // --- Terreno desértico del Sinaí con dunas suaves (plano dentro del atrio) ---
  const terrainGeo = new THREE.PlaneGeometry(240, 240, 88, 88);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    const dx = Math.max(0, Math.abs(x) - (COURTYARD.halfX + 24));
    const dz = Math.max(0, Math.abs(z) - (COURTYARD.halfZ + 24));
    const distOut = Math.sqrt(dx * dx + dz * dz);

    if (distOut > 0) {
      const blend = Math.min(1, distOut / 28);
      const dune =
        (Math.sin(x * 0.055 + z * 0.03) * 1.9 +
          Math.cos(z * 0.065 - x * 0.02) * 1.4 +
          Math.sin((x + z) * 0.11) * 0.55) *
        blend;
      // Montañas suaves en el horizonte lejano
      const rim = Math.max(0, (Math.hypot(x, z) - 68) / 52);
      const mountain = rim * rim * (7 + Math.sin(Math.atan2(z, x) * 7) * 2.5);
      pos.setY(i, Math.max(-0.2, dune + mountain));
    }
  }
  terrainGeo.computeVertexNormals();

  const terrain = new THREE.Mesh(terrainGeo, materials.sand);
  terrain.receiveShadow = true;
  group.add(terrain);

  // --- Cielo cálido en domo (Shader simple y ligero) ---
  const skyUniforms = {
    topColor: { value: new THREE.Color(0x4b7bb5) },
    bottomColor: { value: new THREE.Color(0xe7c89c) },
    offset: { value: 18.0 },
    exponent: { value: 0.65 },
  };
  const skyGeo = new THREE.SphereGeometry(165, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;
        gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  group.add(sky);

  // --- Polvo flotante del desierto ---
  const dustCount = 320;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 85;
    dustPos[i * 3 + 1] = 0.4 + Math.random() * 6.5;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 55;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    map: createSoftParticleTexture(),
    color: 0xf2dfbe,
    size: 0.22,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  group.add(dust);

  // --- Humo suave ascendente en Altar del Holocausto e Altar del Incienso ---
  const altarSmoke = createSmokeSystem(
    FURNITURE.altar.x,
    FURNITURE.altar.height + 0.35,
    FURNITURE.altar.z,
    34,
    0.85,
    6.2,
    0.16,
    0.34,
    0xc9bfb4
  );
  const incenseSmoke = createSmokeSystem(
    FURNITURE.incenseAltar.x,
    FURNITURE.incenseAltar.height + 0.14,
    FURNITURE.incenseAltar.z,
    24,
    0.26,
    2.4,
    0.2,
    0.42,
    0xf5ecdc
  );
  group.add(altarSmoke.points, incenseSmoke.points);

  return {
    group,
    skyUniforms,
    update(dt, elapsed) {
      altarSmoke.update(dt, elapsed);
      incenseSmoke.update(dt, elapsed);

      // Deriva sutil del polvo
      const arr = dustGeo.attributes.position.array;
      for (let i = 0; i < dustCount; i++) {
        arr[i * 3] -= dt * 0.14;
        if (arr[i * 3] < -42) arr[i * 3] = 42;
        arr[i * 3 + 1] += Math.sin(elapsed * 0.5 + i) * dt * 0.03;
      }
      dustGeo.attributes.position.needsUpdate = true;
    },
  };
}
