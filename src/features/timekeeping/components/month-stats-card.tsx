import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

import { ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { useTimekeepingMonth } from "../api/timekeeping-query";
import { FactList, MonthProgress } from "./month-facts";
import { unitsVi } from "./my-timesheet/timesheet-summary";
import { PunchCard } from "./punch/punch-card";
import { periodOf } from "./punch/punch-format";

type MonthStatsCardProps = { serverNow: Date; onOpenTimesheet: () => void };

/** G01 month card: units worked, lateness, annual leave left, pending requests. */
export function MonthStatsCard({ serverNow, onOpenTimesheet }: MonthStatsCardProps) {
  const { data, isLoading } = useTimekeepingMonth(periodOf(serverNow));
  const late = data?.lateCount ?? 0;
  return (
    <PunchCard sx={{ display: "grid", gap: 1.5, pb: { lg: 1 }, px: { md: 2.5 } }}>
      <Box sx={{ alignItems: "center", display: "flex", justifyContent: "space-between" }}>
        <Typography component="h2" variant="h6">{`Tháng ${serverNow.getMonth() + 1}`}</Typography>
        <Button endIcon={<ChevronRightIcon />} onClick={onOpenTimesheet} size="small" sx={{ mr: -1 }} variant="text">Bảng công</Button>
      </Box>
      {isLoading || !data ? (
        <ErgSkeleton height={120} />
      ) : (
        <>
          <MonthProgress month={data} />
          <FactList
            facts={[
              { label: late > 0 ? `Đi muộn ${data.lateMinutes ?? 0} phút` : "Đi muộn", value: `${late} lần`, warn: late > 0 },
              { label: "Phép năm còn", value: `${unitsVi(data.annualLeaveRemaining)} ngày` },
              { label: "Đơn đang chờ", value: `${data.pendingRequests ?? 0} đơn` },
            ]}
          />
        </>
      )}
    </PunchCard>
  );
}
