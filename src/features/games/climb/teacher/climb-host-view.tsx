import { useState } from "react";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { rankClimbers, type ClimbRoom } from "@/features/games/climb/teacher/climb-room";
import { ClimberDialog } from "@/features/games/climb/teacher/climber-dialog";
import { HostEnded } from "@/features/games/climb/teacher/host-ended";
import { HostLive } from "@/features/games/climb/teacher/host-live";
import { HostLobby } from "@/features/games/climb/teacher/host-lobby";
import type { ClimbSettings } from "@/features/games/climb/teacher/host-settings";

type ClimbHostViewProps = {
  room: ClimbRoom;
  /** The student's page of this room: opening it joins without typing the code. */
  joinUrl: string;
  timeUp: boolean;
  getRemainingMs: () => number;
  getCountdownMs: () => number;
  onSettings: (next: ClimbSettings) => void;
  onShuffle: () => void;
  onMove: (climberId: string, group: number) => void;
  onStart: () => void;
  onAddMinutes: (minutes: 1 | -1) => void;
  onPause: () => void;
  onResume: () => void;
  /** Ends the match, or cancels the room while it is still in the lobby. */
  onEnd: () => void;
  onAgain: () => void;
  onExit: () => void;
};

/** Every screen the teacher sees of one room. Pure view: the room comes in, the buttons go out. */
export function ClimbHostView({ room, joinUrl, timeUp, getRemainingMs, getCountdownMs, onEnd, ...actions }: ClimbHostViewProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const ranked = rankClimbers(room.climbers);
  const index = ranked.findIndex(({ id }) => id === picked);
  const inLobby = room.phase === "LOBBY";
  const over = room.phase === "ENDED" || room.phase === "CANCELLED";

  return (
    <>
      {inLobby ? (
        <HostLobby room={room} joinUrl={joinUrl} onSettings={actions.onSettings} onShuffle={actions.onShuffle} onMove={actions.onMove} onStart={actions.onStart} onCancel={() => setConfirming(true)} />
      ) : over ? (
        <HostEnded room={room} timeUp={timeUp} onAgain={actions.onAgain} onExit={actions.onExit} />
      ) : (
        <HostLive room={room} getRemainingMs={getRemainingMs} getCountdownMs={getCountdownMs} onAddMinutes={actions.onAddMinutes} onPause={actions.onPause} onResume={actions.onResume} onEnd={() => setConfirming(true)} onPick={setPicked} />
      )}
      {index >= 0 && !over && <ClimberDialog climber={ranked[index]} rank={index + 1} mode={room.mode} onClose={() => setPicked(null)} />}
      <ErgConfirmDialog
        open={confirming && !over}
        title={inLobby ? "Đổi bộ câu hỏi?" : "Kết thúc trò chơi sớm?"}
        description={inLobby ? "Phòng này bị hủy và các bạn đã vào sẽ ra ngoài. Sau đó bạn chọn lại bộ câu hỏi." : "Trò chơi dừng ngay và hiện top 5. Không hoàn tác được."}
        confirmLabel={inLobby ? "Hủy phòng" : "Kết thúc"}
        cancelLabel="Quay lại"
        destructive
        onConfirm={() => {
          setConfirming(false);
          onEnd();
        }}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
