/* After a sign-in: someone on the bow holds out a pot of mai; one paper boat drifts off each second. */
import useMediaQuery from "@mui/material/useMediaQuery";

import { thPopupSx, thSvg, th } from "@/themes/erg-seasonal-new-year-thuyen";

import { GreetingPopup } from "../shared/greeting-popup";
import type { GreetingProps } from "../types";
import { art } from "./art";

const BOATS = [
  { tilt: -7, width: 54, sail: 16, top: 6 }, { tilt: 5, width: 60, sail: 24, top: 13 }, { tilt: -2, width: 50, sail: 18, top: 3 },
  { tilt: 9, width: 58, sail: 22, top: 11 }, { tilt: -5, width: 52, sail: 14, top: 8 },
];
const EASE = "cubic-bezier(.3,.6,.3,1)";

function enter(card: HTMLElement) {
  card.animate([{ transform: "translate(-90px,14px) rotate(-4deg)", opacity: 0 }, { transform: "translate(6px,-2px) rotate(1.2deg)", opacity: 1, offset: 0.7 }, { transform: "translate(0,0) rotate(0)", opacity: 1 }], { duration: 750, easing: EASE, fill: "backwards" });
  card.querySelector(".th-sit")?.animate([{ transform: "translate(0,26px)", opacity: 0 }, { transform: "translate(0,0)", opacity: 1 }], { duration: 650, delay: 250, easing: EASE, fill: "backwards" });
  return 1150;
}

function leave(card: HTMLElement) {
  card.animate([{ transform: "translate(0,0) rotate(0)", opacity: 1 }, { transform: "translate(30px,6px) rotate(2deg)", opacity: 1, offset: 0.2 }, { transform: "translate(-360px,40px) rotate(-7deg)", opacity: 0 }], { duration: 800, easing: EASE, fill: "forwards" });
  return 800;
}

export default function Greeting({ role, name, time, onShown }: GreetingProps) {
  const staff = role !== "student";
  const phone = useMediaQuery("(max-width:767.95px)", { noSsr: true });
  const evening = time === "evening";
  const back = art(evening ? "pop-bg-eve" : "pop-bg", phone);
  const sitter = art(staff ? "pop-lady" : "pop-kid", phone);
  const title = staff ? "Chúc mừng năm mới, thầy cô!" : name ? `Chúc mừng năm mới, ${name}!` : "Chúc mừng năm mới!";
  const p = thSvg.paper;
  return (
    <GreetingPopup enter={enter} images={[back, sitter]} leave={leave} onShown={onShown} sx={thPopupSx(staff, phone, evening)}>
      {({ titleId, close, left }) => (
        <div className="th-tt">
          <div className="th-pic">
            <svg aria-hidden focusable="false" viewBox="-20 -46 460 356">
              <image height="356" href={back} width="460" x="-20" y="-46" />
              <g className="th-sit">
                <image height="356" href={sitter} width="460" x="-20" y="-46" />
              </g>
            </svg>
          </div>
          <div className="th-panel">
            <h2 id={titleId}>{title}</h2>
            <p>{staff ? "Chúc thầy cô nhiều sức khỏe, mọi việc xuôi chèo mát mái." : "Chúc em một năm xuôi chèo mát mái, học đâu nhớ đó."}</p>
            {close}
          </div>
          <div aria-hidden className="th-water">
            {BOATS.map((boat, i) => (
              <span className={i >= left ? "th-pb is-gone" : "th-pb"} key={boat.tilt} style={{ marginTop: boat.top, width: boat.width }}>
                <svg style={{ transform: `rotate(${boat.tilt}deg)` }} viewBox="0 0 60 40">
                  <ellipse cx="30" cy="34" fill={th.ripple} opacity=".35" rx="28" ry="3" />
                  <path d="M14 37H47M20 39.5H40" opacity=".75" stroke={th.foam} strokeWidth="1.2" />
                  <path d="M2 20L30 25L28 33H13Z" fill={p.light} />
                  <path d="M30 25L58 20L46 33H28Z" fill={p.shade} />
                  <path d={`M${boat.sail} 22.5L31 2L30 25Z`} fill={p.sail} />
                  <path d={`M31 2L${60 - boat.sail} 22.5L30 25Z`} fill={p.sailShade} />
                  <path d="M2 20L30 25L58 20" fill="none" stroke={p.line} strokeLinejoin="round" strokeWidth="2.2" />
                </svg>
              </span>
            ))}
          </div>
        </div>
      )}
    </GreetingPopup>
  );
}
