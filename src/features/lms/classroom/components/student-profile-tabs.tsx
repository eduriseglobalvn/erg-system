import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import { useId, useState, type ReactNode } from "react";

import { StudentDevices, useStudentDevices, type StudentDeviceTarget } from "@/features/lms/student-credentials/student-devices";

/** A short screen gives up the panel's own scroll, so the drawer body scrolls as one. */
export const SHORT_SCREEN = "@media (max-height: 700px)";
export const panelSx = { flex: 1, minHeight: 0, overflow: "auto", p: 2, [SHORT_SCREEN]: { flex: "none", overflow: "visible" } } as const;

/** «Học tập» and «Thiết bị». Both panels stay mounted, so the label and the list share the one devices request. */
export function StudentProfileTabs({ deviceTarget, study }: { deviceTarget: StudentDeviceTarget; study: ReactNode }) {
  const [tab, setTab] = useState(0);
  const id = useId();
  const data = useStudentDevices(deviceTarget).data;
  const count = data ? ` (${data.devices.filter((device) => device.status === "ACTIVE" || device.status === "IDLE").length}/${data.limit})` : "";
  const waiting = data?.devices.some((device) => device.status === "PENDING") ?? false;
  const panels = [study, <StudentDevices key="devices" {...deviceTarget} />];

  return (
    <>
      <Tabs aria-label="Thông tin học sinh" onChange={(_event, value: number) => setTab(value)} sx={{ borderBottom: 1, borderColor: "divider", flexShrink: 0, "& .MuiTab-root": { alignItems: "flex-start", px: 2 } }} value={tab}>
        <Tab aria-controls={`${id}-panel-0`} id={`${id}-tab-0`} label="Học tập" />
        <Tab
          aria-controls={`${id}-panel-1`}
          aria-label={waiting ? `Thiết bị${count}, có máy chờ duyệt` : undefined}
          id={`${id}-tab-1`}
          label={
            <Box component="span" sx={{ alignItems: "center", display: "inline-flex", gap: 0.75 }}>
              {`Thiết bị${count}`}
              {waiting ? <Box component="span" sx={{ bgcolor: "warning.main", borderRadius: "50%", height: 8, width: 8 }} /> : null}
            </Box>
          }
        />
      </Tabs>
      {panels.map((panel, index) => (
        <Box aria-labelledby={`${id}-tab-${index}`} hidden={tab !== index} id={`${id}-panel-${index}`} key={index} role="tabpanel" sx={panelSx} tabIndex={0}>
          {panel}
        </Box>
      ))}
    </>
  );
}
