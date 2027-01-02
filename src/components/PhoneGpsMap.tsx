import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getCityLayout,
  JAMMU_STATION_X,
  RAIL_TRACK_Z,
  SRINAGAR_STATION_X,
} from '../game/cityLayout';
import {
  getStateAtX,
  INDIAN_STATES,
  NATIONAL_RAIL_END_X,
  StateId,
} from '../game/indiaStates';
import { drawPeninsulaBackdrop } from '../game/peninsulaMap';
import type { AddressCategory, GpsWaypoint, HudSnapshot } from '../game/types';
import {
  AddressEntry,
  formatDistanceMeters,
  getAddressEntriesForState,
  getAllAddressEntries,
  getColonyZonesForState,
  searchAddressDirectory,
} from '../game/worldAddresses';

interface PhoneGpsMapProps {
  snap: HudSnapshot;
  hindi?: boolean;
  onSetGpsWaypoint: (wp: GpsWaypoint) => void;
  onClearGpsWaypoint: () => void;
}

const CATEGORY_FILTERS: Array<{ id: AddressCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'shop', label: 'Shops' },
  { id: 'hospital', label: 'Hospitals' },
  { id: 'airport', label: 'Airports' },
  { id: 'station', label: 'Trains' },
  { id: 'bus_stand', label: 'Bus Stands' },
  { id: 'park', label: 'Parks' },
  { id: 'zoo', label: 'Zoos' },
  { id: 'public', label: 'Public' },
  { id: 'house', label: 'Houses' },
];

const CATEGORY_STYLE: Record<
  AddressCategory,
  { color: string; stroke: string; label: string }
> = {
  shop: { color: '#f59e0b', stroke: '#451a03', label: 'Shop' },
  hospital: { color: '#ef4444', stroke: '#450a0a', label: 'Hospital' },
  airport: { color: '#38bdf8', stroke: '#082f49', label: 'Airport' },
  station: { color: '#eab308', stroke: '#422006', label: 'Railway Station' },
  bus_stand: { color: '#fb923c', stroke: '#431407', label: 'Bus Stand' },
  park: { color: '#22c55e', stroke: '#052e16', label: 'Park' },
  zoo: { color: '#84cc16', stroke: '#1a2e05', label: 'Zoo' },
  public: { color: '#a78bfa', stroke: '#2e1065', label: 'Public Building' },
  house: { color: '#60a5fa', stroke: '#172554', label: 'House' },
};

const MIN_ZOOM = 0.008;
const MAX_ZOOM = 2.6;

function clampZoom(z: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
}

function getShopGlyph(subType: string): string {
  const s = subType.toLowerCase();
  if (s.includes('pharm')) return '+';
  if (s.includes('bak')) return 'Bk';
  if (s.includes('kirana') || s.includes('grocery')) return 'Kr';
  if (s.includes('veg') || s.includes('fruit')) return 'Fr';
  if (s.includes('cloth')) return 'Cl';
  if (s.includes('elec')) return 'El';
  if (s.includes('hard')) return 'Hw';
  if (s.includes('super')) return 'Sm';
  if (s.includes('mall')) return 'Ml';
  if (s.includes('rest') || s.includes('cafe') || s.includes('food')) return 'Fd';
  if (s.includes('mech') || s.includes('auto')) return 'Mc';
  if (s.includes('barber')) return 'Br';
  if (s.includes('armory')) return 'Ar';
  return 'Sh';
}

interface ClusteredPin {
  primary: AddressEntry;
  count: number;
  mx: number;
  my: number;
}

function clusterVisibleEntries(
  entries: AddressEntry[],
  cssW: number,
  cssH: number,
  centerX: number,
  centerZ: number,
  zoom: number,
  selectedId: string | undefined,
  routedId: string | undefined,
  minSepPx = 20,
): ClusteredPin[] {
  const clusters: ClusteredPin[] = [];
  const pinned: ClusteredPin[] = [];
  const sepSq = minSepPx * minSepPx;

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const mx = cssW * 0.5 + (entry.x - centerX) * zoom;
    const my = cssH * 0.5 + (entry.z - centerZ) * zoom;
    if (mx < -18 || mx > cssW + 18 || my < -18 || my > cssH + 18) continue;

    if (entry.id === selectedId || entry.id === routedId) {
      pinned.push({ primary: entry, count: 1, mx, my });
      continue;
    }

    let merged = false;
    for (let j = 0; j < clusters.length; j++) {
      const c = clusters[j];
      const dx = mx - c.mx;
      const dy = my - c.my;
      if (dx * dx + dy * dy < sepSq) {
        c.count++;
        merged = true;
        break;
      }
    }
    if (!merged) {
      clusters.push({ primary: entry, count: 1, mx, my });
    }
  }
  for (let i = 0; i < pinned.length; i++) clusters.push(pinned[i]);
  return clusters;
}

export function PhoneGpsMap({
  snap,
  hindi = false,
  onSetGpsWaypoint,
  onClearGpsWaypoint,
}: PhoneGpsMapProps) {
  const t = (en: string, hi: string) => (hindi ? hi : en);
  const staticCity = useMemo(() => getCityLayout(1), []);
  const allEntries = useMemo(() => getAllAddressEntries(), []);

  const playerX = snap.minimap.playerX;
  const playerZ = snap.minimap.playerZ;
  const playerYaw = snap.minimap.playerYaw;

  const [expanded, setExpanded] = useState(false);
  const [followPlayer, setFollowPlayer] = useState(true);
  const [centerX, setCenterX] = useState(playerX);
  const [centerZ, setCenterZ] = useState(playerZ);
  const [zoom, setZoom] = useState(0.38);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<AddressCategory | 'all'>('all');
  const [scope, setScope] = useState<'state' | 'all'>('state');
  const [selectedEntry, setSelectedEntry] = useState<AddressEntry | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    movedPx: number;
  } | null>(null);

  useEffect(() => {
    if (followPlayer) {
      setCenterX(playerX);
      setCenterZ(playerZ);
    }
  }, [followPlayer, playerX, playerZ]);

  const activeState = useMemo(() => getStateAtX(centerX), [centerX]);
  const playerState = useMemo(() => getStateAtX(playerX), [playerX]);

  const searchResults = useMemo(
    () =>
      searchAddressDirectory(
        query,
        playerX,
        playerZ,
        categoryFilter,
        scope === 'state' ? playerState.id : 'all',
        expanded ? 80 : 45,
      ),
    [query, playerX, playerZ, categoryFilter, scope, playerState.id, expanded],
  );

  // Determine entries visible on the map at the current pan & zoom
  const visibleMapEntries = useMemo(() => {
    if (zoom < 0.03) {
      // All-India scale: show major transit hubs, parks, zoos, and searched/selected entries
      return allEntries.filter(
        (e) =>
          (categoryFilter === 'all' || e.category === categoryFilter) &&
          (e.category === 'airport' ||
            e.category === 'station' ||
            e.category === 'zoo' ||
            e.id === selectedEntry?.id ||
            e.id === snap.gpsWaypoint?.id),
      );
    }

    const activeIdx = INDIAN_STATES.findIndex((s) => s.id === activeState.id);
    const nearbyStateIds = new Set<StateId>();
    for (let i = Math.max(0, activeIdx - 1); i <= Math.min(INDIAN_STATES.length - 1, activeIdx + 1); i++) {
      nearbyStateIds.add(INDIAN_STATES[i].id);
    }

    const list: AddressEntry[] = [];
    for (const sid of nearbyStateIds) {
      for (const e of getAddressEntriesForState(sid)) {
        if (categoryFilter !== 'all' && e.category !== categoryFilter) continue;
        if (
          e.category === 'house' &&
          zoom < 0.42 &&
          categoryFilter !== 'house' &&
          e.id !== selectedEntry?.id &&
          e.id !== snap.gpsWaypoint?.id
        ) {
          continue;
        }
        list.push(e);
      }
    }
    return list;
  }, [allEntries, activeState.id, zoom, categoryFilter, selectedEntry?.id, snap.gpsWaypoint?.id]);

  const lastDrawRef = useRef(0);

  // Draw interactive Canvas 2D map (throttled when auto-following so it never stalls the main thread)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const now = performance.now();
    if (followPlayer && now - lastDrawRef.current < 180) return;
    lastDrawRef.current = now;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(160, canvas.clientWidth);
    const cssH = Math.max(140, canvas.clientHeight);
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    const toPxX = (wx: number) => cssW * 0.5 + (wx - centerX) * zoom;
    const toPxY = (wz: number) => cssH * 0.5 + (wz - centerZ) * zoom;
    const toLen = (meters: number) => meters * zoom;

    // 1. Real Indian Peninsula terrain, Himalayas/northern borders & surrounding seas
    drawPeninsulaBackdrop(ctx, cssW, cssH, toPxX, toPxY, true, true);

    // 1b. Clear dashed outline of the playable world bounds against surrounding ocean
    {
      const bx1 = toPxX(-2400);
      const bx2 = toPxX(4800);
      const by1 = toPxY(-2360);
      const by2 = toPxY(540);
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = Math.max(1.2, Math.min(2.2, zoom * 6));
      ctx.setLineDash([7, 5]);
      ctx.strokeRect(bx1, by1, bx2 - bx1, by2 - by1);
      ctx.setLineDash([]);
      if (bx2 - bx1 > 70) {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.font = '700 8px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('PLAYABLE MAP BOUNDARY', Math.max(6, bx1 + 5), Math.max(12, by1 + 11));
      }
      ctx.restore();
    }

    // 2. State territory blocks & labels
    for (const st of INDIAN_STATES) {
      const sx = toPxX(st.centerX);
      if (sx < -cssW || sx > cssW * 2) continue;

      if (zoom < 0.14) {
        const bw = Math.max(12, toLen(st.id === 'jk' ? 2400 : 880));
        const bh = Math.max(16, toLen(900));
        const bx = sx - bw * 0.5;
        const by = toPxY(-50) - bh * 0.5;
        ctx.fillStyle = `${st.mapColor}22`;
        ctx.strokeStyle = `${st.mapColor}88`;
        ctx.lineWidth = 1;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx, by, bw, bh);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = zoom < 0.025 ? '600 8px sans-serif' : '600 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(zoom < 0.025 ? st.name.slice(0, 3).toUpperCase() : st.name, sx, by - 4);
      }
    }

    // 3. Colony & Sector boundaries
    if (zoom >= 0.07) {
      const activeIdx = INDIAN_STATES.findIndex((s) => s.id === activeState.id);
      for (let i = Math.max(0, activeIdx - 1); i <= Math.min(INDIAN_STATES.length - 1, activeIdx + 1); i++) {
        const zones = getColonyZonesForState(INDIAN_STATES[i].id);
        for (const z of zones) {
          const x1 = toPxX(z.minX);
          const y1 = toPxY(z.minZ);
          const w = toLen(z.maxX - z.minX);
          const h = toLen(z.maxZ - z.minZ);
          if (x1 + w < 0 || x1 > cssW || y1 + h < 0 || y1 > cssH) continue;

          ctx.save();
          ctx.fillStyle = `${z.accentColor}12`;
          ctx.strokeStyle = `${z.accentColor}70`;
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 3]);
          ctx.fillRect(x1, y1, w, h);
          ctx.strokeRect(x1, y1, w, h);
          ctx.restore();

          if (w > 28) {
            ctx.fillStyle = z.accentColor;
            ctx.font = '600 9px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(z.shortName, x1 + 4, y1 + 11);
          }
        }
      }
    }

    // 4. J&K detailed geography (lakes, parks, runways, roads) & other state hubs
    if (zoom >= 0.04) {
      // Lakes
      ctx.fillStyle = '#256f8a';
      for (const lk of staticCity.lakes) {
        const lx = toPxX(lk.cx - lk.w * 0.5);
        const ly = toPxY(lk.cz - lk.d * 0.5);
        const lw = toLen(lk.w);
        const ld = toLen(lk.d);
        if (lx + lw < 0 || lx > cssW || ly + ld < 0 || ly > cssH) continue;
        ctx.fillRect(lx, ly, Math.max(2, lw), Math.max(2, ld));
      }

      // Parks
      for (const pk of staticCity.parks) {
        const px0 = toPxX(pk.cx - pk.w * 0.5);
        const py0 = toPxY(pk.cz - pk.d * 0.5);
        const pw = toLen(pk.w);
        const pd = toLen(pk.d);
        if (px0 + pw < 0 || px0 > cssW || py0 + pd < 0 || py0 > cssH) continue;
        ctx.fillStyle = pk.isJammu ? '#3f6a34' : '#264f3e';
        ctx.fillRect(px0, py0, Math.max(2, pw), Math.max(2, pd));
      }

      // Roads
      for (const r of staticCity.roads) {
        const rx = toPxX(r.cx - r.w * 0.5);
        const ry = toPxY(r.cz - r.d * 0.5);
        const rw = Math.max(1.5, toLen(r.w));
        const rd = Math.max(1.5, toLen(r.d));
        if (rx + rw < 0 || rx > cssW || ry + rd < 0 || ry > cssH) continue;
        ctx.fillStyle = r.isBridge ? '#94a3b8' : r.isHighway ? '#64748b' : '#475569';
        ctx.fillRect(rx, ry, rw, rd);
      }

      // Non-JK state urban hub roads
      for (const st of INDIAN_STATES) {
        if (st.id === 'jk') continue;
        const hx = toPxX(st.centerX);
        if (hx < -300 || hx > cssW + 300) continue;
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = Math.max(2, toLen(14));
        ctx.beginPath();
        ctx.moveTo(toPxX(st.centerX - 240), toPxY(0));
        ctx.lineTo(toPxX(st.centerX + 240), toPxY(0));
        ctx.moveTo(hx, toPxY(-260));
        ctx.lineTo(hx, toPxY(160));
        ctx.stroke();
      }

      // Airports runways
      for (const ap of staticCity.airports) {
        const ax = toPxX(ap.cx - ap.runwayLen * 0.5);
        const ay = toPxY(ap.cz - 12);
        const aw = toLen(ap.runwayLen);
        const ah = Math.max(3, toLen(24));
        if (ax + aw < 0 || ax > cssW || ay + ah < 0 || ay > cssH) continue;
        ctx.fillStyle = '#64748b';
        ctx.fillRect(ax, ay, aw, ah);
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(ax, ay, aw, ah);
      }
    }

    // 5. National Railway Track + Express Train
    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(toPxX(SRINAGAR_STATION_X), toPxY(RAIL_TRACK_Z));
    ctx.lineTo(toPxX(zoom < 0.05 ? NATIONAL_RAIL_END_X : Math.max(JAMMU_STATION_X, centerX + 1500)), toPxY(RAIL_TRACK_Z));
    ctx.stroke();
    ctx.restore();

    const trX = toPxX(snap.minimap.trainX);
    const trY = toPxY(snap.minimap.trainZ);
    if (trX >= -20 && trX <= cssW + 20 && trY >= -20 && trY <= cssH + 20) {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.fillRect(trX - 5, trY - 2.5, 10, 5);
      ctx.strokeRect(trX - 5, trY - 2.5, 10, 5);
    }

    // 6. Live Buses, Matadors, JCB
    if (zoom >= 0.05) {
      for (const v of snap.minimap.vehicles) {
        if (v.isActive) continue;
        if (v.kind !== 'bus' && v.kind !== 'matador' && v.kind !== 'jcb') continue;
        const vx = toPxX(v.x);
        const vy = toPxY(v.z);
        if (vx < -10 || vx > cssW + 10 || vy < -10 || vy > cssH + 10) continue;
        ctx.fillStyle = v.kind === 'bus' ? '#2dd4bf' : v.kind === 'matador' ? '#fb923c' : '#f4c44e';
        ctx.fillRect(vx - 2.5, vy - 2.5, 5, 5);
      }
    }

    // 7. GPS Route Line (Player -> Active Waypoint)
    if (snap.gpsWaypoint) {
      const pScreenX = toPxX(playerX);
      const pScreenY = toPxY(playerZ);
      const wScreenX = toPxX(snap.gpsWaypoint.x);
      const wScreenY = toPxY(snap.gpsWaypoint.z);

      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(pScreenX, pScreenY);
      ctx.lineTo(wScreenX, wScreenY);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(wScreenX, wScreenY, 10, 0, Math.PI * 2);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 8. Category Landmark Markers & Clustered Addresses (>= 20px screen separation)
    const clusteredPins = clusterVisibleEntries(
      visibleMapEntries,
      cssW,
      cssH,
      centerX,
      centerZ,
      zoom,
      selectedEntry?.id,
      snap.gpsWaypoint?.id,
      20,
    );
    for (const cluster of clusteredPins) {
      const entry = cluster.primary;
      const mx = cluster.mx;
      const my = cluster.my;

      const style = CATEGORY_STYLE[entry.category];
      const isSelected = selectedEntry?.id === entry.id || snap.gpsWaypoint?.id === entry.id;
      const r = isSelected ? 7.5 : entry.category === 'house' ? 3.8 : 5.5;

      ctx.save();
      if (isSelected) {
        ctx.beginPath();
        ctx.arc(mx, my, r + 4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.fill();
      }

      ctx.fillStyle = style.color;
      ctx.strokeStyle = isSelected ? '#ffffff' : style.stroke;
      ctx.lineWidth = isSelected ? 1.8 : 1;

      if (entry.category === 'shop') {
        ctx.fillRect(mx - r, my - r, r * 2, r * 2);
        ctx.strokeRect(mx - r, my - r, r * 2, r * 2);
        if (zoom >= 0.22) {
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 6.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(getShopGlyph(entry.subType ?? ''), mx, my + 0.5);
        }
      } else if (entry.category === 'hospital') {
        ctx.fillRect(mx - r, my - r, r * 2, r * 2);
        ctx.strokeRect(mx - r, my - r, r * 2, r * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(mx - 1.2, my - r * 0.65, 2.4, r * 1.3);
        ctx.fillRect(mx - r * 0.65, my - 1.2, r * 1.3, 2.4);
      } else if (entry.category === 'airport') {
        ctx.beginPath();
        ctx.moveTo(mx, my - r - 1);
        ctx.lineTo(mx + r + 1, my);
        ctx.lineTo(mx, my + r + 1);
        ctx.lineTo(mx - r - 1, my);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (entry.category === 'station' || entry.category === 'bus_stand') {
        ctx.beginPath();
        ctx.roundRect(mx - r, my - r * 0.85, r * 2, r * 1.7, 2);
        ctx.fill();
        ctx.stroke();
        if (zoom >= 0.16) {
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 6.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(entry.category === 'station' ? 'R' : 'B', mx, my + 0.5);
        }
      } else if (entry.category === 'house') {
        ctx.beginPath();
        ctx.moveTo(mx, my - r);
        ctx.lineTo(mx + r, my);
        ctx.lineTo(mx + r * 0.75, my + r * 0.85);
        ctx.lineTo(mx - r * 0.75, my + r * 0.85);
        ctx.lineTo(mx - r, my);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (cluster.count > 1 && !isSelected) {
        const bx = mx + r + 2;
        const by = my - r - 2;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(bx, by, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 7px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${Math.min(99, cluster.count)}`, bx, by + 0.4);
      }

      if (isSelected || (zoom >= 0.58 && entry.category !== 'house') || (zoom >= 0.85 && entry.category === 'house')) {
        ctx.fillStyle = '#f8fafc';
        ctx.font = isSelected ? 'bold 10px sans-serif' : '500 8.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const tag = entry.category === 'house' ? entry.buildingNo : `${entry.buildingNo} · ${entry.name.slice(0, 18)}`;
        ctx.fillText(tag, mx, my + r + 3);
      }
      ctx.restore();
    }

    // 9. Live Player Heading Arrow
    const px = toPxX(playerX);
    const py = toPxY(playerZ);
    const fx = Math.sin(playerYaw);
    const fy = Math.cos(playerYaw);
    const rx = fy;
    const ry = -fx;
    ctx.beginPath();
    ctx.moveTo(px + fx * 8, py + fy * 8);
    ctx.lineTo(px - fx * 5 - rx * 4.8, py - fy * 5 - ry * 4.8);
    ctx.lineTo(px - fx * 5 + rx * 4.8, py - fy * 5 + ry * 4.8);
    ctx.closePath();
    ctx.fillStyle = '#fbbf24';
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
  }, [
    activeState.id,
    centerX,
    centerZ,
    expanded,
    playerX,
    playerYaw,
    playerZ,
    selectedEntry?.id,
    snap.gpsWaypoint,
    snap.minimap.trainX,
    snap.minimap.trainZ,
    snap.minimap.vehicles,
    staticCity,
    visibleMapEntries,
    zoom,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      movedPx: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d || !d.active || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    d.movedPx += Math.hypot(dx, dy);
    if (d.movedPx > 4) {
      setFollowPlayer(false);
      setCenterX((prev) => prev - dx / zoom);
      setCenterZ((prev) => prev - dy / zoom);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || d.movedPx >= 6) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const tapX = e.clientX - rect.left;
    const tapY = e.clientY - rect.top;
    const cssW = rect.width;
    const cssH = rect.height;

    const clusters = clusterVisibleEntries(
      visibleMapEntries,
      cssW,
      cssH,
      centerX,
      centerZ,
      zoom,
      selectedEntry?.id,
      snap.gpsWaypoint?.id,
      20,
    );
    let best: ClusteredPin | null = null;
    let bestPx = 18;
    for (const c of clusters) {
      const distPx = Math.hypot(c.mx - tapX, c.my - tapY);
      if (distPx < bestPx) {
        bestPx = distPx;
        best = c;
      }
    }
    if (best) {
      if (best.count > 1 && zoom < 1.1) {
        setFollowPlayer(false);
        setCenterX(best.primary.x);
        setCenterZ(best.primary.z);
        setZoom((z) => clampZoom(z * 1.75));
      }
      setSelectedEntry(best.primary);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.25 : 0.8;
    setZoom((z) => clampZoom(z * factor));
  };

  const focusEntryOnMap = (entry: AddressEntry) => {
    setFollowPlayer(false);
    setCenterX(entry.x);
    setCenterZ(entry.z);
    setZoom((z) => Math.max(z, entry.category === 'house' ? 0.95 : 0.45));
    setSelectedEntry(entry);
  };

  const selectedDistM = selectedEntry
    ? Math.round(Math.hypot(selectedEntry.x - playerX, selectedEntry.z - playerZ))
    : 0;
  const isSelectedRouted =
    Boolean(selectedEntry && snap.gpsWaypoint && selectedEntry.id === snap.gpsWaypoint.id);

  const mapContent = (
    <div
      className={
        expanded
          ? 'flex h-full w-full flex-col gap-3 rounded-2xl border border-[#334155] bg-[#0b1220] p-4 text-[#f8fafc] shadow-2xl'
          : 'flex flex-col gap-2 text-[#f8fafc]'
      }
    >
      {/* Header row */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-xs font-bold text-[#4ade80]">
            {t('GPS Maps & Directory', 'जीपीएस नक्शा और पता')}
          </div>
          <div className="truncate text-[10px] text-[#94a3b8]">
            {snap.currentColonyName} · {activeState.name}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="cursor-pointer rounded-md bg-[#1e293b] px-2 py-1 text-[10px] font-semibold whitespace-nowrap text-[#fde68a] hover:bg-[#334155]"
          >
            {expanded ? 'Dock' : 'Expand'}
          </button>
        </div>
      </div>

      {/* Main Split on expanded / Stacked inside phone */}
      <div className={expanded ? 'grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[1.55fr_1fr]' : 'flex flex-col gap-2'}>
        {/* Left/Top: Zoomable Map Canvas + Zoom Controls + Selected Pin Card */}
        <div className="flex min-h-0 flex-col gap-2">
          <div className={`relative overflow-hidden rounded-xl border border-[#334155] bg-[#0a486e] ${expanded ? 'min-h-[300px] flex-1' : 'h-[192px]'}`}>
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onWheel={handleWheel}
              className="h-full w-full touch-none cursor-grab active:cursor-grabbing"
              aria-label="Interactive GPS Map"
            />
            <div className="pointer-events-none absolute top-2 left-2 rounded-md bg-[#09121b]/85 px-2 py-0.5 font-mono text-[9px] text-[#cbd5e1] tabular-nums">
              {zoom < 0.03 ? 'All India' : zoom < 0.25 ? 'State / City' : 'Colony / Street'} · Drag to pan
            </div>
            <div className="absolute right-2 bottom-2 flex flex-col gap-1">
              <button
                type="button"
                onClick={() => setZoom((z) => clampZoom(z * 1.45))}
                aria-label="Zoom in map"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#334155] bg-[#0f172a]/92 text-sm font-bold text-white hover:bg-[#1e293b]"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => clampZoom(z * 0.68))}
                aria-label="Zoom out map"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#334155] bg-[#0f172a]/92 text-sm font-bold text-white hover:bg-[#1e293b]"
              >
                −
              </button>
            </div>
          </div>

          {/* Map Icon Legend (clean unboxed typographic row) */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[9px] text-[#94a3b8]">
            <span><b className="text-[#f59e0b]">■</b> Shop</span>
            <span><b className="text-[#ef4444]">+</b> Hospital</span>
            <span><b className="text-[#38bdf8]">◆</b> Airport</span>
            <span><b className="text-[#eab308]">■</b> Train</span>
            <span><b className="text-[#fb923c]">■</b> Bus</span>
            <span><b className="text-[#22c55e]">●</b> Park</span>
            <span><b className="text-[#84cc16]">●</b> Zoo</span>
            <span><b className="text-[#a78bfa]">●</b> Public</span>
            <span><b className="text-[#60a5fa]">▲</b> House</span>
          </div>

          {/* Selected Location Card */}
          {selectedEntry && (
            <div className="rounded-xl border border-[#38bdf8]/45 bg-[#0f1c2b] p-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-white">
                    {selectedEntry.name}
                  </div>
                  <div className="text-[10px] text-[#94a3b8]">
                    {CATEGORY_STYLE[selectedEntry.category].label} · {selectedEntry.subType}
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-bold text-[#38bdf8] tabular-nums">
                  {formatDistanceMeters(selectedDistM)}
                </span>
              </div>
              <div className="mt-1 text-[10px] leading-snug text-[#bae6fd]">
                {selectedEntry.fullAddress}
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                {isSelectedRouted ? (
                  <button
                    type="button"
                    onClick={onClearGpsWaypoint}
                    className="flex-1 cursor-pointer rounded-lg border border-[#fb7185]/50 bg-[#4c0519] px-2.5 py-1.5 text-[10px] font-semibold text-[#ffe4e6] hover:bg-[#881337]"
                  >
                    Clear Active Route
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSetGpsWaypoint(selectedEntry)}
                    className="flex-1 cursor-pointer rounded-lg bg-[#38bdf8] px-2.5 py-1.5 text-[10px] font-bold text-[#082f49] hover:bg-[#7dd3fc]"
                  >
                    Set GPS Route
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedEntry(null)}
                  className="cursor-pointer rounded-lg bg-[#1e293b] px-2.5 py-1.5 text-[10px] font-semibold text-[#cbd5e1] hover:bg-[#334155]"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right/Bottom: Address Search, Category Filter & Directory List */}
        <div className="flex min-h-0 flex-col gap-2">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('Search Shop No., House No., colony, state...', 'दुकान, मकान, कॉलोनी या राज्य खोजें...')}
              className="min-w-0 flex-1 rounded-lg border border-[#334155] bg-[#16222c] px-2.5 py-1.5 text-[11px] text-white placeholder-[#64748b] outline-none focus:border-[#38bdf8]"
            />
            <button
              type="button"
              onClick={() => setScope((s) => (s === 'state' ? 'all' : 'state'))}
              className={`shrink-0 cursor-pointer rounded-lg border px-2 py-1.5 text-[10px] font-semibold whitespace-nowrap ${
                scope === 'all'
                  ? 'border-[#38bdf8] bg-[#0c4a6e] text-[#e0f2fe]'
                  : 'border-[#334155] bg-[#1e293b] text-[#cbd5e1]'
              }`}
            >
              {scope === 'all' ? 'All India' : 'This State'}
            </button>
          </div>

          <div className="flex gap-1 overflow-x-auto pb-0.5">
            {CATEGORY_FILTERS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`shrink-0 cursor-pointer rounded-md px-2 py-1 text-[10px] font-semibold whitespace-nowrap ${
                  categoryFilter === cat.id
                    ? 'bg-[#4ade80] text-[#052e16]'
                    : 'bg-[#1e293b] text-[#cbd5e1] hover:bg-[#334155]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className={`flex flex-col gap-1 overflow-y-auto pr-0.5 ${expanded ? 'min-h-0 flex-1' : 'max-h-[156px]'}`}>
            {searchResults.length === 0 ? (
              <div className="rounded-lg border border-[#334155] bg-[#16222c] px-3 py-3 text-center text-[11px] text-[#94a3b8]">
                No matching address or landmark found. Try switching to All India or clearing filters.
              </div>
            ) : (
              searchResults.map(({ entry, distanceM }) => {
                const st = CATEGORY_STYLE[entry.category];
                const isRouted = snap.gpsWaypoint?.id === entry.id;
                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 ${
                      isRouted
                        ? 'border-[#38bdf8] bg-[#0c4a6e]/40'
                        : 'border-[#1e293b] bg-[#131d29] hover:border-[#334155]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => focusEntryOnMap(entry)}
                      className="min-w-0 flex-1 cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="inline-block h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: st.color }}
                        />
                        <span className="truncate text-[11px] font-semibold text-white">
                          {entry.name}
                        </span>
                      </div>
                      <div className="truncate text-[9.5px] text-[#94a3b8]">
                        {entry.fullAddress}
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="font-mono text-[10px] font-semibold text-[#cbd5e1] tabular-nums">
                        {formatDistanceMeters(distanceM)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          focusEntryOnMap(entry);
                          onSetGpsWaypoint(entry);
                        }}
                        className="cursor-pointer rounded bg-[#38bdf8]/18 px-2 py-1 text-[9.5px] font-bold text-[#38bdf8] hover:bg-[#38bdf8] hover:text-[#082f49]"
                      >
                        {isRouted ? 'Active' : 'Go'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (expanded) {
    return (
      <div
        className="pointer-events-auto fixed inset-3 z-50 sm:inset-6"
        onClick={(e) => e.stopPropagation()}
      >
        {mapContent}
      </div>
    );
  }

  return mapContent;
}
