import Box from "@mui/material/Box";
import Popover from "@mui/material/Popover";

import type { TeachingCalendarEvent } from "../../api/teaching-calendar-workspace-types";
import { dayLabel } from "../../domain/schedule-copy";
import { t } from "./teacher-board-styles";
import { TeacherEventDetail } from "./teacher-event-detail";

type Props = { anchor: HTMLElement | null; event: TeachingCalendarEvent | null; isNew: boolean; now: Date; onClose: () => void; today: string };

/** Chi tiết tiết dạy trên điện thoại; máy tính có thẻ riêng ở cột phải. */
export function TeacherEventPopover({ anchor, event, isNew, now, onClose, today }: Props) {
  return (
    <Popover
      anchorEl={anchor} anchorOrigin={{ horizontal: "center", vertical: "bottom" }} onClose={onClose} open={Boolean(anchor && event)}
      slotProps={{ paper: { sx: { borderRadius: `${t.radius.card}px`, boxShadow: t.shadow.float, p: 2, width: 320 } } }} transformOrigin={{ horizontal: "center", vertical: "top" }}
    >
      {event ? (
        <Box aria-label={`${event.myRole === "ASSISTANT" ? "TG " : ""}${event.className}, ${dayLabel(event.date)} tiết ${event.periodStart}`} role="dialog">
          <TeacherEventDetail event={event} isNew={isNew} now={now} today={today} />
        </Box>
      ) : null}
    </Popover>
  );
}
