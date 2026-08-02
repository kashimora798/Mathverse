const SCALES: Record<string, number[]> = {
  pentatonic: [0, 3, 5, 7, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  whole: [0, 2, 4, 6, 8, 10],
};

export class Synth {
  ctx: AudioContext | null = null;
  osc?: OscillatorNode;
  sub?: OscillatorNode;
  filter?: BiquadFilterNode;
  gain?: GainNode;
  delay?: DelayNode;
  dest?: MediaStreamAudioDestinationNode;
  scale = "pentatonic";
  root = 138.59;
  enabled = true;

  // Granular fractal synthesis — the fractal's escape-time field becomes a shimmering texture
  granularEnabled = false;
  private grainTimer?: number;
  private granularBuffer?: AudioBuffer;
  private granularGain?: GainNode;

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctor();
    this.ctx = ctx;
    this.osc = ctx.createOscillator();
    this.sub = ctx.createOscillator();
    this.filter = ctx.createBiquadFilter();
    this.gain = ctx.createGain();
    this.delay = ctx.createDelay(1.5);
    const fb = ctx.createGain();
    this.dest = ctx.createMediaStreamDestination();

    this.osc.type = "sine";
    this.sub.type = "triangle";
    this.filter.type = "lowpass";
    this.filter.frequency.value = 1600;
    this.filter.Q.value = 3;
    this.gain.gain.value = 0;
    this.delay.delayTime.value = 0.38;
    fb.gain.value = 0.42;

    this.osc.connect(this.filter);
    this.sub.connect(this.filter);
    this.filter.connect(this.gain);
    this.gain.connect(this.delay);
    this.delay.connect(fb);
    fb.connect(this.delay);
    this.delay.connect(ctx.destination);
    this.delay.connect(this.dest);
    this.gain.connect(ctx.destination);
    this.gain.connect(this.dest);
    this.osc.start();
    this.sub.start();

    // Granular synthesis chain (separate from gesture synth, always live once enabled)
    this.granularGain = ctx.createGain();
    this.granularGain.gain.value = 0;
    this.granularGain.connect(ctx.destination);
    this.granularGain.connect(this.dest);
  }

  quantize(v: number) {
    const sc = SCALES[this.scale] || SCALES.pentatonic;
    const steps = Math.round(Math.abs(v)) % (sc.length * 3);
    const octave = Math.floor(steps / sc.length);
    return this.root * Math.pow(2, (sc[steps % sc.length] + octave * 12) / 12);
  }

  play(v: number) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx || !this.osc || !this.sub || !this.gain || !this.filter) return;
    const t = this.ctx.currentTime;
    const f = this.quantize(v);
    this.osc.frequency.setTargetAtTime(f, t, 0.08);
    this.sub.frequency.setTargetAtTime(f / 2, t, 0.12);
    this.filter.frequency.setTargetAtTime(700 + (f % 600) * 4, t, 0.2);
    this.gain.gain.cancelScheduledValues(t);
    this.gain.gain.setTargetAtTime(0.09, t, 0.05);
    this.gain.gain.setTargetAtTime(0.0, t + 0.35, 0.5);
  }

  /** Polyphonic single-voice trigger — for the keyboard instrument. */
  playNote(degree: number, durationSec = 0.55, waveform: OscillatorType = "sine") {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const ctx = this.ctx;
    const f = this.quantize(degree);

    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const g = ctx.createGain();
    const fNode = ctx.createBiquadFilter();
    osc.type = waveform;
    sub.type = "triangle";
    osc.frequency.value = f;
    sub.frequency.value = f / 2;
    fNode.type = "lowpass";
    fNode.frequency.value = 1400 + (f % 1200) * 2;
    fNode.Q.value = 2.2;

    const now = ctx.currentTime;
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.07, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(fNode);
    sub.connect(fNode);
    fNode.connect(g);
    g.connect(this.dest || ctx.destination);
    g.connect(ctx.destination);
    osc.start(now);
    sub.start(now);
    osc.stop(now + durationSec + 0.05);
    sub.stop(now + durationSec + 0.05);
  }

  // ---------- Granular fractal synthesis ----------
  // The fractal's escape-time field becomes a shimmering, evolving audio texture.
  // Every pixel's iteration count becomes a grain's pitch + position.
  // Zoom/pan/iterations reshape the entire sound in real time.
  setGranularBuffer(escapeTimes: Float32Array, sampleRate = 22050) {
    this.init();
    if (!this.ctx) return;
    const audioBuf = this.ctx.createBuffer(1, escapeTimes.length, sampleRate);
    audioBuf.getChannelData(0).set(escapeTimes);
    this.granularBuffer = audioBuf;
    if (this.granularEnabled) this.startGranularLoop();
  }

  setGranularEnabled(enabled: boolean) {
    this.granularEnabled = enabled;
    this.init();
    if (!this.ctx || !this.granularGain) return;
    if (enabled) {
      this.granularGain.gain.setTargetAtTime(0.08, this.ctx.currentTime, 0.2);
      this.startGranularLoop();
    } else {
      this.granularGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5);
      this.stopGranularLoop();
    }
  }

  private startGranularLoop() {
    if (!this.ctx || !this.granularEnabled) return;
    const scheduleNext = () => {
      if (!this.granularEnabled || !this.ctx || !this.granularBuffer) return;
      const now = this.ctx.currentTime;
      const grainDur = 0.02 + Math.random() * 0.05;
      const position = Math.random() * this.granularBuffer.duration;
      const posSamples = Math.floor(position * this.granularBuffer.sampleRate);
      const escapeTime = Math.abs(this.granularBuffer.getChannelData(0)[posSamples % this.granularBuffer.length] || 0);

      const source = this.ctx.createBufferSource();
      source.buffer = this.granularBuffer;
      const freq = 120 + escapeTime * 2200 + Math.random() * 180;
      source.playbackRate.value = freq / 440;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = freq;
      filter.Q.value = 10;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + grainDur);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.granularGain!);

      source.start(now, position, grainDur);
      source.stop(now + grainDur + 0.01);

      this.grainTimer = window.setTimeout(scheduleNext, 10 + Math.random() * 30);
    };
    scheduleNext();
  }

  private stopGranularLoop() {
    if (this.grainTimer) {
      clearTimeout(this.grainTimer);
      this.grainTimer = undefined;
    }
  }

  tracks(): MediaStreamTrack[] {
    this.init();
    return this.dest ? this.dest.stream.getAudioTracks() : [];
  }

  setMuted(m: boolean) {
    this.enabled = !m;
    if (m && this.ctx && this.gain) this.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    if (m && this.ctx && this.granularGain) this.granularGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
  }
}
