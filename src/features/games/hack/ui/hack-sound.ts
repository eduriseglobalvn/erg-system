// Short beeps for the terminal, made with the Web Audio API: no sound files to download.
const STORE = "erg.hack.sound";
const TONES = { ok: [660, 880], bad: [196], alarm: [880, 440, 880], loot: [523, 659, 784, 1047] } as const;

let context: AudioContext | null = null;

export function soundOn() {
  try {
    return localStorage.getItem(STORE) !== "off";
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(STORE, on ? "on" : "off");
  } catch {
    // Private mode: the choice lasts for this page only, and that is fine.
  }
}

/** Plays a few quiet notes; silent when the student turned sound off or the browser has no audio. */
export function beep(kind: keyof typeof TONES) {
  if (!soundOn() || typeof AudioContext === "undefined") return;
  try {
    context ??= new AudioContext();
    const start = context.currentTime;
    TONES[kind].forEach((frequency, index) => {
      const oscillator = context!.createOscillator();
      const gain = context!.createGain();
      oscillator.type = "square";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.04, start + index * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, start + index * 0.09 + 0.08);
      oscillator.connect(gain).connect(context!.destination);
      oscillator.start(start + index * 0.09);
      oscillator.stop(start + index * 0.09 + 0.09);
    });
  } catch {
    // Audio is a nicety: a browser that refuses it must not stop the game.
  }
}
