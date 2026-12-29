import Box from "@mui/material/Box";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Typography from "@mui/material/Typography";
import { useId } from "react";

import { ErgStatusChip } from "@/components/erg-mui/erg-feedback";
import type { ExplanationContext } from "../../api/timekeeping-types";
import { PunchCard } from "../punch/punch-card";

type Approver = NonNullable<ExplanationContext["approvers"]>[number];

type ApproverChoiceProps = { approvers: readonly Approver[]; value: string; onChange: (userId: string) => void };

/** Who the explanation is sent to. The server offers the direct manager and Phòng đào tạo, the suggested person first; never a teacher. */
export function ApproverChoice({ approvers, value, onChange }: ApproverChoiceProps) {
  const labelId = useId();
  return (
    <Box sx={{ display: "grid", gap: 0.75 }}>
      <Typography color="text.secondary" component="h2" id={labelId} variant="subtitle2">Gửi đến người duyệt</Typography>
      <PunchCard sx={{ p: 0 }}>
        <RadioGroup aria-labelledby={labelId} onChange={(_, next) => onChange(next)} value={value}>
          {approvers.map((approver, index) => (
            <Box
              component="label"
              key={approver.userId}
              sx={{ alignItems: "center", borderColor: "divider", borderTop: index ? 1 : 0, cursor: "pointer", display: "flex", gap: 1, minHeight: 56, pl: 0.5, pr: 1.5, py: 0.5 }}
            >
              <Radio value={approver.userId} />
              <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                <Typography component="div" variant="subtitle2">{approver.displayName}</Typography>
                <Typography color="text.secondary" component="div" variant="caption">{approver.title}</Typography>
              </Box>
              {index === 0 ? <ErgStatusChip dot={false} label="Gợi ý" tone="info" /> : null}
            </Box>
          ))}
        </RadioGroup>
      </PunchCard>
    </Box>
  );
}
