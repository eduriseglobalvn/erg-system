// Small synthesised sounds of the board. The browser lets them play only after the player touched the page.
const KEY = "erg-town-sound";
const VOLUME = 0.08;

export type TownSound = "dice" | "coin" | "right" | "wrong" | "build" | "jail" | "bell";
/** Notes of each sound: pitch in Hz, when it starts and how long it lasts, in seconds. */
const NOTES: Record<TownSound, readonly (readonly [number, number, number])[]> = {
  dice: [[320, 0, 0.04], [260, 0.09, 0.04], [340, 0.2, 0.04], [240, 0.34, 0.05]],
  coin: [[988, 0, 0.07], [1319, 0.07, 0.2]],
  right: [[659, 0, 0.1], [880, 0.1, 0.22]],
  wrong: [[262, 0, 0.14], [208, 0.14, 0.24]],
  build: [[392, 0, 0.08], [523, 0.08, 0.08], [659, 0.16, 0.18]],
  jail: [[165, 0, 0.18], [147, 0.2, 0.34]],
  bell: [[1047, 0, 0.35], [784, 0.25, 0.5]],
};
const SHARP: readonly TownSound[] = ["dice", "wrong", "jail"];

let context: AudioContext | null = null;

export const soundOn = () => {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
};
export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Private mode: the choice lasts until the page is left.
  }
}

/** Call from a tap or a key press: from then on the board may be heard. */
export function wakeSound() {
  const Context = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context || !soundOn()) return;
  context ??= new Context();
  if (context.state === "suspended") void context.resume();
}

export function playSound(name: TownSound) {
  if (!context || context.state !== "running" || !soundOn()) return;
  for (const [pitch, after, lasts] of NOTES[name]) {
    const start = context.currentTime + after;
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.type = SHARP.includes(name) ? "triangle" : "sine";
    tone.frequency.value = pitch;
    gain.gain.setValueAtTime(VOLUME, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + lasts);
    tone.connect(gain).connect(context.destination);
    tone.start(start);
    tone.stop(start + lasts);
  }
}
