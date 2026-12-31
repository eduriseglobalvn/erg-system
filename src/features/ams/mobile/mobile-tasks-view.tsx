import { useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import AddRoundedIcon from "@mui/icons-material/AddRounded";

import { ErgEmptyState, ErgStatusChip } from "@/components/erg-mui";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { useAmsTasks } from "@/features/ams/api/ams-query";
import { AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { MobileTopBar } from "@/features/ams/mobile/mobile-top-bar";
import { MobileCard, MobileChoice, useGo } from "@/features/ams/mobile/mobile-ui";
import { taskStatusLabel, taskStatusTone } from "@/features/ams/mobile/task-labels";

type Tab = "mine" | "todo";

export function MobileTasksView() {
  const go = useGo();
  const query = useAmsTasks();
  const { canReportIncident } = useAmsAccess();
  const [tab, setTab] = useState<Tab>("mine");

  return (
    <>
      <MobileTopBar
        title="Việc của tôi"
        trailing={canReportIncident ? (
          <IconButton aria-label="Ghi sự cố mới" onClick={() => go("/ams/m/scan")} sx={{ height: 44, width: 44 }}>
            <AddRoundedIcon />
          </IconButton>
        ) : undefined}
      />
      <AmsQueryState empty={{ title: "Chưa có việc nào", description: "Việc mới được giao sẽ hiện ở đây." }} query={query}>
        {(tasks) => {
          const mine = tasks.filter((t) => t.status !== "done");
          const todo = mine.filter((t) => t.status === "todo");
          const shown = tab === "todo" ? todo : mine;
          return (
            <>
              <Box sx={{ mb: 1.5 }}>
                <MobileChoice
                  onChange={setTab}
                  options={[
                    { value: "mine", label: `Của tôi ${mine.length}` },
                    { value: "todo", label: `Chưa ai nhận ${todo.length}` },
                  ]}
                  value={tab}
                />
              </Box>
              {shown.length === 0 ? <ErgEmptyState description="Không có việc nào trong mục này." title="Trống" /> : null}
              {shown.map((t) => (
                <Box key={t.id} onClick={() => go(`/ams/m/tasks/${t.id}`)} role="link" sx={{ cursor: "pointer" }} tabIndex={0}>
                  <MobileCard>
                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mb: 0.75 }}>
                      <ErgStatusChip label={taskStatusLabel(t.status)} tone={taskStatusTone(t.status)} />
                      {t.dueAt ? <ErgStatusChip dot={false} label={`Hẹn ${formatDateTimeVi(t.dueAt)}`} tone="neutral" /> : null}
                    </Box>
                    <Typography variant="subtitle2">{t.title}</Typography>
                    <Typography color="text.secondary" noWrap variant="caption">{t.schoolName}</Typography>
                  </MobileCard>
                </Box>
              ))}
            </>
          );
        }}
      </AmsQueryState>
    </>
  );
}
