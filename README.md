# El Tabernáculo (*Mishkán*) — Experiencia 3D Interactiva

Experiencia web interactiva en 3D y **en primera persona** del Tabernáculo del pueblo de Israel descrito en Éxodo 25–27, 30 y 36–38, construida con **Vite**, **Three.js** y **WebGL**.

## Cómo ejecutar el proyecto

```bash
cd tabernaculo
npm install
npm run dev
```

Abre la URL local que muestra Vite (por defecto `http://localhost:5173`).

Para compilar para producción:

```bash
npm run build
npm run preview
```

## Escala y orientación

- **Escala real**: `1 unidad = 1 metro` (`1 codo bíblico = 0.45 m`).
- **Eje `+X`**: orientado hacia el **Este** (la entrada del atrio mira al Este).
- **Eje `-Z`**: **Norte** (Mesa de los Panes).
- **Eje `+Z`**: **Sur** (Menorá / Candelero de oro).
- **Altura de ojos**: `1.68 m` sobre el suelo.

## Controles

| Tecla / Acción | Función |
|---|---|
| `WASD` / `Flechas` | Caminar en primera persona |
| `Shift` | Caminar un poco más rápido |
| `Mouse` | Mirar alrededor (`PointerLockControls`) |
| `E` o `Clic` | Abrir/cerrar cortina cercana o inspeccionar mueble/sección |
| `1` | Afuera / Entrada del Atrio (punto de inicio) |
| `2` | Centro del Atrio (Altar y Fuente) |
| `3` | Interior del Lugar Santo |
| `4` | Interior del Lugar Santísimo (frente al Arca) |
| `V` | Alternar vista aérea orbital (`OrbitControls`) |
| `ESC` | Menú de pausa, hora del día y cubiertas del techo |

## Arquitectura

```text
tabernaculo/
├── index.html
├── package.json
├── README.md
└── src/
    ├── main.js
    ├── style.css
    ├── controls/
    │   ├── collisions.js      # Colisiones AABB y paso por los 3 umbrales
    │   └── firstPerson.js     # PointerLock, head-bob, raycast, cortinas, OrbitControls
    └── scene/
        ├── dimensions.js      # Medidas exactas en metros y codos
        ├── materials.js       # Texturas PBR procedurales con Canvas
        ├── courtyard.js       # Atrio 45 × 22.5 m, 60 columnas y puerta oriental
        ├── tent.js            # Tienda 13.5 × 4.5 × 4.5 m, 48 tablas y 4 cubiertas
        ├── furniture.js       # Las 6 piezas sagradas detalladas
        ├── environment.js     # Dunas del Sinaí, cielo, polvo y humo
        └── lighting.js        # Transición exterior → interior y ciclo Día/Atardecer/Noche
```
