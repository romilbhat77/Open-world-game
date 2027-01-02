/**
 * Shared Indian Peninsula coastline & terrain geometry helpers used 1:1
 * by both the 2D GPS minimap / HUD radar and the 3D world ocean borders.
 *
 * Coordinate space matches our world bounds:
 *   - North (top of map):  Z < -1000  (Himalayas, northern borders, forests)
 *   - West (left of map):  X < -1050  (Arabian Sea)
 *   - East (right of map): X > 2650   (Bay of Bengal)
 *   - South (bottom):      Z > 540    (Indian Ocean)
 */

export interface MapPoint {
  x: number;
  z: number;
}

/**
 * Stylized real-shape Indian peninsula landmass polygon in world coordinates.
 * Extends generously north/northeast so there is never a black void, while
 * tapering along the western (Arabian Sea), southern (Indian Ocean), and
 * eastern (Bay of Bengal) coastlines.
 */
export const INDIA_PENINSULA_POLY: MapPoint[] = [
  // Far Northwest (Kashmir / Ladakh / Northern frontier)
  { x: -1350, z: -2600 },
  { x: 400, z: -2750 },
  { x: 2100, z: -2600 },
  // Northeast land mass (Arunachal / Assam / Eastern borderlands)
  { x: 4200, z: -2450 },
  { x: 4550, z: -1300 },
  { x: 3750, z: -480 },
  // Bengal / Odisha coast -> Bay of Bengal (East)
  { x: 3150, z: -40 },
  { x: 2820, z: 220 },
  { x: 2560, z: 460 },
  { x: 2150, z: 540 },
  // Andhra / Tamil Nadu tapering toward Kanyakumari (South)
  { x: 1750, z: 680 },
  { x: 1380, z: 860 },
  { x: 1020, z: 1060 },
  { x: 760, z: 1180 }, // Kanyakumari tip
  // Kerala / Karnataka / Goa / Maharashtra coast -> Arabian Sea (West)
  { x: 480, z: 1020 },
  { x: 140, z: 780 },
  { x: -320, z: 540 },
  { x: -780, z: 320 },
  { x: -1080, z: 80 },
  { x: -1320, z: -160 },
  // Gujarat / Kutch / Rajasthan western border curving north
  { x: -1680, z: -380 },
  { x: -1950, z: -880 },
  { x: -1780, z: -1580 },
];

/**
 * Northern / Himalayan mountain ridge polygon rendered on the 2D GPS map
 * so the northern and northeastern edges show rich highland terrain & peaks.
 */
export const NORTHERN_HIMALAYA_BAND: MapPoint[] = [
  { x: -1650, z: -2600 },
  { x: 4200, z: -2450 },
  { x: 4100, z: -1280 },
  { x: 2650, z: -1080 },
  { x: 1200, z: -980 },
  { x: -200, z: -1050 },
  { x: -1450, z: -1260 },
];

/**
 * Background northern neighbor landmass (Eurasia / Himalayas / Tibet)
 * so panning north never reveals a black void.
 */
export const NORTHERN_BORDER_POLY: MapPoint[] = [
  { x: -9000, z: -9000 },
  { x: 9500, z: -9000 },
  { x: 9500, z: -420 },
  { x: 4200, z: -480 },
  { x: 2700, z: -460 },
  { x: 1200, z: -420 },
  { x: -1450, z: -440 },
  { x: -9000, z: -560 },
];

/**
 * Draws the ocean backdrop, northern border terrain, Indian peninsula landmass,
 * coastline foam rim, Himalayan ridge tint, and sea labels on a 2D map canvas.
 */
export function drawPeninsulaBackdrop(
  ctx: CanvasRenderingContext2D,
  cssW: number,
  cssH: number,
  toPxX: (wx: number) => number,
  toPxY: (wz: number) => number,
  showLabels = true,
  detailed = true,
): void {
  // 1. Rich Ocean Water Base (Arabian Sea West, Bay of Bengal East, Indian Ocean South)
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, cssH);
  oceanGrad.addColorStop(0, '#0a486e');
  oceanGrad.addColorStop(0.55, '#0c527a');
  oceanGrad.addColorStop(1, '#073654');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, cssW, cssH);

  // Subtle latitude/longitude nautical grid lines on ocean (capped step count for fast redraws)
  if (detailed) {
    ctx.save();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.08)';
    ctx.lineWidth = 1;
    const step = 48;
    const maxCols = Math.min(40, Math.ceil(cssW / step));
    for (let i = 1; i < maxCols; i++) {
      const x = i * step;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, cssH);
      ctx.stroke();
    }
    const maxRows = Math.min(40, Math.ceil(cssH / step));
    for (let j = 1; j < maxRows; j++) {
      const y = j * step;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cssW, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Helper to trace polygon
  const tracePoly = (pts: MapPoint[]) => {
    ctx.beginPath();
    ctx.moveTo(toPxX(pts[0].x), toPxY(pts[0].z));
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(toPxX(pts[i].x), toPxY(pts[i].z));
    }
    ctx.closePath();
  };

  // 2. Northern & Northeastern Continental Landmass (no black void north!)
  tracePoly(NORTHERN_BORDER_POLY);
  ctx.fillStyle = '#253830';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 198, 224, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 3. Soft shallow-water coastal shelf glow around the Indian peninsula
  tracePoly(INDIA_PENINSULA_POLY);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
  ctx.lineWidth = detailed ? 10 : 5;
  ctx.stroke();
  ctx.restore();

  // 4. Main Indian Peninsula Landmass (verdant terrain & warm coastal plains)
  tracePoly(INDIA_PENINSULA_POLY);
  const landGrad = ctx.createLinearGradient(0, toPxY(-1600), 0, toPxY(1150));
  landGrad.addColorStop(0, '#364d3e'); // alpine north
  landGrad.addColorStop(0.45, '#2b4637'); // fertile plains
  landGrad.addColorStop(0.8, '#3a4a33'); // Deccan plateau
  landGrad.addColorStop(1, '#4d4f38'); // southern coast
  ctx.fillStyle = landGrad;
  ctx.fill();

  // Crisp sandy shoreline rim
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#9ac0ad';
  ctx.lineWidth = detailed ? 1.8 : 1.0;
  ctx.stroke();

  // 5. Himalayan Snow & Foothill Band in the North
  tracePoly(NORTHERN_HIMALAYA_BAND);
  ctx.fillStyle = 'rgba(203, 219, 232, 0.2)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 238, 248, 0.32)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 6. Sea & Mountain labels
  if (showLabels) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
    ctx.font = detailed ? '700 10px sans-serif' : '700 7.5px sans-serif';

    // Arabian Sea (West)
    const arabX = Math.max(46, Math.min(cssW * 0.22, toPxX(-2450)));
    const arabY = Math.max(36, Math.min(cssH - 28, toPxY(180)));
    ctx.fillText('ARABIAN SEA', arabX, arabY);

    // Bay of Bengal (East)
    const bayX = Math.min(cssW - 48, Math.max(cssW * 0.78, toPxX(3650)));
    const bayY = Math.max(36, Math.min(cssH - 28, toPxY(220)));
    ctx.fillText('BAY OF BENGAL', bayX, bayY);

    // Indian Ocean (South)
    const ioX = Math.max(58, Math.min(cssW - 58, toPxX(760)));
    const ioY = Math.max(26, Math.min(cssH - 14, toPxY(1380)));
    ctx.fillText('INDIAN OCEAN', ioX, ioY);

    // Northern Himalayas label when visible
    const himY = toPxY(-1450);
    if (himY > 10 && himY < cssH - 40 && detailed) {
      ctx.fillStyle = 'rgba(226, 238, 248, 0.65)';
      ctx.font = '600 9px sans-serif';
      ctx.fillText('HIMALAYAS · NORTHERN BORDER', cssW * 0.5, himY);
    }
    ctx.restore();
  }
}

/**
 * Checks if a world coordinate lies in the surrounding ocean waters
 * (Arabian Sea West, Bay of Bengal East, Indian Ocean South).
 */
export function isOutsidePeninsulaCoast(x: number, z: number, oceanStartZ: number): boolean {
  if (z > oceanStartZ + 12) return true;
  // Strictly outside playable valley & mountain boundaries so inland streets never flood
  if (x < -2500) return true;
  if (x > 2900) return true;
  return false;
}
