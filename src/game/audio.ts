import { SongSpec } from './indiaStates';
import { PrayerKind } from './types';

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export class CozySynthAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

  private scrapeGain: GainNode | null = null;
  private scrapeFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private trafficGain: GainNode | null = null;
  private crowdGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbWetGain: GainNode | null = null;
  private activeReverbZone: 'outdoor' | 'interior' | 'tunnel' | 'bridge' = 'outdoor';
  private reverbBuffers: Partial<Record<'outdoor' | 'interior' | 'tunnel' | 'bridge', AudioBuffer>> = {};

  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private unlocked = false;
  private lastChimeTime = 0;
  private lastBumpTime = 0;
  private lastStepTime = 0;
  private birdTimer = 2.4;
  private dogTimer = 9.5;
  private bellTimer = 14.0;
  private activePrayer: PrayerKind = 'none';
  private prayerStep = 0;
  private prayerTimer: number | null = null;
  private trainChugTimer = 0;
  private activeSong: SongSpec | null = null;
  private songTimer: number | null = null;
  private songStep = 0;
  private songPaused = false;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.42, now, 0.04);
    }
  }

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;
      this.unlocked = true;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.42;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Pre-generate 2s soft pink-ish noise buffer for snow scrape & wind
      const sampleRate = ctx.sampleRate;
      const len = sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.14) * 1.4;
      }
      this.noiseBuffer = buffer;

      // Warm cozy diesel/tractor idle synth
      const engFilter = ctx.createBiquadFilter();
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 180;
      engFilter.Q.value = 1.6;

      const engGain = ctx.createGain();
      engGain.gain.value = 0.0;

      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.value = 54;

      const osc2 = ctx.createOscillator();
      osc2.type = 'sawtooth';
      osc2.frequency.value = 108;

      const osc2Mix = ctx.createGain();
      osc2Mix.gain.value = 0.18;

      osc1.connect(engFilter);
      osc2.connect(osc2Mix);
      osc2Mix.connect(engFilter);
      engFilter.connect(engGain);
      engGain.connect(master);

      osc1.start();
      osc2.start();

      this.engineOsc1 = osc1;
      this.engineOsc2 = osc2;
      this.engineFilter = engFilter;
      this.engineGain = engGain;

      // Snow scraping noise bed
      const scrapeSrc = ctx.createBufferSource();
      scrapeSrc.buffer = buffer;
      scrapeSrc.loop = true;

      const scrapeFilter = ctx.createBiquadFilter();
      scrapeFilter.type = 'bandpass';
      scrapeFilter.frequency.value = 900;
      scrapeFilter.Q.value = 0.9;

      const scrapeGain = ctx.createGain();
      scrapeGain.gain.value = 0;

      scrapeSrc.connect(scrapeFilter);
      scrapeFilter.connect(scrapeGain);
      scrapeGain.connect(master);
      scrapeSrc.start();

      this.scrapeFilter = scrapeFilter;
      this.scrapeGain = scrapeGain;

      // Subtle cozy winter breeze
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = buffer;
      windSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 2.2;

      const windGain = ctx.createGain();
      windGain.gain.value = 0.028;

      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      windSrc.start();
      this.windGain = windGain;

      // Distant traffic hum bed (low-passed filtered pink noise)
      const trafficSrc = ctx.createBufferSource();
      trafficSrc.buffer = buffer;
      trafficSrc.loop = true;
      const trafficFilter = ctx.createBiquadFilter();
      trafficFilter.type = 'lowpass';
      trafficFilter.frequency.value = 190;
      const trafficGain = ctx.createGain();
      trafficGain.gain.value = 0.012;
      trafficSrc.connect(trafficFilter);
      trafficFilter.connect(trafficGain);
      trafficGain.connect(master);
      trafficSrc.start();
      this.trafficGain = trafficGain;

      // Distant market/street crowd murmur bed
      const crowdSrc = ctx.createBufferSource();
      crowdSrc.buffer = buffer;
      crowdSrc.loop = true;
      const crowdFilter = ctx.createBiquadFilter();
      crowdFilter.type = 'bandpass';
      crowdFilter.frequency.value = 620;
      crowdFilter.Q.value = 1.4;
      const crowdGain = ctx.createGain();
      crowdGain.gain.value = 0.006;
      crowdSrc.connect(crowdFilter);
      crowdFilter.connect(crowdGain);
      crowdGain.connect(master);
      crowdSrc.start();
      this.crowdGain = crowdGain;

      // Procedural impulse-response reverb bus (outdoor / interior / tunnel / bridge)
      this.reverbBuffers.outdoor = this.makeImpulseBuffer(ctx, 0.45, 3.8);
      this.reverbBuffers.interior = this.makeImpulseBuffer(ctx, 0.85, 2.9);
      this.reverbBuffers.tunnel = this.makeImpulseBuffer(ctx, 2.1, 1.8);
      this.reverbBuffers.bridge = this.makeImpulseBuffer(ctx, 1.25, 2.2);

      const convolver = ctx.createConvolver();
      convolver.buffer = this.reverbBuffers.outdoor;
      const reverbWet = ctx.createGain();
      reverbWet.gain.value = 0.08;
      convolver.connect(reverbWet);
      reverbWet.connect(master);
      this.reverbNode = convolver;
      this.reverbWetGain = reverbWet;
    } catch {
      // Ignore audio errors on restricted devices
    }
  }

  private makeImpulseBuffer(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const length = Math.max(128, Math.floor(ctx.sampleRate * durationSec));
    const buf = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.42;
      }
    }
    return buf;
  }

  public setReverbZone(zone: 'outdoor' | 'interior' | 'tunnel' | 'bridge'): void {
    if (this.activeReverbZone === zone) return;
    this.activeReverbZone = zone;
    if (!this.ctx || !this.reverbNode || !this.reverbWetGain) return;
    const ir = this.reverbBuffers[zone];
    if (ir) this.reverbNode.buffer = ir;
    const wet = zone === 'tunnel' ? 0.58 : zone === 'bridge' ? 0.34 : zone === 'interior' ? 0.24 : 0.06;
    this.reverbWetGain.gain.setTargetAtTime(wet, this.ctx.currentTime, 0.2);
  }

  public playFootstep(surface: 'snow' | 'gravel' | 'wood' | 'tile' | 'asphalt', running = false): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const minGap = running ? 0.22 : 0.34;
    if (now - this.lastStepTime < minGap) return;
    this.lastStepTime = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    const volBoost = running ? 1.35 : 1.0;

    if (surface === 'snow') {
      filter.type = 'bandpass';
      filter.frequency.value = 1550 + Math.random() * 350;
      filter.Q.value = 1.1;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.065 * volBoost, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    } else if (surface === 'gravel') {
      filter.type = 'bandpass';
      filter.frequency.value = 2100 + Math.random() * 600;
      filter.Q.value = 0.8;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.055 * volBoost, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    } else if (surface === 'wood') {
      filter.type = 'lowpass';
      filter.frequency.value = 340 + Math.random() * 60;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.08 * volBoost, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      const thud = this.ctx.createOscillator();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(145, now);
      thud.frequency.exponentialRampToValueAtTime(68, now + 0.065);
      const tg = this.ctx.createGain();
      tg.gain.setValueAtTime(0.055 * volBoost, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      thud.connect(tg);
      tg.connect(this.masterGain);
      if (this.reverbNode) tg.connect(this.reverbNode);
      thud.start(now);
      thud.stop(now + 0.09);
    } else if (surface === 'tile') {
      filter.type = 'highpass';
      filter.frequency.value = 2400;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.048 * volBoost, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    } else {
      filter.type = 'bandpass';
      filter.frequency.value = 520 + Math.random() * 140;
      filter.Q.value = 1.4;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.045 * volBoost, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    }

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    if (this.reverbNode) g.connect(this.reverbNode);
    src.start(now, Math.random() * 1.2, 0.16);
  }

  public updateAmbientLandscape(
    dt: number,
    districtKind: string,
    timeOfDay: number,
    crowdFactor: number,
    reverbZone: 'outdoor' | 'interior' | 'tunnel' | 'bridge',
  ): void {
    this.setReverbZone(reverbZone);
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const isCity = /city|metro|market|capital|bazaar|commercial/i.test(districtKind);
    const isNature = /hill|valley|forest|lake|snow|mountain|desert/i.test(districtKind);
    const isInside = reverbZone === 'interior';
    const daytime = timeOfDay >= 5.5 && timeOfDay <= 19.0;

    if (this.trafficGain) {
      const targetTraffic = isInside ? 0.004 : (isCity ? 0.032 : 0.012) * (0.45 + 0.55 * crowdFactor);
      this.trafficGain.gain.setTargetAtTime(targetTraffic, now, 0.6);
    }
    if (this.crowdGain) {
      const targetCrowd = isInside ? 0.002 : (isCity ? 0.024 : 0.008) * crowdFactor;
      this.crowdGain.gain.setTargetAtTime(targetCrowd, now, 0.6);
    }
    if (this.windGain) {
      const targetWind = isInside ? 0.008 : isNature ? 0.042 : 0.022;
      this.windGain.gain.setTargetAtTime(targetWind, now, 0.5);
    }

    if (isInside || reverbZone === 'tunnel') return;

    // Birdsong chirps during morning/daytime
    this.birdTimer -= dt;
    if (this.birdTimer <= 0) {
      this.birdTimer = daytime ? (isNature ? 2.6 : 4.8) + Math.random() * 4.5 : 14;
      if (daytime) {
        const base = 1850 + Math.random() * 900;
        const chirp = this.ctx.createOscillator();
        chirp.type = 'sine';
        chirp.frequency.setValueAtTime(base, now);
        chirp.frequency.exponentialRampToValueAtTime(base * 1.42, now + 0.07);
        chirp.frequency.exponentialRampToValueAtTime(base * 0.96, now + 0.14);
        const cg = this.ctx.createGain();
        cg.gain.setValueAtTime(0.0001, now);
        cg.gain.linearRampToValueAtTime(isNature ? 0.024 : 0.013, now + 0.015);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        chirp.connect(cg);
        cg.connect(this.masterGain);
        if (this.reverbNode) cg.connect(this.reverbNode);
        chirp.start(now);
        chirp.stop(now + 0.18);
      }
    }

    // Occasional distant dog bark (mostly dusk/night/residential)
    this.dogTimer -= dt;
    if (this.dogTimer <= 0) {
      this.dogTimer = (!daytime ? 11 : 22) + Math.random() * 14;
      if (Math.random() < 0.72) {
        for (let b = 0; b < 2; b++) {
          const st = now + b * 0.28;
          const osc = this.ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(360 + Math.random() * 60, st);
          osc.frequency.exponentialRampToValueAtTime(210, st + 0.14);
          const lp = this.ctx.createBiquadFilter();
          lp.type = 'bandpass';
          lp.frequency.value = 540;
          lp.Q.value = 2.0;
          const dg = this.ctx.createGain();
          dg.gain.setValueAtTime(0.0001, st);
          dg.gain.linearRampToValueAtTime(0.018, st + 0.018);
          dg.gain.exponentialRampToValueAtTime(0.0001, st + 0.15);
          osc.connect(lp);
          lp.connect(dg);
          dg.connect(this.masterGain);
          if (this.reverbNode) dg.connect(this.reverbNode);
          osc.start(st);
          osc.stop(st + 0.17);
        }
      }
    }

    // Distant resonant temple bell (especially dawn & dusk)
    this.bellTimer -= dt;
    if (this.bellTimer <= 0) {
      const isAarti = (timeOfDay >= 5.5 && timeOfDay <= 7.5) || (timeOfDay >= 18.0 && timeOfDay <= 20.0);
      this.bellTimer = (isAarti ? 8.5 : 22.0) + Math.random() * 10;
      this.triggerBellNote(isAarti ? 523.25 : 440, now, isAarti ? 0.032 : 0.018, 2.2);
    }
  }

  public updateContinuous(
    active: boolean,
    speedRatio: number,
    snowContact: number,
    boosting: boolean,
  ): void {
    if (!this.ctx || !this.engineOsc1 || !this.engineOsc2 || !this.engineGain || !this.engineFilter) {
      return;
    }
    const now = this.ctx.currentTime;
    const clampedSpeed = Math.max(0, Math.min(1.5, speedRatio));
    const targetEngGain = active ? 0.055 + clampedSpeed * 0.045 + (boosting ? 0.03 : 0) : 0.0;
    const targetPitch = 50 + clampedSpeed * 42 + (boosting ? 24 : 0);
    const targetCutoff = 165 + clampedSpeed * 220 + (boosting ? 200 : 0);

    this.engineGain.gain.setTargetAtTime(targetEngGain, now, 0.08);
    this.engineOsc1.frequency.setTargetAtTime(targetPitch, now, 0.07);
    this.engineOsc2.frequency.setTargetAtTime(targetPitch * 2.01, now, 0.07);
    this.engineFilter.frequency.setTargetAtTime(targetCutoff, now, 0.09);

    if (this.scrapeGain && this.scrapeFilter) {
      const targetScrape = active
        ? Math.min(0.28, snowContact * (0.14 + clampedSpeed * 0.14) + (boosting && snowContact > 0.1 ? 0.05 : 0))
        : 0;
      const targetFreq = 680 + clampedSpeed * 680 + (boosting ? 350 : 0);
      this.scrapeGain.gain.setTargetAtTime(targetScrape, now, 0.06);
      this.scrapeFilter.frequency.setTargetAtTime(targetFreq, now, 0.08);
    }

    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(active ? 0.025 : 0.035, now, 0.4);
    }
  }

  public playSnowPluck(comboMult: number, streak: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastChimeTime < 0.075) return;
    this.lastChimeTime = now;

    const noteIdx = Math.min(PENTATONIC_HZ.length - 1, Math.floor(comboMult - 1) + (streak % 3 === 0 ? 1 : 0));
    const freq = PENTATONIC_HZ[noteIdx];

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const overtone = this.ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(0.03, now);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.095, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    overtone.connect(oGain);
    oGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.3);
    overtone.stop(now + 0.2);
  }

  public playComboTierUp(mult: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const baseIdx = Math.min(4, Math.max(0, mult - 2));
    const notes = [PENTATONIC_HZ[baseIdx], PENTATONIC_HZ[baseIdx + 2], PENTATONIC_HZ[Math.min(7, baseIdx + 4)]];
    notes.forEach((freq, i) => {
      this.triggerBellNote(freq, now + i * 0.06, 0.13, 0.42);
    });
  }

  public playBoostBurst(): void {
    if (!this.ctx || !this.masterGain || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + 0.18);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.42);
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.46);

    // Subtle low punch
    const thump = this.ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(140, now);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.16);
    const tGain = this.ctx.createGain();
    tGain.gain.setValueAtTime(0.2, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    thump.connect(tGain);
    tGain.connect(this.masterGain);
    thump.start(now);
    thump.stop(now + 0.2);
  }

  public playBellPickup(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.triggerBellNote(1046.5, now, 0.18, 0.55);
    this.triggerBellNote(1318.51, now + 0.055, 0.14, 0.5);
    this.triggerBellNote(1567.98, now + 0.11, 0.12, 0.65);
  }

  public playUpgradeBuy(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const triad = [523.25, 659.25, 783.99, 1046.5];
    triad.forEach((f, i) => {
      this.triggerBellNote(f, now + i * 0.05, 0.14, 0.36);
    });
  }

  public playVictoryFanfare(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
    chord.forEach((f, i) => {
      this.triggerBellNote(f, now + i * 0.085, 0.17, 0.9);
    });
  }

  public playBump(strength: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastBumpTime < 0.14) return;
    this.lastBumpTime = now;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(Math.min(0.22, 0.07 + strength * 0.16), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playCarHorn(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const honk = (start: number, dur: number) => {
      if (!this.ctx || !this.masterGain) return;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 880;
      filter.Q.value = 1.6;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.22, start + 0.025);
      gain.gain.setValueAtTime(0.2, start + dur - 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      for (const freq of [415, 512]) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        osc.connect(filter);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      }
      filter.connect(gain);
      gain.connect(this.masterGain);
    };
    honk(now, 0.16);
    honk(now + 0.22, 0.26);
  }

  private lastSirenTime = -10;
  public playPoliceSirenPulse(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastSirenTime < 1.35) return;
    this.lastSirenTime = now;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.linearRampToValueAtTime(980, now + 0.45);
    osc.frequency.linearRampToValueAtTime(640, now + 0.9);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.08);
    gain.gain.setValueAtTime(0.08, now + 0.78);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.98);
  }

  private triggerBellNote(freq: number, startTime: number, volume: number, duration: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    const harmonic = this.ctx.createOscillator();
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2.756, startTime);

    const hGain = this.ctx.createGain();
    hGain.gain.setValueAtTime(volume * 0.22, startTime);
    hGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.45);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    harmonic.connect(hGain);
    hGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    harmonic.start(startTime);
    osc.stop(startTime + duration + 0.05);
    harmonic.stop(startTime + duration * 0.5);
  }

  public playDoorOpen(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playCameraShutter(): void {
    if (!this.ctx || !this.masterGain || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.09);
    this.triggerBellNote(1200, now + 0.03, 0.06, 0.08);
  }

  public playPhonePing(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.triggerBellNote(880, now, 0.1, 0.22);
    this.triggerBellNote(1174.66, now + 0.07, 0.09, 0.28);
  }

  public playTrainHorn(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const freq of [293.66, 369.99, 440]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 720;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.12);
      g.gain.setValueAtTime(0.05, now + 0.72);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.2);
    }
  }

  public tickTrainChug(dt: number, riding: boolean): void {
    if (!riding || !this.ctx || !this.masterGain || this.muted || !this.noiseBuffer) return;
    this.trainChugTimer -= dt;
    if (this.trainChugTimer > 0) return;
    this.trainChugTimer = 0.42;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 260;
    bp.Q.value = 1.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.14);
  }

  public setPrayerAmbient(kind: PrayerKind): void {
    if (this.activePrayer === kind) return;
    this.activePrayer = kind;
    this.prayerStep = 0;
    if (this.prayerTimer !== null) {
      window.clearInterval(this.prayerTimer);
      this.prayerTimer = null;
    }
    if (kind === 'none') return;

    const tickPrayer = () => {
      if (!this.ctx || !this.masterGain || this.muted || this.activePrayer === 'none') return;
      const now = this.ctx.currentTime;
      const step = this.prayerStep++;

      if (this.activePrayer === 'bhajan') {
        // Warm Temple Bhajan: tanpura drone + bright temple bell + raga melody (Sa Re Ga Pa Dha)
        const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0];
        const freq = scale[step % scale.length];
        this.triggerSoftTone(freq, 'triangle', now, 0.095, 0.72);
        if (step % 4 === 0) {
          this.triggerSoftTone(130.81, 'sine', now, 0.075, 2.2);
          this.triggerBellNote(1046.5, now, 0.06, 0.9);
        }
      } else if (this.activePrayer === 'azan') {
        // Peaceful resonant Mosque prayer melody (slow modal Hijaz-inspired cadence)
        const scale = [220.0, 246.94, 277.18, 293.66, 329.63, 293.66, 277.18, 220.0];
        const freq = scale[step % scale.length];
        this.triggerSoftTone(freq, 'sine', now, 0.09, 1.35);
        this.triggerSoftTone(freq * 0.5, 'sine', now, 0.04, 1.5);
      } else if (this.activePrayer === 'hymn') {
        // Rich warm Church organ hymn progression
        const chords = [
          [261.63, 329.63, 392.0],
          [220.0, 261.63, 329.63],
          [174.61, 220.0, 261.63],
          [196.0, 246.94, 293.66],
        ];
        const ch = chords[step % chords.length];
        for (const f of ch) {
          this.triggerSoftTone(f, 'triangle', now, 0.045, 1.6);
        }
      } else if (this.activePrayer === 'kirtan') {
        // Warm Gurudwara harmonium kirtan chant
        const scale = [293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 440.0, 369.99];
        const freq = scale[step % scale.length];
        this.triggerSoftTone(freq, 'sawtooth', now, 0.032, 0.95);
        if (step % 2 === 0) {
          this.triggerSoftTone(146.83, 'triangle', now, 0.055, 1.4);
        }
      }
    };

    tickPrayer();
    const intervalMs = kind === 'hymn' ? 1500 : kind === 'azan' ? 1400 : kind === 'kirtan' ? 920 : 800;
    this.prayerTimer = window.setInterval(tickPrayer, intervalMs);
  }

  private triggerSoftTone(
    freq: number,
    type: OscillatorType,
    startTime: number,
    volume: number,
    duration: number,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = type === 'sawtooth' ? 900 : 1600;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.08);
  }

  public playSong(song: SongSpec): void {
    this.unlock();
    this.stopSong();
    this.activeSong = song;
    this.songPaused = false;
    this.songStep = 0;

    // Seeded pseudo-random melody generator unique to each of the 1,200+ songs!
    let rng = (song.seed >>> 0) || 12345;
    const nextRand = () => {
      rng = (rng * 1664525 + 1013904223) >>> 0;
      return rng / 4294967296;
    };
    const melodyPattern: number[] = [];
    for (let i = 0; i < 16; i++) {
      melodyPattern.push(Math.floor(nextRand() * song.scaleHz.length));
    }
    const bassPattern = [0, 0, 2, 3, 4, 3, 2, 1];
    const stepMs = Math.max(180, Math.round((60000 / song.bpm) * 0.5));

    const tick = () => {
      if (!this.ctx || !this.masterGain || this.muted || this.songPaused || !this.activeSong) return;
      const now = this.ctx.currentTime;
      const s = this.songStep++;
      const stepIdx = s % 16;
      const dur = stepMs / 1000;

      // Lead melody
      if (s % 2 === 0 || nextRand() > 0.28) {
        const freq = song.scaleHz[melodyPattern[stepIdx]];
        const octave = stepIdx >= 12 ? 2 : 1;
        this.triggerSoftTone(freq * octave, song.waveform, now, 0.055, dur * 1.45);
      }

      // Warm harmonic chord pad every bar
      if (stepIdx % 4 === 0) {
        const rootIdx = bassPattern[Math.floor(s / 4) % bassPattern.length] % song.scaleHz.length;
        const rootFreq = song.scaleHz[rootIdx] * 0.5;
        this.triggerSoftTone(rootFreq, 'triangle', now, 0.055, dur * 3.8);
        this.triggerSoftTone(rootFreq * 1.5, 'sine', now, 0.032, dur * 3.4);
      }

      // Soft drum/tabla/dhol groove
      if (song.hasBeats) {
        if (stepIdx % 4 === 0) {
          const kick = this.ctx.createOscillator();
          kick.type = 'sine';
          kick.frequency.setValueAtTime(125, now);
          kick.frequency.exponentialRampToValueAtTime(44, now + 0.11);
          const kg = this.ctx.createGain();
          kg.gain.setValueAtTime(0.095, now);
          kg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
          kick.connect(kg);
          kg.connect(this.masterGain);
          kick.start(now);
          kick.stop(now + 0.14);
        } else if (stepIdx % 2 === 1 && this.noiseBuffer) {
          const hat = this.ctx.createBufferSource();
          hat.buffer = this.noiseBuffer;
          const hp = this.ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.value = 3400;
          const hg = this.ctx.createGain();
          hg.gain.setValueAtTime(0.025, now);
          hg.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
          hat.connect(hp);
          hp.connect(hg);
          hg.connect(this.masterGain);
          hat.start(now);
          hat.stop(now + 0.06);
        }
      }
    };

    tick();
    this.songTimer = window.setInterval(tick, stepMs);
  }

  public setSongPaused(paused: boolean): void {
    this.songPaused = paused;
  }

  public stopSong(): void {
    this.activeSong = null;
    this.songPaused = false;
    if (this.songTimer !== null) {
      window.clearInterval(this.songTimer);
      this.songTimer = null;
    }
  }

  public playRescueWaterAudio(durationSec = 12): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.linearRampToValueAtTime(620, now + durationSec * 0.45);
    filter.frequency.linearRampToValueAtTime(220, now + durationSec);
    filter.Q.value = 1.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.45, now + 1.2);
    g.gain.setValueAtTime(0.42, now + Math.max(1.5, durationSec - 1.5));
    g.gain.linearRampToValueAtTime(0.001, now + durationSec);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + durationSec + 0.1);

    // Subtle underwater bubble pulses
    for (let t = 0.6; t < durationSec - 1; t += 0.9 + Math.random() * 0.7) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const base = 180 + Math.random() * 210;
      osc.frequency.setValueAtTime(base, now + t);
      osc.frequency.exponentialRampToValueAtTime(base * 2.2, now + t + 0.14);
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.001, now + t);
      bg.gain.linearRampToValueAtTime(0.09, now + t + 0.04);
      bg.gain.exponentialRampToValueAtTime(0.001, now + t + 0.18);
      osc.connect(bg);
      bg.connect(this.masterGain);
      osc.start(now + t);
      osc.stop(now + t + 0.2);
    }
  }

  public playRescueCrowdAudio(durationSec = 12): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    // Rushing crowd murmur bed
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.linearRampToValueAtTime(920, now + durationSec * 0.5);
    bp.frequency.linearRampToValueAtTime(640, now + durationSec);
    bp.Q.value = 0.9;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.32, now + 1.8);
    g.gain.setValueAtTime(0.34, now + Math.max(2.2, durationSec - 2.0));
    g.gain.linearRampToValueAtTime(0.001, now + durationSec);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + durationSec + 0.1);

    // Rapid rushing footsteps approaching the shore
    for (let t = 0.2; t < durationSec - 1.2; t += 0.28 + Math.random() * 0.16) {
      const thump = this.ctx.createOscillator();
      thump.type = 'triangle';
      thump.frequency.setValueAtTime(95 + Math.random() * 35, now + t);
      thump.frequency.exponentialRampToValueAtTime(42, now + t + 0.08);
      const tg = this.ctx.createGain();
      const vol = 0.04 + (t / durationSec) * 0.09;
      tg.gain.setValueAtTime(vol, now + t);
      tg.gain.exponentialRampToValueAtTime(0.001, now + t + 0.09);
      thump.connect(tg);
      tg.connect(this.masterGain);
      thump.start(now + t);
      thump.stop(now + t + 0.1);
    }
  }

  public dispose(): void {
    this.stopSong();
    if (this.prayerTimer !== null) {
      window.clearInterval(this.prayerTimer);
      this.prayerTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.unlocked = false;
  }
}
