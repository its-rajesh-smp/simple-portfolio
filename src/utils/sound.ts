let context: AudioContext | null = null;

/** Lazily creates (and resumes) a shared AudioContext — must be called from a user gesture. */
function getAudioContext() {
  if (typeof window === "undefined" || !window.AudioContext) return null;
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  return context;
}

let themeToggleAudio: HTMLAudioElement | null = null;

/** Plays public/onboarding-heartbeat.mp3 on the day/night toggle; restarts it if clicked again mid-play. */
export function playThemeToggleSound() {
  if (typeof window === "undefined") return;
  themeToggleAudio ??= new Audio("/onboarding-heartbeat.mp3");
  themeToggleAudio.currentTime = 0;
  // Autoplay rules or a missing file shouldn't break the toggle.
  themeToggleAudio.play().catch(() => {});
}

/**
 * A synthesized cat "meow": a buzzy voice whose pitch rises then falls, shaped by
 * two moving formant (vowel) filters so it glides from "mee" to "ow".
 * Returns the duration in ms so callers can time follow-up effects.
 */
export function playMeow(): number {
  const audio = getAudioContext();
  if (!audio) return 0;

  const now = audio.currentTime;
  const duration = 0.72;

  // Voice: sawtooth with a rise-then-fall pitch contour and a little vibrato.
  const voice = audio.createOscillator();
  voice.type = "sawtooth";
  voice.frequency.setValueAtTime(430, now);
  voice.frequency.linearRampToValueAtTime(760, now + 0.13);
  voice.frequency.linearRampToValueAtTime(640, now + 0.4);
  voice.frequency.exponentialRampToValueAtTime(360, now + duration);

  const vibrato = audio.createOscillator();
  vibrato.frequency.value = 6;
  const vibratoDepth = audio.createGain();
  vibratoDepth.gain.value = 9;
  vibrato.connect(vibratoDepth).connect(voice.frequency);

  // Two formants sweeping from an "ee" vowel to an "ow" vowel.
  const formant = (from: number, peak: number, to: number, q: number) => {
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, now);
    filter.frequency.linearRampToValueAtTime(peak, now + 0.22);
    filter.frequency.linearRampToValueAtTime(to, now + duration);
    return filter;
  };
  const first = formant(500, 950, 650, 6);
  const second = formant(2300, 1500, 950, 8);

  // "m" at the start (soft attack), then a gentle fade.
  const envelope = audio.createGain();
  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.exponentialRampToValueAtTime(0.5, now + 0.09);
  envelope.gain.setValueAtTime(0.5, now + 0.42);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  const smooth = audio.createBiquadFilter();
  smooth.type = "lowpass";
  smooth.frequency.value = 3500;

  voice.connect(first).connect(envelope);
  voice.connect(second).connect(envelope);
  envelope.connect(smooth).connect(audio.destination);

  voice.start(now);
  vibrato.start(now);
  voice.stop(now + duration + 0.05);
  vibrato.stop(now + duration + 0.05);

  return duration * 1000;
}
