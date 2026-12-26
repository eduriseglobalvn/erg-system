/* After sign-in: one bud opens into a five-petal blossom that drops a petal each second. */
import Box from "@mui/material/Box";
import useMediaQuery from "@mui/material/useMediaQuery";

import { maiPopup, maiUrl } from "@/themes/erg-seasonal-new-year-mai";

import { GreetingPopup } from "../shared/greeting-popup";
import { canMove } from "../shared/motion";
import type { GreetingProps } from "../types";

/** Where each petal is rooted, as a fraction of its picture. */
const ROOTS = [[0.785, 0.411], [0.325, 0.713], [0.661, 0.727], [0.508, 0.213], [0.225, 0.399]] as const;
const IMAGES = ["popup-branch", "popup-sepals", "popup-center", "popup-bud", ...ROOTS.map((_, i) => `popup-petal-${i}`)].map(maiUrl);

type Keys = Keyframe[];
const play = (card: HTMLElement, selector: string, keys: Keys, duration: number, delay = 0, easing = "cubic-bezier(.2,.8,.3,1)") =>
  card.querySelectorAll(selector).forEach((el) => el.animate(keys, { delay, duration, easing, fill: "both" }));

function enter(card: HTMLElement) {
  play(card, ".mt-bud", [{ opacity: 1, transform: "scale(.7)" }, { opacity: 1, transform: "scale(1.08)", offset: 0.7 }, { opacity: 0, transform: "scale(1.45)" }], 480);
  ROOTS.forEach(([x, y], i) => play(card, `[data-petal="${i}"]`, [{ opacity: 0, transform: `translate(${(0.5 - x) * 70}%,${(0.5 - y) * 70}%) scale(.3) rotate(-28deg)` }, { opacity: 1, offset: 0.3 }, { opacity: 1, transform: "none" }], 560, 300 + i * 75, "cubic-bezier(.2,.9,.3,1.18)"));
  play(card, ".mt-sepals", [{ opacity: 0, transform: "scale(.3)" }, { opacity: 1, transform: "none" }], 420, 260);
  play(card, ".mt-center", [{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "none" }], 420, 700);
  play(card, ".mt-back", [{ opacity: 0, transform: "scale(.86) rotate(-5deg)" }, { opacity: 1, transform: "none" }], 700, 120);
  play(card, ".mt-tag", [{ opacity: 0, transform: "translateY(34px)" }, { opacity: 1, transform: "none" }], 500, 360);
  return 1150;
}

/** A petal leaves the blossom, sways down and fades. */
function drop(card: HTMLElement, i: number, duration = 950, delay = 0) {
  const petal = card.querySelector<HTMLElement>(`[data-petal="${i}"]`);
  if (!petal || petal.dataset.gone) return;
  petal.dataset.gone = "1";
  if (!canMove()) return void (petal.style.opacity = "0");
  const [x, y] = ROOTS[i]!;
  const side = x < 0.5 ? -1 : 1;
  const size = petal.parentElement!.clientWidth;
  const down = size * (1.02 - y * 0.45);
  petal.animate([
    { opacity: 1, transform: "none" },
    { opacity: 1, transform: `translate(${side * size * 0.07}px,${size * 0.03}px) rotate(${side * 12}deg)`, offset: 0.18 },
    { opacity: 1, transform: `translate(${side * size * 0.26}px,${down * 0.5}px) rotate(${side * 70}deg) scale(.82)`, offset: 0.65 },
    { opacity: 0, transform: `translate(${side * size * 0.2}px,${down}px) rotate(${side * 128}deg) scale(.6)` },
  ], { delay, duration, easing: "cubic-bezier(.45,.05,.7,.7)", fill: "both" });
}

// The top petal goes first: with `left` seconds remaining, petals `left` and up are gone.
const tick = (card: HTMLElement, left: number) => {
  for (let i = 4; i >= left; i--) drop(card, i);
};

function leave(card: HTMLElement) {
  for (let i = 4; i >= 0; i--) drop(card, i, 640, (4 - i) * 35);
  play(card, ".mt-center", [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "rotate(50deg) scale(.5)" }], 420, 330, "ease-in");
  play(card, ".mt-sepals", [{ opacity: 1 }, { opacity: 0 }], 300, 420);
  play(card, ".mt-back", [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.9)" }], 480, 280, "ease-in");
  play(card, ".mt-tag", [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(28px)" }], 420, 330, "ease-in");
  return 860;
}

export default function Greeting({ role, name, time, onShown }: GreetingProps) {
  const roomy = useMediaQuery("(min-width:768px)", { noSsr: true });
  const student = role === "student";
  return (
    <GreetingPopup enter={enter} images={IMAGES} leave={leave} onShown={onShown} sx={maiPopup(!student && time === "evening", !student && roomy)} tick={tick}>
      {({ titleId, close }) => (
        <Box className="mt-card" data-time={time}>
          <div aria-hidden className="mt-flower">
            <img alt="" className="mt-back" src={IMAGES[0]} />
            <img alt="" className="mt-sepals" src={IMAGES[1]} />
            {ROOTS.map(([x, y], i) => (
              <img alt="" className="mt-petal" data-petal={i} key={i} src={IMAGES[4 + i]} style={{ transformOrigin: `${x * 100}% ${y * 100}%` }} />
            ))}
            <img alt="" className="mt-center" src={IMAGES[2]} />
            <img alt="" className="mt-bud" src={IMAGES[3]} />
          </div>
          <div className="mt-tag">
            <h2 id={titleId}>Năm mới rạng rỡ, {student ? name || "bạn" : "thầy\u00a0cô"}!</h2>
            <p>{student ? "Chúc em mỗi ngày nở thêm một điều hay." : "Chúc thầy\u00a0cô nhiều sức khỏe, lớp học luôn rộn ràng."}</p>
            {close}
          </div>
        </Box>
      )}
    </GreetingPopup>
  );
}
