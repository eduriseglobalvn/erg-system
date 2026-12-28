import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import type { SchoolSetupSection } from "@/features/lcms/school-management/components/setup/school-setup-sections";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Overview of a school's setup: how far it is, and one row per section that opens the section. */
export function SchoolSetupSummary({ onOpen, sections }: { onOpen: (step: number) => void; sections: SchoolSetupSection[] }) {
  const doneCount = sections.filter((section) => section.done).length;
  const next = sections.find((section) => !section.done);

  return (
    <Paper variant="outlined" sx={{ overflow: "hidden" }}>
      <Box sx={{ alignItems: { xs: "stretch", sm: "center" }, borderBottom: "1px solid", borderColor: "divider", display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 2, px: 2.5, py: 2 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="h2" variant="h5">{next ? `Đã xong ${doneCount}/${sections.length} phần thiết lập` : "Trường đã sẵn sàng vận hành"}</Typography>
          <Typography color="text.secondary" variant="body2">
            {next ? `Còn thiếu: ${sections.filter((section) => !section.done).map((section) => section.label).join(", ")}.` : "Mọi phần đã đủ dữ liệu. Bấm vào một dòng để xem hoặc sửa."}
          </Typography>
          <LinearProgress
            aria-label="Tiến độ thiết lập"
            color={next ? "primary" : "success"}
            sx={{ borderRadius: `${t.radius.chip}px`, height: 6, maxWidth: 360, mt: 1.25 }}
            value={(doneCount / sections.length) * 100}
            variant="determinate"
          />
        </Box>
        {next ? <ErgButton onClick={() => onOpen(next.step)}>Tiếp tục: {next.label}</ErgButton> : null}
      </Box>

      <Box aria-label="Tóm tắt thiết lập" component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
        {sections.map((section, index) => (
          <Box component="li" key={section.step} sx={{ borderTop: index ? "1px solid" : "none", borderColor: "divider" }}>
            <ButtonBase
              aria-label={`Mở ${section.label}`}
              onClick={() => onOpen(section.step)}
              sx={{ alignItems: "center", display: "flex", gap: 1.5, justifyContent: "flex-start", px: 2.5, py: 1.5, textAlign: "left", width: "100%", "&:hover": { bgcolor: "action.hover" } }}
            >
              {section.done
                ? <CheckCircleRoundedIcon sx={{ color: t.statusTint.success.dot }} />
                : <ErrorOutlineRoundedIcon sx={{ color: t.statusTint.warning.dot }} />}
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="subtitle2">{section.label}</Typography>
                <Typography color={section.done ? "text.secondary" : t.statusTint.warning.color} variant="body2">{section.summary}</Typography>
              </Box>
              <ChevronRightRoundedIcon sx={{ color: "text.secondary" }} />
            </ButtonBase>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}
