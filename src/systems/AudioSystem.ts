import { AUDIO_OVERRIDES, type AmbienceId, type TrackId } from '../data/audio';
import { assetUrl } from '../core/util';

/**
 * 사운드 엔진 — 모든 음악·공간음·효과음을 Web Audio 로 직접 합성합니다.
 * - 브라우저 자동 재생 제한: 첫 클릭/키 입력 때 unlock() 으로 오디오를 깨웁니다.
 * - 장소 이동 시 음악/공간음은 크로스페이드됩니다.
 * - data/audio.ts 에 실제 음원 경로를 적으면 해당 트랙은 파일로 재생됩니다(실패 시 합성 음원).
 */

const midi = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

interface Playing {
  id: string;
  gain: GainNode;
  pan: StereoPannerNode;
  stop: () => void;
}

type Instrument = (t: number, m: number, dur: number, vel: number, out: AudioNode) => void;

class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  musicBus!: GainNode;
  ambBus!: GainNode;
  sfxBus!: GainNode;
  reverb!: ConvolverNode;
  reverbIn!: GainNode;
  noiseBuf!: AudioBuffer;
  private music: Playing | null = null;
  private amb: Playing | null = null;
  private wantMusic: TrackId = 'none';
  private wantAmb: AmbienceId = 'none';
  private bufCache = new Map<string, AudioBuffer>();
  musicVol = 0.8;
  sfxVol = 0.8;
  unlocked = false;
  private unlockListeners: (() => void)[] = [];

  onUnlock(fn: () => void) { if (this.unlocked) fn(); else this.unlockListeners.push(fn); }

  unlock() {
    if (this.unlocked) { this.ctx?.resume(); return; }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
    } catch {
      return;
    }
    const c = this.ctx;
    c.resume();
    this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(c.destination);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
    comp.connect(this.master);
    this.musicBus = c.createGain(); this.musicBus.gain.value = this.musicVol; this.musicBus.connect(comp);
    this.ambBus = c.createGain(); this.ambBus.gain.value = this.musicVol * 0.9 + 0.1; this.ambBus.connect(comp);
    this.sfxBus = c.createGain(); this.sfxBus.gain.value = this.sfxVol; this.sfxBus.connect(comp);
    this.reverb = c.createConvolver(); this.reverb.buffer = this.impulse(3.2);
    this.reverbIn = c.createGain(); this.reverbIn.gain.value = 1;
    this.reverbIn.connect(this.reverb); this.reverb.connect(comp);
    this.noiseBuf = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.unlocked = true;
    const m = this.wantMusic, a = this.wantAmb;
    this.wantMusic = 'none'; this.wantAmb = 'none';
    this.playMusic(m, 2);
    this.playAmbience(a, 2);
    this.unlockListeners.forEach((f) => f());
    this.unlockListeners = [];
  }

  setVolumes(music: number, sfx: number) {
    this.musicVol = music; this.sfxVol = sfx;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(music, t, 0.1);
    this.ambBus.gain.setTargetAtTime(music * 0.9 + (music > 0 ? 0.1 : 0), t, 0.1);
    this.sfxBus.gain.setTargetAtTime(sfx, t, 0.1);
  }

  private impulse(sec: number) {
    const c = this.ctx!;
    const len = Math.floor(c.sampleRate * sec);
    const b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return b;
  }

  // ─────────── 악기 ───────────
  private pianoBuf(m: number) {
    const k = 'p' + m;
    if (this.bufCache.has(k)) return this.bufCache.get(k)!;
    const c = this.ctx!, sr = c.sampleRate, dur = 3.2, n = Math.floor(sr * dur);
    const b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
    const f = midi(m);
    const harm = [1, 0.5, 0.28, 0.16, 0.09, 0.05];
    for (let h = 0; h < harm.length; h++) {
      const fh = f * (h + 1) * (1 + 0.0004 * h * h);
      if (fh > sr / 2) break;
      const dec = 1.1 + h * 0.9 + f / 900;
      const w = (2 * Math.PI * fh) / sr;
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        d[i] += harm[h] * Math.sin(w * i) * Math.exp(-t * dec);
      }
    }
    for (let i = 0; i < Math.min(n, 120); i++) d[i] *= i / 120;
    let mx = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(d[i]));
    for (let i = 0; i < n; i++) d[i] /= mx || 1;
    this.bufCache.set(k, b);
    return b;
  }
  private guitarBuf(m: number) {
    const k = 'g' + m;
    if (this.bufCache.has(k)) return this.bufCache.get(k)!;
    const c = this.ctx!, sr = c.sampleRate, n = Math.floor(sr * 2.6);
    const b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
    const period = Math.round(sr / midi(m));
    const ring = new Float32Array(period);
    for (let i = 0; i < period; i++) ring[i] = (Math.random() * 2 - 1) * 0.8;
    let idx = 0, last = 0;
    for (let i = 0; i < n; i++) {
      const cur = ring[idx];
      const next = 0.4985 * (cur + last);
      last = cur;
      ring[idx] = next;
      d[i] = cur;
      idx = (idx + 1) % period;
    }
    this.bufCache.set(k, b);
    return b;
  }
  private bellBuf(m: number) {
    const k = 'b' + m;
    if (this.bufCache.has(k)) return this.bufCache.get(k)!;
    const c = this.ctx!, sr = c.sampleRate, n = Math.floor(sr * 2.4);
    const b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
    const f = midi(m);
    [[1, 1, 2.2], [2.76, 0.4, 4], [5.4, 0.18, 7], [8.9, 0.06, 9]].forEach(([r, a, dec]) => {
      const w = (2 * Math.PI * f * r) / sr;
      if (f * r > sr / 2) return;
      for (let i = 0; i < n; i++) d[i] += a * Math.sin(w * i) * Math.exp((-i / sr) * dec);
    });
    for (let i = 0; i < 60; i++) d[i] *= i / 60;
    this.bufCache.set(k, b);
    return b;
  }

  private playBuf(buf: AudioBuffer, t: number, vel: number, out: AudioNode, rate = 1, dur = 0, lp = 0, wet = 0.25) {
    const c = this.ctx!;
    const s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
    const g = c.createGain(); g.gain.value = vel;
    let node: AudioNode = s;
    if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; s.connect(f); node = f; }
    node.connect(g); g.connect(out);
    if (wet > 0) { const w = c.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.reverbIn); }
    if (dur) { g.gain.setValueAtTime(vel, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.4); }
    s.start(t);
    s.stop(t + (dur ? dur + 0.5 : buf.duration));
  }

  piano: Instrument = (t, m, dur, vel, out) => this.playBuf(this.pianoBuf(m), t, vel, out, 1, dur, 3200, 0.35);
  softPiano: Instrument = (t, m, dur, vel, out) => this.playBuf(this.pianoBuf(m), t, vel, out, 1, dur, 1600, 0.45);
  guitar: Instrument = (t, m, dur, vel, out) => this.playBuf(this.guitarBuf(m), t, vel, out, 1, 0, 3600, 0.22);
  bell: Instrument = (t, m, dur, vel, out) => this.playBuf(this.bellBuf(m), t, vel, out, 1, 0, 0, 0.4);

  private osc(type: OscillatorType, t: number, m: number, dur: number, vel: number, out: AudioNode, opt: { attack?: number; release?: number; lp?: number; detune?: number; vib?: number; wet?: number } = {}) {
    const c = this.ctx!;
    const o = c.createOscillator(); o.type = type; o.frequency.value = midi(m); o.detune.value = opt.detune ?? 0;
    const g = c.createGain();
    const a = opt.attack ?? 0.02, r = opt.release ?? 0.3;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + a);
    g.gain.setValueAtTime(vel, t + Math.max(a, dur));
    g.gain.linearRampToValueAtTime(0, t + Math.max(a, dur) + r);
    let node: AudioNode = o;
    if (opt.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.lp; f.Q.value = 0.7; o.connect(f); node = f; }
    if (opt.vib) {
      const l = c.createOscillator(); l.frequency.value = 5.2; const lg = c.createGain(); lg.gain.value = opt.vib;
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + r + 0.1);
    }
    node.connect(g); g.connect(out);
    if (opt.wet) { const w = c.createGain(); w.gain.value = opt.wet; g.connect(w); w.connect(this.reverbIn); }
    o.start(t); o.stop(t + Math.max(a, dur) + r + 0.05);
  }
  pad = (t: number, ms: number[], dur: number, vel: number, out: AudioNode) => {
    ms.forEach((m) => {
      this.osc('triangle', t, m, dur, vel, out, { attack: dur * 0.35, release: dur * 0.5, lp: 900, detune: -6, wet: 0.6 });
      this.osc('sine', t, m + 12, dur, vel * 0.4, out, { attack: dur * 0.4, release: dur * 0.5, detune: 5, wet: 0.6 });
    });
  };
  organ = (t: number, ms: number[], dur: number, vel: number, out: AudioNode) => {
    ms.forEach((m) => [0, 12, 19, 24].forEach((o, i) => this.osc('sine', t, m + o, dur, vel / (i + 1.4), out, { attack: 1.8, release: 3, wet: 1.2 })));
  };
  accordion: Instrument = (t, m, dur, vel, out) => {
    this.osc('sawtooth', t, m, dur, vel * 0.5, out, { attack: 0.04, release: 0.12, lp: 1900, detune: -7, vib: 3, wet: 0.2 });
    this.osc('sawtooth', t, m, dur, vel * 0.5, out, { attack: 0.04, release: 0.12, lp: 1900, detune: 8, vib: 3, wet: 0.2 });
  };
  bass: Instrument = (t, m, dur, vel, out) => this.osc('triangle', t, m, dur, vel, out, { attack: 0.01, release: 0.2, lp: 600 });

  // ─────────── 시퀀서 ───────────
  private sequence(bpm: number, stepsPerBeat: number, onStep: (step: number, t: number, sd: number) => void) {
    const c = this.ctx!;
    const sd = 60 / bpm / stepsPerBeat;
    let next = c.currentTime + 0.15;
    let step = 0;
    let alive = true;
    const tick = () => {
      if (!alive) return;
      while (next < c.currentTime + 0.35) {
        onStep(step, next, sd);
        step++;
        next += sd;
      }
    };
    const iv = window.setInterval(tick, 90);
    tick();
    return () => { alive = false; window.clearInterval(iv); };
  }

  private buildTrack(id: TrackId, out: AudioNode): () => void {
    const c = this.ctx!;
    const rnd = (a: number[]) => a[Math.floor(Math.random() * a.length)];
    switch (id) {
      case 'title':
      case 'ending': {
        const slow = id === 'ending';
        const prog = slow
          ? [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]]
          : [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]];
        const mel = slow
          ? [76, -1, 74, 72, -1, -1, 69, -1, 72, -1, 71, 69, -1, -1, 67, -1]
          : [72, -1, -1, 76, -1, 74, -1, -1, 71, -1, -1, 72, -1, -1, 67, -1];
        return this.sequence(slow ? 58 : 66, 2, (s, t, sd) => {
          const bar = Math.floor(s / 8) % 4, pos = s % 8;
          const ch = prog[bar];
          if (pos === 0) { this.softPiano(t, ch[0] - 12, sd * 8, 0.35, out); this.pad(t, [ch[0], ch[2]], sd * 8, 0.035, out); }
          const arp = [0, 1, 2, 3, 2, 1, 2, 3][pos];
          this.softPiano(t, ch[arp] + 12, sd * 2, 0.13 + (pos === 0 ? 0.05 : 0), out);
          const mi = Math.floor(s / 4) % mel.length;
          if (s % 4 === 0 && mel[mi] > 0 && Math.floor(s / 64) % 2 === 1) this.piano(t, mel[mi], sd * 4, 0.16, out);
        });
      }
      case 'airport': {
        const prog = [[62, 66, 69, 73, 76], [59, 62, 66, 69, 73], [55, 59, 62, 66, 69], [57, 61, 64, 67, 71]];
        return this.sequence(76, 2, (s, t, sd) => {
          const bar = Math.floor(s / 8) % 4, pos = s % 8;
          const ch = prog[bar];
          if (pos === 0) { ch.slice(0, 4).forEach((m) => this.softPiano(t, m, sd * 6, 0.09, out)); this.bass(t, ch[0] - 24, sd * 7, 0.12, out); }
          if (pos === 3 || pos === 6) this.softPiano(t, rnd(ch) + 12, sd * 2, 0.07, out);
        });
      }
      case 'flight': {
        const prog = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]];
        return this.sequence(50, 1, (s, t, sd) => {
          if (s % 4 === 0) this.pad(t, prog[Math.floor(s / 4) % 4], sd * 4.2, 0.05, out);
          if (s % 2 === 1 && Math.random() < 0.6) this.bell(t, rnd([74, 76, 78, 81, 83]), 0, 0.04, out);
        });
      }
      case 'street': {
        // 3/4 왈츠 — 거리의 아코디언
        const prog = [[50, 57, 62, 65], [50, 57, 62, 65], [45, 57, 61, 64], [45, 57, 61, 64], [43, 55, 58, 62], [43, 55, 58, 62], [45, 57, 61, 64], [50, 57, 62, 65]];
        const mel = [69, 70, 69, 65, -1, 62, 64, 65, 67, 61, -1, -1, 67, 69, 70, 62, -1, 58, 61, 64, 67, 62, -1, -1];
        return this.sequence(138, 1, (s, t, sd) => {
          const bar = Math.floor(s / 3) % 8, beat = s % 3;
          const ch = prog[bar];
          if (beat === 0) this.bass(t, ch[0] - 12, sd * 0.9, 0.2, out);
          else ch.slice(1).forEach((m) => this.softPiano(t, m, sd * 0.6, 0.05, out));
          // 24마디마다 멜로디가 쉬었다가 다시 들어온다
          if (Math.floor(s / 72) % 3 !== 2) {
            const note = mel[s % 24];
            if (note > 0) this.accordion(t, note, sd * (mel[(s + 1) % 24] < 0 ? 1.8 : 0.85), 0.045, out);
          }
        });
      }
      case 'cafe': {
        const prog = [[48, 52, 55, 59, 62], [45, 49, 55, 58, 61], [50, 53, 57, 60, 64], [43, 47, 53, 57, 62]];
        return this.sequence(84, 2, (s, t, sd) => {
          const bar = Math.floor(s / 8) % 4, pos = s % 8;
          const ch = prog[bar];
          if (pos === 0) this.bass(t, ch[0] - 12, sd * 3, 0.16, out);
          if (pos === 4) this.bass(t, ch[0] - 5, sd * 3, 0.12, out);
          if (pos === 2 || pos === 5) ch.slice(1, 4).forEach((m) => this.softPiano(t + (pos === 5 ? sd * 0.2 : 0), m + 12, sd * 1.2, 0.06, out));
          if (pos === 7 && Math.random() < 0.6) this.piano(t, rnd(ch) + 24, sd, 0.07, out);
        });
      }
      case 'observatory': {
        const prog = [[48, 55, 62, 64], [53, 57, 64, 67], [45, 52, 59, 64], [50, 57, 60, 65]];
        return this.sequence(56, 1, (s, t, sd) => {
          if (s % 4 === 0) this.pad(t, prog[Math.floor(s / 4) % 4], sd * 4.3, 0.045, out);
          if (Math.random() < 0.45) this.softPiano(t, rnd([72, 74, 76, 79, 81, 84]), sd * 2, 0.08, out);
        });
      }
      case 'busking': {
        // 핑거스타일 기타 — C G/B Am F
        const prog = [[48, 55, 60, 64], [47, 55, 59, 62], [45, 52, 57, 60], [41, 53, 57, 60]];
        const mel = [76, -1, 74, 72, 74, -1, 67, -1, 72, -1, 71, 69, 71, -1, 64, -1, 69, -1, 67, 65, 67, -1, 72, -1, 69, -1, 67, 65, 64, -1, -1, -1];
        return this.sequence(94, 2, (s, t, sd) => {
          const bar = Math.floor(s / 8) % 4, pos = s % 8;
          const ch = prog[bar];
          const pat = [0, 2, 1, 3, 0, 2, 1, 3][pos];
          this.guitar(t, ch[pat] + (pat === 0 ? 0 : 0), sd, pos % 4 === 0 ? 0.42 : 0.28, out);
          const mi = s % 32;
          if (Math.floor(s / 32) % 2 === 1 && mel[mi] > 0) this.guitar(t + 0.01, mel[mi], sd, 0.36, out);
        });
      }
      case 'cathedral': {
        const prog = [[50, 57, 62, 65], [46, 53, 58, 62], [41, 53, 57, 60], [48, 55, 60, 64]];
        return this.sequence(30, 1, (s, t, sd) => {
          if (s % 3 === 0) this.organ(t, prog[Math.floor(s / 3) % 4], sd * 3.2, 0.03, out);
          if (s % 3 === 2 && Math.random() < 0.5) this.bell(t, rnd([74, 77, 81]), 0, 0.02, out);
        });
      }
      case 'room': {
        const mel = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 74, -1];
        const prog = [[48, 55, 64], [50, 57, 65], [48, 55, 64], [43, 55, 62]];
        return this.sequence(96, 1, (s, t, sd) => {
          const n = mel[s % 16];
          if (n > 0) this.bell(t, n, 0, 0.09, out);
          if (s % 4 === 0) this.pad(t, prog[Math.floor(s / 4) % 4], sd * 4, 0.03, out);
        });
      }
      default:
        void c;
        return () => {};
    }
  }

  private buildAmbience(id: AmbienceId, out: AudioNode): () => void {
    const c = this.ctx!;
    const nodes: AudioScheduledSourceNode[] = [];
    const timers: number[] = [];
    const noise = (type: BiquadFilterType, freq: number, q: number, vol: number, lfo?: { rate: number; depth: number; onFreq?: boolean }) => {
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      s.playbackRate.value = 0.7 + Math.random() * 0.6;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); g.gain.value = vol;
      s.connect(f); f.connect(g); g.connect(out);
      if (lfo) {
        const l = c.createOscillator(); l.frequency.value = lfo.rate;
        const lg = c.createGain(); lg.gain.value = lfo.depth;
        l.connect(lg); lg.connect(lfo.onFreq ? f.frequency : g.gain); l.start(); nodes.push(l);
      }
      s.start(); nodes.push(s);
    };
    const every = (min: number, max: number, fn: () => void) => {
      const go = () => { fn(); timers.push(window.setTimeout(go, (min + Math.random() * (max - min)) * 1000)); };
      timers.push(window.setTimeout(go, (min + Math.random() * (max - min)) * 1000 * 0.5));
    };
    switch (id) {
      case 'street':
        noise('lowpass', 260, 0.5, 0.22);
        noise('bandpass', 700, 1.2, 0.05, { rate: 0.13, depth: 0.03 });
        every(2, 6, () => this.sfx('step', { vol: 0.05, out }));
        every(14, 30, () => { const t = c.currentTime; this.bell(t, 79, 0, 0.012, out); this.bell(t + 0.18, 76, 0, 0.01, out); });
        break;
      case 'airport':
        noise('lowpass', 180, 0.4, 0.2);
        noise('bandpass', 900, 1, 0.05, { rate: 0.1, depth: 0.025 });
        every(18, 32, () => { const t = c.currentTime + 0.1; [76, 72, 79].forEach((m, i) => this.bell(t + i * 0.45, m, 0, 0.07, out)); });
        break;
      case 'plane':
        noise('lowpass', 320, 0.3, 0.42);
        noise('highpass', 4000, 0.5, 0.015);
        break;
      case 'wind':
        noise('bandpass', 500, 0.8, 0.13, { rate: 0.09, depth: 260, onFreq: true });
        noise('lowpass', 200, 0.5, 0.08, { rate: 0.06, depth: 0.06 });
        break;
      case 'cathedral':
        noise('lowpass', 120, 0.3, 0.12);
        noise('bandpass', 2400, 3, 0.006, { rate: 0.05, depth: 0.004 });
        every(9, 20, () => this.sfx('step', { vol: 0.03, out, wet: 1.2 }));
        break;
      case 'cafe':
        noise('lowpass', 240, 0.5, 0.14);
        noise('bandpass', 900, 1.4, 0.05, { rate: 0.2, depth: 0.03 });
        every(3, 9, () => { const t = c.currentTime; this.bell(t, 96 + Math.floor(Math.random() * 6), 0, 0.03, out); });
        break;
      case 'rain':
        noise('highpass', 1800, 0.4, 0.1);
        noise('lowpass', 900, 0.4, 0.08);
        every(0.3, 1.2, () => this.bell(c.currentTime, 88 + Math.floor(Math.random() * 10), 0, 0.008, out));
        break;
      case 'night':
        noise('lowpass', 200, 0.4, 0.1);
        every(4, 9, () => this.bell(c.currentTime, 100 + Math.floor(Math.random() * 4), 0, 0.004, out));
        break;
      case 'metro':
        noise('lowpass', 220, 0.6, 0.4);
        every(0.42, 0.48, () => this.sfx('step', { vol: 0.12, out, rate: 0.5 }));
        break;
      default:
        break;
    }
    return () => {
      nodes.forEach((n) => { try { n.stop(); } catch { /* 이미 정지 */ } });
      timers.forEach((t) => window.clearTimeout(t));
    };
  }

  private fileTrack(src: string, vol: number, out: AudioNode, onFail: () => void) {
    const el = new Audio();
    el.src = assetUrl(src);
    el.loop = true;
    el.crossOrigin = 'anonymous';
    let failed = false;
    el.addEventListener('error', () => { if (!failed) { failed = true; onFail(); } });
    try {
      const node = this.ctx!.createMediaElementSource(el);
      const g = this.ctx!.createGain(); g.gain.value = vol;
      node.connect(g); g.connect(out);
    } catch { /* ignore */ }
    el.play().catch(() => { if (!failed) { failed = true; onFail(); } });
    return () => { el.pause(); el.src = ''; };
  }

  private start(kind: 'music' | 'amb', id: string, fade: number) {
    const c = this.ctx!;
    const cur = kind === 'music' ? this.music : this.amb;
    if (cur && cur.id === id) return;
    if (cur) {
      const g = cur.gain, stop = cur.stop;
      g.gain.cancelScheduledValues(c.currentTime);
      g.gain.setValueAtTime(g.gain.value, c.currentTime);
      g.gain.linearRampToValueAtTime(0, c.currentTime + fade);
      window.setTimeout(() => { stop(); g.disconnect(); }, fade * 1000 + 200);
    }
    if (id === 'none') { if (kind === 'music') this.music = null; else this.amb = null; return; }
    const gain = c.createGain(); gain.gain.value = 0;
    const pan = c.createStereoPanner();
    gain.connect(pan); pan.connect(kind === 'music' ? this.musicBus : this.ambBus);
    gain.gain.linearRampToValueAtTime(1, c.currentTime + fade);
    const ov = AUDIO_OVERRIDES[id as TrackId];
    let stop: () => void;
    const synth = () => (kind === 'music' ? this.buildTrack(id as TrackId, gain) : this.buildAmbience(id as AmbienceId, gain));
    if (ov?.src) {
      let inner: () => void = () => {};
      inner = this.fileTrack(ov.src, ov.volume ?? 1, gain, () => { inner = synth(); });
      stop = () => inner();
    } else stop = synth();
    const p: Playing = { id, gain, pan, stop };
    if (kind === 'music') this.music = p; else this.amb = p;
  }

  playMusic(id: TrackId, fade = 2.5) {
    if (!this.unlocked) { this.wantMusic = id; return; }
    this.start('music', id, fade);
  }
  playAmbience(id: AmbienceId, fade = 2.5) {
    if (!this.unlocked) { this.wantAmb = id; return; }
    this.start('amb', id, fade);
  }
  get currentMusic() { return this.unlocked ? this.music?.id ?? 'none' : this.wantMusic; }

  /** 음원과의 거리감(볼륨 0~1, 좌우 -1~1) — 몽마르트르 버스킹용 */
  setMusicSpatial(vol: number, pan: number) {
    if (!this.ctx || !this.music) return;
    const t = this.ctx.currentTime;
    this.music.gain.gain.cancelScheduledValues(t);
    this.music.gain.gain.setTargetAtTime(vol, t, 0.25);
    this.music.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), t, 0.25);
  }
  setAmbienceLevel(vol: number) {
    if (!this.ctx || !this.amb) return;
    const t = this.ctx.currentTime;
    this.amb.gain.gain.cancelScheduledValues(t);
    this.amb.gain.gain.setTargetAtTime(vol, t, 0.6);
  }

  // ─────────── 효과음 ───────────
  sfx(name: 'shutter' | 'step' | 'item' | 'ui' | 'page' | 'candle' | 'blip' | 'sparkle' | 'door' | 'train' | 'whoosh', opt: { vol?: number; out?: AudioNode; rate?: number; wet?: number; surface?: 'stone' | 'tile' | 'wood' } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const out = opt.out ?? this.sfxBus;
    const v = opt.vol ?? 1;
    const burst = (at: number, dur: number, freq: number, q: number, vol: number, type: BiquadFilterType = 'bandpass', wet = 0) => {
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = opt.rate ?? 1;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain();
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      s.connect(f); f.connect(g); g.connect(out);
      if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.reverbIn); }
      s.start(at, Math.random() * 3); s.stop(at + dur + 0.05);
    };
    switch (name) {
      case 'shutter':
        burst(t, 0.05, 3200, 1.5, 0.5 * v); burst(t + 0.07, 0.07, 2200, 1.2, 0.4 * v);
        burst(t + 0.12, 0.25, 900, 0.8, 0.08 * v, 'lowpass');
        break;
      case 'step': {
        const f = opt.surface === 'wood' ? 420 : opt.surface === 'tile' ? 1900 : 1100;
        burst(t, 0.06, f * (0.85 + Math.random() * 0.3), 1.6, 0.09 * v, 'bandpass', opt.wet ?? 0.05);
        break;
      }
      case 'item':
        [84, 88, 91, 96].forEach((m, i) => this.bell(t + i * 0.08, m, 0, 0.09 * v, out));
        break;
      case 'sparkle':
        for (let i = 0; i < 14; i++) this.bell(t + i * 0.07 + Math.random() * 0.05, 88 + Math.floor(Math.random() * 12), 0, 0.035 * v, out);
        break;
      case 'ui':
        this.bell(t, 86, 0, 0.05 * v, out);
        break;
      case 'blip':
        this.osc('sine', t, 81 + Math.floor(Math.random() * 3), 0.02, 0.015 * v, out, { attack: 0.002, release: 0.03 });
        break;
      case 'page':
        burst(t, 0.28, 2600, 0.6, 0.12 * v, 'highpass');
        break;
      case 'candle':
        burst(t, 0.35, 700, 0.7, 0.12 * v, 'bandpass', 0.6);
        this.bell(t + 0.15, 91, 0, 0.04 * v, out);
        break;
      case 'door':
        burst(t, 0.5, 160, 0.8, 0.5 * v, 'lowpass', 0.8);
        break;
      case 'whoosh':
        burst(t, 0.9, 500, 0.5, 0.18 * v, 'bandpass', 0.3);
        break;
      case 'train':
        burst(t, 3.5, 220, 0.6, 0.5 * v, 'lowpass', 0.3);
        for (let i = 0; i < 8; i++) burst(t + 0.3 + i * 0.32, 0.05, 900, 2, 0.14 * v);
        break;
    }
  }
}

export const Audio2 = new AudioEngine();
