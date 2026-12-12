// Synthesized cute pet UI sounds using the browser Web Audio API (no external audio assets needed)

const SOUND_STORAGE_KEY = 'adoptme_pet_sounds_enabled';

let audioCtx: AudioContext | null = null;
let lastSoundAt = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isPetSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = localStorage.getItem(SOUND_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function setPetSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, String(enabled));
  } catch {
    // ignore storage errors
  }
}

/**
 * Plays a cute kitten "Meow~" sound for core action buttons.
 */
export function playMeow(): void {
  if (!isPetSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Dual soft oscillators for warm cat vocal timbre
  const oscMain = ctx.createOscillator();
  const oscHarmonic = ctx.createOscillator();
  const vibrato = ctx.createOscillator();
  const vibratoGain = ctx.createGain();
  const formantFilter = ctx.createBiquadFilter();
  const masterGain = ctx.createGain();

  oscMain.type = 'triangle';
  oscHarmonic.type = 'sine';

  // Expressive kitten "m-ee-aa-ow" pitch glide
  oscMain.frequency.setValueAtTime(560, now);
  oscMain.frequency.exponentialRampToValueAtTime(890, now + 0.09);
  oscMain.frequency.exponentialRampToValueAtTime(760, now + 0.19);
  oscMain.frequency.exponentialRampToValueAtTime(470, now + 0.36);

  oscHarmonic.frequency.setValueAtTime(1120, now);
  oscHarmonic.frequency.exponentialRampToValueAtTime(1780, now + 0.09);
  oscHarmonic.frequency.exponentialRampToValueAtTime(1520, now + 0.19);
  oscHarmonic.frequency.exponentialRampToValueAtTime(940, now + 0.36);

  // Gentle vibrato for natural cute meow
  vibrato.type = 'sine';
  vibrato.frequency.setValueAtTime(6.5, now);
  vibratoGain.gain.setValueAtTime(9, now);
  vibrato.connect(vibratoGain);
  vibratoGain.connect(oscMain.frequency);

  // Mouth-opening formant sweep ("ee" -> "ow")
  formantFilter.type = 'bandpass';
  formantFilter.Q.setValueAtTime(1.6, now);
  formantFilter.frequency.setValueAtTime(1250, now);
  formantFilter.frequency.exponentialRampToValueAtTime(2200, now + 0.1);
  formantFilter.frequency.exponentialRampToValueAtTime(920, now + 0.36);

  // Soft envelope
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(0.16, now + 0.035);
  masterGain.gain.setValueAtTime(0.14, now + 0.16);
  masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

  const harmGain = ctx.createGain();
  harmGain.gain.setValueAtTime(0.35, now);

  oscMain.connect(formantFilter);
  oscHarmonic.connect(harmGain);
  harmGain.connect(formantFilter);
  formantFilter.connect(masterGain);
  masterGain.connect(ctx.destination);

  oscMain.start(now);
  oscHarmonic.start(now);
  vibrato.start(now);

  oscMain.stop(now + 0.39);
  oscHarmonic.stop(now + 0.39);
  vibrato.stop(now + 0.39);
}

function scheduleSingleArf(
  ctx: AudioContext,
  startTime: number,
  basePitch: number,
  peakPitch: number,
  endPitch: number
): void {
  const osc = ctx.createOscillator();
  const sub = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  const subGain = ctx.createGain();

  osc.type = 'triangle';
  sub.type = 'sine';

  // Snappy playful puppy "arf" pitch bounce
  osc.frequency.setValueAtTime(basePitch, startTime);
  osc.frequency.exponentialRampToValueAtTime(peakPitch, startTime + 0.024);
  osc.frequency.exponentialRampToValueAtTime(endPitch, startTime + 0.088);

  sub.frequency.setValueAtTime(basePitch * 0.5, startTime);
  sub.frequency.exponentialRampToValueAtTime(peakPitch * 0.5, startTime + 0.024);
  sub.frequency.exponentialRampToValueAtTime(endPitch * 0.5, startTime + 0.088);

  // Filter closes softly for the "rf" consonant ending
  filter.type = 'lowpass';
  filter.Q.setValueAtTime(2.6, startTime);
  filter.frequency.setValueAtTime(1650, startTime);
  filter.frequency.exponentialRampToValueAtTime(420, startTime + 0.088);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(0.11, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.095);

  subGain.gain.setValueAtTime(0.45, startTime);

  osc.connect(filter);
  sub.connect(subGain);
  subGain.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  sub.start(startTime);
  osc.stop(startTime + 0.1);
  sub.stop(startTime + 0.1);

  // Tiny soft breath puff for cute "f" sound at tail of bark
  const bufferSize = Math.floor(ctx.sampleRate * 0.03);
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.setValueAtTime(1800, startTime + 0.045);
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.025, startTime + 0.045);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.08);

  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(startTime + 0.045);
}

/**
 * Plays a cute double puppy "Arf arf!" sound for minor UI buttons.
 */
export function playArfArf(): void {
  if (!isPetSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  scheduleSingleArf(ctx, now, 350, 540, 260);
  scheduleSingleArf(ctx, now + 0.115, 400, 610, 295);
}

const CORE_CTA_LABEL_PATTERN =
  /\b(add to cart|book|place order|proceed to checkout|confirm payout|request payout|apply to adopt|submit application|locate near me|ask chuchay|write a review|leave.*review|post.*review|publish|save receipt|save payout receipt|track my order|login)\b/i;

function isCoreActionButton(el: HTMLElement): boolean {
  const override = el.closest<HTMLElement>('[data-pet-sound]')?.dataset.petSound;
  if (override === 'meow') return true;
  if (override === 'arf') return false;

  if (el.hasAttribute('aria-expanded') || el.hasAttribute('aria-pressed')) {
    return false;
  }

  if (el instanceof HTMLButtonElement && el.type === 'submit') {
    return true;
  }

  const classStr = typeof el.className === 'string' ? el.className : '';
  const hasCoreGradient =
    classStr.includes('from-[#ec4899]') || classStr.includes('from-pink-500');

  if (hasCoreGradient) {
    return true;
  }

  const label = (el.textContent || el.getAttribute('aria-label') || '').trim();
  return CORE_CTA_LABEL_PATTERN.test(label);
}

export function handleGlobalPetButtonSound(event: MouseEvent): void {
  if (!isPetSoundEnabled()) return;
  const target = event.target as HTMLElement | null;
  if (!target) return;

  const btn = target.closest<HTMLElement>('button, [role="button"]');
  if (!btn) return;
  if (btn.closest('[data-pet-sound="none"]')) return;
  if (
    (btn instanceof HTMLButtonElement && btn.disabled) ||
    btn.getAttribute('aria-disabled') === 'true'
  ) {
    return;
  }

  // Prevent double-firing within 65ms
  const nowMs = Date.now();
  if (nowMs - lastSoundAt < 65) return;
  lastSoundAt = nowMs;

  if (isCoreActionButton(btn)) {
    playMeow();
  } else {
    playArfArf();
  }
}
