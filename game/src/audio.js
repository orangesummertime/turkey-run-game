// All of the game's sounds are synthesized with the Web Audio API: short
// oscillator blips, no audio files to ship. The context is created lazily on
// the first user gesture, so a quiet first load never throws.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function blip(freqStart, freqEnd, seconds, type, volume) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  if (ac.state === 'suspended') void ac.resume();
  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export const sfx = {
  // A two-note gobble for the jump.
  jump() {
    blip(520, 760, 0.12, 'triangle', 0.12);
    window.setTimeout(() => blip(660, 880, 0.1, 'triangle', 0.1), 70);
  },
  // A bright chirp for a corn pickup.
  corn() {
    blip(880, 1320, 0.09, 'sine', 0.14);
    window.setTimeout(() => blip(1174, 1760, 0.1, 'sine', 0.1), 60);
  },
  // A low thud when the turkey hits something.
  thud() {
    blip(220, 60, 0.25, 'sawtooth', 0.2);
  },
  // A descending slide for getting caught.
  caught() {
    blip(440, 110, 0.6, 'sawtooth', 0.16);
  },
  // A rising fanfare for escaping to the forest.
  escape() {
    [523, 659, 784, 1046].forEach((f, i) =>
      window.setTimeout(() => blip(f, f * 1.01, 0.16, 'triangle', 0.13), i * 110),
    );
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  isMuted() {
    return muted;
  },
};
