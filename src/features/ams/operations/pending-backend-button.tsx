import Tooltip from "@mui/material/Tooltip";

import { ErgButton } from "@/components/erg-mui";

/** Design action whose API/screen does not exist yet: shown as the page's contained button, disabled. */
export function PendingBackendButton({ label }: { label: string }) {
  return (
    <Tooltip title="Có khi nối backend">
      <span>
        <ErgButton disabled variant="contained">{label}</ErgButton>
      </span>
    </Tooltip>
  );
}
