import * as THREE from 'three';
import { FURNITURE, getZoneName } from './dimensions.js';

const TIME_PRESETS = {
  day: {
    sunPos: new THREE.Vector3(38, 34, 24),
    sunColor: 0xfff0d4,
    sunIntensity: 2.55,
    hemiSky: 0x9ec0e6,
    hemiGround: 0xc29b68,
    hemiIntensity: 0.9,
    fogColor: 0xe6cda6,
    fogDensity: 0.0085,
    skyTop: 0x4b7bb5,
    skyBottom: 0xe7c89c,
    exposure: 1.05,
  },
  sunset: {
    sunPos: new THREE.Vector3(46, 12, 22),
    sunColor: 0xffa661,
    sunIntensity: 2.15,
    hemiSky: 0xb97c8a,
    hemiGround: 0x704a32,
    hemiIntensity: 0.62,
    fogColor: 0xcf9370,
    fogDensity: 0.011,
    skyTop: 0x3b355c,
    skyBottom: 0xe08d58,
    exposure: 1.02,
  },
  night: {
    sunPos: new THREE.Vector3(-24, 30, 18),
    sunColor: 0x9bb5e8,
    sunIntensity: 0.45,
    hemiSky: 0x1c2842,
    hemiGround: 0x261d17,
    hemiIntensity: 0.28,
    fogColor: 0x141724,
    fogDensity: 0.013,
    skyTop: 0x090d1a,
    skyBottom: 0x1f273d,
    exposure: 0.98,
  },
};

export function createLighting(scene, renderer, skyUniforms) {
  let currentPreset = 'day';

  // Luz solar / lunar principal
  const sunLight = new THREE.DirectionalLight(0xfff0d4, 2.55);
  sunLight.position.set(38, 34, 24);
  sunLight.castShadow = true;
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  sunLight.shadow.mapSize.width = isTouch ? 1024 : 2048;
  sunLight.shadow.mapSize.height = isTouch ? 1024 : 2048;
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 110;
  const d = 32;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Luz hemisférica cálida de desierto
  const hemiLight = new THREE.HemisphereLight(0x9ec0e6, 0xc29b68, 0.9);
  scene.add(hemiLight);

  // Niebla atmosférica suave
  scene.fog = new THREE.FogExp2(0xe6cda6, 0.0085);

  // Luz de las brasas del Altar del Holocausto
  const altarGlow = new THREE.PointLight(0xff7724, 6.5, 11, 1.8);
  altarGlow.position.set(FURNITURE.altar.x, FURNITURE.altar.height + 0.55, FURNITURE.altar.z);
  scene.add(altarGlow);

  // --- Iluminación interior del Lugar Santo: 7 llamas de la Menorá ---
  const menorahLight = new THREE.PointLight(0xffbe66, 12.0, 14, 1.4);
  menorahLight.position.set(FURNITURE.menorah.x, FURNITURE.menorah.height + 0.35, FURNITURE.menorah.z - 0.15);
  menorahLight.castShadow = true;
  menorahLight.shadow.bias = -0.001;
  scene.add(menorahLight);

  // Rebote cálido sutil hacia el techo con querubines y la Mesa de los Panes
  const holyBounce = new THREE.PointLight(0xf0b55e, 5.2, 12, 1.5);
  holyBounce.position.set(-6.75, 3.6, 0);
  scene.add(holyBounce);

  // --- Iluminación del Lugar Santísimo: suave luz dorada vertical sobre el Arca ---
  const arkSpot = new THREE.SpotLight(0xffdfa0, 16.0, 8.5, Math.PI / 4.2, 0.72, 1.3);
  arkSpot.position.set(FURNITURE.ark.x, 4.35, FURNITURE.ark.z);
  arkSpot.target.position.set(FURNITURE.ark.x, 0.7, FURNITURE.ark.z);
  scene.add(arkSpot, arkSpot.target);

  // Haz de luz translúcido muy sutil (Shekinah)
  const beamGeo = new THREE.CylinderGeometry(0.32, 0.95, 3.9, 24, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe4a8,
    transparent: true,
    opacity: 0.09,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const shekinahBeam = new THREE.Mesh(beamGeo, beamMat);
  shekinahBeam.position.set(FURNITURE.ark.x, 2.35, FURNITURE.ark.z);
  scene.add(shekinahBeam);

  function applyTimeOfDay(presetKey) {
    const p = TIME_PRESETS[presetKey] || TIME_PRESETS.day;
    currentPreset = presetKey;
    sunLight.position.copy(p.sunPos);
    sunLight.color.setHex(p.sunColor);
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    scene.fog.color.setHex(p.fogColor);
    scene.fog.density = p.fogDensity;
    skyUniforms.topColor.value.setHex(p.skyTop);
    skyUniforms.bottomColor.value.setHex(p.skyBottom);
    renderer.toneMappingExposure = p.exposure;
  }

  applyTimeOfDay('day');

  // Valores suavizados para transición exterior → interior
  let outdoorFactor = 1.0;

  return {
    applyTimeOfDay,
    getCurrentPreset: () => currentPreset,
    update(dt, elapsed, camX, camZ, isAerial) {
      const p = TIME_PRESETS[currentPreset];
      const zone = isAerial ? 'Desierto' : getZoneName(camX, camZ);

      let targetOutdoor = 1.0;
      if (zone === 'Lugar Santo') targetOutdoor = 0.08;
      if (zone === 'Lugar Santísimo') targetOutdoor = 0.02;

      outdoorFactor += (targetOutdoor - outdoorFactor) * Math.min(1, dt * 3.8);

      sunLight.intensity = p.sunIntensity * outdoorFactor;
      hemiLight.intensity = p.hemiIntensity * (0.2 + 0.8 * outdoorFactor);

      // Parpadeo cálido natural en la Menorá y brasas del altar
      const flicker =
        1 +
        Math.sin(elapsed * 7.3) * 0.06 +
        Math.sin(elapsed * 13.7) * 0.04 +
        Math.cos(elapsed * 4.1) * 0.03;

      menorahLight.intensity = (zone === 'Lugar Santo' ? 14.5 : 10.5) * flicker;
      holyBounce.intensity = zone === 'Lugar Santo' ? 5.6 * flicker : 3.2;

      altarGlow.intensity = (currentPreset === 'night' ? 9.5 : 6.0) * (0.94 + Math.sin(elapsed * 6.2) * 0.06);

      // Pulso solemne muy leve en el haz del Lugar Santísimo
      const arkPulse = 0.94 + Math.sin(elapsed * 1.4) * 0.06;
      arkSpot.intensity = (zone === 'Lugar Santísimo' ? 18.0 : 12.0) * arkPulse;
      shekinahBeam.material.opacity = (zone === 'Lugar Santísimo' ? 0.11 : 0.06) * arkPulse;
    },
  };
}
