// Bunyi tersintesis WebAudio: tanpa berkas audio eksternal.
let ctx = null;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freqFrom, freqTo, duration, type, gainValue) {
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const t = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t + duration);
  gain.gain.setValueAtTime(gainValue, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function noiseBurst(duration, gainValue, filterFreq) {
  const ac = ensureContext();
  if (!ac) return;
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * duration), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.value = gainValue;
  source.connect(filter).connect(gain).connect(ac.destination);
  source.start();
}

export const sfx = {
  punch() { noiseBurst(0.09, 0.5, 1400); blip(180, 70, 0.1, 'sine', 0.4); },
  kick() { noiseBurst(0.13, 0.55, 900); blip(140, 55, 0.16, 'sine', 0.5); },
  special() { blip(220, 880, 0.22, 'sawtooth', 0.22); noiseBurst(0.2, 0.35, 2600); },
  block() { blip(420, 300, 0.07, 'square', 0.18); },
  ko() { blip(320, 40, 0.6, 'sawtooth', 0.4); noiseBurst(0.4, 0.5, 600); },
  round() { blip(523, 523, 0.12, 'triangle', 0.25); setTimeout(() => blip(784, 784, 0.16, 'triangle', 0.25), 120); },
  jump() { blip(300, 520, 0.12, 'sine', 0.12); },
};
