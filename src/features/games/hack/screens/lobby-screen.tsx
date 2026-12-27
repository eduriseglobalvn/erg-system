import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";

import { PRACTICE_HINT } from "@/features/games/game-seat";
import type { LobbyData, PlayerState, RoomSummary } from "@/features/games/game-types";
import { HACK_GAME_DISPLAY_NAME, hk } from "@/features/games/hack/hack-tokens";
import { HackButton, HackScreen, MONO, Panel, PetAvatar, glow, petFor } from "@/features/games/hack/ui/hack-ui";

const c = hk.color;
/** Faces shown in the lobby before "+N bạn khác". */
const SHOWN = 14;
const SHOWN_PHONE = 5;

type LobbyScreenProps = {
  phone: boolean;
  me: PlayerState | null;
  /** The student's own PET, or the one their id gives when they have none. */
  myPet: string;
  lobby: LobbyData | null;
  room: RoomSummary | undefined;
  /** Vault passwords to choose from; the server gives a random one to who chose none. */
  passwords: string[];
  onPassword: (word: string) => void;
  onLeave: () => void;
  /** Only in a teacher's trial match: there the player starts it. */
  onStart?: () => void;
};

const RULES: [string, string][] = [
  [c.cyan, "Trả lời đúng thì được mở 1 trong 3 ô bí mật."],
  [c.yellow, "Trong ô có điểm, nhân đôi, nhân ba, lượt đột nhập hoặc trống."],
  [c.red, "Đột nhập: đoán đúng mật mã của một bạn là trộm 25% điểm."],
  [c.green, "Hết giờ, két ai nhiều điểm nhất thì thắng."],
];

function Face({ name, species, you }: { name: string; species: string; you?: boolean }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0, padding: "8px 10px", bgcolor: you ? c.selected : c.panel, border: `1px solid ${you ? c.green : c.border}`, borderRadius: `${hk.radius.chip}px` }}>
      <PetAvatar species={species} size={36} ring={you ? c.green : c.border} />
      <Box sx={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: hk.font.weightBold, color: you ? c.white : c.text }}>{you ? `${name} (bạn)` : name}</Box>
    </Box>
  );
}

/** Lobby: the student is in, picks the password of their vault and waits for the teacher (plan S1 + S2). */
export function LobbyScreen({ phone, me, myPet, lobby, room, passwords, onPassword, onLeave, onStart }: LobbyScreenProps) {
  const count = lobby?.count ?? room?.playerCount ?? 0;
  const others = (lobby?.players ?? []).filter((player) => player.playerId !== me?.playerId);
  const shown = others.slice(0, phone ? SHOWN_PHONE : SHOWN);
  const hidden = Math.max(0, count - shown.length - (me ? 1 : 0));

  const vault = (
    <Panel component="section" sx={{ padding: phone ? "16px" : "22px 24px", display: "flex", flexDirection: "column", gap: "14px" }}>
      <Box component="h2" sx={{ margin: 0, fontSize: phone ? hk.fs[18] : hk.fs[24], fontWeight: hk.font.weightBold, color: c.white }}>CHỌN MẬT MÃ KÉT SẮT</Box>
      <Box role="group" aria-label="Mật mã két sắt" sx={{ display: "grid", gridTemplateColumns: phone ? "1fr" : "repeat(2, minmax(0, 1fr))", gap: "10px" }}>
        {passwords.map((word) => {
          const mine = word === me?.password;
          return (
            <ButtonBase
              key={word}
              type="button"
              aria-pressed={mine}
              onClick={() => onPassword(word)}
              sx={{ ...MONO, minHeight: "56px", justifyContent: "space-between", gap: "8px", padding: "0 16px", fontSize: hk.fs[18], fontWeight: hk.font.weightBold, color: mine ? c.green : c.cyan, bgcolor: mine ? c.selected : c.bg, border: `2px solid ${mine ? c.green : c.border}`, borderRadius: `${hk.radius.chip}px`, boxShadow: mine ? glow(c.green) : "none", transition: "box-shadow .15s, border-color .15s", "&:hover": { borderColor: mine ? c.green : c.cyan, boxShadow: glow(mine ? c.green : c.cyan) }, "&.Mui-focusVisible": { outline: `2px solid ${c.white}`, outlineOffset: "2px" } }}
            >
              {word}
              <Box component="span" aria-hidden sx={{ visibility: mine ? "visible" : "hidden" }}>✓</Box>
            </ButtonBase>
          );
        })}
      </Box>
      <Box sx={{ color: c.yellow, fontSize: phone ? hk.fs[13] : hk.fs[15] }}>Nhớ kỹ! Người khác có thể đoán để trộm điểm của bạn.{me?.password ? "" : " Không chọn thì máy chọn giúp."}</Box>
    </Panel>
  );

  const rules = (
    <Panel component="section" sx={{ padding: phone ? "14px 16px" : "16px 20px", display: "flex", flexDirection: "column", gap: "8px", fontSize: phone ? hk.fs[13] : hk.fs[15] }}>
      <Box sx={{ color: c.dim, fontSize: hk.fs[12], fontWeight: hk.font.weightBold, letterSpacing: "0.08em" }}>CÁCH CHƠI</Box>
      {RULES.map(([color, text], index) => (
        <Box key={text} sx={{ display: "flex", gap: "10px" }}>
          <Box component="span" sx={{ ...MONO, color, fontWeight: hk.font.weightBold }}>{index + 1}</Box>
          <span>{text}</span>
        </Box>
      ))}
    </Panel>
  );

  return (
    <HackScreen phone={phone} label="Phòng chờ">
      <Box component="header" sx={{ display: "flex", alignItems: "center", gap: phone ? "10px" : "18px", padding: phone ? "10px 14px" : "14px 24px", borderBottom: `1px solid ${c.border}`, bgcolor: c.panel }}>
        <Box sx={{ ...MONO, fontSize: phone ? hk.fs[16] : hk.fs[20], fontWeight: hk.font.weightBold, color: c.green, textShadow: glow(c.green, 12) }}>{HACK_GAME_DISPLAY_NAME.toUpperCase()}</Box>
        {room ? <Box sx={{ color: c.dim, fontSize: hk.fs[14] }}>{room.code ? "Phòng " : ""}<Box component="span" sx={{ ...MONO, color: c.cyan, fontWeight: hk.font.weightBold, fontSize: hk.fs[18] }}>{room.code || room.className}</Box>{phone ? "" : ` · ${room.quizTitle}`}</Box> : null}
        <HackButton outline tone="red" onClick={onLeave} minHeight={44} fontSize={hk.fs[14]} paddingX={16} sx={{ marginLeft: "auto" }}>Thoát</HackButton>
      </Box>
      <Box sx={{ flex: 1, display: "grid", gridTemplateColumns: phone ? "1fr" : "minmax(0, 1fr) minmax(0, 1fr)", alignContent: "start", gap: phone ? "14px" : "20px", padding: phone ? "14px" : "24px", maxWidth: "1280px", width: "100%", boxSizing: "border-box", alignSelf: "center" }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: phone ? "14px" : "20px" }}>
          <Panel component="section" sx={{ padding: phone ? "16px" : "22px 24px", display: "flex", alignItems: "center", gap: phone ? "14px" : "20px", borderColor: c.green }}>
            <PetAvatar species={myPet} size={phone ? 72 : 104} ring={c.green} />
            <Box sx={{ minWidth: 0 }}>
              <Box component="h1" sx={{ margin: 0, fontSize: phone ? hk.fs[20] : hk.fs[28], fontWeight: hk.font.weightBold, color: c.green }}>Bạn đã vào phòng!</Box>
              <Box sx={{ fontSize: phone ? hk.fs[16] : hk.fs[20], fontWeight: hk.font.weightBold, color: c.white, overflowWrap: "anywhere" }}>{me?.displayName ?? ""}</Box>
              <Box role="status" sx={{ marginTop: "6px", color: c.dim, fontSize: phone ? hk.fs[13] : hk.fs[15] }}>{onStart ? PRACTICE_HINT : "Chờ giáo viên bắt đầu…"}</Box>
              {onStart ? <HackButton onClick={onStart} minHeight={48} fontSize={hk.fs[16]} paddingX={20} sx={{ marginTop: "12px" }}>Bắt đầu chơi thử</HackButton> : null}
            </Box>
          </Panel>
          {vault}
        </Box>
        <Box sx={{ display: "flex", flexDirection: "column", gap: phone ? "14px" : "20px" }}>
          <Panel component="section" sx={{ padding: phone ? "14px 16px" : "18px 20px", display: "flex", flexDirection: "column", gap: "12px" }}>
            <Box sx={{ fontSize: phone ? hk.fs[16] : hk.fs[20], fontWeight: hk.font.weightBold }}><Box component="span" sx={{ ...MONO, color: c.green, fontSize: phone ? hk.fs[24] : hk.fs[34] }}>{count}</Box> bạn đã vào phòng</Box>
            <Box sx={{ display: "grid", gridTemplateColumns: phone ? "repeat(2, minmax(0, 1fr))" : "repeat(3, minmax(0, 1fr))", gap: "8px", fontSize: hk.fs[14] }}>
              {me ? <Face name={me.displayName} species={myPet} you /> : null}
              {shown.map((player) => <Face key={player.playerId} name={player.displayName} species={petFor(player.playerId)} />)}
              {hidden > 0 ? <Box sx={{ display: "grid", placeItems: "center", padding: "8px 10px", border: `1px dashed ${c.border}`, borderRadius: `${hk.radius.chip}px`, color: c.dim }}>+{hidden} bạn khác</Box> : null}
            </Box>
          </Panel>
          {rules}
        </Box>
      </Box>
    </HackScreen>
  );
}
