// DEV ONLY: /teacher/games/climb runs the teacher's screens with a made-up class that climbs by itself, without a room or backend.
// ?seconds=20 shortens the match, to see it run out of time.
import { useEffect, useRef, useState } from "react";

import { SAMPLE_QUESTIONS } from "@/features/games/climb/dev/sample-questions";
import { ClimbHostView } from "@/features/games/climb/teacher/climb-host-view";
import { splitGroups, type ClimbMode, type ClimbRoom, type RoomClimber } from "@/features/games/climb/teacher/climb-room";

const NAMES = ["Minh Anh", "Hoàng Bảo", "Thu Khánh", "Gia Huy", "Phương Linh", "Đức Trí", "Vân Hà", "Khánh Ly", "Quốc An", "Bảo Ngọc", "Tuấn Kiệt", "Mỹ Duyên", "Anh Khoa", "Thảo Vy", "Trung Hiếu", "Ngọc Hân", "Đăng Khôi", "Kim Ngân", "Hải Nam", "Thanh Trúc", "Nhật Long", "Cẩm Tú", "Xuân Phúc", "Diễm My", "Công Vinh", "Lan Chi", "Tấn Tài", "Yến Vy"];
const TICK_MS = 500;
const COUNTDOWN_MS = 3_000;
const MINUTE_MS = 60_000;

function mix(climbers: readonly RoomClimber[], mode: ClimbMode): RoomClimber[] {
  const groups = splitGroups(climbers.length, mode);
  return climbers.map((climber, index) => ({ ...climber, group: groups[index] }));
}

const newRoom = (): ClimbRoom => ({
  phase: "LOBBY",
  code: "4827",
  quizTitle: "Bài 4: Quản lý tệp và thư mục",
  className: "7A2",
  classSize: 32,
  questionCount: 18,
  missing: ["Khôi Nguyên", "Tường Vi", "Hải Đăng", "Yến Nhi"],
  mode: "SOLO",
  map: "snow",
  minutes: 10,
  worst: [],
  climbers: NAMES.map((name, index) => ({ id: `s${index}`, name, group: 1, height: 0, best: 0, hearts: 3, correct: 0, answered: 0, status: "climbing", wrong: [] })),
});

/** Half a second of a pretended student: some climb well, some keep answering wrong, one lost the connection, one went away. */
function advance(climber: RoomClimber, index: number, mode: ClimbMode): RoomClimber {
  const chance = Math.random();
  if (index === 8) return { ...climber, status: "offline" };
  if (index === 21 && climber.best > 12) return { ...climber, status: "idle" };
  if (chance < 0.06) {
    const right = Math.random() < (index % 7 === 5 ? 0.25 : 0.75);
    const { title } = SAMPLE_QUESTIONS[Math.floor(Math.random() ** 2 * SAMPLE_QUESTIONS.length)];
    const wrong = right || climber.wrong.includes(title) ? climber.wrong : [...climber.wrong, title];
    return { ...climber, status: "asked", answered: climber.answered + 1, correct: climber.correct + Number(right), hearts: Math.min(3, climber.hearts + Number(right)), wrong };
  }
  const falls = chance > 0.95;
  const height = Math.max(0, climber.height + (falls ? -8 : Math.round(Math.random() * (1.2 + (index % 5) * 0.35))));
  return { ...climber, status: falls && mode === "ROPE" ? "hanging" : "climbing", height, best: Math.max(climber.best, height), hearts: falls ? Math.max(1, climber.hearts - 1) : climber.hearts };
}

/** A pretended rope: nobody gets further than its length above the other. */
function tie(climbers: RoomClimber[]): RoomClimber[] {
  return climbers.map((climber) => {
    const limit = Math.min(...climbers.filter(({ group, status }) => group === climber.group && status !== "offline" && status !== "idle").map(({ height }) => height)) + 16;
    return climber.height > limit ? { ...climber, height: limit, best: Math.max(climber.best === climber.height ? limit : climber.best, limit) } : climber;
  });
}

function worstOf(climbers: readonly RoomClimber[]): ClimbRoom["worst"] {
  return SAMPLE_QUESTIONS.map(({ id, title }) => ({ id, title, players: climbers.filter(({ wrong }) => wrong.includes(title)).length }))
    .filter(({ players }) => players > 0)
    .sort((a, b) => b.players - a.players);
}

export default function PreviewHost() {
  const [room, setRoom] = useState(newRoom);
  const [timeUp, setTimeUp] = useState(false);
  const clock = useRef({ startsAt: 0, endsAt: 0, pausedLeft: 0 });
  const { phase } = room;
  const setPhase = (next: ClimbRoom["phase"]) => setRoom((current) => ({ ...current, phase: next }));
  const changeClimbers = (change: (current: ClimbRoom) => RoomClimber[]) => setRoom((current) => ({ ...current, climbers: change(current) }));

  useEffect(() => {
    if (phase !== "COUNTDOWN" && phase !== "RUNNING") return undefined;
    const timer = window.setInterval(() => {
      const now = Date.now();
      if (phase === "COUNTDOWN") {
        if (now >= clock.current.startsAt) setPhase("RUNNING");
      } else if (now >= clock.current.endsAt) {
        setTimeUp(true);
        setPhase("ENDED");
      } else {
        setRoom((current) => {
          const moved = current.climbers.map((climber, index) => advance(climber, index, current.mode));
          const climbers = current.mode === "ROPE" ? tie(moved) : moved;
          return { ...current, climbers, worst: worstOf(climbers) };
        });
      }
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [phase]);

  return (
    <ClimbHostView
      room={room}
      timeUp={timeUp}
      getRemainingMs={() => (phase === "PAUSED" ? clock.current.pausedLeft : Math.max(0, clock.current.endsAt - Math.max(Date.now(), clock.current.startsAt)))}
      getCountdownMs={() => clock.current.startsAt - Date.now()}
      onSettings={(next) => setRoom((current) => ({ ...current, ...next, climbers: next.mode === current.mode ? current.climbers : mix(current.climbers, next.mode) }))}
      onShuffle={() => changeClimbers((current) => mix(current.climbers, current.mode))}
      onMove={(id, group) => changeClimbers((current) => current.climbers.map((climber) => (climber.id === id ? { ...climber, group } : climber)))}
      onStart={() => {
        const seconds = Number(new URLSearchParams(window.location.search).get("seconds")) || room.minutes * 60;
        const startsAt = Date.now() + COUNTDOWN_MS;
        clock.current = { startsAt, endsAt: startsAt + seconds * 1000, pausedLeft: 0 };
        setPhase("COUNTDOWN");
      }}
      onAddMinutes={(minutes) => {
        clock.current.endsAt += minutes * MINUTE_MS;
        clock.current.pausedLeft += minutes * MINUTE_MS;
      }}
      onPause={() => {
        clock.current.pausedLeft = clock.current.endsAt - Date.now();
        setPhase("PAUSED");
      }}
      onResume={() => {
        clock.current.endsAt = Date.now() + clock.current.pausedLeft;
        setPhase("RUNNING");
      }}
      onEnd={() => setPhase(phase === "LOBBY" ? "CANCELLED" : "ENDED")}
      onAgain={() => {
        setTimeUp(false);
        setRoom(newRoom());
      }}
      onExit={() => window.location.assign("/teacher/games")}
    />
  );
}
