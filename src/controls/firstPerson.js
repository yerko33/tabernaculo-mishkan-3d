import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PLAYER, TELEPORTS, getZoneName, getGroundHeight } from '../scene/dimensions.js';

export class FirstPersonController {
  constructor({
    camera,
    domElement,
    collisions,
    curtains,
    inspectRoots,
    onZoneChange,
    onHintChange,
    onInspect,
    onLockChange,
    onViewModeChange,
  }) {
    this.camera = camera;
    this.domElement = domElement;
    this.collisions = collisions;
    this.curtains = curtains;
    this.inspectRoots = inspectRoots;
    this.onZoneChange = onZoneChange;
    this.onHintChange = onHintChange;
    this.onInspect = onInspect;
    this.onLockChange = onLockChange;
    this.onViewModeChange = onViewModeChange;

    this.pointerControls = new PointerLockControls(camera, domElement);
    this.orbitControls = new OrbitControls(camera, domElement);
    this.orbitControls.enableDamping = true;
    this.orbitControls.dampingFactor = 0.06;
    this.orbitControls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.orbitControls.minDistance = 8;
    this.orbitControls.maxDistance = 75;
    this.orbitControls.target.set(0, 1.5, 0);
    this.orbitControls.enabled = false;

    this.keys = new Set();
    this.headBobEnabled = true;
    this.bobTimer = 0;
    this.isAerial = false;
    this.isStarted = false;
    this.isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.touchActive = false;
    this.touchMove = { x: 0, y: 0 };
    this.lookTouchId = null;
    this.lastLookPos = { x: 0, y: 0 };
    this.currentZone = 'Desierto';
    this.lastHint = '';

    // Estado guardado para volver exactamente desde la vista aérea
    this.savedFP = {
      position: new THREE.Vector3(),
      quaternion: new THREE.Quaternion(),
    };

    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 14;
    this.centerNDC = new THREE.Vector2(0, 0);
    this.hoveredInspect = null;
    this.nearbyCurtain = null;

    this.teleport(1, false);
    this._bindEvents();
  }

  _bindEvents() {
    this.pointerControls.addEventListener('lock', () => {
      this.onLockChange?.(true);
    });
    this.pointerControls.addEventListener('unlock', () => {
      this.onLockChange?.(false);
    });

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);

      if (!this.isStarted) return;

      if (e.code === 'KeyE') {
        this.interact();
      } else if (e.code === 'Digit1') {
        this.teleport(1, this.isAerial);
      } else if (e.code === 'Digit2') {
        this.teleport(2, this.isAerial);
      } else if (e.code === 'Digit3') {
        this.teleport(3, this.isAerial);
      } else if (e.code === 'Digit4') {
        this.teleport(4, this.isAerial);
      } else if (e.code === 'KeyV') {
        this.toggleAerialView();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    // Clic izquierdo cuando está en primera persona bloqueada inspecciona/abre cortina
    this.domElement.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || this.isAerial) return;
      if (this.pointerControls.isLocked) {
        this.interact(true);
      }
    });

    // Arrastre táctil en el canvas para mirar alrededor en móvil
    this.domElement.addEventListener(
      'touchstart',
      (e) => {
        if (!this.isStarted || this.isAerial || !this.touchActive) return;
        for (const touch of e.changedTouches) {
          if (this.lookTouchId === null) {
            this.lookTouchId = touch.identifier;
            this.lastLookPos.x = touch.clientX;
            this.lastLookPos.y = touch.clientY;
            break;
          }
        }
      },
      { passive: true }
    );

    this.domElement.addEventListener(
      'touchmove',
      (e) => {
        if (!this.isStarted || this.isAerial || this.lookTouchId === null) return;
        for (const touch of e.changedTouches) {
          if (touch.identifier === this.lookTouchId) {
            const dx = touch.clientX - this.lastLookPos.x;
            const dy = touch.clientY - this.lastLookPos.y;
            this.lastLookPos.x = touch.clientX;
            this.lastLookPos.y = touch.clientY;

            const euler = new THREE.Euler(0, 0, 0, 'YXZ');
            euler.setFromQuaternion(this.camera.quaternion);
            euler.y -= dx * 0.0045;
            euler.x = Math.max(-Math.PI * 0.45, Math.min(Math.PI * 0.45, euler.x - dy * 0.0045));
            this.camera.quaternion.setFromEuler(euler);
            break;
          }
        }
      },
      { passive: true }
    );

    const endLook = (e) => {
      for (const touch of e.changedTouches) {
        if (touch.identifier === this.lookTouchId) {
          this.lookTouchId = null;
          break;
        }
      }
    };
    this.domElement.addEventListener('touchend', endLook, { passive: true });
    this.domElement.addEventListener('touchcancel', endLook, { passive: true });
  }

  setTouchMove(x, y) {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  start() {
    this.isStarted = true;
    if (this.isTouch) {
      this.touchActive = true;
      this.onLockChange?.(true);
      return;
    }
    if (!this.isAerial) {
      this.lock();
    }
  }

  lock() {
    if (this.isAerial) {
      this.toggleAerialView();
    }
    if (this.isTouch) {
      this.touchActive = true;
      this.onLockChange?.(true);
      return;
    }
    this.pointerControls.lock();
  }

  unlock() {
    if (this.isTouch) {
      this.touchActive = false;
      this.touchMove.x = 0;
      this.touchMove.y = 0;
      this.onLockChange?.(false);
      return;
    }
    if (this.pointerControls.isLocked) {
      this.pointerControls.unlock();
    }
  }

  setHeadBob(enabled) {
    this.headBobEnabled = enabled;
  }

  teleport(index, exitAerialFirst = true) {
    const t = TELEPORTS[index];
    if (!t) return;

    if (exitAerialFirst && this.isAerial) {
      this.isAerial = false;
      this.orbitControls.enabled = false;
      this.onViewModeChange?.(false);
    }

    this.camera.position.set(t.x, PLAYER.eyeHeight, t.z);
    const euler = new THREE.Euler(t.pitch, t.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);

    // Abrir la cortina del Lugar Santo o Velo si se teletransporta dentro
    if (index === 3) {
      const hs = this.curtains.find((c) => c.id === 'holy-screen');
      if (hs) hs.targetOpen = 1;
    }
    if (index === 4) {
      const v = this.curtains.find((c) => c.id === 'veil');
      if (v) v.targetOpen = 1;
    }

    this._checkZone();
  }

  toggleAerialView() {
    if (!this.isAerial) {
      this.savedFP.position.copy(this.camera.position);
      this.savedFP.quaternion.copy(this.camera.quaternion);
      this.isAerial = true;
      this.unlock();
      this.orbitControls.enabled = true;
      this.camera.position.set(30, 26, 32);
      this.orbitControls.target.set(0, 1.5, 0);
      this.orbitControls.update();
    } else {
      this.isAerial = false;
      this.orbitControls.enabled = false;
      this.camera.position.copy(this.savedFP.position);
      this.camera.quaternion.copy(this.savedFP.quaternion);
    }
    this.onViewModeChange?.(this.isAerial);
    this._checkZone();
  }

  interact(preferInspect = false) {
    if (this.isAerial) return;

    // Si hay una cortina muy cerca y se pulsó E (o se apunta a la cortina)
    if (this.nearbyCurtain && !preferInspect) {
      const c = this.nearbyCurtain;
      c.manualLock = true;
      c.targetOpen = c.targetOpen > 0.5 ? 0 : 1;
      return;
    }

    if (this.hoveredInspect) {
      this.onInspect?.(this.hoveredInspect);
      return;
    }

    if (this.nearbyCurtain) {
      const c = this.nearbyCurtain;
      c.manualLock = true;
      c.targetOpen = c.targetOpen > 0.5 ? 0 : 1;
    } else {
      this.onInspect?.(null);
    }
  }

  _checkZone() {
    const zone = this.isAerial ? 'Vista aérea' : getZoneName(this.camera.position.x, this.camera.position.z);
    if (zone !== this.currentZone) {
      this.currentZone = zone;
      this.onZoneChange?.(zone);
    }
  }

  _updateCurtains(dt) {
    const px = this.camera.position.x;
    const pz = this.camera.position.z;
    this.nearbyCurtain = null;

    for (const c of this.curtains) {
      const dx = Math.abs(px - c.x);
      const dz = Math.abs(pz - c.z);
      const dist = Math.hypot(dx, dz);

      if (!this.isAerial && dx < 1.85 && dz < (c.id === 'gate' ? 1.9 : 1.15)) {
        this.nearbyCurtain = c;
        if (!c.manualLock) {
          c.targetOpen = 1;
        }
      } else if (dist > 3.6) {
        c.manualLock = false;
        c.targetOpen = 0;
      }

      c.update(dt);
    }
  }

  _updateRaycast() {
    const isActiveFP = this.pointerControls.isLocked || this.touchActive;
    if (this.isAerial || !isActiveFP) {
      this.hoveredInspect = null;
      this._setHint('');
      return;
    }

    this.raycaster.setFromCamera(this.centerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.inspectRoots, true);

    let found = null;
    for (let i = 0; i < hits.length; i++) {
      if (hits[i].object.userData?.inspect) {
        found = hits[i].object.userData.inspect;
        break;
      }
    }
    this.hoveredInspect = found;

    if (this.nearbyCurtain) {
      const action = this.nearbyCurtain.targetOpen > 0.5 ? 'Cerrar' : 'Abrir';
      this._setHint(`<kbd>E</kbd> ${action} ${this.nearbyCurtain.name}`);
    } else if (found) {
      this._setHint(`<kbd>E</kbd> / <kbd>Clic</kbd> Inspeccionar ${found.title}`);
    } else {
      this._setHint('');
    }
  }

  _setHint(text) {
    if (text !== this.lastHint) {
      this.lastHint = text;
      this.onHintChange?.(text, Boolean(this.hoveredInspect));
    }
  }

  update(dt, elapsed) {
    if (this.isAerial) {
      this.orbitControls.update();
      this._updateCurtains(dt);
      return;
    }

    const forwardInput =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
      this.touchMove.y;
    const sideInput =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
      this.touchMove.x;

    let moving = false;
    const isActiveFP = this.pointerControls.isLocked || this.touchActive;
    if (isActiveFP && (Math.abs(forwardInput) > 0.04 || Math.abs(sideInput) > 0.04)) {
      moving = true;
      const isFast = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      const mag = Math.min(1, Math.hypot(forwardInput, sideInput));
      const speed = (isFast ? PLAYER.fastSpeed : PLAYER.walkSpeed) * mag;

      const forward = new THREE.Vector3();
      this.camera.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();

      const right = new THREE.Vector3().crossVectors(forward, THREE.Object3D.DEFAULT_UP).normalize();

      const moveDir = new THREE.Vector3()
        .addScaledVector(forward, forwardInput)
        .addScaledVector(right, sideInput)
        .normalize();

      const prevX = this.camera.position.x;
      const prevZ = this.camera.position.z;
      const nextX = prevX + moveDir.x * speed * dt;
      const nextZ = prevZ + moveDir.z * speed * dt;

      const resolved = this.collisions.resolve(prevX, prevZ, nextX, nextZ, PLAYER.radius);
      this.camera.position.x = resolved.x;
      this.camera.position.z = resolved.z;

      const baseY = getGroundHeight(resolved.x, resolved.z) + PLAYER.eyeHeight;
      if (this.headBobEnabled) {
        this.bobTimer += dt * (isFast ? PLAYER.headBobFreq * 1.3 : PLAYER.headBobFreq);
        const targetY = baseY + Math.sin(this.bobTimer) * PLAYER.headBobAmp;
        this.camera.position.y += (targetY - this.camera.position.y) * Math.min(1, dt * 14);
      } else {
        this.camera.position.y += (baseY - this.camera.position.y) * Math.min(1, dt * 14);
      }
    } else {
      const baseY = getGroundHeight(this.camera.position.x, this.camera.position.z) + PLAYER.eyeHeight;
      if (Math.abs(this.camera.position.y - baseY) > 0.002) {
        this.camera.position.y += (baseY - this.camera.position.y) * Math.min(1, dt * 10);
      }
    }

    if (moving) {
      this._checkZone();
    }

    this._updateCurtains(dt);
    this._updateRaycast();
  }
}
