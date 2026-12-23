import { useState } from "react";

import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import logoUrl from "@/features/games/assets/logos/town.webp";
import { HostEnded } from "@/features/games/teacher/host/host-ended";
import { HostLive } from "@/features/games/teacher/host/host-live";
import { HostLobby } from "@/features/games/teacher/host/host-lobby";
import { rankClimbers, type HostRoom } from "@/features/games/teacher/host/host-room";
import type { HostGame } from "@/features/games/teacher/host/host-ui";
import { ClimberDialog } from "@/features/games/teacher/host/player-dialog";
import backdropUrl from "@/features/games/town/assets/backdrop.webp";
import { TownAvatar } from "@/features/games/town/teacher/town-avatar";
import { TownField } from "@/features/games/town/teacher/town-field";
import { TownSettingsForm, type TownSettings } from "@/features/games/town/teacher/town-settings";
import { TOWN_NAME } from "@/features/games/town/ui/town-copy";

const GAME: HostGame = { name: TOWN_NAME, logo: logoUrl, backdrop: backdropUrl, fieldName: "Bảng tài sản", Avatar: TownAvatar };

type TownHostViewProps = {
  room: HostRoom;
  /** The student's page of this room: opening it joins without typing the code. */
  joinUrl: string;
  timeUp: boolean;
  getRemainingMs: () => number;
  getCountdownMs: () => number;
  onSettings: (next: TownSettings) => void;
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

/** Every screen the teacher sees of one Phố Tri Thức room. Pure view: the room comes in, the buttons go out. */
export function TownHostView({ room, joinUrl, timeUp, getRemainingMs, getCountdownMs, onEnd, ...actions }: TownHostViewProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const ranked = rankClimbers(room.climbers);
  const index = ranked.findIndex(({ id }) => id === picked);
  const inLobby = room.phase === "LOBBY";
  const over = room.phase === "ENDED" || room.phase === "CANCELLED";
  const settings: TownSettings = { mode: room.mode === "TEAM" ? "TEAM" : "SOLO", teamSize: room.teamSize, minutes: room.minutes };

  return (
    <>
      {inLobby ? (
        <HostLobby game={GAME} room={room} joinUrl={joinUrl} settings={<TownSettingsForm settings={settings} onChange={actions.onSettings} />} onShuffle={actions.onShuffle} onMove={actions.onMove} onStart={actions.onStart} onCancel={() => setConfirming(true)} />
      ) : over ? (
        <HostEnded game={GAME} room={room} timeUp={timeUp} onAgain={actions.onAgain} onExit={actions.onExit} />
      ) : (
        <HostLive game={GAME} field={<TownField mode={room.mode} players={room.climbers} onPick={setPicked} />} room={room} getRemainingMs={getRemainingMs} getCountdownMs={getCountdownMs} onAddMinutes={actions.onAddMinutes} onPause={actions.onPause} onResume={actions.onResume} onEnd={() => setConfirming(true)} onPick={setPicked} />
      )}
      {index >= 0 && !over && <ClimberDialog Avatar={TownAvatar} climber={ranked[index]} rank={index + 1} mode={room.mode} copy={room.copy} onClose={() => setPicked(null)} />}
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
