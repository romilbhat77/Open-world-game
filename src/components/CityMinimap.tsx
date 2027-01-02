import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { getCityLayout, JAMMU_STATION_X, RAIL_TRACK_Z, SRINAGAR_STATION_X } from '../game/cityLayout';
import { INDIAN_STATES, NATIONAL_RAIL_END_X } from '../game/indiaStates';
import { drawPeninsulaBackdrop } from '../game/peninsulaMap';
import { GpsWaypoint, MinimapSnapshot } from '../game/types';

interface CityMinimapProps {
  minimap: MinimapSnapshot;
  districtLabel: string;
  stateName?: string;
  districtName?: string;
  temperatureC?: number;
  climateLabel?: string;
  gameDay?: number;
  seasonLabel?: string;
  timeOfDay?: number;
  speedKmh?: number;
  onFoot?: boolean;
  embedded?: boolean;
  gpsWaypoint?: GpsWaypoint | null;
}

const LOGICAL_SIZE = 164;
const RENDER_SCALE = 2; // crisp 328x328 backing buffer
const REDRAW_INTERVAL_MS = 180; // match HUD snapshot cadence

type ZoomMode = 'city' | 'valley' | 'india';

function formatMiniClock(hourFloat: number): string {
  const norm = ((hourFloat % 24) + 24) % 24;
  const h = Math.floor(norm);
  const m = Math.floor((norm - h) * 60);
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export const CityMinimap = memo(function CityMinimap({
  minimap,
  districtLabel,
  stateName,
  districtName,
  temperatureC,
  climateLabel,
  gameDay = 1,
  seasonLabel = 'Winter',
  timeOfDay = 12.0,
  speedKmh = 0,
  onFoot = true,
  embedded = false,
  gpsWaypoint = null,
}: CityMinimapProps) {
  const staticCity = useMemo(() => getCityLayout(1), []);
  const [zoom, setZoom] = useState<ZoomMode>('city');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticCacheKeyRef = useRef<string>('');
  const lastDrawMsRef = useRef<number>(0);

  // Latest props ref so the 100ms throttled draw loop never restarts timers or stalls React
  const latestRef = useRef({ minimap, gpsWaypoint, zoom });
  latestRef.current = { minimap, gpsWaypoint, zoom };

  const drawFrame = (force = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const now = performance.now();
    if (!force && now - lastDrawMsRef.current < REDRAW_INTERVAL_MS) return;
    lastDrawMsRef.current = now;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { minimap: mm, gpsWaypoint: wp, zoom: zMode } = latestRef.current;
    const inJammu = mm.playerX > 1450 && mm.playerX < 2600;
    const inHighway = mm.playerX > 720 && mm.playerX <= 1450;
    const inPahalgam = mm.playerX < -950 && mm.playerZ > -100;
    const inForest = mm.playerX < -900 && mm.playerZ <= -100;

    let span = 960;
    let centerX = 0;
    let centerZ = 0;
    if (zMode === 'india') {
      span = 5200;
      centerX = 600;
      centerZ = -120;
    } else if (zMode === 'valley') {
      span = 3400;
      centerX = mm.playerX > 2600 ? mm.playerX : inPahalgam || inForest ? -1100 : inJammu ? 2000 : 320;
      centerZ = inPahalgam || inForest ? -120 : 0;
    } else {
      span = inJammu ? 760 : inPahalgam ? 860 : inForest ? 1050 : inHighway ? 1400 : 980;
      centerX = mm.playerX > 2600 ? mm.playerX : inJammu ? 2000 : (inPahalgam || inForest || inHighway) ? mm.playerX : 0;
      centerZ = (inPahalgam || inForest) ? mm.playerZ * 0.65 : (inJammu || inHighway) ? 0 : mm.playerZ * 0.2;
    }

    // Snap static map cache key slightly so moving smoothly doesn't rebuild the offscreen map every tick
    const snapCx = Math.round(centerX / 30) * 30;
    const snapCz = Math.round(centerZ / 30) * 30;
    const bg = inJammu && zMode === 'city' ? '#3a3022' : '#1b2833';
    const cacheKey = `${zMode}|${span}|${snapCx}|${snapCz}|${bg}`;

    const bufSize = LOGICAL_SIZE * RENDER_SCALE;
    const half = span * 0.5;
    const toX = (v: number) => ((v - snapCx + half) / span) * LOGICAL_SIZE;
    const toZ = (v: number) => ((v - snapCz + half) / span) * LOGICAL_SIZE;
    const toLen = (len: number) => (len / span) * LOGICAL_SIZE;

    if (!staticCanvasRef.current) {
      const off = document.createElement('canvas');
      off.width = bufSize;
      off.height = bufSize;
      staticCanvasRef.current = off;
    }

    if (staticCacheKeyRef.current !== cacheKey) {
      staticCacheKeyRef.current = cacheKey;
      const off = staticCanvasRef.current;
      const sctx = off.getContext('2d');
      if (sctx) {
        sctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
        drawPeninsulaBackdrop(sctx, LOGICAL_SIZE, LOGICAL_SIZE, toX, toZ, zMode === 'india', zMode !== 'city');

        // Lakes
        sctx.fillStyle = '#256f8a';
        for (let i = 0; i < staticCity.lakes.length; i++) {
          const lk = staticCity.lakes[i];
          sctx.fillRect(
            toX(lk.cx - lk.w * 0.5),
            toZ(lk.cz - lk.d * 0.5),
            Math.max(2, toLen(lk.w)),
            Math.max(2, toLen(lk.d)),
          );
        }

        // Parks
        for (let i = 0; i < staticCity.parks.length; i++) {
          const pk = staticCity.parks[i];
          sctx.fillStyle = pk.isJammu ? '#4f803d' : '#33644c';
          sctx.fillRect(
            toX(pk.cx - pk.w * 0.5),
            toZ(pk.cz - pk.d * 0.5),
            Math.max(2, toLen(pk.w)),
            Math.max(2, toLen(pk.d)),
          );
        }

        // Airports & Runways
        for (let i = 0; i < staticCity.airports.length; i++) {
          const ap = staticCity.airports[i];
          sctx.fillStyle = '#94a3b8';
          sctx.fillRect(
            toX(ap.cx - ap.runwayLen * 0.5),
            toZ(ap.cz - 14),
            Math.max(6, toLen(ap.runwayLen)),
            Math.max(2.5, toLen(28)),
          );
          sctx.strokeStyle = '#f8fafc';
          sctx.lineWidth = 0.5;
          sctx.strokeRect(
            toX(ap.cx - ap.runwayLen * 0.5),
            toZ(ap.cz - 14),
            Math.max(6, toLen(ap.runwayLen)),
            Math.max(2.5, toLen(28)),
          );
          sctx.fillStyle = '#38bdf8';
          sctx.beginPath();
          sctx.arc(toX(ap.terminalX), toZ(ap.terminalZ), 3.1, 0, Math.PI * 2);
          sctx.fill();
        }

        // Roads & Jammu Expressway
        for (let i = 0; i < staticCity.roads.length; i++) {
          const r = staticCity.roads[i];
          sctx.fillStyle = r.isBridge ? '#94a3b8' : r.isHighway ? '#64748b' : '#475569';
          sctx.fillRect(
            toX(r.cx - r.w * 0.5),
            toZ(r.cz - r.d * 0.5),
            Math.max(1.2, toLen(r.w)),
            Math.max(1.2, toLen(r.d)),
          );
        }

        // Railway Track Line
        sctx.save();
        sctx.strokeStyle = '#facc15';
        sctx.lineWidth = 1.5;
        sctx.setLineDash([3, 2]);
        sctx.beginPath();
        sctx.moveTo(toX(SRINAGAR_STATION_X), toZ(RAIL_TRACK_Z));
        sctx.lineTo(toX(zMode === 'india' ? NATIONAL_RAIL_END_X : JAMMU_STATION_X), toZ(RAIL_TRACK_Z));
        sctx.stroke();
        sctx.restore();

        // Corridor labels when zoomed out
        if (zMode === 'india') {
          sctx.font = 'bold 6px sans-serif';
          sctx.textAlign = 'center';
          for (let i = 0; i < INDIAN_STATES.length; i++) {
            const st = INDIAN_STATES[i];
            sctx.fillStyle = st.mapColor;
            sctx.beginPath();
            sctx.arc(toX(st.centerX), toZ(0), 3.4, 0, Math.PI * 2);
            sctx.fill();
            sctx.fillStyle = '#f8fafc';
            sctx.fillText('SRINAGAR', toX(st.centerX), toZ(0) - 6);
          }
          sctx.fillStyle = '#f59e0b';
          sctx.beginPath();
          sctx.arc(toX(2000), toZ(0), 3.2, 0, Math.PI * 2);
          sctx.fill();
          sctx.fillStyle = '#f8fafc';
          sctx.fillText('JAMMU', toX(2000), toZ(0) - 6);
          sctx.fillStyle = '#14b8a6';
          sctx.beginPath();
          sctx.arc(toX(-1660), toZ(240), 3.0, 0, Math.PI * 2);
          sctx.fill();
          sctx.fillStyle = '#f8fafc';
          sctx.fillText('PAHALGAM', toX(-1660), toZ(240) - 6);
        }

        // Skyscrapers
        sctx.fillStyle = '#cbd5e1';
        for (let i = 0; i < staticCity.skyscrapers.length; i++) {
          const tw = staticCity.skyscrapers[i];
          sctx.fillRect(toX(tw.x) - 1.8, toZ(tw.z) - 1.8, 3.6, 3.6);
        }

        // Sports Club
        sctx.fillStyle = '#22c55e';
        sctx.fillRect(
          toX(staticCity.sportsClub.cx - staticCity.sportsClub.w * 0.5),
          toZ(staticCity.sportsClub.cz - staticCity.sportsClub.d * 0.5),
          Math.max(4, toLen(staticCity.sportsClub.w)),
          Math.max(3, toLen(staticCity.sportsClub.d)),
        );

        // Water Pools
        sctx.fillStyle = '#06b6d4';
        for (let i = 0; i < staticCity.waterPools.length; i++) {
          const wp = staticCity.waterPools[i];
          sctx.fillRect(
            toX(wp.cx - wp.w * 0.5),
            toZ(wp.cz - wp.d * 0.5),
            Math.max(3, toLen(wp.w)),
            Math.max(2.5, toLen(wp.d)),
          );
        }

        // Amusement Park
        sctx.fillStyle = 'rgba(236, 72, 153, 0.78)';
        sctx.fillRect(
          toX(staticCity.amusementPark.cx - staticCity.amusementPark.w * 0.5),
          toZ(staticCity.amusementPark.cz - staticCity.amusementPark.d * 0.5),
          Math.max(4, toLen(staticCity.amusementPark.w)),
          Math.max(4, toLen(staticCity.amusementPark.d)),
        );

        // Military Camp
        sctx.fillStyle = '#6b7e47';
        sctx.fillRect(
          toX(staticCity.militaryCamp.cx - staticCity.militaryCamp.w * 0.5),
          toZ(staticCity.militaryCamp.cz - staticCity.militaryCamp.d * 0.5),
          Math.max(4, toLen(staticCity.militaryCamp.w)),
          Math.max(4, toLen(staticCity.militaryCamp.d)),
        );

        // Showroom & Gym
        sctx.fillStyle = '#e11d48';
        sctx.fillRect(toX(staticCity.showroom.x) - 3, toZ(staticCity.showroom.z) - 2.5, 6, 5);
        sctx.fillStyle = '#f59e0b';
        sctx.beginPath();
        sctx.arc(toX(staticCity.gym.x), toZ(staticCity.gym.z), 2.8, 0, Math.PI * 2);
        sctx.fill();

        // Religious Shrines
        for (let i = 0; i < staticCity.religiousSites.length; i++) {
          const site = staticCity.religiousSites[i];
          sctx.fillStyle =
            site.kind === 'temple'
              ? '#f97316'
              : site.kind === 'mosque'
                ? '#10b981'
                : site.kind === 'church'
                  ? '#f8fafc'
                  : '#facc15';
          sctx.beginPath();
          sctx.arc(toX(site.x), toZ(site.z), 2.6, 0, Math.PI * 2);
          sctx.fill();
        }

        // Banks
        sctx.fillStyle = '#14b8a6';
        for (let i = 0; i < staticCity.banks.length; i++) {
          const bk = staticCity.banks[i];
          sctx.fillRect(toX(bk.x) - 2.2, toZ(bk.z) - 2.2, 4.4, 4.4);
        }

        // Stations, Hospital, University, Zoo, School
        const drawDot = (wx: number, wz: number, r: number, color: string) => {
          sctx.fillStyle = color;
          sctx.beginPath();
          sctx.arc(toX(wx), toZ(wz), r, 0, Math.PI * 2);
          sctx.fill();
        };
        drawDot(SRINAGAR_STATION_X, 214, 3.4, '#0ea5e9');
        drawDot(JAMMU_STATION_X, 214, 3.4, '#f59e0b');
        drawDot(staticCity.hospital.x, staticCity.hospital.z, 3.2, '#ef4444');
        drawDot(staticCity.university.x, staticCity.university.z, 3.2, '#a78bfa');
        drawDot(staticCity.zoo.cx, staticCity.zoo.cz, 3.2, '#4ade80');
        drawDot(staticCity.school.x, staticCity.school.z, 2.4, '#fb7185');
      }
    }

    // 1) Blit cached static map canvas in a single fast drawImage call
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(staticCanvasRef.current, 0, 0);

    // 2) Draw dynamic markers at logical coordinates
    ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);

    // Train marker
    ctx.fillStyle = '#facc15';
    ctx.fillRect(toX(mm.trainX) - 4, toZ(mm.trainZ) - 2, 8, 4);

    // Buses, Matadors, JCB
    for (let i = 0; i < mm.vehicles.length; i++) {
      const v = mm.vehicles[i];
      if (v.isActive) continue;
      if (v.kind === 'jcb') {
        ctx.fillStyle = '#f4c44e';
        ctx.fillRect(toX(v.x) - 2.4, toZ(v.z) - 2.4, 4.8, 4.8);
      } else if (v.kind === 'bus') {
        ctx.fillStyle = '#2dd4bf';
        ctx.fillRect(toX(v.x) - 2.2, toZ(v.z) - 1.5, 4.4, 3);
      } else if (v.kind === 'matador') {
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(toX(v.x) - 2, toZ(v.z) - 1.5, 4, 3);
      }
    }

    const px = Math.max(4, Math.min(LOGICAL_SIZE - 4, toX(mm.playerX)));
    const py = Math.max(4, Math.min(LOGICAL_SIZE - 4, toZ(mm.playerZ)));

    // GPS Waypoint
    if (wp) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(toX(wp.x), toZ(wp.z));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(toX(wp.x), toZ(wp.z), 3.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Player marker
    if (mm.onFoot || mm.insideBuilding) {
      ctx.fillStyle = '#f7f2e8';
      ctx.strokeStyle = '#142029';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      const fx = Math.sin(mm.playerYaw);
      const fy = Math.cos(mm.playerYaw);
      const rx = fy;
      const ry = -fx;
      ctx.fillStyle = '#f4c44e';
      ctx.strokeStyle = '#142029';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px + fx * 6.5, py + fy * 6.5);
      ctx.lineTo(px - fx * 4.2 - rx * 3.8, py - fy * 4.2 - ry * 3.8);
      ctx.lineTo(px - fx * 4.2 + rx * 3.8, py - fy * 4.2 + ry * 3.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  };

  // Immediate redraw when zoom mode changes
  useEffect(() => {
    drawFrame(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom]);

  // Fixed 10 FPS (100ms) throttled canvas redraw loop
  useEffect(() => {
    drawFrame(true);
    const id = window.setInterval(() => drawFrame(false), REDRAW_INTERVAL_MS);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cycleZoom = () => {
    setZoom((z) => (z === 'city' ? 'valley' : z === 'valley' ? 'india' : 'city'));
  };

  return (
    <div className={embedded ? 'flex w-full flex-col gap-1' : 'pointer-events-none flex flex-col items-end gap-1.5'}>
      <div
        className={
          embedded
            ? 'w-full overflow-hidden rounded-xl border border-[#334155] bg-[#142029] p-2'
            : 'pointer-events-auto overflow-hidden rounded-xl border border-[#f4efe6]/18 bg-[#142029]/92 p-1.5 shadow-md'
        }
      >
        <div className="mb-1.5 flex items-center justify-between gap-1 px-0.5">
          {(['city', 'valley', 'india'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setZoom(m)}
              className={`flex-1 cursor-pointer rounded py-0.5 text-[9px] font-semibold uppercase ${
                zoom === m ? 'bg-[#4ade80] text-[#052e16]' : 'bg-[#1f2e3a] text-[#cbd5e1] hover:bg-[#2b3f4f]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={cycleZoom}
          title="Click to cycle map zoom"
          className={`block cursor-pointer ${embedded ? 'w-full' : ''}`}
        >
          <canvas
            ref={canvasRef}
            width={LOGICAL_SIZE * RENDER_SCALE}
            height={LOGICAL_SIZE * RENDER_SCALE}
            className={
              embedded
                ? 'block h-[185px] w-full rounded-lg'
                : 'block h-[132px] w-[132px] rounded-lg sm:h-[164px] sm:w-[164px]'
            }
            aria-label={`Detailed live map: ${districtLabel}`}
          />
        </button>

        <div className="mt-1 space-y-0.5 border-t border-[#f4efe6]/12 px-0.5 pt-1 text-[10px] text-[#cfd7df]">
          <div className="flex items-center justify-between gap-1 font-semibold text-[#f8fafc]">
            <span className="truncate">{stateName || districtLabel}</span>
            <span className="shrink-0 font-mono tabular-nums text-[#f2c46d]">
              {temperatureC !== undefined ? `${temperatureC}°C` : ''}
            </span>
          </div>
          <div className="flex items-center justify-between gap-1 text-[9px] text-[#94a3b8]">
            <span className="truncate">{districtName || districtLabel}</span>
            <span className="shrink-0 font-mono tabular-nums text-[#7dd3fc]">
              {formatMiniClock(timeOfDay)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-1 text-[9px]">
            <span className="truncate text-[#86efac]">
              Day {gameDay} · {seasonLabel}
            </span>
            <span className="shrink-0 font-mono tabular-nums text-[#fbbf24]">
              {onFoot ? 'Foot' : `${speedKmh} km/h`}
            </span>
          </div>
          {climateLabel && (
            <div className="truncate text-[9px] text-[#cbd5e1]/80">{climateLabel}</div>
          )}
        </div>
      </div>
    </div>
  );
});
