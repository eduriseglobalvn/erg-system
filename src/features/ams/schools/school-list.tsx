import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useNavigate } from "@tanstack/react-router";

import { ErgMetricStrip, ErgStatusChip } from "@/components/erg-mui";
import { useAmsSchools } from "@/features/ams/api/ams-query";
import type { AmsSchool } from "@/features/ams/api/ams-types";
import { AmsKeyValue, AmsPageFrame, AmsQueryState } from "@/features/ams/components/ams-ui";
import { useAmsAccess } from "@/features/ams/hooks/use-ams-access";
import { ONBOARD_STATE, TruncatedName } from "@/features/ams/schools/schools-common";
import { formatVnd } from "@/features/ams/utils/ams-format";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { radius } = ergEnterpriseTokens;

function SchoolCard({ school, canSeeTotals }: { school: AmsSchool; canSeeTotals: boolean }) {
  const navigate = useNavigate();
  const state = ONBOARD_STATE[school.onboardState];
  return (
    <ButtonBase
      onClick={() => void navigate({ to: "/ams/schools/$schoolId", params: { schoolId: school.id } })}
      sx={{ alignItems: "stretch", bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: `${radius.card}px`, display: "flex", flexDirection: "column", gap: 1, minWidth: 0, p: 3, textAlign: "left" }}
    >
      <Box sx={{ alignItems: "flex-start", display: "flex", gap: 1.5, justifyContent: "space-between", minWidth: 0 }}>
        <Box sx={{ minWidth: 0 }}>
          <TruncatedName name={school.name} />
          <Typography color="text.secondary" noWrap title={school.address} variant="body2">{school.address}</Typography>
        </Box>
        <Box sx={{ flexShrink: 0 }}><ErgStatusChip label={state.label} tone={state.tone} /></Box>
      </Box>
      <Box sx={{ width: "100%" }}>
        <AmsKeyValue label="Thiết bị" value={school.assetCount} />
        <AmsKeyValue label="Phòng máy" value={school.roomCount} />
        <AmsKeyValue label="Sự cố mở" value={school.openIncidents} />
        {canSeeTotals ? <AmsKeyValue label="Đã đầu tư" value={formatVnd(school.cost)} /> : null}
        {canSeeTotals ? <AmsKeyValue label="Giá trị còn lại" value={formatVnd(school.bookValue)} /> : null}
      </Box>
    </ButtonBase>
  );
}

const sum = (schools: AmsSchool[], pick: (s: AmsSchool) => number) => schools.reduce((n, s) => n + pick(s), 0);

export function SchoolList() {
  const query = useAmsSchools();
  const { canSeeTotals } = useAmsAccess();
  return (
    <AmsPageFrame
      crumb="Trường học"
      description="Trường ở đây chính là trường trong LMS, không tạo bản sao. Cổng tài sản chỉ thêm phòng máy, hợp đồng và thiết bị"
      title="Trường & phòng máy"
    >
      <AmsQueryState
        empty={{ title: "Chưa có trường nào có thiết bị", description: "Trường lấy từ LMS; bàn giao thiết bị cho một trường để nó xuất hiện ở đây." }}
        query={query}
      >
        {(schools) => (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <ErgMetricStrip
              items={[
                { label: "Trường đang có thiết bị", value: schools.length },
                { label: "Phòng máy", value: sum(schools, (s) => s.roomCount), hint: `${sum(schools, (s) => s.assetCount)} thiết bị` },
                { label: "Sự cố đang mở", value: sum(schools, (s) => s.openIncidents) },
                ...(canSeeTotals ? [
                  { label: "Đã đầu tư", value: formatVnd(sum(schools, (s) => s.cost ?? 0)) },
                  { label: "Giá trị còn lại", value: formatVnd(sum(schools, (s) => s.bookValue ?? 0)) },
                ] : []),
              ]}
            />
            <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" }}>
              {schools.map((school) => <SchoolCard canSeeTotals={canSeeTotals} key={school.id} school={school} />)}
            </Box>
          </Box>
        )}
      </AmsQueryState>
    </AmsPageFrame>
  );
}
