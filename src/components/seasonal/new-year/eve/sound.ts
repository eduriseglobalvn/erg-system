/* Synthesised whistles and booms. Created on the tap that turns sound on, never before. */
import { COUNT, type Show } from "./show";

export type Sound = { between(from: number, to: number, show: Show): void; close(): void };

export function createSound(): Sound | null {
  const Context = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) return null;
  const ac = new Context();
  void ac.resume();
  const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  function voice(src: AudioScheduledSourceNode, type: BiquadFilterType, f0: number, f1: number, dur: number, vol: number, delay = 0) {
    const t = ac.currentTime + delay;
    const gain = ac.createGain();
    const filter = ac.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(f0, t);
    filter.frequency.exponentialRampToValueAtTime(f1, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(t);
    src.stop(t + dur + 0.05);
  }
  const hiss = () => {
    const s = ac.createBufferSource();
    s.buffer = noise;
    return s;
  };

  return {
    between(from, to, show) {
      // after a hidden tab the missed booms stay silent
      if (to - from > 1 || to < -COUNT) return;
      for (const r of show.rockets) if (r.t > from && r.t <= to && r.t < 23) voice(hiss(), "bandpass", 500, 2200, r.dur, 0.025);
      for (const b of show.bursts) {
        if (!(b.t > from && b.t <= to) || b.weight < 0.45) continue;
        const o = ac.createOscillator();
        o.frequency.setValueAtTime(90, ac.currentTime + 0.12);
        o.frequency.exponentialRampToValueAtTime(40, ac.currentTime + 0.7);
        voice(o, "lowpass", 200, 80, 0.7, 0.12, 0.12);
        voice(hiss(), "lowpass", 700, 120, 1.1, 0.07, 0.12);
      }
    },
    close() {
      void ac.close();
    },
  };
}
