import type { TimeOfDay } from '../types/game';

/** Procedural Web Audio API synthesizer for cozy detective music, ambience, footsteps & SFX */
class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private timeOfDay: TimeOfDay = 'morning';
  private muted = false;
  private masterVol = 0.7;
  private musicVol = 0.45;
  private sfxVol = 0.8;
  private started = false;

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.started) {
      this.started = true;
      this.startMusicLoop();
    }
  }

  setVolumes(master: number, music: number, sfx: number, muted: boolean) {
    this.masterVol = master;
    this.musicVol = music;
    this.sfxVol = sfx;
    this.muted = muted;
    this.applyVolumes();
  }

  setTimeOfDay(tod: TimeOfDay) {
    this.timeOfDay = tod;
  }

  private applyVolumes() {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVol, t, 0.04);
    this.musicGain.gain.setTargetAtTime(this.musicVol, t, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol, t, 0.04);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    dest: GainNode | null,
    delay = 0,
    slideTo?: number,
  ) {
    if (!this.ctx || !dest || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(dest);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  private startMusicLoop() {
    if (this.musicTimer !== null) return;
    const morningBass = [196, 196, 220, 174.6, 196, 146.8, 164.8, 196];
    const morningLead = [392, 440, 493.8, 0, 523.2, 493.8, 440, 392];
    const duskBass = [164.8, 164.8, 196, 146.8, 130.8, 146.8, 164.8, 123.5];
    const duskLead = [329.6, 0, 392, 370, 329.6, 293.7, 261.6, 293.7];
    const nightBass = [146.8, 0, 174.6, 164.8, 130.8, 0, 146.8, 110];
    const nightLead = [293.7, 349.2, 0, 392, 329.6, 0, 261.6, 293.7];

    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const idx = this.stepIdx % 8;
      const bassArr = this.timeOfDay === 'morning' ? morningBass : this.timeOfDay === 'dusk' ? duskBass : nightBass;
      const leadArr = this.timeOfDay === 'morning' ? morningLead : this.timeOfDay === 'dusk' ? duskLead : nightLead;
      const bass = bassArr[idx];
      const lead = leadArr[idx];
      if (bass > 0) {
        this.playTone(bass, 0.34, 'triangle', 0.14, this.musicGain);
      }
      if (lead > 0) {
        this.playTone(lead, 0.28, 'sine', 0.08, this.musicGain, 0.04);
      }
      this.stepIdx++;
    }, 520);
  }

  playFootstep(running = false) {
    const pitch = (running ? 135 : 108) * (0.92 + Math.random() * 0.16);
    this.playTone(pitch, 0.075, 'triangle', running ? 0.12 : 0.08, this.sfxGain, 0, pitch * 0.55);
  }

  playJump() {
    this.playTone(260, 0.16, 'sine', 0.16, this.sfxGain, 0, 520);
  }

  playLand() {
    this.playTone(120, 0.09, 'triangle', 0.14, this.sfxGain, 0, 62);
  }

  playQuack() {
    this.playTone(540, 0.09, 'sawtooth', 0.06, this.sfxGain, 0, 380);
    this.playTone(460, 0.10, 'triangle', 0.08, this.sfxGain, 0.07, 320);
  }

  playClick() {
    this.playTone(620, 0.055, 'sine', 0.09, this.sfxGain, 0, 740);
  }

  playVoiceBlip(pitch = 1.0) {
    const f = 320 * pitch * (0.9 + Math.random() * 0.2);
    this.playTone(f, 0.06, 'triangle', 0.07, this.sfxGain, 0, f * 1.15);
  }

  playClueFound() {
    this.playTone(523.25, 0.18, 'sine', 0.15, this.sfxGain, 0);
    this.playTone(659.25, 0.18, 'sine', 0.15, this.sfxGain, 0.1);
    this.playTone(783.99, 0.28, 'triangle', 0.18, this.sfxGain, 0.2);
    this.playTone(1046.5, 0.45, 'sine', 0.16, this.sfxGain, 0.32);
  }

  playContradiction() {
    this.playTone(220, 0.16, 'sawtooth', 0.12, this.sfxGain, 0, 311);
    this.playTone(440, 0.22, 'triangle', 0.16, this.sfxGain, 0.12, 587);
    this.playTone(880, 0.42, 'sine', 0.16, this.sfxGain, 0.25);
  }

  playCaseSolved() {
    const notes = [392, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((n, i) => {
      this.playTone(n, 0.36, i % 2 === 0 ? 'triangle' : 'sine', 0.15, this.sfxGain, i * 0.1);
    });
  }

  dispose() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.started = false;
  }
}

export const audioManager = new AudioManager();
