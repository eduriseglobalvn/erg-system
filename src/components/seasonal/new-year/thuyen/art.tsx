/* The river pictures, composed from the painted webp layers: boats are built here so pots follow the real numbers. */
import { createContext, useContext, useId, useLayoutEffect, useRef, useState, type ReactNode, type SVGProps } from "react";
import GlobalStyles from "@mui/material/GlobalStyles";
import type { SxProps, Theme } from "@mui/material/styles";

import { TH_ART_BASE, TH_FONT, th, thFontFace, thSvg, thTitleSx } from "@/themes/erg-seasonal-new-year-thuyen";

import { GreetingLine } from "../shared/greeting-line";

/** `-ph` files are the lighter phone versions. */
export const art = (name: string, phone?: boolean) => `${TH_ART_BASE}${name}${phone ? "-ph" : ""}.webp`;

export function Title({ text, component, sx }: { text: string; component?: "p" | "h2"; sx: SxProps<Theme> }) {
  return (
    <>
      <GlobalStyles styles={thFontFace} />
      <GreetingLine component={component} font={TH_FONT} sx={[thTitleSx, ...(Array.isArray(sx) ? sx : [sx])]} text={text} />
    </>
  );
}

export function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current!;
    const read = () => setSize((old) => (old.w === el.clientWidth && old.h === el.clientHeight ? old : { w: el.clientWidth, h: el.clientHeight }));
    read();
    if (typeof ResizeObserver !== "function") return;
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [ref, size] as const;
}

const Ids = createContext("th");
export const useIds = () => useContext(Ids);
const useSafeId = () => `th${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

type ArtProps = Omit<SVGProps<SVGSVGElement>, "children"> & { w: number; h: number; radius?: number; top?: number; children: (clip: string) => ReactNode };

export function Art({ w, h, radius, top = 0, children, ...rest }: ArtProps) {
  const id = useSafeId();
  return (
    <svg aria-hidden focusable="false" height={h} overflow="visible" viewBox={`0 0 ${w} ${h}`} width={w} {...rest}>
      <defs>
        <radialGradient id={`${id}glow`}>
          <stop offset="0" stopColor={thSvg.glow[0]} stopOpacity=".85" />
          <stop offset=".35" stopColor={thSvg.glow[1]} stopOpacity=".35" />
          <stop offset="1" stopColor={thSvg.glow[2]} stopOpacity="0" />
        </radialGradient>
        <filter colorInterpolationFilters="sRGB" height="160%" id={`${id}dusk`} width="110%" x="-5%" y="-30%">
          <feColorMatrix values={thSvg.duskMatrix} />
        </filter>
        {radius ? (
          <clipPath id={`${id}clip`}>
            <rect height={h + top} rx={radius} width={w} y={-top} />
          </clipPath>
        ) : null}
      </defs>
      <Ids.Provider value={id}>{children(radius ? `url(#${id}clip)` : "none")}</Ids.Provider>
    </svg>
  );
}

export function Img({ name, phone, x, y, w, h, ...rest }: { name: string; phone?: boolean; x: number; y: number; w: number; h: number } & Omit<SVGProps<SVGImageElement>, "x" | "y" | "name">) {
  return <image height={h} href={art(name, phone)} width={w} x={x} y={y} {...rest} />;
}

/** Deck places in boat units (920x230, deck y 126, waterline y 196). */
export const POTS = [270, 348, 426, 504, 582, 660];

export type BoatSpec = {
  pots: number;
  slots?: number[];
  /** Pot scale. */
  ps?: number;
  /** Draw empty rings on free places. */
  rings?: boolean;
  /** Badge radius; 0 or absent: no numbers. */
  numbers?: number;
  labels?: number[];
  /** Only this label gets a badge. */
  only?: number;
  /** Index of the pot just set down. */
  fresh?: number;
  phone?: boolean;
};

function Boat({ pots, slots = POTS, ps = 1, rings, numbers = 0, labels, only, fresh = -1, phone }: BoatSpec) {
  const placed = slots.slice(0, pots).map((x, i) => ({ x, i, y: i % 2 ? 129 : 127 }));
  return (
    <>
      <Img h={230} name="boat" phone={phone} w={920} x={0} y={0} />
      {placed.map(({ x, y, i }) => (
        <g key={i}>
          <ellipse cx={x + 6} cy={y} fill={th.inkDark} opacity=".34" rx="44" ry="7" />
          <g className={i === fresh ? "th-new" : undefined}>
            <Img h={200 * ps} name={`pot${(i % 6) + 1}`} phone={phone} w={170 * ps} x={x - 85 * ps} y={y - 196 * ps} />
          </g>
        </g>
      ))}
      {rings
        ? slots.slice(pots).map((x, n) => {
            const y = (pots + n) % 2 ? 129 : 127;
            return (
              <g key={x}>
                <ellipse cx={x} cy={y - 4} fill={th.inkDark} fillOpacity=".28" rx={31 * ps} ry="11" stroke={th.redDeep} strokeWidth="7" />
                <ellipse cx={x} cy={y - 4} fill="none" rx={31 * ps} ry="11" stroke={th.cream} strokeWidth="3.5" />
              </g>
            );
          })
        : null}
      {numbers
        ? placed.map(({ x, y, i }) => {
            const label = labels?.[i] ?? i + 1;
            return only && label !== only ? null : (
              <g className={i === fresh ? "th-new" : undefined} key={i}>
                <circle cx={x} cy={y - 21} fill={th.cream} r={numbers} stroke={th.redDeep} strokeWidth={numbers / 7} />
                <text fill={th.redDeep} fontSize={numbers * 1.12} fontWeight="700" textAnchor="middle" x={x} y={y - 21 + numbers * 0.38}>{label}</text>
              </g>
            );
          })
        : null}
    </>
  );
}

/** A boat on a scene: left edge x, waterline wy, scale k; `flip` puts the bow to the left. Reflection, lamps and foam included. */
export function Place({ x, wy, k, flip, lamps, className, clip, ...boat }: BoatSpec & { x: number; wy: number; k: number; flip?: boolean; lamps?: boolean; className?: string; clip?: string }) {
  const ids = useIds();
  const mask = useSafeId();
  const at = `translate(${flip ? x + 920 * k : x} ${wy - 196 * k}) scale(${flip ? -k : k} ${k})`;
  const clipPath = clip === "none" ? undefined : clip;
  return (
    <>
      <mask height="240" id={mask} maskUnits="userSpaceOnUse" width="1100" x="-60" y="0">
        {Array.from({ length: 16 }, (_, i) => (
          <rect fill="white" height={Math.max(3, 10 - i * 0.6)} key={i} width="1000" x="-40" y={i * 13} />
        ))}
      </mask>
      <g clipPath={clipPath}>
        <g className="th-refl">
          <g transform={at}>
            <g opacity={lamps ? 0.42 : 0.32} transform="translate(0 388) scale(1 -1)">
              <g mask={`url(#${mask})`}>
                <Boat {...boat} />
              </g>
            </g>
          </g>
        </g>
      </g>
      <g className={className}>
        <g transform={at}>
          <g filter={lamps ? `url(#${ids}dusk)` : undefined}>
            <Boat {...boat} />
          </g>
        </g>
        {lamps ? (
          <g clipPath={clipPath}>
            {[[108, 92], [852, 62]].map(([px, py]) => {
              const lx = x + (flip ? 920 - px! : px!) * k;
              const ly = wy + (py! - 196) * k;
              return (
                <g key={px}>
                  <circle cx={lx} cy={ly} fill={`url(#${ids}glow)`} r={60 * k} />
                  <path d={`M${lx} ${ly}v${34 * k}`} stroke={th.wood} strokeWidth={4 * k} />
                  <rect fill={th.lampGlass} height={22 * k} rx={7 * k} stroke={th.red} strokeWidth={3 * k} width={18 * k} x={lx - 9 * k} y={ly - 12 * k} />
                  {Array.from({ length: 9 }, (_, j) => (
                    <rect fill={th.lampLight} height={4 * k} key={j} opacity={0.8 - j * 0.07} rx={2 * k} width={(44 - j * 2) * k} x={lx - (22 - j) * k + (j % 2 ? 7 : -7) * k} y={wy + (10 + j * 13) * k} />
                  ))}
                </g>
              );
            })}
          </g>
        ) : null}
      </g>
      {Array.from({ length: 9 }, (_, i) => {
        const a = x + 90 * k;
        const span = 730 * k;
        return <rect fill={lamps ? th.foamNight : th.foam} height={Math.max(1.4, 3 * k)} key={i} opacity={0.85 - (i % 4) * 0.15} rx={1.5 * k} width={span * (0.08 + (i % 3) * 0.05)} x={a + (span * ((i * 37) % 90)) / 100} y={wy - 3 * k + (i % 4) * 7 * k} />;
      })}
    </>
  );
}
