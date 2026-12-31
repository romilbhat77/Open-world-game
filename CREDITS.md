# Credits & Licenses — Unruled

All 3D geometry, surface textures, normal maps, roughness maps, sky elements, shaders, and Web Audio sound effects inside **Unruled** are generated procedurally in TypeScript/GLSL at runtime with zero external 404 dependencies.

## Runtime Libraries
| Package | Purpose | License |
| :--- | :--- | :--- |
| `three` (`@types/three`) | Core WebGL 3D renderer, PBR materials, instancing, shadows, shaders | MIT |
| `react` / `react-dom` | Game HUD, smartphone OS, laptop/PC desktop overlays | MIT |
| `vite` | Build tooling & bundling | MIT |
| `tailwindcss` | Utility styling | MIT |
| `lucide-react` | UI iconography | ISC |
| `express` | Static serving & API proxy | MIT |
| `dotenv` | Environment configuration | BSD-2-Clause |

## Procedural Systems & Assets
- **Surface Textures & Normal Maps**: Generated via tileable Perlin-style fBM and Sobel normal filtering in `src/game/proceduralPbr.ts` (CC0 / Original).
- **Shaders (Water, Snow, Wet Asphalt, Wind Cloth, Puddles, Night Windows, Car Paint)**: Original GLSL in `src/game/rendering/shaders.ts` (MIT / Original).
- **Solar Position Math**: NOAA-style solar declination / hour angle approximation calibrated for Srinagar (`34.08°N`) in `src/game/rendering/sunCalc.ts` (Original).
- **District Audio, Footsteps & Spatial Reverb**: Synthesized live via the browser Web Audio API in `src/game/audio.ts` (Original).
- **City Buildings, Props, Vehicles, Characters & Interiors**: Composite procedural `THREE.Group` and `InstancedMesh` assemblies in `src/game/models/` (Original).

## Notes
- No CC-NC (non-commercial) assets are bundled.
- Before adding external Poly Haven / ambientCG / Kenney / Mixamo assets in future releases, record the author, URL, and CC0/MIT license entry here.
