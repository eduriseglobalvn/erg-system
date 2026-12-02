import FolderRoundedIcon from "@mui/icons-material/FolderRounded";
import Box from "@mui/material/Box";
import { useNavigate } from "@tanstack/react-router";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";

/** Shown instead of the resource explorer while RESOURCES_ENABLED is false, so none of its queries run. */
export function ResourcesComingSoon({ homePath }: { homePath: string }) {
  const navigate = useNavigate();
  return (
    <Box sx={{ p: { md: 3, xs: 2 } }}>
      <ErgEmptyState
        action={<ErgButton onClick={() => void navigate({ href: homePath })} variant="contained">Về trang chủ</ErgButton>}
        description="Kho tài nguyên học tập dùng chung sẽ sớm có mặt. Trong lúc chờ, thầy cô vẫn giao bài và đính kèm tệp như bình thường."
        icon={<FolderRoundedIcon fontSize="large" />}
        title="Tài nguyên đang được hoàn thiện"
      />
    </Box>
  );
}
