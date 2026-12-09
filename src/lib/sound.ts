// Delicate synthesized holiday chimes using Web Audio API (zero external audio files needed)

let audioCtx: AudioContext | null = null;
let enabled = true;

function getCtx(): AudioContext | null {
  if (!enabled || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function isSoundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(value: boolean): void {
  enabled = value;
}

function playBellNote(ctx: AudioContext, freq: number, delay: number, duration = 0.65, volume = 0.08) {
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(freq * 2, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  const hGain = ctx.createGain();
  hGain.gain.setValueAtTime(0.25, now);

  osc.connect(gain);
  harmonic.connect(hGain);
  hGain.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  harmonic.start(now);
  osc.stop(now + duration + 0.05);
  harmonic.stop(now + duration + 0.05);
}

export function playPlaceChime(): void {
  const ctx = getCtx();
  if (!ctx) return;
  // Festive sparkling arpeggio: C5 -> E5 -> G5 -> C6
  playBellNote(ctx, 523.25, 0, 0.6, 0.07);
  playBellNote(ctx, 659.25, 0.09, 0.6, 0.07);
  playBellNote(ctx, 783.99, 0.18, 0.7, 0.08);
  playBellNote(ctx, 1046.5, 0.28, 0.9, 0.09);
}

export function playOpenChime(): void {
  const ctx = getCtx();
  if (!ctx) return;
  // Warm music-box chord
  playBellNote(ctx, 659.25, 0, 0.55, 0.06);
  playBellNote(ctx, 880.0, 0.08, 0.65, 0.06);
  playBellNote(ctx, 1318.5, 0.16, 0.85, 0.07);
}

export function playHeartChime(): void {
  const ctx = getCtx();
  if (!ctx) return;
  playBellNote(ctx, 783.99, 0, 0.45, 0.06);
  playBellNote(ctx, 987.77, 0.08, 0.55, 0.07);
}
