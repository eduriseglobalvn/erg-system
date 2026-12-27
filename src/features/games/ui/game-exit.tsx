// The way out of a game room: one button at the top right of every screen that has none of its own.
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import ButtonBase from "@mui/material/ButtonBase";
import type { SxProps, Theme } from "@mui/material/styles";
import { useContext, useState } from "react";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { PracticeContext } from "@/features/games/game-seat";
import type { RoomViewState } from "@/features/games/room-state";

const EDGE = 12;
const SIZE = 44;
/** Height in px of the strip the button stands in, for a top bar that has to hold it. */
export const GAME_EXIT_HEIGHT = EDGE + SIZE + 8;
/** What the HUD of a game keeps free at its top right for the button: a CSS length for `right` or a right padding. */
export const GAME_EXIT_ROOM = `calc(${GAME_EXIT_HEIGHT}px + env(safe-area-inset-right, 0px))`;

type GameExitProps = {
  state: RoomViewState;
  onLeave: () => void;
  /** The look of a game that does not wear the navy glass. */
  sx?: SxProps<Theme>;
};

export function GameExit({ state, onLeave, sx }: GameExitProps) {
  const [asking, setAsking] = useState(false);
  const practice = useContext(PracticeContext);
  const { phase, connection } = state;
  // The waiting room, the result and a closed or lost room carry their own button out.
  if (phase === "LOBBY" || phase === "CANCELLED" || state.ended || connection === "reconnecting" || connection === "failed") return null;
  const running = phase === "COUNTDOWN" || phase === "RUNNING" || phase === "PAUSED";
  return (
    <>
      <ButtonBase
        aria-label="Thoát trò chơi"
        onClick={() => (running ? setAsking(true) : onLeave())}
        sx={[
          // Above a game's own fixed layers, under the dialogs.
          { ...gamePanelSx, position: "fixed", zIndex: "fab", top: `max(${EDGE}px, env(safe-area-inset-top))`, right: `max(${EDGE}px, env(safe-area-inset-right))`, width: SIZE, height: SIZE, borderRadius: "50%", "&.Mui-focusVisible": { outline: "2px solid", outlineOffset: "2px" } },
          ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
        ]}
      >
        <CloseRoundedIcon />
      </ButtonBase>
      <ErgConfirmDialog
        open={asking}
        title="Thoát trò chơi?"
        description={practice ? "Ván chơi thử dừng lại và không lưu điểm. Thầy cô chơi thử lại lúc nào cũng được." : "Trận vẫn tiếp tục và đồng hồ vẫn chạy khi em thoát. Điểm đã có được giữ; em vào lại được bằng mã phòng khi trận chưa kết thúc."}
        cancelLabel="Ở lại chơi"
        confirmLabel="Thoát"
        onCancel={() => setAsking(false)}
        onConfirm={onLeave}
      />
    </>
  );
}
