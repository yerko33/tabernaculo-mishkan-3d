import * as THREE from 'three';
import './style.css';

import { createMaterials } from './scene/materials.js';
import { CollisionSystem } from './controls/collisions.js';
import { buildCourtyard } from './scene/courtyard.js';
import { buildTent } from './scene/tent.js';
import { buildFurniture } from './scene/furniture.js';
import { buildEnvironment } from './scene/environment.js';
import { buildPriestsAndHighPriest } from './scene/people.js';
import { buildCampAndTribes } from './scene/camp.js';
import { createLighting } from './scene/lighting.js';
import { FirstPersonController } from './controls/firstPerson.js';

// --- Referencias de UI ---
const canvas = document.getElementById('scene-canvas');
const startOverlay = document.getElementById('start-overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const hudZone = document.getElementById('hud-zone');
const zoneLabel = document.getElementById('zone-label');
const viewLabel = document.getElementById('view-label');
const crosshair = document.getElementById('crosshair');
const contextHint = document.getElementById('context-hint');

const infoCard = document.getElementById('info-card');
const infoRef = document.getElementById('info-ref');
const infoTitle = document.getElementById('info-title');
const infoMeasure = document.getElementById('info-measure');
const infoDesc = document.getElementById('info-desc');
const infoClose = document.getElementById('info-close');

const btnStart = document.getElementById('btn-start');
const btnResume = document.getElementById('btn-resume');
const btnAerial = document.getElementById('btn-aerial');
const toggleHeadbob = document.getElementById('toggle-headbob');

const mobileControls = document.getElementById('mobile-controls');
const joystickZone = document.getElementById('joystick-zone');
const joystickKnob = document.getElementById('joystick-knob');
const btnMobileMenu = document.getElementById('btn-mobile-menu');
const btnMobileAerial = document.getElementById('btn-mobile-aerial');
const btnMobileInteract = document.getElementById('btn-mobile-interact');

// --- Renderer WebGL ---
const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isTouchDevice,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isTouchDevice ? 1.25 : 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = isTouchDevice ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;

// --- Escena y cámara ---
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 260);

// --- Construcción modular ---
const materials = createMaterials();
const collisions = new CollisionSystem();

const environment = buildEnvironment(materials);
const courtyard = buildCourtyard(materials, collisions);
const tent = buildTent(materials, collisions);
const furniture = buildFurniture(materials, collisions);
const priests = buildPriestsAndHighPriest(materials);
const camp = buildCampAndTribes(collisions);

scene.add(
  environment.group,
  courtyard.group,
  tent.group,
  furniture.group,
  priests.group,
  camp.group
);

const lighting = createLighting(scene, renderer, environment.skyUniforms);

// --- UI Helpers ---
function showInfoCard(info) {
  if (!info) {
    infoCard.classList.add('hidden');
    return;
  }
  infoRef.textContent = info.ref || '';
  infoTitle.textContent = info.title || '';
  infoMeasure.textContent = info.measure || '';
  infoDesc.textContent = info.desc || '';
  infoCard.classList.remove('hidden');
}

infoClose.addEventListener('click', () => showInfoCard(null));

let hasStarted = false;

// --- Controlador en primera persona ---
const controller = new FirstPersonController({
  camera,
  domElement: renderer.domElement,
  collisions,
  curtains: [courtyard.gateCurtain, tent.holyScreen, tent.veilCurtain],
  inspectRoots: [furniture.group, tent.group, courtyard.group, priests.group, camp.group],
  onZoneChange: (zone) => {
    zoneLabel.textContent = zone;
  },
  onHintChange: (html, isInspectable) => {
    if (html) {
      contextHint.innerHTML = html;
      contextHint.classList.remove('hidden');
    } else {
      contextHint.classList.add('hidden');
    }
    crosshair.classList.toggle('active', Boolean(isInspectable));
  },
  onInspect: (info) => showInfoCard(info),
  onLockChange: (isLocked) => {
    if (!hasStarted) return;
    if (isLocked) {
      pauseOverlay.classList.add('hidden');
      crosshair.classList.remove('hidden');
      if (controller.isTouch) {
        mobileControls.classList.remove('hidden');
      }
    } else if (!controller.isAerial) {
      pauseOverlay.classList.remove('hidden');
      crosshair.classList.add('hidden');
      contextHint.classList.add('hidden');
      mobileControls.classList.add('hidden');
    }
  },
  onViewModeChange: (isAerial) => {
    viewLabel.textContent = isAerial ? 'Vista aérea (V para volver)' : 'Primera persona';
    btnAerial.classList.toggle('active', isAerial);
    if (isAerial) {
      pauseOverlay.classList.add('hidden');
      crosshair.classList.add('hidden');
      contextHint.classList.add('hidden');
      if (controller.isTouch) {
        mobileControls.classList.remove('hidden');
        joystickZone.classList.add('hidden');
        btnMobileInteract.classList.add('hidden');
        btnMobileAerial.textContent = 'Volver';
      }
    } else if (hasStarted) {
      zoneLabel.textContent = controller.currentZone;
      if (controller.isTouch) {
        joystickZone.classList.remove('hidden');
        btnMobileInteract.classList.remove('hidden');
        btnMobileAerial.textContent = 'Aérea';
        controller.lock();
      } else {
        pauseOverlay.classList.remove('hidden');
      }
    }
  },
});

// --- Eventos de botones y menú ---
btnStart.addEventListener('click', () => {
  hasStarted = true;
  startOverlay.classList.add('hidden');
  hudZone.classList.remove('hidden');
  crosshair.classList.remove('hidden');
  controller.start();
});

btnResume.addEventListener('click', () => {
  pauseOverlay.classList.add('hidden');
  controller.lock();
});

btnAerial.addEventListener('click', () => {
  controller.toggleAerialView();
});

toggleHeadbob.addEventListener('change', (e) => {
  controller.setHeadBob(e.target.checked);
});

// Teletransporte 1-4 desde menú de pausa
document.querySelectorAll('[data-teleport]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.teleport);
    controller.teleport(idx, true);
    pauseOverlay.classList.add('hidden');
    controller.lock();
  });
});

// Selector hora del día
document.querySelectorAll('[data-time]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.time;
    lighting.applyTimeOfDay(key);
    document.querySelectorAll('[data-time]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

// Toggles de las 4 cubiertas del techo
document.querySelectorAll('[data-layer]').forEach((input) => {
  input.addEventListener('change', () => {
    const layer = tent.layers[input.dataset.layer];
    if (layer) {
      layer.visible = input.checked;
    }
  });
});

// --- Controles táctiles para móvil ---
btnMobileMenu.addEventListener('click', () => {
  if (controller.isAerial) {
    controller.toggleAerialView();
  }
  controller.unlock();
});

btnMobileAerial.addEventListener('click', () => {
  controller.toggleAerialView();
});

btnMobileInteract.addEventListener('click', () => {
  controller.interact(false);
});

let joyTouchId = null;
let joyCenter = { x: 0, y: 0 };
const joyMaxRadius = 36;

function resetJoystick() {
  joyTouchId = null;
  joystickKnob.style.transform = 'translate(0px, 0px)';
  controller.setTouchMove(0, 0);
}

joystickZone.addEventListener(
  'touchstart',
  (e) => {
    e.stopPropagation();
    const touch = e.changedTouches[0];
    if (!touch) return;
    joyTouchId = touch.identifier;
    const rect = joystickZone.getBoundingClientRect();
    joyCenter = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
  },
  { passive: true }
);

joystickZone.addEventListener(
  'touchmove',
  (e) => {
    if (joyTouchId === null) return;
    e.stopPropagation();
    for (const touch of e.changedTouches) {
      if (touch.identifier === joyTouchId) {
        let dx = touch.clientX - joyCenter.x;
        let dy = touch.clientY - joyCenter.y;
        const dist = Math.hypot(dx, dy);
        if (dist > joyMaxRadius) {
          dx = (dx / dist) * joyMaxRadius;
          dy = (dy / dist) * joyMaxRadius;
        }
        joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        // Arriba en pantalla es avanzar (+y), derecha es (+x)
        controller.setTouchMove(dx / joyMaxRadius, -dy / joyMaxRadius);
        break;
      }
    }
  },
  { passive: true }
);

joystickZone.addEventListener('touchend', (e) => {
  for (const touch of e.changedTouches) {
    if (touch.identifier === joyTouchId) {
      resetJoystick();
      break;
    }
  }
});

joystickZone.addEventListener('touchcancel', resetJoystick);

// Redimensionamiento responsivo
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Bucle de animación ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  controller.update(dt, elapsed);
  environment.update(dt, elapsed);
  furniture.update(dt, elapsed);
  priests.update(elapsed);
  camp.update(dt, elapsed, camera.position.x, camera.position.z);
  lighting.update(dt, elapsed, camera.position.x, camera.position.z, controller.isAerial);

  // Animación sutil de las 7 llamas de la Menorá
  for (const f of furniture.flames) {
    const s = 0.88 + Math.sin(elapsed * 9.5 + f.phase) * 0.14 + Math.cos(elapsed * 15.2 + f.phase) * 0.08;
    f.mesh.scale.set(1, s, 1);
  }

  renderer.render(scene, camera);
}

animate();
