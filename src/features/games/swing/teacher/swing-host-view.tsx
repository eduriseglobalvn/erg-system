import { useState } from "react";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { HostSettings, type ClimbSettings } from "@/features/games/climb/teacher/host-settings";
import { rankClimbers, type ClimbMode } from "@/features/games/teacher/host/host-room";
import { ClimberDialog } from "@/features/games/teacher/host/player-dialog";
import { HostEnded } from "@/features/games/teacher/host/host-ended";
import { HostLive } from "@/features/games/teacher/host/host-live";
import { HostLobby } from "@/features/games/teacher/host/host-lobby";
import type { HostGame } from "@/features/games/teacher/host/host-ui";
import { CliffField } from "@/features/games/swing/teacher/cliff-field";
import { Monkey } from "@/features/games/swing/teacher/monkey";
import type { SwingRoom } from "@/features/games/swing/teacher/read-swing-room";
import logoUrl from "@/features/games/assets/logos/swing.webp";
import duskUrl from "@/features/games/swing/assets/dusk.webp";

/** A swing match is played alone or in teams; there is no rope between climbers. */
const SWING_MODES: readonly ClimbMode[] = ["SOLO", "TEAM"];
const GAME: HostGame = { name: "Vượt vách", logo: logoUrl, backdrop: duskUrl, fieldName: "Vách đá", Avatar: Monkey };

type SwingHostViewProps = {
  room: SwingRoom;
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

/** Every screen the teacher sees of one swing room. Pure view: the room comes in, the buttons go out. */
export function SwingHostView({ room, joinUrl, timeUp, getRemainingMs, getCountdownMs, onEnd, ...actions }: SwingHostViewProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const ranked = rankClimbers(room.climbers);
  const index = ranked.findIndex(({ id }) => id === picked);
  const inLobby = room.phase === "LOBBY";
  const over = room.phase === "ENDED" || room.phase === "CANCELLED";
  const settings = { mode: room.mode, teamSize: room.teamSize, minutes: room.minutes };

  return (
    <>
      {inLobby ? (
        <HostLobby game={GAME} room={room} joinUrl={joinUrl} settings={<HostSettings settings={settings} modes={SWING_MODES} onChange={actions.onSettings} />} onShuffle={actions.onShuffle} onMove={actions.onMove} onStart={actions.onStart} onCancel={() => setConfirming(true)} />
      ) : over ? (
        <HostEnded game={GAME} room={room} timeUp={timeUp} onAgain={actions.onAgain} onExit={actions.onExit} />
      ) : (
        <HostLive game={GAME} field={<CliffField mode={room.mode} leaderMeters={room.leaderMeters} climbers={room.climbers} onPick={setPicked} />} room={room} getRemainingMs={getRemainingMs} getCountdownMs={getCountdownMs} onAddMinutes={actions.onAddMinutes} onPause={actions.onPause} onResume={actions.onResume} onEnd={() => setConfirming(true)} onPick={setPicked} />
      )}
      {index >= 0 && !over && <ClimberDialog Avatar={Monkey} climber={ranked[index]} rank={index + 1} mode={room.mode} onClose={() => setPicked(null)} />}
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
