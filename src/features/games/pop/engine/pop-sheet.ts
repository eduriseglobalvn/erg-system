// What a player looks like on the board: one picture with a frame for every way to look and every step.
// A student's PET is its 3D model drawn once into that picture (never a live model in the game); a student without
// a hatched PET is Bé Giọt, a drop of water on legs drawn here. Looks only: every player has the same body in the rules.
import { readPetLook } from "@/features/games/climb/engine/climb-pet";
import { seatColor } from "@/features/games/pop/engine/pop-model";

/** Frames of 128 px, eight a row; the point under the feet is at (64, 112). */
export const SHEET = { frame: 128, columns: 8, rows: 3, ox: 64, oy: 112 } as const;
export type PopSheet = HTMLCanvasElement;
/** Row of the sheet: looking at the viewer, away, or to the right (mirrored for the left). */
export type Facing = 0 | 1 | 2;

const IDLE = 2;
const RUN = 6;
const RUN_FRAME_MS = 70;
const IDLE_FRAME_MS = 480;
/** Radians a PET is turned for each row. The side view keeps a little of the face, like the climbing game's. */
const TURNS = [0, Math.PI, Math.PI / 3] as const;

/** Index of the frame to show. `still`: no stepping in place (less motion asked for). */
export function frameOf(facing: Facing, walking: boolean, ms: number, still = false) {
  const base = facing * SHEET.columns;
  if (walking) return base + IDLE + (Math.floor(ms / RUN_FRAME_MS) % RUN);
  return base + (still ? 0 : Math.floor(ms / IDLE_FRAME_MS) % IDLE);
}

const BOB = [0, -3, -5, -2, 0, -3];
const INK = "#143a66";

/** Bé Giọt: a drop of water on legs, with a swim ring in the colour of the seat. */
function drawBuddy(ctx: CanvasRenderingContext2D, facing: Facing, index: number, color: string) {
  const running = index >= IDLE;
  const step = running ? index - IDLE : 0;
  const bob = running ? BOB[step] : index === 1 ? -1.5 : 0;
  const side = facing === 2;
  const cx = SHEET.ox;
  const ground = SHEET.oy;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;

  // Legs: one forward, one back while running.
  const swing = running ? Math.sin((step / RUN) * Math.PI * 2) * 9 : 0;
  ctx.fillStyle = INK;
  for (const leg of [-1, 1]) {
    const x = cx + leg * (side ? 5 : 11) + (side ? swing * leg : 0);
    const lift = running && !side ? Math.max(0, leg * Math.sin((step / RUN) * Math.PI * 2)) * 7 : 0;
    ctx.beginPath();
    ctx.roundRect(x - 5, ground - 14 - lift, 10, 14, 4);
    ctx.fill();
  }

  // The drop: round below, a tip above that leans back while running sideways.
  const belly = ground - 38 + bob;
  const radius = side ? 24 : 27;
  const tip = cx + (side && running ? -6 : 0);
  const drop = new Path2D();
  drop.moveTo(tip, belly - 62);
  drop.bezierCurveTo(tip + 6, belly - 44, cx + radius, belly - 26, cx + radius, belly);
  drop.arc(cx, belly, radius, 0, Math.PI);
  drop.bezierCurveTo(cx - radius, belly - 26, tip - 6, belly - 44, tip, belly - 62);
  drop.closePath();
  ctx.fillStyle = "#6fcbff";
  ctx.fill(drop);
  ctx.stroke(drop);
  ctx.fillStyle = "rgba(255,255,255,.75)";
  ctx.beginPath();
  ctx.ellipse(cx - radius * 0.45, belly - 22, 4, 9, 0.5, 0, Math.PI * 2);
  ctx.fill();

  // The swim ring.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx, belly + 12, radius + 6, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.85)";
  for (const band of side ? [0] : [-1, 1]) ctx.fillRect(cx + band * (radius - 4) - 3, belly + 4, 6, 16);

  if (facing === 1) return;
  // The face.
  const eyeY = belly - 6;
  ctx.fillStyle = INK;
  for (const eye of side ? [10] : [-10, 10]) {
    ctx.beginPath();
    ctx.arc(cx + eye, eyeY, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx + (side ? 10 : 0), eyeY + 5, side ? 4 : 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

const buddies = new Map<number, PopSheet>();

/** Bé Giọt in the colour of a seat. null where a canvas cannot be drawn on (a test without a browser). */
export function buddySheet(seat: number): PopSheet | null {
  const known = buddies.get(seat);
  if (known) return known;
  const sheet = document.createElement("canvas");
  sheet.width = SHEET.frame * SHEET.columns;
  sheet.height = SHEET.frame * SHEET.rows;
  const ctx = sheet.getContext("2d");
  if (!ctx) return null;
  for (let row = 0; row < SHEET.rows; row++) {
    for (let index = 0; index < SHEET.columns; index++) {
      ctx.save();
      ctx.translate(index * SHEET.frame, row * SHEET.frame);
      drawBuddy(ctx, row as Facing, index, seatColor(seat));
      ctx.restore();
    }
  }
  buddies.set(seat, sheet);
  return sheet;
}

/** Every row: two frames standing, six running. */
export const PET_SHOTS = TURNS.flatMap((turn) => [
  ...Array.from({ length: IDLE }, (_, i) => ({ clip: "idle", at: i / IDLE, turn })),
  ...Array.from({ length: RUN }, (_, i) => ({ clip: "run", at: i / RUN, turn })),
]);

const pets = new Map<string, Promise<PopSheet | null>>();

/** The sheet of a PET ("species:level"), drawn once per look. null: not a PET, no WebGL, or the model did not load. */
export function petSheet(look: string): Promise<PopSheet | null> {
  const pet = readPetLook(look);
  if (!pet) return Promise.resolve(null);
  let sheet = pets.get(look);
  if (!sheet) {
    sheet = import("@/features/elearning/student-pet/pet-stage-3d")
      .then(({ bakePetSheet }) => bakePetSheet(pet.species, pet.level, { w: SHEET.frame, h: SHEET.frame, ox: SHEET.ox, oy: SHEET.oy }, PET_SHOTS, SHEET.columns))
      .catch((error: unknown) => {
        console.warn("Pop: the PET did not load, Bé Giọt stays", error);
        return null;
      });
    pets.set(look, sheet);
  }
  return sheet;
}
