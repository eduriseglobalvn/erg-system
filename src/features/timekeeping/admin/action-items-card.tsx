import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import type { ActionItem, PunchReminder, TodayPerson } from "../api/timekeeping-types";
import { PunchCard } from "../components/punch/punch-card";
import { mayRemind, reminderSummary } from "./punch-reminders";
import { RemindButton } from "./remind-button";
import { usePunchRemind, useReminderNow } from "./use-punch-remind";

/** Kinds the backend sends today. Anything else (e.g. uncovered periods, D15) is not shown. */
const KNOWN_KINDS = ["NOT_PUNCHED_PERIOD_SOON", "PUNCH_REVIEW", "REQUEST_OVERDUE"];

type ActionItemsCardProps = {
  items: readonly ActionItem[];
  reminders?: readonly PunchReminder[];
  /** The day roster: says who cannot be reminded. */
  people?: readonly TodayPerson[] | null;
  /** Reminding only means something today. */
  isToday?: boolean;
  /** Opens the person's sheet (A02) for "Xem". */
  onView: (item: ActionItem) => void;
  /** Opens the punch review dialog for PUNCH_REVIEW items; without it "Xem" falls back to `onView`. */
  onReview?: (item: ActionItem) => void;
  /** Opens the request (A03) for "Mở". */
  onOpen?: (item: ActionItem) => void;
};

/** "Cần xử lý ngay": Nhắc sends a punch reminder to the item's user; Xem / Mở navigate. */
export function ActionItemsCard({ items, reminders, people, isToday = true, onOpen, onReview, onView }: ActionItemsCardProps) {
  const { canRemind, remind, isPending } = usePunchRemind();
  const now = useReminderNow();
  const shown = items.filter((item) => KNOWN_KINDS.includes(item.kind ?? ""));
  return (
    <PunchCard sx={{ p: 3 }}>
      <Typography component="h2" variant="subtitle1">Cần xử lý ngay</Typography>
      {shown.length === 0 ? (
        <Typography color="text.secondary" sx={{ mt: 1 }} variant="body2">Không có việc cần xử lý.</Typography>
      ) : (
        <Box component="ul" sx={{ listStyle: "none", m: 0, mt: 1, p: 0 }}>
          {shown.map((item) => {
            // the person Nhắc and the reminded line are about, if any
            const userId = isToday && item.kind === "NOT_PUNCHED_PERIOD_SOON" ? item.userId : undefined;
            const reminded = userId ? reminderSummary(reminders, userId, now) : null;
            return (
            <Box component="li" key={`${item.kind}-${item.targetId}`} sx={{ alignItems: "center", borderTop: 1, borderColor: "divider", display: "flex", flexWrap: "wrap", gap: 1, justifyContent: "space-between", py: 1 }}>
              <Typography sx={{ flex: 1, minWidth: 180 }} variant="body2">
                {/* the backend label does not name the person (BUG-135) */}
                {item.userName ? <Box component="strong" sx={{ fontWeight: "fontWeightMedium" }}>{item.userName}: </Box> : null}
                {item.label}
                {reminded ? <Box component="span" sx={{ color: "text.secondary", display: "block" }}>{reminded}</Box> : null}
              </Typography>
              <Box sx={{ display: "flex", gap: 0.5 }}>
                {canRemind && userId && mayRemind(people, userId) ? (
                  <RemindButton disabled={isPending(userId)} name={item.userName} onClick={() => remind(userId, item.userName)} reminded={Boolean(reminded)} />
                ) : null}
                <ErgButton aria-label={`Xem ${item.userName ?? ""}`.trim()} onClick={() => (item.kind === "PUNCH_REVIEW" && onReview ? onReview(item) : onView(item))} size="small" variant="text">Xem</ErgButton>
                {item.kind === "REQUEST_OVERDUE" && onOpen ? (
                  <ErgButton aria-label={`Mở đơn của ${item.userName ?? ""}`.trim()} onClick={() => onOpen(item)} size="small" variant="text">Mở</ErgButton>
                ) : null}
              </Box>
            </Box>
            );
          })}
        </Box>
      )}
    </PunchCard>
  );
}
