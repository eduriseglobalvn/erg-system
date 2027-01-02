import type { ReactNode } from "react";

import { noel } from "@/themes/erg-seasonal-noel";

const G = noel.gold;
const C = noel.coral;
const NONE = { stroke: "none" } as const;

/** Christmas objects drawn as 24px line icons: one stroke colour (currentColor) and at most two accents. */
const ICONS = {
  home: (
    <>
      <path d="M5 11v8.5h14V11" />
      <path d="M2.8 12.2 12 4l9.2 8.2" />
      <path d="M16.5 7.6V4.5h2v4.9" />
      <rect fill={C} height="5.3" rx=".8" width="4" x="10" y="14.2" {...NONE} />
      <path d="M6.6 9.2 12 4.4l5.4 4.8-1.6 1.2-1.3-1.1-2.5 1.3-2.5-1.3-1.3 1.1z" fill={G} {...NONE} />
    </>
  ),
  calendar: (
    <>
      <rect height="15" rx="2.4" width="16" x="4" y="5" />
      <path d="M8.5 3v4M15.5 3v4" />
      <path d="m12 9.6 1.3 2.6 2.8.4-2 2 .5 2.8-2.6-1.4-2.6 1.4.5-2.8-2-2 2.8-.4z" fill={G} {...NONE} />
    </>
  ),
  bell: (
    <>
      <path d="M5.8 16.5c1.6-1.3 1.8-3.2 1.8-5.3a4.4 4.4 0 0 1 8.8 0c0 2.1.2 4 1.8 5.3z" />
      <path d="M12 4.2v1.5" />
      <circle cx="12" cy="19.2" fill={G} r="1.7" {...NONE} />
      <path d="M12 6.6c-1.5-2.4-4-2.2-3.6-.5.3 1.1 2.1 1 3.6.5zm0 0c1.5-2.4 4-2.2 3.6-.5-.3 1.1-2.1 1-3.6.5z" fill={C} {...NONE} />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="10.6" r="7.6" />
      <path d="M12 6.2 9.6 10h1.6L9.2 13.4h5.6L12.8 10h1.6z" fill="currentColor" {...NONE} />
      <path d="M7.4 19.6h9.2l-1-3.2H8.4z" fill={C} {...NONE} />
      <circle cx="12" cy="5.6" fill={G} r=".9" {...NONE} />
    </>
  ),
  gift: (
    <>
      <rect height="9.5" rx="1.6" width="16" x="4" y="10.5" />
      <rect height="3.6" rx="1.2" width="18" x="3" y="7.2" />
      <rect fill={C} height="12.8" width="2" x="11" y="7.2" {...NONE} />
      <path d="M12 7.2C10.6 3.4 7 4.2 8.2 6.3 9 7.3 12 7.2 12 7.2zm0 0c1.4-3.8 5-3 3.8-.9-.8 1-3.8.9-3.8.9z" />
    </>
  ),
  note: (
    <>
      <rect height="17" rx="2.2" width="13" x="5" y="3.5" />
      <path d="M8.5 9h6M8.5 12.5h6M8.5 16h3.5" />
      <path d="M14 3.5v6l1.6-1.3 1.6 1.3v-6z" fill={C} {...NONE} />
    </>
  ),
  chat: (
    <>
      <path d="M4 5.5h16v11h-8.4l-4 4v-4H4z" />
      <path d="M12 8v5.6M9.6 9.4l4.8 2.8M14.4 9.4l-4.8 2.8" stroke={C} />
    </>
  ),
  mug: (
    <>
      <path d="M5 9.2h11v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" />
      <path d="M16 10.6h1.4a2.2 2.2 0 0 1 0 4.4H16" />
      <path d="M5.6 9.8h9.8v1.8H5.6z" fill={C} {...NONE} />
      <path d="M8.2 3.4c-1 1 1 2 0 3.2M12 3.4c-1 1 1 2 0 3.2" stroke={G} />
    </>
  ),
  cup: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
      <path d="M8 5.6H5.6a2 2 0 0 0 2.4 3.6M16 5.6h2.4a2 2 0 0 1-2.4 3.6" />
      <path d="M12 13v3M8.6 20h6.8M9.6 20v-1.4a2.4 2.4 0 0 1 4.8 0V20" />
      <path d="m12 5.4.9 1.7 1.8.3-1.3 1.3.3 1.8-1.7-.9-1.7.9.3-1.8-1.3-1.3 1.8-.3z" fill={G} {...NONE} />
    </>
  ),
  tree: (
    <>
      <path d="M12 4 7.4 10.4h2.8L6 16.2h5v4h2v-4h5l-4.2-5.8h2.8z" />
      <circle cx="12" cy="3.6" fill={G} r="1.5" {...NONE} />
      <circle cx="10.6" cy="13" fill={C} r="1" {...NONE} />
      <circle cx="14" cy="11" fill={G} r=".9" {...NONE} />
      <circle cx="13.6" cy="14.6" fill={C} r="1" {...NONE} />
    </>
  ),
  ginger: (
    <>
      <circle cx="12" cy="6" r="3" />
      <path d="M9.2 10.4C7 10.4 5 10 3.8 9l-.6 2c1.2 1 3.2 1.6 4.8 1.6v2.6l-2.2 5h3.2L12 17l2.8 3.2H18l-2.2-5v-2.6c1.6 0 3.6-.6 4.8-1.6l-.6-2c-1.2 1-3.2 1.4-5.4 1.4z" />
      <circle cx="12" cy="13.2" fill={C} r=".9" {...NONE} />
      <circle cx="12" cy="16" fill={C} r=".9" {...NONE} />
      <path d="M10.9 6.5c.7.7 1.5.7 2.2 0" stroke={C} />
    </>
  ),
  bauble: (
    <>
      <circle cx="12" cy="14" r="7" />
      <path d="M10 5.2h4v2.2h-4z" fill={G} {...NONE} />
      <path d="M12 5.2V3.4c1.6-1.2 2.6 0 1.8.9" />
      <path d="m8.8 14.2 2.2 2.2 4.2-4.2" stroke={C} strokeWidth="1.9" />
    </>
  ),
  ribbon: (
    <>
      <circle cx="12" cy="9.5" r="5.6" />
      <path d="M9 14.4 7.2 21l4.8-2.4 4.8 2.4-1.8-6.6z" fill={C} {...NONE} />
      <path d="m12 6.6.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2L9.1 8.8l2-.3z" fill={G} {...NONE} />
    </>
  ),
  clipboard: (
    <>
      <rect height="16" rx="2" width="14" x="5" y="5" />
      <rect fill={G} height="3.6" rx="1" width="6" x="9" y="3" />
      <path d="m8.8 13.4 2.2 2.2 4.2-4.4" stroke={C} strokeWidth="1.9" />
    </>
  ),
  candy: (
    <>
      <circle cx="12" cy="12" r="4.6" />
      <path d="M7.6 10.4 3.8 8.6v6.8l3.8-1.8M16.4 10.4l3.8-1.8v6.8l-3.8-1.8" />
      <path d="M9.4 8.6 14.6 15.4" stroke={C} strokeWidth="1.9" />
    </>
  ),
  flag: (
    <>
      <path d="M6 21V3.5" />
      <path d="M6 5h13l-3 4.2 3 4.3H6" />
      <circle cx="11.5" cy="9.2" fill={C} r="1.9" {...NONE} />
    </>
  ),
  mail: (
    <>
      <rect height="12.5" rx="2" width="17" x="3.5" y="6" />
      <path d="m4 7 8 6 8-6" />
      <circle cx="12" cy="13.6" fill={C} r="2.1" {...NONE} />
    </>
  ),
  chart: (
    <>
      <path d="M3.5 20h17" />
      <rect height="7" rx=".8" width="3" x="5" y="12" />
      <rect height="11" rx=".8" width="3" x="10.5" y="8" />
      <rect height="5" rx=".8" width="3" x="16" y="14" />
      <path d="m12 2.6.8 1.6 1.7.25-1.25 1.2.3 1.7-1.55-.8-1.55.8.3-1.7-1.25-1.2 1.7-.25z" fill={G} {...NONE} />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="13" r="7.2" />
      <path d="M12 9v4l2.6 1.6" />
      <circle cx="5.6" cy="5.4" fill={G} r="2" {...NONE} />
      <circle cx="18.4" cy="5.4" fill={G} r="2" {...NONE} />
    </>
  ),
  books: (
    <>
      <rect height="5" rx="1.2" width="16" x="4" y="14.5" />
      <rect height="5" rx="1.2" width="13" x="5.5" y="9.5" />
      <rect height="4.6" rx="1.2" width="10" x="7" y="4.4" />
      <path d="M8 17h3" stroke={C} />
      <path d="M9.4 6.7h5" stroke={G} />
    </>
  ),
  tag: (
    <>
      <path d="M4.5 12.4 12.4 4.5h6.6a.5.5 0 0 1 .5.5v6.6l-7.9 7.9a1.6 1.6 0 0 1-2.2 0l-4.9-4.9a1.6 1.6 0 0 1 0-2.2z" />
      <circle cx="16.2" cy="7.8" fill={G} r="1.3" {...NONE} />
      <path d="m10.6 12.6.7 1.4 1.5.2-1.1 1.1.3 1.5-1.4-.7-1.4.7.3-1.5-1.1-1.1 1.5-.2z" fill={C} {...NONE} />
    </>
  ),
  lock: (
    <>
      <rect height="10" rx="2" width="14" x="5" y="10.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      <circle cx="12" cy="15" fill={G} r="1.4" {...NONE} />
      <path d="M12 16v2" stroke={G} />
    </>
  ),
  plug: (
    <>
      <path d="M9 3v4M15 3v4" />
      <path d="M6.5 7h11v4a5.5 5.5 0 0 1-11 0z" />
      <path d="M12 16.5V21" />
      <path d="M6.9 10.4h10.2" stroke={C} strokeWidth="1.9" />
    </>
  ),
  star: (
    <>
      <path d="m12 3.2 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
      <path d="m12 7.6 1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z" fill={G} {...NONE} />
    </>
  ),
  pencil: (
    <>
      <path d="M4 20l1-4.4L15.6 5a1.8 1.8 0 0 1 2.6 0l.8.8a1.8 1.8 0 0 1 0 2.6L8.4 19z" />
      <path d="M4 20l1-4.4 3.4 3.4z" fill={G} {...NONE} />
      <path d="M14.8 5.8l3.4 3.4" stroke={C} strokeWidth="2.8" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type NoelIconName = keyof typeof ICONS;

export function NoelIcon({ name, size = 22, strokeWidth = 1.6 }: { name: NoelIconName; size?: number; strokeWidth?: number }) {
  return (
    <svg aria-hidden className="noel-icon" fill="none" height={size} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={strokeWidth} style={{ flexShrink: 0 }} viewBox="0 0 24 24" width={size}>
      {ICONS[name]}
    </svg>
  );
}
