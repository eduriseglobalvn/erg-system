import { useState } from "react";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import backdropUrl from "@/features/games/assets/logos/pop-backdrop.svg";
import logoUrl from "@/features/games/assets/logos/pop.svg";
import { PopField } from "@/features/games/pop/teacher/pop-field";
import { PopSettingsForm, type PopSettings } from "@/features/games/pop/teacher/pop-settings";
import { PopBuddy } from "@/features/games/pop/ui/pop-buddy";
import { POP_NAME } from "@/features/games/pop/ui/pop-copy";
import { HostEnded } from "@/features/games/teacher/host/host-ended";
import { HostLive } from "@/features/games/teacher/host/host-live";
import { HostLobby } from "@/features/games/teacher/host/host-lobby";
import { rankClimbers, type HostRoom } from "@/features/games/teacher/host/host-room";
import type { HostGame } from "@/features/games/teacher/host/host-ui";
import { ClimberDialog } from "@/features/games/teacher/host/player-dialog";

const Avatar = ({ size, red = false }: { size: number; pose?: "idle" | "jump"; red?: boolean }) => <PopBuddy size={size} seat={red ? 0 : 1} />;
const GAME: HostGame = { name: POP_NAME, logo: logoUrl, backdrop: backdropUrl, fieldName: "Các bàn", Avatar };

type PopHostViewProps = {
  room: HostRoom;
  /** The student's page of this room: opening it joins without typing the code. */
  joinUrl: string;
  timeUp: boolean;
  getRemainingMs: () => number;
  getCountdownMs: () => number;
  onSettings: (next: PopSettings) => void;
  onShuffle: () => void;
  onMove: (playerId: string, group: number) => void;
  onStart: () => void;
  onAddMinutes: (minutes: 1 | -1) => void;
  onPause: () => void;
  onResume: () => void;
  /** Ends the match, or cancels the room while it is still in the lobby. */
  onEnd: () => void;
  onAgain: () => void;
  onExit: () => void;
};

/** Every screen the teacher sees of one Đại Chiến Bóng Nước room. Pure view: the room comes in, the buttons go out. */
export function PopHostView({ room, joinUrl, timeUp, getRemainingMs, getCountdownMs, onEnd, ...actions }: PopHostViewProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const ranked = rankClimbers(room.climbers);
  const index = ranked.findIndex(({ id }) => id === picked);
  const inLobby = room.phase === "LOBBY";
  const over = room.phase === "ENDED" || room.phase === "CANCELLED";

  return (
    <>
      {inLobby ? (
        <HostLobby game={GAME} room={room} joinUrl={joinUrl} settings={<PopSettingsForm settings={{ teamSize: room.teamSize, minutes: room.minutes }} onChange={actions.onSettings} />} onShuffle={actions.onShuffle} onMove={actions.onMove} onStart={actions.onStart} onCancel={() => setConfirming(true)} />
      ) : over ? (
        <HostEnded game={GAME} room={room} timeUp={timeUp} onAgain={actions.onAgain} onExit={actions.onExit} />
      ) : (
        <HostLive game={GAME} field={<PopField players={room.climbers} onPick={setPicked} />} room={room} getRemainingMs={getRemainingMs} getCountdownMs={getCountdownMs} onAddMinutes={actions.onAddMinutes} onPause={actions.onPause} onResume={actions.onResume} onEnd={() => setConfirming(true)} onPick={setPicked} />
      )}
      {index >= 0 && !over && <ClimberDialog Avatar={Avatar} climber={ranked[index]} rank={index + 1} mode={room.mode} copy={room.copy} onClose={() => setPicked(null)} />}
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
