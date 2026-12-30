import { live, useGame } from './store';

// Pump hum and pouring noise, synthesised so there are no audio files to load.
let ctx: AudioContext | null = null, hum: GainNode, pour: GainNode;

/** Browsers only allow audio after a click, so call this from one. */
export function wake() {
  if (!useGame.getState().sound) return;
  if (ctx) { void ctx.resume(); return; }
  try {
    const a = new AudioContext(), out = a.createGain(); out.gain.value = 0.5; out.connect(a.destination);
    hum = a.createGain(); hum.gain.value = 0; const low = a.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 260;
    [50, 100.7].forEach(f => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(low); o.start(); });
    low.connect(hum).connect(out);
    const buf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = a.createBufferSource(); noise.buffer = buf; noise.loop = true; noise.start();
    const band = a.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 1900; band.Q.value = 0.8;
    pour = a.createGain(); pour.gain.value = 0; noise.connect(band).connect(pour).connect(out); ctx = a;
  } catch { ctx = null; }
}

export function soundTick() {
  if (!ctx) return;
  const s = live.shot, on = useGame.getState().sound && s && !s.done;
  hum.gain.setTargetAtTime(on && s.on ? 0.05 + s.p * 0.008 : 0, ctx.currentTime, 0.08);
  pour.gain.setTargetAtTime(on ? Math.min(0.12, s.flow * 0.022 + s.chan * 0.03) : 0, ctx.currentTime, 0.1);
}
