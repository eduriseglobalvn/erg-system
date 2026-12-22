import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";

import { NoelScenePicture, noelSceneSrc } from "@/components/seasonal/noel-scene-picture";
import { NoelScriptFont } from "@/components/seasonal/noel-script-font";
import { NoelTrainArt } from "@/components/seasonal/noel-train-art";
import { useNoelTime } from "@/components/seasonal/use-noel-time";
import { givenName } from "@/domain/formatters/format-initials";
import type { AssignmentFilter } from "@/features/elearning/student-dashboard/components/student-dashboard-assignments-view";
import type { StudentPageKey } from "@/features/elearning/student-dashboard/types/dashboard-view-types";
import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { journeyAt, journeyCaption, noelJourney } from "@/features/elearning/student-dashboard/utils/noel-journey";
import { useNoelProgress } from "@/features/elearning/student-dashboard/hooks/use-noel-progress";
import { NoelCheckIcon } from "@/features/elearning/student-dashboard/utils/student-noel-icons";
import { NOEL_ART } from "@/themes/erg-seasonal-noel";
import { noelTrainSx as s } from "@/themes/erg-seasonal-noel-train";

const TOOT_MS = 1700;

function greeting(name: string) {
  const given = givenName(name);
  return given ? `Giáng sinh ấm áp nhé, ${given}!` : "Giáng sinh ấm áp nhé!";
}

/** Christmas line above the phone's page title; on a computer it is written on the picture. */
export function NoelGreeting({ name }: { name: string }) {
  return (
    <>
      <Typography sx={s.greetingPhone}>{greeting(name)}</Typography>
      <NoelScriptFont />
    </>
  );
}

/** Christmas train: every handed-in assignment lights a stop on the way to "Ga Noel". */
export function StudentNoelTrain({ accountId, completed, more, open, mobile = false, name, state }: {
  accountId: string;
  completed: StudentDashboardAssignment[];
  /** Older assignments are still on the server. */
  more: boolean;
  open: StudentDashboardAssignment[];
  mobile?: boolean;
  name: string;
  /** Until the assignments are loaded the picture shows without any count. */
  state: "ready" | "loading" | "failed";
}) {
  const time = useNoelTime();
  const ready = state === "ready";
  const target = noelJourney(completed, open, more);
  const complete = target.done === target.total && !more;
  const progress = useNoelProgress(accountId, target.done, complete, ready);
  const journey = journeyAt(target, progress.shownDone);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tooting, setTooting] = useState(false);
  const slot = ready && journey.total > 0 ? journey.trainSlot : 3;
  const stops = ready ? journey.stops : [];
  const selected = stops.find((stop) => stop.assignment.id === selectedId);
  const next = stops.find((stop) => !stop.done);
  const arrived = ready && journey.total > 0 && complete && !progress.waiting && !progress.rolling;
  // The words state today's facts at once; only the picture replays the way there.
  const caption = journeyCaption(target, state);

  useEffect(() => {
    if (!tooting) return;
    const id = setTimeout(() => setTooting(false), TOOT_MS);
    return () => clearTimeout(id);
  }, [tooting]);

  const status = (stop: (typeof stops)[number]) => (stop.done ? "Đã nộp" : stop.assignment.dueLabel || "Chưa nộp");
  const stationName = (number: number) => (number === journey.total && !more ? "Ga Noel" : `Ga ${number}`);
  const stopButtons = stops.map((stop) => (
    <Box
      aria-label={`${stationName(stop.number)}: ${stop.assignment.title}. ${status(stop)}`}
      aria-pressed={stop === selected}
      component="button"
      data-done={stop.done}
      key={stop.assignment.id}
      onClick={() => setSelectedId(stop.assignment.id)}
      sx={mobile ? s.rowStop(stop.done, stop === selected, stop === next) : s.homeLamp(stop.slot, stop.done, stop === selected, stop === next)}
      type="button"
    >
      <span>{stop.done ? <NoelCheckIcon fontSize="small" /> : stop.number}</span>
    </Box>
  ));

  const words = (
    <Box aria-live="polite" sx={mobile ? s.captionPhone : s.caption}>
      <Typography component="span" variant="subtitle2">{selected ? `${stationName(selected.number)}.` : caption.title}</Typography>{" "}
      <Typography component="span" variant={mobile ? "caption" : "body2"}>
        {selected ? `${selected.assignment.title} · ${status(selected)}` : progress.waiting ? "" : caption.detail}
      </Typography>
    </Box>
  );

  return (
    <Box aria-label="Chuyến tàu Noel" component="section" data-testid="noel-train" sx={s.card}>
      <Box sx={s.view(mobile, time)}>
        {/* Mirrored copies of the picture's left half carry it across a banner wider than the art. */}
        {Array.from({ length: 4 }, (_, i) => <Box aria-hidden key={i} sx={s.tile(mobile, i)}><img alt="" src={noelSceneSrc(time)} /></Box>)}
        <Box sx={s.world(mobile, slot)}>
          <NoelScenePicture time={time} />
          {arrived ? <Box alt="" component="img" src={`${NOEL_ART}train-lit.svg`} sx={s.lit} /> : null}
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
        {mobile ? null : (
          <Box sx={s.words(time)}>
            <NoelScriptFont />
            <Box sx={s.greeting}>{greeting(name)}</Box>
            {words}
          </Box>
        )}
      </Box>
      {mobile && stopButtons.length ? <Box sx={s.row}>{stopButtons}</Box> : null}
      {mobile ? words : null}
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
