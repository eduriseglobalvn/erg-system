import { useState, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import { ErgDialog, ergChipTabsSx } from "@/components/erg-mui";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { type PetClip, STAGE_FROM, stageUnlock, viNumber } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens } from "@/themes/erg-pet-shop-tokens";

type Props = { open: boolean; title: string; species: string; stage: number; worn: readonly string[]; onClose: () => void; children?: ReactNode; actions?: ReactNode };

const GESTURES: { clip: PetClip; label: string }[] = [
  { clip: "idle", label: "Đứng yên" }, { clip: "wave", label: "Vẫy tay" }, { clip: "cheer", label: "Ăn mừng" }, { clip: "dance", label: "Nhảy múa" }, { clip: "clap", label: "Vỗ tay" },
  { clip: "talk", label: "Trò chuyện" }, { clip: "beg", label: "Xin ăn" }, { clip: "run", label: "Chạy" }, { clip: "jump", label: "Nhảy" }, { clip: "sleep", label: "Ngủ" },
];

/** One PET up close on the shop's dark stage: play its gestures and step through the six levels to see its size and effects. Remount (key) to reset. */
export function PetPreviewDialog({ open, title, species, stage, worn, onClose, children, actions }: Props) {
  const [clip, setClip] = useState<PetClip>("idle");
  const [level, setLevel] = useState(stage);
  return (
    <ErgDialog open={open} onClose={onClose} maxWidth="sm" fullWidth title={title} actions={actions}>
      <Stack spacing={1.5}>
        <Box sx={{ display: "grid", placeItems: "center", height: { xs: 260, sm: 320 }, borderRadius: `${tokens.radius.card}px`, background: `${ergPetShopTokens.studio.beams},${ergPetShopTokens.studio.wall}`, overflow: "hidden" }}>
          {open ? <PetFigure hatched species={species} stage={level} size={280} clip={clip} worn={worn} /> : null}
        </Box>
        <Tabs aria-label="Cử chỉ" value={clip} onChange={(_, v: PetClip) => setClip(v)} variant="scrollable" scrollButtons={false} sx={ergChipTabsSx}>
          {GESTURES.map((g) => <Tab key={g.clip} value={g.clip} label={g.label} />)}
        </Tabs>
        <Tabs aria-label="Cấp" value={level} onChange={(_, v: number) => setLevel(v)} variant="scrollable" scrollButtons={false} sx={ergChipTabsSx}>
          {STAGE_FROM.map((from, i) => <Tab key={from} value={i + 1} label={`Cấp ${i + 1}`} />)}
        </Tabs>
        <Typography variant="body2" color="text.secondary">Cấp {level} · từ {viNumber(STAGE_FROM[level - 1])} EXP · {stageUnlock(level, species)}</Typography>
        {children}
      </Stack>
    </ErgDialog>
  );
}
