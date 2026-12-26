/* Shared drawing bits of "Sân nhà": the title face, pictures, doors and falling petals. */
import Box from "@mui/material/Box";
import GlobalStyles from "@mui/material/GlobalStyles";
import { keyframes } from "@mui/material/styles";

import { SAN_ASSETS, sanArt as C, sanFontFace, sanOnce, sanStill } from "@/themes/erg-seasonal-new-year-san";

export const src = (name: string) => `${SAN_ASSETS}${name}.webp`;
export const TitleFont = () => <GlobalStyles styles={sanFontFace} />;

export const hideBroken = (event: React.SyntheticEvent<Element>) => event.currentTarget.setAttribute("style", "display:none");
// Chrome draws a broken-picture icon for a failed SVG image; hiding it leaves the plain ground.
export const Img = ({ name, ...props }: { name: string } & React.SVGProps<SVGImageElement>) => <image key={name} href={src(name)} onError={(event) => event.currentTarget.setAttribute("display", "none")} {...props} />;

const doorOpen = keyframes`from{transform:scale(1,1)}`;
const lightIn = keyframes`from{opacity:0}`;
const petal = keyframes`0%{opacity:0;transform:translate(0,0) rotate(0)}15%{opacity:1}75%{opacity:1}100%{opacity:0;transform:translate(46px,120px) rotate(210deg)}`;

export const lightSx = sanOnce(lightIn, "1.4s .7s ease-out backwards");

/** Two leaves hinged on the door frame, opening outwards; ratio = open width / closed width. */
export function Doors({ x, y, w, h, ratio }: { x: number; y: number; w: number; h: number; ratio: number }) {
  return (
    <>
      {[x, x + w].map((hinge, side) => (
        // The drawing rests open; the animation only starts it from closed.
        <Box component="g" key={hinge} style={{ transformOrigin: `${hinge}px ${y + h / 2}px`, transform: `scale(${-ratio},1.1)` }} sx={{ transformBox: "view-box", ...sanOnce(doorOpen, "1.5s .25s cubic-bezier(.45,0,.2,1) backwards") }}>
          <g transform={side ? `translate(${2 * hinge} 0) scale(-1 1)` : undefined}>
            <Img height={h} name="leaf" preserveAspectRatio="none" width={w / 2} x={hinge} y={y} />
          </g>
        </Box>
      ))}
    </>
  );
}

export function Petals({ at }: { at: Array<[number, number]> }) {
  return (
    <>
      {at.map(([x, y], i) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <Box component="g" sx={{ animation: `${petal} 1.9s ${0.3 + i * 0.12}s ease-in both`, opacity: 0, [sanStill]: { animation: "none" } }}>
            <path d="M0 0C-4 -3 -8 -9 -4 -12Q0 -13.5 4 -12C8 -9 4 -3 0 0Z" fill={C.yellow} stroke={C.yellowDeep} strokeWidth=".8" />
          </Box>
        </g>
      ))}
    </>
  );
}
