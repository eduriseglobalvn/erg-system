import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgDialog } from "@/components/erg-mui";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { HATCH_WARMTH, PET_SPECIES, STAGE_BONUS, STAGE_FROM, STAGE_NAMES, viNumber } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = { open: boolean; warmth: number; onClose: () => void; onDoAssignments: () => void };

const STEPS = [
  `Nộp bài, giữ chuỗi để ấp. Đủ ${HATCH_WARMTH}° là nở`,
  "Chọn 1 trong 12 loài bên dưới",
  "Đặt tên. Chọn rồi không đổi được",
  "Chăm PET lớn qua 6 cấp, cấp càng cao thưởng XP càng nhiều",
];

const grid = (columns: Record<string, string>) => ({ display: "grid", gridTemplateColumns: columns, gap: 1 });

/** Board 06, opened from "Xem các PET" on the egg panel: 12 species at stage 2 and the owl's 6 stages. */
export function PetCollectionDialog({ open, warmth, onClose, onDoAssignments }: Props) {
  return (
    <ErgDialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      title="Trứng của bạn sẽ nở ra PET nào?"
      description="Trứng chưa biết là loài gì: lúc nở, bạn tự chọn."
      actions={(
        <>
          <Button variant="outlined" onClick={onClose}>Đóng</Button>
          <ErgButton onClick={onDoAssignments}>Làm bài để ấp tiếp · {warmth}° / {HATCH_WARMTH}°</ErgButton>
        </>
      )}
    >
      <Stack spacing={2.5}>
        <Box component="ol" sx={{ ...grid({ xs: "1fr", sm: "repeat(4, minmax(0, 1fr))" }), m: 0, p: 0, listStyle: "none" }}>
          {STEPS.map((text, i) => (
            <Stack component="li" key={text} direction="row" spacing={1} sx={{ alignItems: "flex-start", typography: "body2" }}>
              <Box component="span" sx={{ ...tokens.type.smallStrong, flex: "none", width: 22, height: 22, borderRadius: tokens.radius.chip, bgcolor: tokens.color.primarySofter, color: "primary.main", display: "grid", placeItems: "center" }}>{i + 1}</Box>
              <span>{text}</span>
            </Stack>
          ))}
        </Box>

        <Stack spacing={1}>
          <Typography variant="subtitle2" component="h3">12 loài có thể chọn</Typography>
          <Typography variant="body2" color="text.secondary">Hình lúc cấp 2 · Non. Loài nào cũng lớn nhanh như nhau, chỉ khác dáng.</Typography>
          <Box sx={grid({ xs: "repeat(3, minmax(0, 1fr))", sm: "repeat(6, minmax(0, 1fr))" })}>
            {PET_SPECIES.map((s) => (
              <Stack key={s.key} spacing={0.25} sx={{ alignItems: "center", textAlign: "center", p: 1, border: "1px solid", borderColor: "divider", borderRadius: `${tokens.radius.card}px` }}>
                <PetFigure hatched species={s.key} stage={2} size={56} />
                <Typography variant="body2" sx={{ fontWeight: tokens.type.label.fontWeight }}>{s.name}</Typography>
                <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>{s.trait}</Typography>
              </Stack>
            ))}
          </Box>
        </Stack>

        <Stack spacing={1}>
          <Typography variant="subtitle2" component="h3">6 cấp lớn lên</Typography>
          <Typography variant="body2" color="text.secondary">Ví dụ Cú mèo. Loài nào cũng qua đủ 6 cấp: cấp 4 quàng khăn, cấp 5 đội mũ cử nhân, cấp 6 đội vương miện.</Typography>
          <Box sx={grid({ xs: "repeat(3, minmax(0, 1fr))", sm: "repeat(6, minmax(0, 1fr))" })}>
            {STAGE_NAMES.map((name, i) => (
              <Stack key={name} spacing={0.25} sx={{ alignItems: "center", textAlign: "center", p: 1, border: "1px solid", borderColor: "divider", borderRadius: `${tokens.radius.card}px` }}>
                <PetFigure hatched species="owl" stage={i + 1} size={56} />
                <Typography variant="body2" sx={{ fontWeight: tokens.type.label.fontWeight }}>{i + 1} · {name}</Typography>
                <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>{i === 0 ? "Ngay khi nở" : `${viNumber(STAGE_FROM[i])} điểm lớn`}</Typography>
                <Typography sx={{ ...tokens.type.smallStrong, color: "primary.main" }}>+{STAGE_BONUS[i]}% XP</Typography>
              </Stack>
            ))}
          </Box>
          <Typography variant="body2" color="text.secondary">
            <b>Điểm lớn</b>: mỗi bài nộp +1, mỗi ngày giữ chuỗi +1. Không bao giờ tụt cấp. Thưởng XP tắt khi PET đói hoặc buồn.
          </Typography>
        </Stack>
      </Stack>
    </ErgDialog>
  );
}
