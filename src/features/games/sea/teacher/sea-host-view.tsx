import { useState } from "react";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import logoUrl from "@/features/games/assets/logos/sea.svg";
import backdropUrl from "@/features/games/sea/assets/backdrop.svg";
import { SeaAvatar } from "@/features/games/sea/teacher/sea-avatar";
import { SeaField } from "@/features/games/sea/teacher/sea-field";
import { SeaSettingsForm, type SeaSettings } from "@/features/games/sea/teacher/sea-settings";
import { SEA_NAME } from "@/features/games/sea/ui/sea-copy";
import { HostEnded } from "@/features/games/teacher/host/host-ended";
import { HostLive } from "@/features/games/teacher/host/host-live";
import { HostLobby } from "@/features/games/teacher/host/host-lobby";
import { groupWord, rankClimbers, type HostRoom } from "@/features/games/teacher/host/host-room";
import type { HostGame } from "@/features/games/teacher/host/host-ui";
import { ClimberDialog } from "@/features/games/teacher/host/player-dialog";

const GAME: HostGame = { name: SEA_NAME, logo: logoUrl, backdrop: backdropUrl, fieldName: "Các trận đấu", Avatar: SeaAvatar };

type SeaHostViewProps = {
  room: HostRoom;
  levels: ReadonlyMap<number, number>;
  /** The student's page of this room: opening it joins without typing the code. */
  joinUrl: string;
  timeUp: boolean;
  getRemainingMs: () => number;
  getCountdownMs: () => number;
  onSettings: (settings: SeaSettings) => void;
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

/** Every screen the teacher sees of one Hải Chiến Tri Thức room. Pure view: the room comes in, the buttons go out. */
export function SeaHostView({ room, levels, joinUrl, timeUp, getRemainingMs, getCountdownMs, onEnd, ...actions }: SeaHostViewProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const ranked = rankClimbers(room.climbers);
  const index = ranked.findIndex(({ id }) => id === picked);
  const inLobby = room.phase === "LOBBY";
  const over = room.phase === "ENDED" || room.phase === "CANCELLED";
  // The players of a group are rivals: once the match runs, the class is ranked player by player.
  const ranking: HostRoom = { ...room, mode: "SOLO" };

  return (
    <>
      {inLobby ? (
        <HostLobby game={GAME} room={room} joinUrl={joinUrl} settings={<SeaSettingsForm size={room.teamSize} minutes={room.minutes} onChange={actions.onSettings} />} onShuffle={actions.onShuffle} onMove={actions.onMove} onStart={actions.onStart} onCancel={() => setConfirming(true)} />
      ) : over ? (
        <HostEnded game={GAME} room={ranking} timeUp={timeUp} onAgain={actions.onAgain} onExit={actions.onExit} />
      ) : (
        <HostLive game={GAME} field={<SeaField word={groupWord(room)} levels={levels} players={room.climbers} onPick={setPicked} />} room={ranking} getRemainingMs={getRemainingMs} getCountdownMs={getCountdownMs} onAddMinutes={actions.onAddMinutes} onPause={actions.onPause} onResume={actions.onResume} onEnd={() => setConfirming(true)} onPick={setPicked} />
      )}
      {index >= 0 && !over && <ClimberDialog Avatar={SeaAvatar} climber={ranked[index]} rank={index + 1} mode="SOLO" copy={room.copy} onClose={() => setPicked(null)} />}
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
