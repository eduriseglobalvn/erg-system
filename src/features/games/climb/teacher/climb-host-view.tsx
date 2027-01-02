import { useState } from "react";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import type { ClimbRoom } from "@/features/games/climb/teacher/climb-room";
import { rankClimbers } from "@/features/games/teacher/host/host-room";
import { ClimberDialog } from "@/features/games/teacher/host/player-dialog";
import { HostEnded } from "@/features/games/teacher/host/host-ended";
import { HostLive } from "@/features/games/teacher/host/host-live";
import { HostLobby } from "@/features/games/teacher/host/host-lobby";
import { HostSettings, type ClimbSettings } from "@/features/games/climb/teacher/host-settings";
import { Knight } from "@/features/games/climb/teacher/knight";
import { Mountain } from "@/features/games/climb/teacher/mountain";
import { artUrl } from "@/features/games/climb/engine/climb-skins";
import logoUrl from "@/features/games/assets/logos/climb.webp";
import type { HostGame } from "@/features/games/teacher/host/host-ui";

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
  const game: HostGame = { name: "Leo núi", logo: logoUrl, backdrop: artUrl(room.map, "backdrop"), fieldName: "Ngọn núi", Avatar: Knight };

  return (
    <>
      {inLobby ? (
        <HostLobby game={game} room={room} joinUrl={joinUrl} settings={<HostSettings settings={{ mode: room.mode, teamSize: room.teamSize, map: room.map, level: room.level, minutes: room.minutes }} onChange={actions.onSettings} />} onShuffle={actions.onShuffle} onMove={actions.onMove} onStart={actions.onStart} onCancel={() => setConfirming(true)} />
      ) : over ? (
        <HostEnded game={game} room={room} timeUp={timeUp} onAgain={actions.onAgain} onExit={actions.onExit} />
      ) : (
        <HostLive game={game} field={<Mountain mode={room.mode} map={room.map} climbers={room.climbers} onPick={setPicked} />} room={room} getRemainingMs={getRemainingMs} getCountdownMs={getCountdownMs} onAddMinutes={actions.onAddMinutes} onPause={actions.onPause} onResume={actions.onResume} onEnd={() => setConfirming(true)} onPick={setPicked} />
      )}
      {index >= 0 && !over && <ClimberDialog Avatar={Knight} climber={ranked[index]} rank={index + 1} mode={room.mode} onClose={() => setPicked(null)} />}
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
