import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import EventAvailableRoundedIcon from "@mui/icons-material/EventAvailableRounded";

import { ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import type { TeacherView } from "../../domain/teacher-week-model";
import { t } from "./teacher-board-styles";

const VIEWS: [TeacherView, string][] = [["day", "Ngày"], ["week", "Tuần"], ["month", "Tháng"]];
/** Square outlined step button, used by the computer and the phone header. */
export const stepSx = { bgcolor: "background.paper", border: `1px solid ${t.color.borderStrong}`, borderRadius: `${t.radius.control}px`, color: "text.primary", height: 40, width: 40, "@media (pointer: coarse)": { height: 44, width: 44 } } as const;

type Props = { children?: React.ReactNode; label: string; onExport: () => void; onShift: (direction: 1 | -1) => void; onToday: () => void; onView: (view: TeacherView) => void; view: TeacherView };

/** Hàng tiêu đề máy tính: tên màn và khoảng ngày bên trái; lùi, «Hôm nay», tới, Ngày/Tuần/Tháng, lịch điện thoại bên phải. */
export function TeacherCalendarHeader({ children, label, onExport, onShift, onToday, onView, view }: Props) {
  const unit = view === "day" ? "ngày" : view === "week" ? "tuần" : "tháng";
  return (
    <Box component="header" sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 2, justifyContent: "space-between" }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography component="h1" sx={t.type.pageTitle}>Lịch dạy</Typography>
        <Typography color="text.secondary" sx={t.type.pageLead}>{label}</Typography>
      </Box>
      <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1 }}>
        {children}
        <ErgIconButton label={`Trước (${unit})`} onClick={() => onShift(-1)} sx={stepSx}><ChevronLeftIcon /></ErgIconButton>
        <Button onClick={onToday} variant="outlined">Hôm nay</Button>
        <ErgIconButton label={`Sau (${unit})`} onClick={() => onShift(1)} sx={stepSx}><ChevronRightIcon /></ErgIconButton>
        <Tabs aria-label="Khoảng xem" onChange={(_, next: TeacherView) => onView(next)} sx={ergSegmentedTabsSx} value={view}>
          {VIEWS.map(([key, text]) => <Tab key={key} label={text} value={key} />)}
        </Tabs>
        <Button onClick={onExport} startIcon={<EventAvailableRoundedIcon />} variant="outlined">Thêm vào lịch điện thoại</Button>
      </Box>
    </Box>
  );
}
