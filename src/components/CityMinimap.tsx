import { useMemo, useState } from 'react';
import { getCityLayout, JAMMU_STATION_X, RAIL_TRACK_Z, SRINAGAR_STATION_X } from '../game/cityLayout';
import { INDIAN_STATES, NATIONAL_RAIL_END_X } from '../game/indiaStates';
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

const SIZE = 164;

type ZoomMode = 'city' | 'valley' | 'india';

function formatMiniClock(hourFloat: number): string {
  const norm = ((hourFloat % 24) + 24) % 24;
  const h = Math.floor(norm);
  const m = Math.floor((norm - h) * 60);
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export function CityMinimap({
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

  const inJammu = minimap.playerX > 1450 && minimap.playerX < 2600;
  const inHighway = minimap.playerX > 720 && minimap.playerX <= 1450;

  let span = 960;
  let centerX = 0;
  let centerZ = 0;
  if (zoom === 'india') {
    span = 47000;
    centerX = 22000;
    centerZ = 0;
  } else if (zoom === 'valley') {
    span = 2600;
    centerX = minimap.playerX > 2600 ? minimap.playerX : inJammu ? 2000 : 320;
    centerZ = 0;
  } else {
    span = inJammu ? 760 : inHighway ? 1400 : 980;
    centerX = minimap.playerX > 2600 ? minimap.playerX : inJammu ? 2000 : inHighway ? minimap.playerX : 0;
    centerZ = inJammu ? 0 : inHighway ? 0 : minimap.playerZ * 0.2;
  }

  const half = span * 0.5;
  const toSvgX = (v: number) => ((v - centerX + half) / span) * SIZE;
  const toSvgZ = (v: number) => ((v - centerZ + half) / span) * SIZE;
  const toLen = (len: number) => (len / span) * SIZE;

  const px = Math.max(4, Math.min(SIZE - 4, toSvgX(minimap.playerX)));
  const py = Math.max(4, Math.min(SIZE - 4, toSvgZ(minimap.playerZ)));

  const fx = Math.sin(minimap.playerYaw);
  const fy = Math.cos(minimap.playerYaw);
  const rx = fy;
  const ry = -fx;

  const tip = `${(px + fx * 6.5).toFixed(1)},${(py + fy * 6.5).toFixed(1)}`;
  const left = `${(px - fx * 4.2 - rx * 3.8).toFixed(1)},${(py - fy * 4.2 - ry * 3.8).toFixed(1)}`;
  const right = `${(px - fx * 4.2 + rx * 3.8).toFixed(1)},${(py - fy * 4.2 + ry * 3.8).toFixed(1)}`;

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
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className={
              embedded
                ? 'block h-[185px] w-full rounded-lg'
                : 'block h-[132px] w-[132px] rounded-lg sm:h-[164px] sm:w-[164px]'
            }
            style={{ backgroundColor: inJammu && zoom === 'city' ? '#3a3022' : '#1b2833' }}
            role="img"
            aria-label={`Detailed live map: ${districtLabel}`}
          >
            {/* Lakes */}
            {staticCity.lakes.map((lk) => (
              <rect
                key={lk.name}
                x={toSvgX(lk.cx - lk.w * 0.5)}
                y={toSvgZ(lk.cz - lk.d * 0.5)}
                width={Math.max(2, toLen(lk.w))}
                height={Math.max(2, toLen(lk.d))}
                rx={1.5}
                fill="#256f8a"
              />
            ))}

            {/* Parks */}
            {staticCity.parks.map((pk) => (
              <rect
                key={pk.name}
                x={toSvgX(pk.cx - pk.w * 0.5)}
                y={toSvgZ(pk.cz - pk.d * 0.5)}
                width={Math.max(2, toLen(pk.w))}
                height={Math.max(2, toLen(pk.d))}
                rx={1}
                fill={pk.isJammu ? '#4f803d' : '#33644c'}
              />
            ))}

            {/* Airports & Runways */}
            {staticCity.airports.map((ap) => (
              <g key={ap.id}>
                <rect
                  x={toSvgX(ap.cx - ap.runwayLen * 0.5)}
                  y={toSvgZ(ap.cz - 14)}
                  width={Math.max(6, toLen(ap.runwayLen))}
                  height={Math.max(2.5, toLen(28))}
                  fill="#94a3b8"
                  stroke="#f8fafc"
                  strokeWidth={0.5}
                />
                <circle
                  cx={toSvgX(ap.terminalX)}
                  cy={toSvgZ(ap.terminalZ)}
                  r={3.2}
                  fill="#38bdf8"
                  stroke="#0f172a"
                  strokeWidth={0.7}
                />
              </g>
            ))}

            {/* Roads & 12km Jammu Expressway */}
            {staticCity.roads.map((r, i) => (
              <rect
                key={i}
                x={toSvgX(r.cx - r.w * 0.5)}
                y={toSvgZ(r.cz - r.d * 0.5)}
                width={Math.max(1.2, toLen(r.w))}
                height={Math.max(1.2, toLen(r.d))}
                fill={r.isBridge ? '#94a3b8' : r.isHighway ? '#64748b' : '#475569'}
              />
            ))}

            {/* Continuous National Railway Track Line (Kashmir -> Bihar) */}
            <line
              x1={toSvgX(SRINAGAR_STATION_X)}
              y1={toSvgZ(RAIL_TRACK_Z)}
              x2={toSvgX(zoom === 'india' ? NATIONAL_RAIL_END_X : JAMMU_STATION_X)}
              y2={toSvgZ(RAIL_TRACK_Z)}
              stroke="#facc15"
              strokeWidth={1.6}
              strokeDasharray="3 2"
            />

            {/* Active Indian state hub layout & nearby state markers (outside J&K detailed map) */}
            {zoom !== 'india' &&
              INDIAN_STATES.filter(
                (st) => st.id !== 'jk' && Math.abs(st.centerX - centerX) < span * 1.1,
              ).map((st) => (
                <g key={`hub-${st.id}`}>
                  <rect
                    x={toSvgX(st.centerX - 180)}
                    y={toSvgZ(-140)}
                    width={Math.max(12, toLen(360))}
                    height={Math.max(10, toLen(280))}
                    rx={3}
                    fill={st.mapColor}
                    opacity={0.18}
                    stroke={st.mapColor}
                    strokeWidth={0.8}
                  />
                  <line
                    x1={toSvgX(st.centerX - 240)}
                    y1={toSvgZ(0)}
                    x2={toSvgX(st.centerX + 240)}
                    y2={toSvgZ(0)}
                    stroke="#64748b"
                    strokeWidth={2.2}
                  />
                  <line
                    x1={toSvgX(st.centerX)}
                    y1={toSvgZ(-150)}
                    x2={toSvgX(st.centerX)}
                    y2={toSvgZ(150)}
                    stroke="#475569"
                    strokeWidth={1.6}
                  />
                  <circle cx={toSvgX(st.centerX)} cy={toSvgZ(0)} r={2.8} fill={st.mapColor} stroke="#0f172a" strokeWidth={0.6} />
                  <text
                    x={toSvgX(st.centerX)}
                    y={toSvgZ(-16)}
                    textAnchor="middle"
                    fontSize="6"
                    fill="#f8fafc"
                    fontWeight="bold"
                  >
                    {st.name}
                  </text>
                </g>
              ))}

            {/* Ocean strip & All 36 Indian States + UTs markers when zoomed to India */}
            {zoom === 'india' && (
              <>
                <rect x={0} y={SIZE * 0.62} width={SIZE} height={SIZE * 0.38} fill="#0c4a6e" opacity={0.85} />
                <text x={SIZE * 0.5} y={SIZE * 0.82} textAnchor="middle" fontSize="6.5" fill="#7dd3fc" fontWeight="bold">
                  INDIAN OCEAN · SHIPS &amp; SUBS
                </text>
                {INDIAN_STATES.map((st, idx) => (
                  <g key={st.id}>
                    <title>{`${st.name} (${st.kind.toUpperCase()})`}</title>
                    <circle
                      cx={toSvgX(st.centerX)}
                      cy={toSvgZ(idx % 2 === 0 ? -4200 : 4200)}
                      r={st.kind === 'ut' ? 2.4 : 3.2}
                      fill={st.mapColor}
                      stroke="#0f172a"
                      strokeWidth={0.5}
                    />
                    {idx % 6 === 0 && (
                      <text
                        x={toSvgX(st.centerX)}
                        y={toSvgZ(idx % 2 === 0 ? -4200 : 4200) - 6}
                        textAnchor="middle"
                        fontSize="6"
                        fill="#f8fafc"
                        fontWeight="bold"
                      >
                        {st.name.slice(0, 3).toUpperCase()}
                      </text>
                    )}
                  </g>
                ))}
              </>
            )}

            {/* Skyscrapers cluster dots */}
            {staticCity.skyscrapers.map((tw) => (
              <rect
                key={tw.name}
                x={toSvgX(tw.x) - 1.8}
                y={toSvgZ(tw.z) - 1.8}
                width={3.6}
                height={3.6}
                fill="#cbd5e1"
              />
            ))}

            {/* Sports Club */}
            <rect
              x={toSvgX(staticCity.sportsClub.cx - staticCity.sportsClub.w * 0.5)}
              y={toSvgZ(staticCity.sportsClub.cz - staticCity.sportsClub.d * 0.5)}
              width={Math.max(4, toLen(staticCity.sportsClub.w))}
              height={Math.max(3, toLen(staticCity.sportsClub.d))}
              rx={1}
              fill="#22c55e"
              stroke="#dcfce7"
              strokeWidth={0.6}
            />

            {/* Water Pools */}
            {staticCity.waterPools.map((wp) => (
              <rect
                key={wp.name}
                x={toSvgX(wp.cx - wp.w * 0.5)}
                y={toSvgZ(wp.cz - wp.d * 0.5)}
                width={Math.max(3, toLen(wp.w))}
                height={Math.max(2.5, toLen(wp.d))}
                rx={1}
                fill="#06b6d4"
              />
            ))}

            {/* Amusement Park */}
            <rect
              x={toSvgX(staticCity.amusementPark.cx - staticCity.amusementPark.w * 0.5)}
              y={toSvgZ(staticCity.amusementPark.cz - staticCity.amusementPark.d * 0.5)}
              width={Math.max(4, toLen(staticCity.amusementPark.w))}
              height={Math.max(4, toLen(staticCity.amusementPark.d))}
              rx={1.5}
              fill="#ec4899"
              opacity={0.75}
            />

            {/* Military Camp */}
            <rect
              x={toSvgX(staticCity.militaryCamp.cx - staticCity.militaryCamp.w * 0.5)}
              y={toSvgZ(staticCity.militaryCamp.cz - staticCity.militaryCamp.d * 0.5)}
              width={Math.max(4, toLen(staticCity.militaryCamp.w))}
              height={Math.max(4, toLen(staticCity.militaryCamp.d))}
              rx={1}
              fill="#6b7e47"
              stroke="#d9e3c0"
              strokeWidth={0.7}
            />

            {/* Luxury Car Showroom & Gym */}
            <rect
              x={toSvgX(staticCity.showroom.x) - 3}
              y={toSvgZ(staticCity.showroom.z) - 2.5}
              width={6}
              height={5}
              rx={1}
              fill="#e11d48"
              stroke="#fff"
              strokeWidth={0.6}
            />
            <circle
              cx={toSvgX(staticCity.gym.x)}
              cy={toSvgZ(staticCity.gym.z)}
              r={2.9}
              fill="#f59e0b"
              stroke="#0f172a"
              strokeWidth={0.7}
            />

            {/* Religious Shrines */}
            {staticCity.religiousSites.map((site) => (
              <circle
                key={site.id}
                cx={toSvgX(site.x)}
                cy={toSvgZ(site.z)}
                r={2.8}
                fill={site.kind === 'temple' ? '#f97316' : site.kind === 'mosque' ? '#10b981' : site.kind === 'church' ? '#f8fafc' : '#facc15'}
                stroke="#0f172a"
                strokeWidth={0.6}
              />
            ))}

            {/* Banks */}
            {staticCity.banks.map((bk) => (
              <rect
                key={bk.id}
                x={toSvgX(bk.x) - 2.4}
                y={toSvgZ(bk.z) - 2.4}
                width={4.8}
                height={4.8}
                rx={1}
                fill="#14b8a6"
                stroke="#fff"
                strokeWidth={0.6}
              />
            ))}

            {/* Stations */}
            <circle cx={toSvgX(SRINAGAR_STATION_X)} cy={toSvgZ(214)} r={3.6} fill="#0ea5e9" stroke="#fff" strokeWidth={0.8} />
            <circle cx={toSvgX(JAMMU_STATION_X)} cy={toSvgZ(214)} r={3.6} fill="#f59e0b" stroke="#fff" strokeWidth={0.8} />

            {/* Hospital, University, Zoo, School */}
            <circle cx={toSvgX(staticCity.hospital.x)} cy={toSvgZ(staticCity.hospital.z)} r={3.4} fill="#ef4444" stroke="#fff" strokeWidth={0.7} />
            <circle cx={toSvgX(staticCity.university.x)} cy={toSvgZ(staticCity.university.z)} r={3.4} fill="#a78bfa" stroke="#fff" strokeWidth={0.7} />
            <circle cx={toSvgX(staticCity.zoo.cx)} cy={toSvgZ(staticCity.zoo.cz)} r={3.4} fill="#4ade80" stroke="#142029" strokeWidth={0.7} />
            <circle cx={toSvgX(staticCity.school.x)} cy={toSvgZ(staticCity.school.z)} r={2.5} fill="#fb7185" />

            {/* Live Express Train Marker */}
            <rect
              x={toSvgX(minimap.trainX) - 4}
              y={toSvgZ(minimap.trainZ) - 2}
              width={8}
              height={4}
              rx={1}
              fill="#facc15"
              stroke="#0f172a"
              strokeWidth={0.8}
            />

            {/* Live Buses, Matadors & Yellow JCB */}
            {minimap.vehicles.map((v, idx) => {
              if (v.isActive) return null;
              if (v.kind === 'jcb') {
                return (
                  <rect
                    key={`jcb-${idx}`}
                    x={toSvgX(v.x) - 2.4}
                    y={toSvgZ(v.z) - 2.4}
                    width={4.8}
                    height={4.8}
                    rx={1}
                    fill="#f4c44e"
                    stroke="#142029"
                    strokeWidth={0.8}
                  />
                );
              }
              if (v.kind === 'bus') {
                return (
                  <rect
                    key={`bus-${idx}`}
                    x={toSvgX(v.x) - 2.2}
                    y={toSvgZ(v.z) - 1.5}
                    width={4.4}
                    height={3}
                    fill="#2dd4bf"
                    stroke="#0f172a"
                    strokeWidth={0.4}
                  />
                );
              }
              if (v.kind === 'matador') {
                return (
                  <rect
                    key={`mat-${idx}`}
                    x={toSvgX(v.x) - 2}
                    y={toSvgZ(v.z) - 1.5}
                    width={4}
                    height={3}
                    fill="#fb923c"
                    stroke="#0f172a"
                    strokeWidth={0.4}
                  />
                );
              }
              return null;
            })}

            {/* GPS Waypoint Route */}
            {gpsWaypoint && (
              <g>
                <line
                  x1={px}
                  y1={py}
                  x2={toSvgX(gpsWaypoint.x)}
                  y2={toSvgZ(gpsWaypoint.z)}
                  stroke="#38bdf8"
                  strokeWidth={1.6}
                  strokeDasharray="3 2"
                />
                <circle
                  cx={toSvgX(gpsWaypoint.x)}
                  cy={toSvgZ(gpsWaypoint.z)}
                  r={3.8}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={1.4}
                />
              </g>
            )}

            {/* Player marker */}
            {minimap.onFoot || minimap.insideBuilding ? (
              <circle cx={px} cy={py} r={3.2} fill="#f7f2e8" stroke="#142029" strokeWidth={1.1} />
            ) : (
              <polygon
                points={`${tip} ${left} ${right}`}
                fill="#f4c44e"
                stroke="#142029"
                strokeWidth={1}
                strokeLinejoin="round"
              />
            )}
          </svg>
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
}
