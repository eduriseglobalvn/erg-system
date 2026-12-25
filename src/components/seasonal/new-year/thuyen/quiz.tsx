/* Homework: the same boat carries one pot per assignment; a small boat goes down the river one stage per answer. */
import type { ReactNode } from "react";
import Box from "@mui/material/Box";

import { th, thGroundSx, thRailSx, thSceneSx, thSvg } from "@/themes/erg-seasonal-new-year-thuyen";
import type { QuizStation } from "@/domain/seasonal/quiz-season";

import { QuizRailFrame } from "../shared/quiz-rail";
import { quizSize } from "../shared/quiz-size";
import type { QuizListProps, QuizPart, QuizRailProps, QuizSceneProps, SeasonTime } from "../types";
import { Art, Img, Place, type BoatSpec } from "./art";

/** Eight smaller places on the homework boat. */
const EIGHT = [250, 312, 374, 436, 498, 560, 622, 684];

/** `done` pots on a boat with a place for each assignment, eight at most (one stays free while any is open). */
function deck(done: number, total: number): BoatSpec {
  const places = Math.min(8, Math.max(total, done));
  const pots = Math.min(done, done < total ? places - 1 : places);
  return { pots, slots: EIGHT.slice(0, places), ps: 0.8, rings: true };
}

function Sky({ night, phone, w, h, hz }: { night: boolean; phone: boolean; w: number; h: number; hz: number }) {
  const sc = Math.max(w / 1600, h / 260);
  return (
    <>
      <rect fill={night ? th.plum : th.skyDay} height={h} width={w} />
      <Img h={400 * sc} name={night ? "bg-eve" : "bg-day"} phone={phone} w={1600 * sc} x={0} y={hz - 218 * sc} />
    </>
  );
}

function Scene({ part, w, h, phone, time, text, status, moving, children }: { part: "welcome" | "arrival" | "list"; w: number; h: number; phone: boolean; time: SeasonTime; text: string; status?: boolean; moving?: boolean; children: (night: boolean) => ReactNode }) {
  const sx = thSceneSx(phone, time === "evening");
  return (
    <Box data-testid={status ? "ny-arrival" : undefined} role={status ? "status" : undefined} sx={{ ...sx.root, ...quizSize(part, phone) }}>
      <Art className={moving ? "th-handin" : ""} h={h} overflow="hidden" preserveAspectRatio="xMidYMax slice" radius={14} w={w}>
        {(clip) => <g clipPath={clip}>{children(time === "evening")}</g>}
      </Art>
      {text ? <Box component="p" sx={sx.text}>{text}</Box> : null}
    </Box>
  );
}

const handedIn = (station: QuizStation) => `Đã nộp ${station.after.done}/${station.after.total} bài${station.after.more ? " gần nhất" : ""}`;

function Welcome({ season }: QuizSceneProps) {
  const phone = Boolean(season.phone);
  const { station, time } = season;
  const w = phone ? 350 : 800;
  const h = phone ? 150 : 215;
  const before = station?.before;
  const waiting = station?.pending ? station.after.done : 0;
  const qh = phone ? 96 : 140;
  const x = w - qh * 0.42;
  const y = h - qh * 0.45;
  const s = phone ? 0.42 : 0.6;
  const r = phone ? 9 : 13;
  const boat = deck(before?.done ?? 0, before?.total ?? 8);
  const text = !station ? "" : waiting ? `Chậu mai số ${waiting} đang chờ trên bến.` : `${handedIn(station)}.`;
  return (
    <Scene h={h} part="welcome" phone={phone} text={text} time={time} w={w}>
      {(night) => (
        <>
          <Sky h={h} hz={h * 0.66} night={night} phone={phone} w={w} />
          <Place {...boat} k={phone ? 0.36 : 0.56} lamps={night} phone={phone} wy={h - (phone ? 8 : 12)} x={phone ? -51 : -40} />
          <Img h={qh} name="quay" phone={phone} w={qh * 1.583} x={w - qh * 1.35} y={h - qh + 6} />
          {!station || waiting ? <Img h={200 * s} name="pot1" phone={phone} w={170 * s} x={x - 85 * s} y={y - 196 * s} /> : null}
          {waiting ? (
            <>
              <circle cx={x} cy={y - 21 * s} fill={th.cream} r={r} stroke={th.redDeep} strokeWidth="2" />
              <text fill={th.redDeep} fontSize={r + 3} fontWeight="700" textAnchor="middle" x={x} y={y - 21 * s + r * 0.4}>{waiting}</text>
            </>
          ) : null}
        </>
      )}
    </Scene>
  );
}

function Arrival({ season }: QuizSceneProps) {
  const phone = Boolean(season.phone);
  const { station, time } = season;
  const w = phone ? 340 : 900;
  const h = phone ? 200 : 300;
  const k = phone ? 0.4 : 0.9;
  const after = station?.after;
  const number = station?.pending ? station.after.done : 0;
  const boat = deck(after?.done ?? 1, after?.total ?? 8);
  const fresh = number ? boat.pots - 1 : -1;
  const labels = after ? Array.from({ length: boat.pots }, (_, i) => after.done - boat.pots + 1 + i) : undefined;
  const text = !station ? "Đã nộp bài. Thuyền đã nhận chậu mai." : number ? `Bài ${number} đã lên thuyền: ${station.after.done}/${station.after.total}${station.after.more ? " gần nhất" : ""}.` : `${handedIn(station)}.`;
  return (
    <Scene h={h} moving={fresh >= 0} part="arrival" phone={phone} status text={text} time={time} w={w}>
      {(night) => (
        <>
          <Sky h={h} hz={h * 0.66} night={night} phone={phone} w={w} />
          <g className="th-mine">
            <Place {...boat} fresh={fresh} k={k} labels={labels} lamps={night} numbers={number ? (phone ? 24 : 18) : 0} only={number} phone={phone} wy={h - (phone ? 10 : 14)} x={phone ? -20 : (w - 920 * k) / 2} />
          </g>
        </>
      )}
    </Scene>
  );
}

function ListBand({ done, total, more, phone, time }: QuizListProps) {
  const w = phone ? 343 : 1096;
  const h = phone ? 100 : 120;
  const k = phone ? 0.36 : 0.62;
  const open = Math.max(0, total - done);
  const count = `${done}/${total} bài${more ? " gần nhất" : ""}`;
  const text = total === 0 ? "Chưa có bài được giao." : open === 0 && !more ? `Đã nộp ${count}. Thuyền đầy mai!` : phone ? `Đã nộp ${count}, còn ${open} chỗ.` : `Đã nộp ${count}, trên thuyền còn ${open} chỗ.`;
  return (
    <Scene h={h} part="list" phone={phone} text={text} time={time} w={w}>
      {(night) => (
        <>
          <Sky h={h} hz={h * 0.7} night={night} phone={phone} w={w} />
          <Place {...deck(done, total)} k={k} lamps={night} phone={phone} wy={h - (phone ? 8 : 10)} x={w - 900 * k} />
        </>
      )}
    </Scene>
  );
}

/** A mai in small: trunk, leaves, six five-petal blossoms. */
function Crown() {
  const c = thSvg.crown;
  return (
    <>
      <path d="M21.5 14V7M21.5 11L16 7M21.5 10L27.5 6" fill="none" stroke={c.trunk} strokeWidth="1.3" />
      <ellipse cx="12.5" cy="9" fill={c.leaf} rx="2.6" ry="1.3" />
      <ellipse cx="31" cy="8.5" fill={c.leaf} rx="2.6" ry="1.3" />
      {[[15.5, 6], [21.5, 1], [28, 5], [18.5, 10], [25, 10], [23, 5.5]].map(([x, y]) => (
        <g fill={c.petal} key={`${x},${y}`} stroke={c.petalEdge} strokeWidth=".35" transform={`translate(${x} ${y})`}>
          {[0, 72, 144, 216, 288].map((a) => <circle cy="-1.9" key={a} r="1.65" transform={`rotate(${a})`} />)}
          <circle fill={c.heart} r=".9" stroke="none" />
        </g>
      ))}
    </>
  );
}

function Rail({ answered, total, time }: QuizRailProps) {
  const sx = thRailSx(total, time === "evening");
  const c = thSvg.crown;
  const q = thSvg.quay;
  const share = total ? answered / total : 0;
  return (
    <QuizRailFrame answered={answered} sx={sx.root} total={total}>
      <Box aria-hidden sx={sx.river}>
        <Box sx={sx.track}>
          {Array.from({ length: total }, (_, i) => <i className={i < answered ? "on" : undefined} key={i} style={{ left: `${((i + 1) / total) * 100}%` }} />)}
          <Box style={{ transform: `translateX(${share * 100}%)` }} sx={sx.mover}>
            <svg viewBox="0 -3 48 33">
              <path d="M2 16Q24 22 46 12Q42 24 34 27H12Q6 25 2 16Z" fill={th.red} />
              <path d="M2 16Q24 22 46 12" fill="none" stroke={th.creamLine} strokeWidth="1.6" />
              <path d="M30 20q4-3 9-1q-4 4-9 1z" fill={th.cream} />
              <circle cx="34.5" cy="20" fill={c.eye} r="1.4" />
              <rect fill={c.pot} height="6" rx="2" width="9" x="17" y="13" />
              <Crown />
            </svg>
          </Box>
        </Box>
        <Box component="svg" sx={sx.quay} viewBox="0 0 48 40">
          <path d="M26 12h22v28H26z" fill={q.base} />
          <path d="M20 20h28v5H20zM14 27h34v5H14zM8 34h40v6H8z" fill={q.step} />
          <path d="M20 20h28v2H20zM14 27h34v2H14zM8 34h40v2H8z" fill={q.lip} />
          <path d="M34 2v12" stroke={q.pole} strokeWidth="2.5" />
          <path d="M35 2h11l-3 4 3 4H35z" fill={th.red} />
        </Box>
      </Box>
      <Box aria-hidden component="b" sx={sx.count}>{`${answered}/${total}`}</Box>
    </QuizRailFrame>
  );
}

/** Desktop: the far bank with one moored boat. Phone: quiet water only. */
function Ground({ time, phone }: { time: SeasonTime; phone: boolean }) {
  const night = time === "evening";
  return (
    <Box aria-hidden sx={thGroundSx(phone, night)}>
      {phone ? null : (
        <Art h={108} overflow="hidden" preserveAspectRatio="xMaxYMax slice" w={1440}>
          {() => (
            <>
              <Sky h={108} hz={62} night={night} phone={false} w={1440} />
              <Place k={0.42} lamps={night} pots={3} ps={0.9} wy={99} x={880} />
            </>
          )}
        </Art>
      )}
    </Box>
  );
}

const quiz: QuizPart = { Welcome, Arrival, Rail, ListBand, Ground };

export default quiz;
