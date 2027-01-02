import type { AABB } from './deterministicPhysics';
import type { VehicleKind } from '../types';

export const WORKER_HEADER_FLOATS = 8;
export const WORKER_VEHICLE_STRIDE = 10;
export const WORKER_CROWD_STRIDE = 4;

export type PhysicsBackendStatus = 'initializing' | 'rapier_worker' | 'fallback';

export interface WorkerVehicleRegistration {
  index: number;
  kind: VehicleKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  halfW: number;
  halfD: number;
  height: number;
  mass: number;
  wheelRadius: number;
  isActive: boolean;
}

export interface WorkerCrowdRegistration {
  index: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  axis: 'x' | 'z';
  min: number;
  max: number;
  dir: number;
}

/**
 * Zero-allocation binary bridge between the main rendering loop and
 * `physics.worker.ts` (Rapier3D Wasm). Falls back cleanly to synchronous
 * main-thread physics if Worker or Wasm initialization is unavailable.
 */
export class PhysicsWorkerBridge {
  private worker: Worker | null = null;
  private status: PhysicsBackendStatus = 'initializing';
  private rapierVersion = '';
  private latestFrame: Float32Array | null = null;
  private vehicleCount = 0;
  private crowdCount = 0;
  private pendingObstacles: AABB[] | null = null;
  private pendingVehicles: WorkerVehicleRegistration[] | null = null;
  private pendingCrowd: WorkerCrowdRegistration[] | null = null;
  private inputCooldownAccum = 0;
  private workerBusy = false;
  private lastSendMs = 0;

  constructor(
    workerFactory: () => Worker,
    bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
    lakes: AABB[],
    oceanStartZ: number,
  ) {
    try {
      const w = workerFactory();
      this.worker = w;
      w.onmessage = (ev: MessageEvent<Float32Array | { type: string; version?: string; message?: string }>) => {
        const data = ev.data;
        if (data instanceof Float32Array) {
          this.workerBusy = false;
          // Ping-pong previous buffer back to the worker to eliminate GC churn
          if (this.latestFrame) {
            const prev = this.latestFrame;
            this.worker?.postMessage({ type: 'returnBuffer', buffer: prev.buffer }, [prev.buffer]);
          }
          this.latestFrame = data;
          return;
        }
        if (data?.type === 'ready') {
          this.workerBusy = false;
          this.status = 'rapier_worker';
          this.rapierVersion = data.version ?? '';
          if (this.pendingObstacles) {
            w.postMessage({ type: 'setObstacles', boxes: this.pendingObstacles });
            this.pendingObstacles = null;
          }
          if (this.pendingVehicles) {
            w.postMessage({ type: 'syncVehicles', vehicles: this.pendingVehicles });
            this.pendingVehicles = null;
          }
          if (this.pendingCrowd) {
            w.postMessage({ type: 'syncCrowd', npcs: this.pendingCrowd });
            this.pendingCrowd = null;
          }
        } else if (data?.type === 'error') {
          this.workerBusy = false;
          this.status = 'fallback';
          this.worker?.terminate();
          this.worker = null;
        }
      };
      w.onerror = () => {
        this.workerBusy = false;
        this.status = 'fallback';
        this.worker?.terminate();
        this.worker = null;
      };
      w.postMessage({ type: 'init', bounds, lakes, oceanStartZ });
    } catch {
      this.status = 'fallback';
      this.worker = null;
    }
  }

  public getStatus(): PhysicsBackendStatus {
    return this.status;
  }

  public getBackendLabel(): string {
    if (this.status === 'rapier_worker') {
      return this.rapierVersion ? `Rapier3D ${this.rapierVersion} (Worker)` : 'Rapier3D Wasm (Worker)';
    }
    return this.status === 'initializing' ? 'Rapier3D Initializing…' : 'Main Thread (Fallback)';
  }

  public isReady(): boolean {
    return this.status === 'rapier_worker' && this.worker !== null;
  }

  public setObstacles(boxes: AABB[]): void {
    const compact = boxes.slice(0, 1200);
    if (this.status === 'rapier_worker' && this.worker) {
      this.worker.postMessage({ type: 'setObstacles', boxes: compact });
    } else if (this.status === 'initializing') {
      this.pendingObstacles = compact;
    }
  }

  public syncVehicles(vehicles: WorkerVehicleRegistration[]): void {
    this.vehicleCount = vehicles.length;
    if (this.status === 'rapier_worker' && this.worker) {
      this.worker.postMessage({ type: 'syncVehicles', vehicles });
    } else if (this.status === 'initializing') {
      this.pendingVehicles = vehicles;
    }
  }

  public syncCrowd(npcs: WorkerCrowdRegistration[]): void {
    this.crowdCount = npcs.length;
    if (this.status === 'rapier_worker' && this.worker) {
      this.worker.postMessage({ type: 'syncCrowd', npcs });
    } else if (this.status === 'initializing') {
      this.pendingCrowd = npcs;
    }
  }

  public sendStepInput(
    dt: number,
    playerX: number,
    playerY: number,
    playerZ: number,
    playerVx: number,
    playerVy: number,
    playerVz: number,
    activeVehicleIndex: number,
    throttle: number,
    steer: number,
    boosting: boolean,
    altitudeM: number,
    surfaceGrip: number,
    damageRatio: number,
    vehicleSyncX?: number,
    vehicleSyncY?: number,
    vehicleSyncZ?: number,
    vehicleSyncYaw?: number,
    vehicleSyncSpeed?: number,
  ): void {
    if (!this.worker || this.status !== 'rapier_worker') return;
    const nowMs = performance.now();
    // Strict request-acknowledge handshake: never queue another step until the worker replies
    // (with a 2000ms safety reset in case a message is ever dropped).
    if (this.workerBusy && nowMs - this.lastSendMs < 2000) return;
    this.inputCooldownAccum += dt;
    if (this.inputCooldownAccum < 1 / 65) return;
    this.inputCooldownAccum = 0;
    this.workerBusy = true;
    this.lastSendMs = nowMs;
    this.worker.postMessage({
      type: 'stepInput',
      dt,
      playerX,
      playerY,
      playerZ,
      playerVx,
      playerVy,
      playerVz,
      activeVehicleIndex,
      throttle,
      steer,
      boosting,
      altitudeM,
      surfaceGrip,
      damageRatio,
      vehicleSyncX,
      vehicleSyncY,
      vehicleSyncZ,
      vehicleSyncYaw,
      vehicleSyncSpeed,
    });
  }

  public isPlayerGrounded(): boolean | null {
    const f = this.latestFrame;
    if (!f || f.length < WORKER_HEADER_FLOATS) return null;
    return f[6] > 0.5;
  }

  public getVehicleCount(): number {
    return this.vehicleCount;
  }

  public getCrowdCount(): number {
    return this.crowdCount;
  }

  public getLatestVehicleSpeed(index: number): number | null {
    const f = this.latestFrame;
    if (!f) return null;
    const count = f[7];
    if (index < 0 || index >= count) return null;
    const base = WORKER_HEADER_FLOATS + index * WORKER_VEHICLE_STRIDE;
    if (base + WORKER_VEHICLE_STRIDE > f.length) return null;
    return f[base + 8];
  }

  public readVehicleTransform(
    index: number,
    out: { x: number; y: number; z: number; qx: number; qy: number; qz: number; qw: number; wheelSpin: number; speed: number; yaw: number },
  ): boolean {
    const f = this.latestFrame;
    if (!f) return false;
    const count = f[7];
    if (index < 0 || index >= count) return false;
    const base = WORKER_HEADER_FLOATS + index * WORKER_VEHICLE_STRIDE;
    if (base + WORKER_VEHICLE_STRIDE > f.length) return false;
    out.x = f[base];
    out.y = f[base + 1];
    out.z = f[base + 2];
    out.qx = f[base + 3];
    out.qy = f[base + 4];
    out.qz = f[base + 5];
    out.qw = f[base + 6];
    out.wheelSpin = f[base + 7];
    out.speed = f[base + 8];
    out.yaw = f[base + 9];
    return true;
  }

  public readCrowdTransform(
    index: number,
    out: { x: number; y: number; z: number; yaw: number },
  ): boolean {
    const f = this.latestFrame;
    if (!f) return false;
    const vCount = f[7];
    const base = WORKER_HEADER_FLOATS + vCount * WORKER_VEHICLE_STRIDE + index * WORKER_CROWD_STRIDE;
    if (base + WORKER_CROWD_STRIDE > f.length) return false;
    out.x = f[base];
    out.y = f[base + 1];
    out.z = f[base + 2];
    out.yaw = f[base + 3];
    return true;
  }

  public dispose(): void {
    if (this.worker) {
      try {
        this.worker.postMessage({ type: 'dispose' });
      } catch {
        // ignore
      }
      this.worker.terminate();
      this.worker = null;
    }
    this.latestFrame = null;
    this.workerBusy = false;
    this.status = 'fallback';
  }
}
