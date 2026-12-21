// audio.js: every sound is synthesized with WebAudio. No audio files.
// Rain and dripping water run quietly under the room; locks answer clicks
// with wood, brass and buzz so a press never feels ignored.

let context = null;
let masterGain = null;
let muted = false;

function ensureContext() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return context;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  masterGain = context.createGain();
  masterGain.gain.value = muted ? 0 : 0.5;
  masterGain.connect(context.destination);
  startRainBed();
  return context;
}

function tone({ frequency, endFrequency, seconds, type = 'sine', volume = 0.2, delay = 0 }) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain).connect(masterGain);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.02);
}

function noiseBurst({ seconds, volume = 0.15, lowpass = 900, delay = 0 }) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  source.connect(filter).connect(gain).connect(masterGain);
  source.start(start);
}

/** Looping filtered noise: rain on the window, kept low. */
function startRainBed() {
  const ctx = context;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = last * 0.72 + white * 0.28; // brownish, like rain through glass
    data[i] = last;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  source.connect(filter).connect(gain).connect(masterGain);
  source.start();
}

export const sounds = {
  click() {
    tone({ frequency: 1500, endFrequency: 900, seconds: 0.05, type: 'triangle', volume: 0.12 });
  },
  dialTick() {
    noiseBurst({ seconds: 0.04, volume: 0.12, lowpass: 2600 });
    tone({ frequency: 700, seconds: 0.05, type: 'square', volume: 0.05 });
  },
  keypadBeep() {
    tone({ frequency: 1175, seconds: 0.09, type: 'sine', volume: 0.14 });
  },
  refuseBuzz() {
    tone({ frequency: 140, seconds: 0.28, type: 'sawtooth', volume: 0.12 });
    tone({ frequency: 147, seconds: 0.28, type: 'sawtooth', volume: 0.08 });
  },
  woodClunk() {
    noiseBurst({ seconds: 0.14, volume: 0.3, lowpass: 420 });
    tone({ frequency: 110, endFrequency: 64, seconds: 0.22, type: 'sine', volume: 0.3 });
  },
  brassUnlock() {
    noiseBurst({ seconds: 0.05, volume: 0.18, lowpass: 3400 });
    tone({ frequency: 880, seconds: 0.16, type: 'triangle', volume: 0.16, delay: 0.05 });
    tone({ frequency: 1318, seconds: 0.3, type: 'triangle', volume: 0.14, delay: 0.16 });
  },
  chainRattle() {
    for (let i = 0; i < 5; i += 1) {
      noiseBurst({ seconds: 0.05, volume: 0.1, lowpass: 4200, delay: i * 0.07 });
    }
  },
  fuseHum() {
    tone({ frequency: 120, seconds: 0.6, type: 'sine', volume: 0.08 });
    tone({ frequency: 240, seconds: 0.6, type: 'sine', volume: 0.04, delay: 0.05 });
  },
  splash() {
    noiseBurst({ seconds: 0.5, volume: 0.2, lowpass: 700 });
  },
  // oil worked into rust: a squeak that gives up, then a clean click
  oilCombine() {
    tone({ frequency: 1900, endFrequency: 1100, seconds: 0.16, type: 'sine', volume: 0.1 });
    tone({ frequency: 1500, endFrequency: 900, seconds: 0.12, type: 'sine', volume: 0.08, delay: 0.14 });
    noiseBurst({ seconds: 0.05, volume: 0.16, lowpass: 3200, delay: 0.3 });
    tone({ frequency: 1046, seconds: 0.22, type: 'triangle', volume: 0.13, delay: 0.34 });
  },
  // two pocket items that do not belong together: a dull clink
  combineRefuse() {
    noiseBurst({ seconds: 0.06, volume: 0.14, lowpass: 1500 });
    tone({ frequency: 320, endFrequency: 210, seconds: 0.14, type: 'triangle', volume: 0.12 });
  },
  // the stopcock grinding round, water easing off
  valveGrind() {
    for (let i = 0; i < 6; i += 1) {
      noiseBurst({ seconds: 0.09, volume: 0.12, lowpass: 900, delay: i * 0.13 });
    }
    tone({ frequency: 180, endFrequency: 90, seconds: 0.8, type: 'sine', volume: 0.14, delay: 0.1 });
  },
  dawnChime() {
    [523, 659, 784].forEach((frequency, i) => {
      tone({ frequency, seconds: 0.7, type: 'triangle', volume: 0.12, delay: i * 0.18 });
    });
  },
};

export function toggleMute() {
  muted = !muted;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

/** Browsers want a user gesture first; call from any click or key. */
export function wakeAudio() {
  ensureContext();
}
