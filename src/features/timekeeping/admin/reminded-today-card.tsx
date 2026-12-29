import { useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { formatTimeVi } from "@/domain/formatters/format-date";
import type { PunchReminder } from "../api/timekeeping-types";
import { PunchCard } from "../components/punch/punch-card";
import { agoLabel } from "./punch-reminders";
import { useReminderNow } from "./use-punch-remind";

const PREVIEW = 10;

/** Today's reminders by person, so the trace stays after someone leaves the lists above. */
export function RemindedTodayCard({ reminders }: { reminders: readonly PunchReminder[] | undefined }) {
  const now = useReminderNow();
  const [open, setOpen] = useState(false);
  if (!reminders) return null;
  // newest first, so people come out in the order they were last reminded
  const byPerson = new Map<string, PunchReminder[]>();
  for (const reminder of [...reminders].sort((a, b) => Date.parse(b.at ?? "") - Date.parse(a.at ?? ""))) {
    const id = reminder.userId ?? "";
    byPerson.set(id, [...(byPerson.get(id) ?? []), reminder]);
  }
  const people = [...byPerson];
  return (
    <PunchCard sx={{ p: 3 }}>
      <Typography component="h2" variant="subtitle1">Đã nhắc hôm nay{people.length ? ` (${people.length} người)` : ""}</Typography>
      {people.length === 0 ? (
        <Typography color="text.secondary" sx={{ mt: 1 }} variant="body2">Hôm nay chưa nhắc ai.</Typography>
      ) : (
        <Box component="ul" sx={{ listStyle: "none", m: 0, mt: 1, p: 0 }}>
          {(open ? people : people.slice(0, PREVIEW)).map(([id, times]) => {
            const punchedInAt = times.find((t) => t.punchedInAt)?.punchedInAt;
            return (
              <Box component="li" key={id} sx={{ borderTop: 1, borderColor: "divider", overflowWrap: "anywhere", py: 1 }}>
                <Typography variant="subtitle2">{times[0].name ?? "—"}</Typography>
                {times.map((time, i) => (
                  <Typography color="text.secondary" component="div" key={time.at} variant="body2">
                    {[`Lần ${times.length - i} ${formatTimeVi(time.at ?? "")}`, agoLabel(time.at ?? "", now), time.remindedBy, i === 0 && punchedInAt ? `đã chấm vào ${formatTimeVi(punchedInAt)}` : ""].filter(Boolean).join(" · ")}
                  </Typography>
                ))}
              </Box>
            );
          })}
        </Box>
      )}
      {!open && people.length > PREVIEW ? <ErgButton onClick={() => setOpen(true)} size="small" sx={{ minHeight: 44 }} variant="text">Xem thêm {people.length - PREVIEW} người</ErgButton> : null}
    </PunchCard>
  );
}
