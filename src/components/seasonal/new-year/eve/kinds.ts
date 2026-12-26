/* How each kind of burst flies and looks. */
import type { Kind } from "./show";

type Look = {
  /** Drag, gravity, late droop and when it starts. */
  k: number; g: number; droop: number; droopAt: number;
  life: number; /** Radial stroke. */ ray: number; /** Analytic tail, seconds. */ tail: number; /** Line width. */ width: number;
};
export const KIND: Record<Exclude<Kind, "digit">, Look> = {
  opener: { k: 1.7, g: 0.15, droop: 0.04, droopAt: 0.8, life: 3.6, ray: 0.2, tail: 0.3, width: 2.4 },
  peony: { k: 2.4, g: 0.2, droop: 0.025, droopAt: 1.2, life: 2.9, ray: 0, tail: 0, width: 2.0 },
  mai: { k: 3.6, g: 0.03, droop: 0.08, droopAt: 1.5, life: 3.3, ray: 0.32, tail: 0, width: 2.0 },
  ring: { k: 3.0, g: 0.1, droop: 0.02, droopAt: 1.4, life: 2.8, ray: 0, tail: 0, width: 1.3 },
  willow: { k: 1.6, g: 0.24, droop: 0.03, droopAt: 0.9, life: 4.0, ray: 0, tail: 1.4, width: 1.3 },
  far: { k: 3.0, g: 0.2, droop: 0.06, droopAt: 1, life: 2.8, ray: 0, tail: 0, width: 1.2 },
};
