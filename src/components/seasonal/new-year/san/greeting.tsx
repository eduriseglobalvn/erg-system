/* After sign-in: a red envelope opens, the card slides out of it. */
import useMediaQuery from "@mui/material/useMediaQuery";
import Box from "@mui/material/Box";

import { sanArt as C, sanPopup } from "@/themes/erg-seasonal-new-year-san";

import { GreetingPopup } from "../shared/greeting-popup";
import { createStage } from "../shared/motion";
import type { GreetingProps } from "../types";
import { hideBroken, src } from "./art";
import { Paper, Tray } from "./envelope";

const DOME = "M0 100C0 40 20 2 50 2S100 40 100 100Z";
const LID = "M0 0H100V68C100 86 78 99 50 99S0 86 0 68Z";
const POCKET = "M0 1C28 10 72 10 100 1V92Q100 100 92 100H8Q0 100 0 92Z";

const T = (transform: string) => ({ transform });
type Step = [string, Keyframe[], number, number, ("backwards" | "forwards")?, string?];

/** The card goes first and waits for the longest step: the stage ends every animation with its first one. */
function play(card: HTMLElement, total: number, [first, frames, delay, ms, fill, easing]: Step, rest: Step[]) {
  const stage = createStage();
  const options = (at: number, duration: number, mode: "backwards" | "forwards" = "backwards", ease = "ease-in-out") => ({ delay: at, duration, fill: mode, easing: ease });
  const find = (selector: string) => (selector ? card.querySelector(selector) : card);
  const run = (selector: string, keys: Keyframe[], extra: KeyframeAnimationOptions) => {
    const el = find(selector);
    if (el) stage.run(el, keys, extra);
  };
  run(first, frames, { ...options(delay, ms, fill, easing), endDelay: total - delay - ms });
  rest.forEach(([selector, keys, at, duration, mode, ease]) => run(selector, keys, options(at, duration, mode, ease)));
  return total;
}

const tucked = (card: HTMLElement) => (card.querySelector(".tl-staff") ? "translateX(-210px) scale(.55)" : "translateY(170px)");
const fade = (from: number, to: number) => [{ opacity: from }, { opacity: to }];

const enter = (card: HTMLElement) =>
  play(card, 1140, ["", [{ opacity: 0, transform: "translateY(120px) rotate(-5deg)" }, { opacity: 1, transform: "none" }], 0, 320, "backwards", "cubic-bezier(.2,.8,.3,1.15)"], [
    [".tl-flap-shut", [T("scaleY(1)"), T("scaleY(0)")], 330, 180, "backwards", "ease-in"],
    [".tl-flap-open", [T("scaleY(0)"), T("scaleY(1)")], 510, 180, "backwards", "ease-out"],
    [".tl-thiep", [{ transform: tucked(card), opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: "none", opacity: 1 }], 640, 500, "backwards", "cubic-bezier(.25,.8,.3,1.1)"],
    [".tl-spray-a", fade(0, 1), 760, 340],
    [".tl-spray-b", fade(0, 1), 760, 340],
  ]);

const leave = (card: HTMLElement) =>
  play(card, 890, ["", [{ opacity: 1, transform: "none" }, { opacity: 1, transform: "translateY(-18px) rotate(2deg)", offset: 0.25 }, { opacity: 0, transform: "translateY(320px) rotate(9deg)" }], 540, 340, "forwards", "ease-in"], [
    [".tl-thiep", [{ transform: "none", opacity: 1 }, { opacity: 1, offset: 0.85 }, { transform: tucked(card), opacity: 0 }], 0, 280, "forwards"],
    [".tl-flap-open", [T("scaleY(1)"), T("scaleY(0)")], 250, 130, "forwards", "ease-in"],
    [".tl-flap-shut", [T("scaleY(0)"), T("scaleY(1)")], 380, 160, "forwards", "ease-out"],
    [".tl-spray-a", fade(1, 0), 0, 250, "forwards"],
    [".tl-spray-b", fade(1, 0), 0, 250, "forwards"],
  ]);

const IMAGES = [src("bx-scene"), src("bx-spray")];

export default function Greeting({ role, name, time, onShown }: GreetingProps) {
  const wide = useMediaQuery("(min-width:768px)", { noSsr: true });
  const student = role === "student";
  const landscape = !student && wide;
  return (
    <GreetingPopup enter={enter} images={IMAGES} leave={leave} onShown={onShown} sx={sanPopup(time === "evening", landscape)}>
      {({ titleId, close, left }) => (
        <Box className={landscape ? "tl-staff" : undefined} data-time={time} sx={{ height: "100%", position: "relative" }}>
          <div className="tl-env tl-under">
            <div className="tl-flap tl-flap-open"><Paper d={DOME} fill={C.redDark} /></div>
            <div className="tl-back" />
          </div>
          <div className="tl-thiep">
            <img onError={hideBroken} alt="" className="tl-scene" src={IMAGES[0]} />
            <h2 id={titleId}>
              Năm mới đủ đầy, <br />
              {student ? name || "bạn" : "thầy cô"}!
            </h2>
            <p>{student ? "Chúc em khỏe, vui và cả nhà sum vầy." : "Chúc thầy cô bình an, cả nhà sum vầy."}</p>
          </div>
          <div className="tl-env tl-over">
            <div className="tl-pocket"><Paper d={POCKET} fill={C.red} /></div>
            <div className="tl-flap tl-flap-shut"><Paper d={LID} fill={C.maroon} /></div>
          </div>
          <img onError={hideBroken} alt="" className="tl-spray tl-spray-a" src={IMAGES[1]} />
          <img onError={hideBroken} alt="" className="tl-spray tl-spray-b" src={IMAGES[1]} />
          <Tray left={left} />
          {close}
        </Box>
      )}
    </GreetingPopup>
  );
}
