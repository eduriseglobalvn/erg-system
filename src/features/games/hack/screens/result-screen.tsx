import Box from "@mui/material/Box";
import { useContext } from "react";

import { PracticeContext } from "@/features/games/game-seat";
import type { FinalEntry, RoomEndedData, RoomSummary } from "@/features/games/game-types";
import { hk } from "@/features/games/hack/hack-tokens";
import { HackButton, HackScreen, MONO, Panel, PetAvatar, formatNumber, glow, petFor } from "@/features/games/hack/ui/hack-ui";

const c = hk.color;
/** Rows under the podium; the student's own line is always among them. */
const ROWS = 7;
const ROWS_PHONE = 4;
/** Podium columns left to right: second, first, third; `lift` is the height of the step in px. */
const PODIUM = [{ place: 2, lift: 56 }, { place: 1, lift: 88 }, { place: 3, lift: 36 }];

type ResultScreenProps = {
  phone: boolean;
  ended: RoomEndedData;
  /** The student's own PET, or the one their id gives when they have none. */
  myPet?: string;
  room: RoomSummary | undefined;
  onLeave: () => void;
};

/** "câu 07 · sai 2 lần" under each question the student still gets wrong. */
export function weakSubline({ index, wrongCount }: { index: number; wrongCount: number }) {
  return `câu ${String(index + 1).padStart(2, "0")}${wrongCount > 0 ? ` · sai ${wrongCount} lần` : ""}`;
}

function Step({ entry, place, lift, species, you, phone }: { entry: FinalEntry | undefined; place: number; lift: number; species: string; you: boolean; phone: boolean }) {
  const first = place === 1;
  return (
    <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: "6px", visibility: entry ? "visible" : "hidden" }}>
      <PetAvatar species={species} size={phone ? (first ? 64 : 48) : first ? 112 : 84} ring={first ? c.yellow : you ? c.green : c.border} />
      <Box sx={{ maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: phone ? hk.fs[14] : hk.fs[18], fontWeight: hk.font.weightBold, color: you ? c.green : c.white }}>{entry?.displayName}{you ? " (bạn)" : ""}</Box>
      <Box sx={{ ...MONO, fontSize: phone ? hk.fs[14] : hk.fs[20], fontWeight: hk.font.weightBold, color: c.yellow }}>{formatNumber(entry?.total ?? 0)}</Box>
      <Box sx={{ ...MONO, width: "100%", height: phone ? lift * 0.6 : lift, display: "grid", placeItems: "center", bgcolor: c.panel, border: `2px solid ${first ? c.yellow : c.border}`, borderBottom: 0, borderRadius: `${hk.radius.chip}px ${hk.radius.chip}px 0 0`, boxShadow: first ? glow(c.yellow, 26) : "none", fontSize: phone ? hk.fs[22] : hk.fs[40], fontWeight: hk.font.weightBold, color: first ? c.yellow : c.dim }}>{place}</Box>
    </Box>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <Box sx={{ padding: "8px 4px", textAlign: "center", bgcolor: c.bg, border: `1px solid ${c.border}`, borderRadius: `${hk.radius.chip}px` }}>
      <Box sx={{ ...MONO, fontSize: hk.fs[20], fontWeight: hk.font.weightBold, color: c.white }}>{value}</Box>
      <Box sx={{ fontSize: hk.fs[12], color: c.dim }}>{label}</Box>
    </Box>
  );
}

/** The end: the podium of the three fullest vaults, the student's own numbers and what to study again (plan S8). */
export function ResultScreen({ phone, ended, myPet, room, onLeave }: ResultScreenProps) {
  const me = ended.me;
  const pet = (entry: FinalEntry) => (entry.playerId === me?.playerId && myPet ? myPet : petFor(entry.playerId));
  const rest = ended.final.slice(3);
  const head = rest.slice(0, phone ? ROWS_PHONE : ROWS);
  const mine = me && me.rank > 3 && !head.some((entry) => entry.playerId === me.playerId) ? rest.find((entry) => entry.playerId === me.playerId) : undefined;
  const rows = mine ? [...head.slice(0, head.length - 1), mine] : head;
  const accuracy = me && me.answeredCount > 0 ? Math.round((me.correctCount / me.answeredCount) * 100) : 0;
  const weak = me?.weakQuestions ?? [];

  const practice = useContext(PracticeContext);
  return (
    <HackScreen phone={phone} label="Kết quả" sx={{ padding: phone ? "18px 14px 16px" : "24px", gap: phone ? "12px" : "18px", alignItems: "center" }}>
      <Box sx={{ textAlign: "center" }}>
        <Box component="h1" sx={{ margin: 0, fontSize: phone ? hk.fs[24] : hk.fs[40], fontWeight: hk.font.weightBold, color: c.yellow, textShadow: glow(c.yellow, 18) }}>BẢNG VINH DANH</Box>
        <Box sx={{ color: c.dim, fontSize: phone ? hk.fs[12] : hk.fs[14] }}>{room ? `${practice ? "Chơi thử" : `Phòng ${room.code}`} · ${room.quizTitle} · ` : ""}{ended.final.length} bạn · {practice ? "không lưu điểm" : "đã lưu vào LMS"}</Box>
      </Box>
      <Box sx={{ width: "100%", maxWidth: "1180px", display: "grid", gridTemplateColumns: phone ? "1fr" : "minmax(0, 1.2fr) minmax(0, 1fr)", gap: phone ? "12px" : "20px", flex: 1, alignContent: "start" }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: phone ? "12px" : "16px" }}>
          <Box sx={{ display: "flex", alignItems: "flex-end", gap: phone ? "8px" : "16px", padding: phone ? "0 4px" : "0 24px", borderBottom: `2px solid ${c.border}` }}>
            {PODIUM.map(({ place, lift }) => {
              const entry = ended.final[place - 1];
              return <Step key={place} entry={entry} place={place} lift={lift} species={entry ? pet(entry) : "cu"} you={Boolean(entry && entry.playerId === me?.playerId)} phone={phone} />;
            })}
          </Box>
          {rows.length ? (
            <Panel sx={{ padding: phone ? "8px 12px" : "10px 16px", fontSize: phone ? hk.fs[14] : hk.fs[16] }}>
              {rows.map((entry) => {
                const you = entry.playerId === me?.playerId;
                return (
                  <Box key={entry.playerId} sx={{ display: "flex", alignItems: "center", gap: "10px", padding: "6px 8px", borderRadius: `${hk.radius.chip}px`, bgcolor: you ? c.selected : "transparent", color: you ? c.white : c.text, fontWeight: you ? hk.font.weightBold : hk.font.weightMedium }}>
                    <Box component="span" sx={{ ...MONO, width: "28px", color: c.dim }}>{entry.rank}</Box>
                    <PetAvatar species={pet(entry)} size={28} ring={you ? c.green : c.border} />
                    <Box component="span" sx={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{entry.displayName}{you ? " (bạn)" : ""}</Box>
                    <Box component="span" sx={{ ...MONO, color: you ? c.green : c.text }}>{formatNumber(entry.total)}</Box>
                  </Box>
                );
              })}
            </Panel>
          ) : null}
        </Box>
        <Box sx={{ display: "flex", flexDirection: "column", gap: phone ? "12px" : "16px" }}>
          {me ? (
            <>
              <Panel component="section" sx={{ padding: phone ? "14px" : "18px 20px", display: "flex", flexDirection: "column", gap: "12px", borderColor: c.green }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: "14px" }}>
                  <PetAvatar species={myPet ?? petFor(me.playerId)} size={phone ? 56 : 72} ring={c.green} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ color: c.dim, fontSize: hk.fs[12] }}>Két sắt của bạn</Box>
                    <Box sx={{ ...MONO, fontSize: phone ? hk.fs[26] : hk.fs[34], fontWeight: hk.font.weightBold, color: c.green, lineHeight: 1.1 }}>{formatNumber(me.total)}</Box>
                  </Box>
                  <Box sx={{ textAlign: "right" }}>
                    <Box sx={{ color: c.dim, fontSize: hk.fs[12] }}>Hạng</Box>
                    <Box sx={{ ...MONO, fontSize: phone ? hk.fs[26] : hk.fs[34], fontWeight: hk.font.weightBold, color: c.white, lineHeight: 1.1 }}>{me.rank}<Box component="span" sx={{ fontSize: hk.fs[16], color: c.dim }}>/{ended.final.length}</Box></Box>
                  </Box>
                </Box>
                <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "8px" }}>
                  <Stat value={`${accuracy}%`} label={`đúng ${me.correctCount}/${me.answeredCount}`} />
                  <Stat value={`x${me.longestStreak}`} label="chuỗi đúng dài nhất" />
                  <Stat value={String(me.answeredCount)} label="câu đã trả lời" />
                </Box>
              </Panel>
              <Panel component="section" sx={{ flex: 1, padding: phone ? "14px" : "16px 20px", display: "flex", flexDirection: "column", gap: "8px", bgcolor: weak.length ? c.weakPanel : c.panel, borderColor: weak.length ? c.weakBorder : c.border }}>
                <Box sx={{ color: weak.length ? c.pink : me.answeredCount ? c.green : c.dim, fontSize: hk.fs[13], fontWeight: hk.font.weightBold, letterSpacing: "0.06em" }}>{weak.length ? `${weak.length} CÂU BẠN CÒN SAI · NÊN ÔN LẠI` : me.answeredCount ? "BẠN LÀM ĐÚNG HẾT, KHÔNG CÒN CÂU NÀO SAI" : "BẠN CHƯA TRẢ LỜI CÂU NÀO"}</Box>
                {weak.map((item) => (
                  <Box key={item.questionId} sx={{ padding: "8px 12px", border: `1px solid ${c.weakBorder}`, borderRadius: `${hk.radius.chip}px`, overflowWrap: "anywhere" }}>
                    <Box sx={{ fontSize: phone ? hk.fs[14] : hk.fs[15], fontWeight: hk.font.weightBold, color: c.white }}>{item.title}</Box>
                    <Box sx={{ fontSize: hk.fs[12], color: c.pink }}>{weakSubline(item)}</Box>
                  </Box>
                ))}
              </Panel>
            </>
          ) : null}
          <HackButton outline onClick={onLeave} fullWidth minHeight={52} fontSize={hk.fs[16]}>THOÁT</HackButton>
        </Box>
      </Box>
    </HackScreen>
  );
}
