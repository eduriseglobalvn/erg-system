import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";

import { NoelTrainArt } from "@/components/seasonal/noel-train-art";
import { useNoelTime } from "@/components/seasonal/use-noel-time";
import { nameWithoutTags } from "@/domain/formatters/format-initials";
import type { AssignmentFilter } from "@/features/elearning/student-dashboard/components/student-dashboard-assignments-view";
import type { StudentPageKey } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { journeyAt, journeyCaption, noelJourney } from "@/features/elearning/student-dashboard/utils/noel-journey";
import { useNoelProgress } from "@/features/elearning/student-dashboard/utils/noel-progress";
import { NoelCheckIcon } from "@/features/elearning/student-dashboard/utils/student-noel-icons";
import { noel } from "@/themes/erg-seasonal-noel";
import { noelTrainSx as s } from "@/themes/erg-seasonal-noel-train";

const TOOT_MS = 1700;
const ART = "/seasonal/noel/";
// Evening sky sparkles, in percent of the picture.
const STARS = [[8, 30], [43, 11], [58, 6], [73, 18]] as const;

function greeting(name: string) {
  const given = nameWithoutTags(name).split(" ").pop();
  return given ? `Giáng sinh ấm áp nhé, ${given}!` : "Giáng sinh ấm áp nhé!";
}

/** Christmas line above the phone's page title; on a computer it is written on the picture. */
export function NoelGreeting({ name }: { name: string }) {
  return (
    <>
      <link href={noel.scriptHref} precedence="default" rel="stylesheet" />
      <Typography sx={s.greetingPhone}>{greeting(name)}</Typography>
    </>
  );
}

/** Christmas train: every handed-in assignment lights a stop on the way to "Ga Noel". */
export function StudentNoelTrain({ accountId, completed, open, mobile = false, name, state }: {
  accountId: string;
  completed: StudentDashboardAssignment[];
  open: StudentDashboardAssignment[];
  mobile?: boolean;
  name: string;
  /** Until the assignments are loaded the picture shows without any count. */
  state: "ready" | "loading" | "failed";
}) {
  const time = useNoelTime();
  const ready = state === "ready";
  const target = noelJourney(completed, open);
  const progress = useNoelProgress(accountId, target.done, target.total, ready);
  const journey = journeyAt(target, progress.shownDone);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tooting, setTooting] = useState(false);
  const slot = ready && journey.total > 0 ? journey.trainSlot : 3;
  const stops = ready ? journey.stops : [];
  const selected = stops.find((stop) => stop.assignment.id === selectedId);
  const next = stops.find((stop) => !stop.done);
  const arrived = ready && journey.total > 0 && journey.done === journey.total && !progress.rolling;
  // The words state today's facts at once; only the picture replays the way there.
  const caption = journeyCaption(target, state);

  useEffect(() => {
    if (!tooting) return;
    const id = setTimeout(() => setTooting(false), TOOT_MS);
    return () => clearTimeout(id);
  }, [tooting]);

  const status = (stop: (typeof stops)[number]) => (stop.done ? "Đã nộp" : stop.assignment.dueLabel || "Chưa nộp");
  const stationName = (number: number) => (number === journey.total ? "Ga Noel" : `Ga ${number}`);
  const stopButtons = stops.map((stop) => (
    <Box
      aria-label={`${stationName(stop.number)}: ${stop.assignment.title}. ${status(stop)}`}
      aria-pressed={stop === selected}
      component="button"
      data-done={stop.done}
      key={stop.assignment.id}
      onClick={() => setSelectedId(stop.assignment.id)}
      sx={mobile ? s.rowStop(stop.done, stop === selected, stop === next) : s.lamp(stop.slot, stop.done, stop === selected, stop === next)}
      type="button"
    >
      <span>{stop.done ? <NoelCheckIcon fontSize="small" /> : stop.number}</span>
      {!mobile && !progress.waiting && stop === next ? <Box aria-hidden component="em" sx={s.sign}>Bài tiếp theo</Box> : null}
    </Box>
  ));

  return (
    <Box aria-label="Chuyến tàu Noel" component="section" data-testid="noel-train" sx={s.card}>
      <Box sx={s.view(mobile, time)}>
        <Box sx={s.world(mobile, slot)}>
          <Box alt="" component="img" height={360} src={`${ART}train-scene${time === "evening" ? "-evening" : ""}.svg`} sx={s.art} width={1120} />
          {time === "evening" ? (
            <>
              <Box alt="" component="img" src={`${ART}train-glow.svg`} sx={s.glow} />
              {STARS.map(([x, y], i) => <Box aria-hidden key={x} sx={s.star(x, y, i)} />)}
            </>
          ) : null}
          {arrived ? <Box alt="" component="img" src={`${ART}train-lit.svg`} sx={s.lit} /> : null}
          {mobile ? null : (
            <>
              <link href={noel.scriptHref} precedence="default" rel="stylesheet" />
              <Box sx={s.greeting(time)}>{greeting(name)}</Box>
            </>
          )}
          <Box sx={s.train(slot, progress.rolling)}>
            <Box aria-label="Kéo còi đoàn tàu" component="button" onClick={() => setTooting(true)} sx={s.trainButton(progress.waiting || progress.rolling)} type="button">
              <Box component="span" sx={s.body(tooting)}>
                <NoelTrainArt rolling={progress.rolling} time={time} />
              </Box>
              {tooting ? [0, 1, 2].map((i) => <Box component="span" data-puff key={i} sx={s.puff(i)} />) : null}
            </Box>
          </Box>
          {mobile ? null : stopButtons}
        </Box>
        {progress.finale ? (
          <Box aria-hidden data-testid="noel-finale" sx={s.storm}>
            {Array.from({ length: 10 }, (_, i) => <Box key={i} sx={s.stormFlake(i)} />)}
          </Box>
        ) : null}
      </Box>
      {mobile && stopButtons.length ? <Box sx={s.row}>{stopButtons}</Box> : null}
      <Box aria-live="polite" sx={s.caption}>
        <Typography variant="subtitle2">{caption.title}</Typography>
        <Typography color="text.secondary" variant={mobile ? "caption" : "body2"}>
          {selected ? `${stationName(selected.number)} · ${selected.assignment.title} · ${status(selected)}` : progress.waiting ? "" : caption.detail}
        </Typography>
      </Box>
    </Box>
  );
}

/** The three overview figures printed as a train ticket. */
export function StudentNoelTicket({ average, className, done, todo, onPageChange }: {
  average: string | number;
  className: string;
  done: string | number;
  todo: string | number;
  onPageChange: (page: StudentPageKey, filter?: AssignmentFilter) => void;
}) {
  const stubs = [
    { label: "Cần làm", note: "bài đang chờ", onClick: () => onPageChange("assignments", "todo"), value: todo },
    { label: "Đã nộp", note: "bài đã xong", onClick: () => onPageChange("assignments", "submitted"), value: done },
    { label: "Điểm trung bình", note: "thang 10", onClick: () => onPageChange("scores"), value: average },
  ];
  return (
    <Box sx={s.ticket}>
      <Box sx={s.ticketName}>
        <Box>
          <Typography color="text.primary" variant="subtitle2">Vé tới Ga Noel</Typography>
          <Typography component="p" variant="caption">{className}</Typography>
        </Box>
      </Box>
      {stubs.map((stub) => (
        <ButtonBase key={stub.label} onClick={stub.onClick} sx={s.stub}>
          <Box component="span" sx={s.number}>{stub.value}</Box>
          <Box component="span">
            <Typography component="span" sx={{ display: "block" }} variant="subtitle2">{stub.label}</Typography>
            <Typography color="text.secondary" component="span" variant="caption">{stub.note}</Typography>
          </Box>
        </ButtonBase>
      ))}
    </Box>
  );
}
