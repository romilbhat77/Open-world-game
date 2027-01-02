export interface PerfMetrics {
  fps: number;
  frameMs: number;
  physicsMs: number;
  worldMs?: number;
  npcMs?: number;
  renderMs?: number;
  uiSyncMs?: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  activeObstacles: number;
  activeChunks: number;
  simPopulation: number;
  renderBackend: string;
  physicsBackend: string;
  watchdogCulprit?: string | null;
  watchdogCulpritMs?: number | null;
}

/**
 * Lightweight rolling EMA frame-time & renderer profiler.
 * Zero per-frame allocations after construction.
 */
export class PerfTracker {
  private emaFrameMs = 16.67;
  private emaPhysicsMs = 0.4;
  private emaWorldMs = 0.3;
  private emaNpcMs = 0.3;
  private emaRenderMs = 2.0;
  private emaUiSyncMs = 0.2;
  private lastSampleTime = 0;
  private cachedMetrics: PerfMetrics = {
    fps: 60,
    frameMs: 16.7,
    physicsMs: 0.4,
    worldMs: 0.3,
    npcMs: 0.3,
    renderMs: 2.0,
    uiSyncMs: 0.2,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    activeObstacles: 0,
    activeChunks: 0,
    simPopulation: 440_000_000,
    renderBackend: 'WebGL2',
    physicsBackend: 'Rapier3D Initializing…',
    watchdogCulprit: null,
    watchdogCulpritMs: null,
  };

  public recordFrame(
    frameMs: number,
    physicsMs: number,
    worldMs = 0,
    npcMs = 0,
    renderMs = 0,
    uiSyncMs = 0,
  ): void {
    const clampedFrame = Math.min(250, Math.max(0.5, frameMs));
    this.emaFrameMs = this.emaFrameMs * 0.9 + clampedFrame * 0.1;
    this.emaPhysicsMs = this.emaPhysicsMs * 0.88 + Math.min(50, physicsMs) * 0.12;
    this.emaWorldMs = this.emaWorldMs * 0.88 + Math.min(50, worldMs) * 0.12;
    this.emaNpcMs = this.emaNpcMs * 0.88 + Math.min(50, npcMs) * 0.12;
    this.emaRenderMs = this.emaRenderMs * 0.88 + Math.min(250, renderMs) * 0.12;
    this.emaUiSyncMs = this.emaUiSyncMs * 0.88 + Math.min(50, uiSyncMs) * 0.12;
  }

  public getMetrics(
    nowMs: number,
    rendererInfo: {
      render: { calls: number; triangles: number };
      memory: { geometries: number; textures: number };
    },
    activeObstacles: number,
    activeChunks: number,
    simPopulation: number,
    renderBackend = 'WebGL2',
    physicsBackend = 'Main Thread (Fallback)',
    watchdogCulprit: string | null = null,
    watchdogCulpritMs: number | null = null,
  ): PerfMetrics {
    if (nowMs - this.lastSampleTime >= 180) {
      this.lastSampleTime = nowMs;
      this.cachedMetrics.frameMs = Number(this.emaFrameMs.toFixed(1));
      this.cachedMetrics.physicsMs = Number(this.emaPhysicsMs.toFixed(2));
      this.cachedMetrics.worldMs = Number(this.emaWorldMs.toFixed(2));
      this.cachedMetrics.npcMs = Number(this.emaNpcMs.toFixed(2));
      this.cachedMetrics.renderMs = Number(this.emaRenderMs.toFixed(2));
      this.cachedMetrics.uiSyncMs = Number(this.emaUiSyncMs.toFixed(2));
      this.cachedMetrics.fps = Math.round(Math.min(240, 1000 / Math.max(1, this.emaFrameMs)));
      this.cachedMetrics.drawCalls = rendererInfo.render.calls;
      this.cachedMetrics.triangles = rendererInfo.render.triangles;
      this.cachedMetrics.geometries = rendererInfo.memory.geometries;
      this.cachedMetrics.textures = rendererInfo.memory.textures;
      this.cachedMetrics.activeObstacles = activeObstacles;
      this.cachedMetrics.activeChunks = activeChunks;
      this.cachedMetrics.simPopulation = simPopulation;
      this.cachedMetrics.renderBackend = renderBackend;
      this.cachedMetrics.physicsBackend = physicsBackend;
      this.cachedMetrics.watchdogCulprit = watchdogCulprit;
      this.cachedMetrics.watchdogCulpritMs =
        watchdogCulprit && typeof watchdogCulpritMs === 'number' && Number.isFinite(watchdogCulpritMs)
          ? Number(watchdogCulpritMs.toFixed(1))
          : null;
    }
    return this.cachedMetrics;
  }
}
