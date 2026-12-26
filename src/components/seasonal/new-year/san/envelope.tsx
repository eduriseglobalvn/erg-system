/* The paper parts of the red envelope, and the lacquer tray whose five seeds count the seconds down. */
import { sanArt as C } from "@/themes/erg-seasonal-new-year-san";

export function Paper({ d, fill }: { d: string; fill: string }) {
  return (
    <svg className="tl-fill" preserveAspectRatio="none" viewBox="0 0 100 100">
      <path d={d} fill={fill} />
      <path d={d} fill="none" stroke={C.seam} strokeOpacity=".75" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

const SEED = "M0 -19C7 -13 13 -2 12 7Q10 17 0 17T-12 7C-13 -2 -7 -13 0 -19Z";
const SEEDS: Array<[number, number, number]> = [[58, 58, -52], [94, 68, -18], [130, 52, 8], [167, 68, 34], [204, 56, 62]];
const oval = (rx: number, ry: number, cy: number, fill: string) => <ellipse cx="130" cy={cy} fill={fill} rx={rx} ry={ry} />;

export function Tray({ left }: { left: number }) {
  return (
    <svg aria-hidden className="tl-tray" viewBox="0 0 260 116">
      <ellipse cx="130" cy="70" fill={C.shade} opacity=".3" rx="124" ry="44" />
      {oval(126, 48, 62, C.shade)}
      {oval(126, 47, 56, C.tag)}
      {oval(112, 39, 56, C.shade)}
      {oval(104, 34, 60, C.cream)}
      <ellipse cx="130" cy="60" fill="none" rx="92" ry="28" stroke={C.red} strokeDasharray="1 6" strokeLinecap="round" strokeWidth="1.5" />
      {SEEDS.map(([x, y, turn], i) => {
        const eaten = i >= left ? " tl-eaten" : "";
        return (
          <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
            <g className={`tl-husk${eaten}`} fill={C.woodPale}>
              <path d="M-9 4Q-4 -7 0 3Q-4 10 -9 4Z" />
              <path d="M2 8Q10 1 9 10Q5 13 2 8Z" />
            </g>
            <g className={`tl-seed${eaten}`}>
              <ellipse cx="2" cy="4" fill={C.shade} opacity=".22" rx="11" ry="15" />
              <path d={SEED} fill={C.redDark} stroke={C.red} />
              <path d="M-6 6C-7 -2 -4 -9 0 -13" fill="none" stroke={C.cream} strokeLinecap="round" strokeOpacity=".7" strokeWidth="2.2" />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
