import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";

import { cameraShift, TRAIL, trailPoint, type Climber } from "@/features/games/climb/climb-model";
import { ck } from "@/features/games/climb/climb-tokens";
import { ClimberShape, climberKind, type ClimberMood } from "@/features/games/climb/climbers";
import { ergEnterpriseTokens as tk } from "@/themes/erg-enterprise-tokens";

const c = ck.color;
const { width: W, height: H } = ck.scene;
const TRAIL_D = `M${TRAIL.map(([x, y]) => `${x} ${y}`).join(" L")}`;
/** Scene units a phone shows at once; the camera slides the rest. */
const PHONE_VIEW = 250;
const ME_SIZE = 46;
const OTHER_SIZE = 26;

const jump = keyframes({ "0%,100%": { transform: "translateY(0)" }, "30%": { transform: "translateY(-16px)" }, "60%": { transform: "translateY(0)" }, "80%": { transform: "translateY(-6px)" } });
const slip = keyframes({ "0%,100%": { transform: "translateX(0)" }, "20%": { transform: "translateX(-6px)" }, "40%": { transform: "translateX(6px)" }, "60%": { transform: "translateX(-4px)" }, "80%": { transform: "translateX(4px)" } });
const bob = keyframes({ "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-2px)" } });
const drift = keyframes({ from: { transform: "translateX(-30px)" }, to: { transform: "translateX(30px)" } });
const wave = keyframes({ "0%,100%": { transform: "skewY(0deg)" }, "50%": { transform: "skewY(-8deg)" } });

const MOOD_ANIMATION: Record<ClimberMood, string> = { happy: `${jump} 700ms ease-out`, oops: `${slip} 500ms ease-in-out`, idle: `${bob} 2.4s ease-in-out infinite` };
const still = { "@media (prefers-reduced-motion: reduce)": { animation: "none", transition: "none" } };
const move = `transform ${tk.motion.duration.slow * 2}ms ${tk.motion.easing.emphasized}`;

function Scenery() {
  return (
    <>
      <defs>
        <linearGradient id="climb-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c.skyTop} /><stop offset="1" stopColor={c.skyBottom} /></linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#climb-sky)" />
      <circle cx="330" cy="70" r="30" fill={c.sun} />
      <Box component="g" sx={{ animation: `${drift} 14s ease-in-out infinite alternate`, ...still }}>
        <ellipse cx="80" cy="90" rx="34" ry="12" fill={c.cloud} opacity=".9" /><ellipse cx="100" cy="80" rx="22" ry="12" fill={c.cloud} opacity=".9" />
        <ellipse cx="300" cy="210" rx="30" ry="10" fill={c.cloud} opacity=".8" />
      </Box>
      <polygon points="-40,600 70,260 180,600" fill={c.farPeak} /><polygon points="230,600 350,300 460,600" fill={c.farPeak} />
      <polygon points={`-20,${H} 200,45 420,${H}`} fill={c.rock} />
      <polygon points={`200,45 420,${H} 200,${H}`} fill={c.rockShade} opacity=".55" />
      <path d="M200 45 L152 165 L175 150 L195 172 L215 148 L238 170 L248 165 Z" fill={c.snow} />
      <path d={`M-20 ${H} L-20 545 Q100 505 200 540 Q300 575 420 535 L420 ${H} Z`} fill={c.grass} />
      {[[250, 560], [285, 572], [350, 552], [20, 575]].map(([x, y]) => <polygon key={`${x}-${y}`} points={`${x},${y} ${x - 11},${y + 26} ${x + 11},${y + 26}`} fill={c.grassDark} />)}
      {/* base camp tent */}
      <polygon points="22,572 44,540 66,572" fill={c.flag} /><polygon points="40,572 44,552 48,572" fill={c.ink} opacity=".5" />
    </>
  );
}

function SummitFlag({ raised }: { raised: boolean }) {
  const [x, y] = TRAIL[TRAIL.length - 1];
  return (
    <g>
      <rect x={x - 1.5} y={y - 48} width="3" height="48" fill={c.pole} />
      <Box component="path" d={`M${x + 1.5} ${y - 48} L${x + 30} ${y - 39} L${x + 1.5} ${y - 30} Z`} fill={raised ? c.flag : c.white} stroke={c.flag} strokeWidth="1.5" sx={{ transformOrigin: `${x}px ${y - 39}px`, animation: `${wave} 1.6s ease-in-out infinite`, ...still }} />
    </g>
  );
}

type MountainProps = {
  total: number;
  me: { name: string; climberId: string; altitude: number; mood: ClimberMood };
  others: readonly Climber[];
  /** Phone: show a window of the scene that follows the player. */
  follow?: boolean;
};

/** The mountain: trail with one camp per question, the class on it, the player's climber highlighted. */
export function Mountain({ total, me, others, follow = false }: MountainProps) {
  const steps = Math.max(1, total);
  const mine = trailPoint(me.altitude / steps);
  const view = follow ? PHONE_VIEW : H;
  const shift = follow ? cameraShift(mine.y, view) : 0;
  // Climbers on the same camp spread out a little instead of hiding each other.
  const spread = (index: number) => ((index * 37) % 21) - 10;
  return (
    <Box component="svg" viewBox={`0 0 ${W} ${view}`} role="img" aria-label={`Ngọn núi: bạn ở bậc ${me.altitude} trên ${total}`} preserveAspectRatio="xMidYMid slice" sx={{ display: "block", width: "100%", height: "100%" }}>
      <Box component="g" sx={{ transform: `translateY(${shift}px)`, transition: move, ...still }}>
        <Scenery />
        <path d={TRAIL_D} fill="none" stroke={c.trail} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d={TRAIL_D} fill="none" stroke={c.trailDone} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${me.altitude / steps} 1`} />
        {Array.from({ length: steps - 1 }, (_, i) => {
          const point = trailPoint((i + 1) / steps);
          const done = i + 1 <= me.altitude;
          return <circle key={i} cx={point.x} cy={point.y} r="5" fill={done ? c.campDone : c.camp} stroke={done ? c.white : c.rockShade} strokeWidth="1.5" />;
        })}
        <SummitFlag raised={me.altitude >= steps} />
        {[...others].sort((a, b) => a.altitude - b.altitude).map((other, index) => {
          const point = trailPoint(other.altitude / steps);
          return (
            <Box component="g" key={other.id} sx={{ transform: `translate(${point.x - OTHER_SIZE / 2 + spread(index)}px, ${point.y - OTHER_SIZE}px)`, transition: move, ...still }}>
              <g transform={`scale(${OTHER_SIZE / 100})`}><ClimberShape kind={climberKind(other.climberId)} /></g>
            </Box>
          );
        })}
        <Box component="g" sx={{ transform: `translate(${mine.x - ME_SIZE / 2}px, ${mine.y - ME_SIZE}px)`, transition: move, ...still }}>
          <Box component="g" key={`${me.mood}-${me.altitude}`} sx={{ animation: MOOD_ANIMATION[me.mood], ...still }}>
            <g transform={`scale(${ME_SIZE / 100})`}><ClimberShape kind={climberKind(me.climberId)} mood={me.mood} /></g>
          </Box>
          <g transform={`translate(${ME_SIZE / 2}, -8)`}>
            <rect x="-30" y="-10" width="60" height="18" rx="9" fill={c.ink} />
            <text x="0" y="3" textAnchor="middle" fill={c.white} fontSize={ck.fs[11]} fontWeight={ck.weight.bold}>{me.name.length > 9 ? `${me.name.slice(0, 8)}…` : me.name}</text>
          </g>
        </Box>
      </Box>
    </Box>
  );
}
