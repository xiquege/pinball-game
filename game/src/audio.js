// Neon Harbor Pinball — synthesised sound. Every effect is built with
// the Web Audio API at play time: no audio files, no network. The
// context is created lazily on the first user gesture (browsers block
// audio before one), and M toggles mute.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // A short oscillator blip with a pitch slide and an exponential fade.
  function blip({ type = 'sine', from = 440, to = null, dur = 0.08, vol = 0.5, delay = 0 }) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // Filtered noise burst (a thock, a click, a whoosh).
  function noise({ dur = 0.05, vol = 0.4, freq = 1200, delay = 0 }) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    flipper() {
      noise({ dur: 0.04, vol: 0.5, freq: 2400 });
      blip({ type: 'square', from: 220, to: 140, dur: 0.05, vol: 0.18 });
    },
    bumper() {
      blip({ type: 'sine', from: 520, to: 90, dur: 0.16, vol: 0.6 });
      noise({ dur: 0.05, vol: 0.25, freq: 900 });
    },
    sling() {
      noise({ dur: 0.06, vol: 0.5, freq: 700 });
      blip({ type: 'triangle', from: 180, to: 90, dur: 0.07, vol: 0.4 });
    },
    rollover() {
      blip({ type: 'sine', from: 880, to: 1320, dur: 0.09, vol: 0.4 });
    },
    target() {
      blip({ type: 'square', from: 660, to: 660, dur: 0.05, vol: 0.3 });
    },
    bank() {
      [523, 659, 784].forEach((f, i) => blip({ type: 'triangle', from: f, dur: 0.1, vol: 0.4, delay: i * 0.06 }));
    },
    neo() {
      [440, 554, 659, 880].forEach((f, i) => blip({ type: 'sine', from: f, dur: 0.12, vol: 0.4, delay: i * 0.07 }));
    },
    ramp() {
      [392, 523, 659, 784, 1046].forEach((f, i) => blip({ type: 'triangle', from: f, dur: 0.09, vol: 0.35, delay: i * 0.05 }));
    },
    jackpot() {
      [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => blip({ type: 'sine', from: f, dur: 0.16, vol: 0.45, delay: i * 0.07 }));
      noise({ dur: 0.4, vol: 0.15, freq: 3000, delay: 0.1 });
    },
    launch() {
      blip({ type: 'sawtooth', from: 120, to: 900, dur: 0.35, vol: 0.3 });
      noise({ dur: 0.2, vol: 0.2, freq: 1800 });
    },
    drain() {
      blip({ type: 'sawtooth', from: 320, to: 55, dur: 0.5, vol: 0.4 });
    },
    ballSave() {
      blip({ type: 'sine', from: 660, to: 990, dur: 0.12, vol: 0.4 });
    },
    nudge() {
      noise({ dur: 0.08, vol: 0.4, freq: 300 });
    },
    tilt() {
      blip({ type: 'sawtooth', from: 220, to: 40, dur: 0.8, vol: 0.5 });
      noise({ dur: 0.3, vol: 0.3, freq: 200 });
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => blip({ type: 'triangle', from: f, dur: 0.22, vol: 0.4, delay: i * 0.16 }));
    },
  };
}
