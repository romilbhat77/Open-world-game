export interface PerfMetrics {
  fps: number;
  frameMs: number;
  physicsMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  activeObstacles: number;
  activeChunks: number;
  simPopulation: number;
  renderBackend: string;
  physicsBackend: string;
}

/**
 * Lightweight rolling EMA frame-time & renderer profiler.
 * Zero per-frame allocations after construction.
 */
export class PerfTracker {
  private emaFrameMs = 16.67;
  private emaPhysicsMs = 0.4;
  private lastSampleTime = 0;
  private cachedMetrics: PerfMetrics = {
    fps: 60,
    frameMs: 16.7,
    physicsMs: 0.4,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    activeObstacles: 0,
    activeChunks: 0,
    simPopulation: 440_000_000,
    renderBackend: 'WebGL2',
    physicsBackend: 'Rapier3D Initializing…',
  };

  public recordFrame(frameMs: number, physicsMs: number): void {
    const clampedFrame = Math.min(250, Math.max(0.5, frameMs));
    this.emaFrameMs = this.emaFrameMs * 0.9 + clampedFrame * 0.1;
    this.emaPhysicsMs = this.emaPhysicsMs * 0.88 + Math.min(50, physicsMs) * 0.12;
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
  ): PerfMetrics {
    if (nowMs - this.lastSampleTime >= 200) {
      this.lastSampleTime = nowMs;
      this.cachedMetrics.frameMs = Number(this.emaFrameMs.toFixed(1));
      this.cachedMetrics.physicsMs = Number(this.emaPhysicsMs.toFixed(2));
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
    }
    return this.cachedMetrics;
  }
}
