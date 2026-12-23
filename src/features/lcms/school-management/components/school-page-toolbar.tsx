import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { useSchoolManagementContext } from "@/features/lcms/school-management/components/school-management-context";
import { isWorkingSchool } from "@/features/lcms/school-management/types/school-management-types";
import { schoolTypeMeta } from "@/features/lcms/school-management/types/school-type-config";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";
import { ergAlpha } from "@/themes/erg-color-schemes";

export function SchoolPageToolbar({
  action,
  description,
  title,
  unscoped,
}: {
  action?: ReactNode;
  description?: string;
  title: string;
  unscoped: boolean;
}) {
  const { isFetching, schools, selectedSchool, selectSchool } = useSchoolManagementContext();
  // Green only once the school's data is on screen; while it loads or refreshes the chip says so.
  const syncTint = isFetching ? ergEnterpriseTokens.statusTint.neutral : ergEnterpriseTokens.statusTint.success;

  return (
    <Box
      sx={{
        backdropFilter: "blur(20px)",
        bgcolor: "rgba(255, 255, 255, 0.88)",
        borderBottom: `1px solid ${ergEnterpriseTokens.color.border}`,
        // On a phone the stacked header is ~290px tall: pinned it would hide most of the screen.
        position: { xs: "static", md: "sticky" },
        top: 0,
        zIndex: 4,
      }}
    >
      <Box
        sx={{
          alignItems: { xs: "flex-start", md: "center" },
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          gap: 1.5,
          justifyContent: "space-between",
          px: { xs: 2.5, md: 3.5 },
          py: { xs: 1.5, md: 1.75 },
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h1"
            sx={{
              color: ergEnterpriseTokens.color.text,
              fontSize: { xs: "1.25rem", md: "1.45rem" },
              fontWeight: 600,
              letterSpacing: "-0.025em",
              lineHeight: 1.2,
            }}
          >
            {title}
          </Typography>
          {description ? (
            <Typography
              sx={{
                color: ergEnterpriseTokens.color.textMuted,
                fontSize: "0.825rem",
                fontWeight: 500,
                mt: 0.35,
              }}
            >
              {description}
            </Typography>
          ) : null}
        </Box>

        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.25, justifyContent: "flex-end" }}>
          {!unscoped && selectedSchool ? (
            <>
              <TextField
                select
                size="small"
                value={selectedSchool.id}
                onChange={(event) => selectSchool(event.target.value)}
                slotProps={{ select: { IconComponent: ExpandMoreRoundedIcon } }}
                sx={{
                  minWidth: 240,
                  "& .MuiOutlinedInput-root": {
                    bgcolor: "#FFFFFF",
                    borderRadius: "10px",
                    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.04)",
                    fontSize: "0.85rem",
                    fontWeight: 600,
                    "& fieldset": { borderColor: "rgba(0, 0, 0, 0.12)" },
                    "&:hover fieldset": { borderColor: "rgba(0, 0, 0, 0.22)" },
                    "&.Mui-focused fieldset": {
                      borderColor: ergEnterpriseTokens.color.primary,
                      boxShadow: `0 0 0 3px ${ergAlpha(ergEnterpriseTokens.color.primary, 0.15)}`,
                    },
                  },
                }}
              >
                {schools.filter((school) => isWorkingSchool(school) || school.id === selectedSchool.id).map((school) => (
                  <MenuItem key={school.id} value={school.id} sx={{ fontSize: "0.85rem", fontWeight: 600 }}>
                    {school.name}
                  </MenuItem>
                ))}
              </TextField>

              <Box
                sx={{
                  alignItems: "center",
                  bgcolor: syncTint.bg,
                  borderRadius: "9999px",
                  color: syncTint.color,
                  display: "inline-flex",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  gap: 0.65,
                  px: 1.25,
                  py: 0.5,
                }}
              >
                {isFetching ? null : <CheckCircleRoundedIcon sx={{ fontSize: 15 }} />}
                {isFetching ? "Đang tải dữ liệu" : "Dữ liệu đã đồng bộ"}
              </Box>
            </>
          ) : null}
          {action}
        </Box>
      </Box>

      {/* Info Stripe */}
      {!unscoped && selectedSchool ? (
        <Box
          sx={{
            alignItems: "center",
            bgcolor: ergAlpha(ergEnterpriseTokens.color.primary, 0.025),
            borderTop: "1px solid rgba(0, 0, 0, 0.05)",
            display: "flex",
            flexWrap: "wrap",
            gap: 1.5,
            px: { xs: 2.5, md: 3.5 },
            py: 0.85,
          }}
        >
          <Box
            sx={{
              bgcolor: ergAlpha(ergEnterpriseTokens.color.primary, 0.08),
              border: `1px solid ${ergAlpha(ergEnterpriseTokens.color.primary, 0.18)}`,
              borderRadius: "6px",
              color: ergEnterpriseTokens.color.primary,
              fontSize: "0.72rem",
              fontWeight: 600,
              px: 1,
              py: 0.25,
            }}
          >
            {schoolTypeMeta[selectedSchool.schoolType].shortLabel}
          </Box>

          <Typography sx={{ color: ergEnterpriseTokens.color.textMuted, fontSize: "0.78rem", fontWeight: 550 }}>
            Năm học {selectedSchool.academicYear}
          </Typography>

          {selectedSchool.address ? (
            <>
              <Typography sx={{ color: "#C7C7CC", fontSize: "0.78rem" }}>·</Typography>
              <Typography noWrap sx={{ color: ergEnterpriseTokens.color.textMuted, fontSize: "0.78rem", fontWeight: 500 }}>
                {selectedSchool.address}
              </Typography>
            </>
          ) : null}
        </Box>
      ) : null}
    </Box>
  );
}
