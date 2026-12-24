import { WORLD_BOUNDS } from '../scene/dimensions.js';

// Sistema simple y rápido de colisiones AABB en el plano XZ
export class CollisionSystem {
  constructor() {
    this.boxes = []; // { id, minX, maxX, minZ, maxZ, active }
  }

  addBox({ id = '', minX, maxX, minZ, maxZ, active = true }) {
    const box = { id, minX, maxX, minZ, maxZ, active };
    this.boxes.push(box);
    return box;
  }

  addCenterSize(id, x, z, sizeX, sizeZ, active = true) {
    return this.addBox({
      id,
      minX: x - sizeX * 0.5,
      maxX: x + sizeX * 0.5,
      minZ: z - sizeZ * 0.5,
      maxZ: z + sizeZ * 0.5,
      active,
    });
  }

  setActive(id, active) {
    for (const box of this.boxes) {
      if (box.id === id) {
        box.active = active;
      }
    }
  }

  // Resuelve una posición propuesta (x, z) con radio de jugador
  resolve(prevX, prevZ, nextX, nextZ, radius = 0.34) {
    let x = Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, nextX));
    let z = Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, nextZ));

    // Resolución separada por ejes para deslizarse suavemente contra paredes
    if (this._collides(x, prevZ, radius)) {
      x = prevX;
    }
    if (this._collides(x, z, radius)) {
      z = prevZ;
    }

    return { x, z };
  }

  _collides(x, z, radius) {
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (!b.active) continue;
      if (
        x + radius > b.minX &&
        x - radius < b.maxX &&
        z + radius > b.minZ &&
        z - radius < b.maxZ
      ) {
        return true;
      }
    }
    return false;
  }
}
