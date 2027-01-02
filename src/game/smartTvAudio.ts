import { SmartTvChannel } from './smartTvCatalog';

/**
 * Lightweight Web Audio synthesizer for the in-home Smart TV.
 * Produces distinct soundscapes per category (Music beats, Cartoon melodies,
 * Movie swells, News chimes, Sports ambience, Science arps, Kids xylophone)
 * plus realistic TV tuning static bursts. Stops cleanly when OFF or outside.
 */
export class SmartTvAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private stepTimer: number | null = null;
  private stepIdx = 0;
  private currentChannel: SmartTvChannel | null = null;
  private volume = 65; // 0..100
  private muted = false;
  private playing = false;

  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = this.effectiveGain();
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.masterGain = master;
      return ctx;
    } catch {
      return null;
    }
  }

  private effectiveGain(): number {
    if (this.muted) return 0;
    return Math.max(0, Math.min(1, this.volume / 100)) * 0.22;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(100, Math.round(vol)));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.effectiveGain(), this.ctx.currentTime, 0.04);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.effectiveGain(), this.ctx.currentTime, 0.04);
    }
  }

  public playStaticBurst(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || this.volume <= 0) return;
    try {
      const len = Math.floor(ctx.sampleRate * 0.14);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      const g = ctx.createGain();
      g.gain.value = 0.28;
      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start();
    } catch {
      // ignore autoplay blocks
    }
  }

  public startChannel(channel: SmartTvChannel): void {
    const switching = this.currentChannel && this.currentChannel.id !== channel.id;
    this.currentChannel = channel;
    this.stopLoopOnly();
    this.playing = true;
    this.stepIdx = 0;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (switching) this.playStaticBurst();
    const intervalMs = Math.max(180, Math.round((60 / Math.max(60, channel.bpm)) * 500));
    this.stepTimer = window.setInterval(() => {
      if (!this.playing || !this.currentChannel) return;
      this.playStep(this.currentChannel, this.stepIdx++);
    }, intervalMs);
  }

  private playTone(freq: number, dur: number, type: OscillatorType, gainAmt: number): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.muted || this.volume <= 0 || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainAmt, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  private playStep(ch: SmartTvChannel, step: number): void {
    const seed = ch.id % 5;
    switch (ch.category) {
      case 'Music': {
        const notes = [261.6, 329.6, 392.0, 440.0, 523.2, 392.0, 329.6, 293.6];
        this.playTone(notes[(step + seed) % notes.length], 0.24, 'triangle', 0.35);
        if (step % 2 === 0) this.playTone(65 + seed * 5, 0.14, 'sine', 0.45);
        break;
      }
      case 'Cartoons': {
        const notes = [523.2, 659.2, 784.0, 880.0, 698.5, 587.3, 1046.5, 784.0];
        this.playTone(notes[(step * 3 + seed) % notes.length], 0.16, 'square', 0.12);
        break;
      }
      case 'Kids': {
        const notes = [523.2, 587.3, 659.2, 784.0, 659.2, 587.3];
        this.playTone(notes[(step + seed) % notes.length], 0.26, 'sine', 0.28);
        break;
      }
      case 'News': {
        if (step % 8 === 0) {
          this.playTone(587.3, 0.18, 'triangle', 0.22);
        } else if (step % 8 === 1) {
          this.playTone(880.0, 0.24, 'triangle', 0.22);
        } else if (step % 2 === 0) {
          this.playTone(196 + (step % 3) * 18, 0.08, 'sine', 0.06);
        }
        break;
      }
      case 'Sports': {
        if (step % 6 === 0) this.playTone(110 + seed * 8, 0.22, 'sawtooth', 0.14);
        if (step % 12 === 5) this.playTone(1760, 0.1, 'sine', 0.1);
        break;
      }
      case 'Science': {
        const notes = [293.6, 369.9, 440.0, 587.3, 659.2];
        this.playTone(notes[(step + seed) % notes.length], 0.42, 'sine', 0.18);
        break;
      }
      case 'Spiritual': {
        const rag = [261.6, 293.6, 329.6, 392.0, 440.0, 523.2];
        if (step % 4 === 0) this.playTone(130.8, 1.1, 'sine', 0.22);
        this.playTone(rag[(step + seed) % rag.length], 0.65, 'sine', 0.18);
        break;
      }
      case 'Movies':
      default: {
        const bass = [110.0, 130.8, 146.8, 123.5];
        if (step % 4 === 0) this.playTone(bass[(step / 4 + seed) % bass.length], 0.8, 'sawtooth', 0.14);
        if (step % 2 === 1) this.playTone(329.6 + seed * 22, 0.35, 'triangle', 0.1);
        break;
      }
    }
  }

  private stopLoopOnly(): void {
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
  }

  public stop(): void {
    this.playing = false;
    this.stopLoopOnly();
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
