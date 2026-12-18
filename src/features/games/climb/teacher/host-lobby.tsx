import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import ShuffleIcon from "@mui/icons-material/Shuffle";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { toast } from "sonner";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { AmsQrCode } from "@/features/ams/labels/ams-qr-code";
import { badGroups, GROUP_LIMITS, MODES, rankGroups, type ClimbRoom, type RoomClimber } from "@/features/games/climb/teacher/climb-room";
import { HostSettings, type ClimbSettings } from "@/features/games/climb/teacher/host-settings";
import { alertColor, bigText, glassButtonSx, glassLine, glassRowSx } from "@/features/games/climb/teacher/host-styles";
import { BigTitle, GlassPanel, GroupDot, HostStage, Knight } from "@/features/games/climb/teacher/host-ui";
import logoUrl from "@/features/games/assets/logos/climb.webp";

const MISSING_SHOWN = 6;

type HostLobbyProps = {
  room: ClimbRoom;
  joinUrl: string;
  onSettings: (next: ClimbSettings) => void;
  /** Draws all pairs or teams again. */
  onShuffle: () => void;
  onMove: (climberId: string, group: number) => void;
  onStart: () => void;
  onCancel: () => void;
};

/** Before the match: the code, the settings, who is in and who plays with whom. */
export function HostLobby({ room, joinUrl, onSettings, onShuffle, onMove, onStart, onCancel }: HostLobbyProps) {
  const { mode, climbers, missing } = room;
  const [moving, setMoving] = useState<{ climber: RoomClimber; anchor: HTMLElement } | null>(null);
  const groups = rankGroups(mode, climbers).sort((a, b) => a.no - b.no);
  const bad = badGroups(mode, climbers);
  const word = MODES[mode].group;
  const problem = climbers.length === 0 ? "Chưa có bạn nào vào phòng." : bad.length > 0 ? `${word} ${bad.join(", ")} chưa đúng số người (${mode === "SOLO" ? "" : GROUP_LIMITS[mode].join("–")} bạn).` : null;
  const copyLink = () => {
    navigator.clipboard.writeText(joinUrl).then(() => toast.success("Đã chép link vào phòng"), () => toast.error("Chưa chép được, hãy chép tay link trên màn hình"));
  };
  const tip = mode === "SOLO" ? "Bạn vào muộn vẫn chơi được." : `Bấm vào tên để đổi ${word.toLowerCase()}. Bạn vào muộn được ghép vào ${word.toLowerCase()} ít người nhất.`;

  return (
    <HostStage map={room.map} label="Phòng chờ Leo núi">
      <Box sx={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "minmax(340px, 30%) 1fr", gap: 2 }}>
        <GlassPanel sx={{ overflowY: "auto" }}>
          <Box sx={{ textAlign: "center" }}>
            <Box component="img" src={logoUrl} alt="Leo núi" sx={{ height: "clamp(90px, 18vh, 190px)", display: "block", mx: "auto", mb: 1 }} />
            <Typography variant="subtitle1" component="p">Mã phòng</Typography>
            <Typography component="p" variant="h1" aria-label={`Mã phòng ${room.code}`} sx={{ fontSize: bigText.code, lineHeight: 1 }}>{room.code}</Typography>
            <Typography variant="body1">Vào trang học sinh, mở Trò chơi rồi nhập mã</Typography>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1.5, mt: 1.5, mb: 1.5, textAlign: "left" }}>
              <AmsQrCode value={joinUrl} size={112} />
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2">Hoặc quét mã, hay mở link này:</Typography>
                <Typography variant="body2" sx={{ wordBreak: "break-all", mb: 0.5 }}>{joinUrl}</Typography>
                <ErgButton variant="outlined" size="small" leadingIcon={<ContentCopyIcon />} onClick={copyLink} sx={glassButtonSx}>Chép link</ErgButton>
              </Box>
            </Box>
          </Box>
          <Box sx={{ borderTop: glassLine, pt: 1.5 }}>
            <HostSettings settings={{ mode, teamSize: room.teamSize, map: room.map, minutes: room.minutes }} onChange={onSettings} />
          </Box>
        </GlassPanel>

        <GlassPanel sx={{ minHeight: 0 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <BigTitle>{climbers.length} / {room.classSize} bạn đã vào</BigTitle>
              <Typography variant="body2" noWrap>{room.className} · {room.quizTitle} · {room.questionCount} câu</Typography>
            </Box>
            {mode !== "SOLO" && <ErgButton variant="outlined" leadingIcon={<ShuffleIcon />} onClick={onShuffle} sx={glassButtonSx}>Ghép lại ngẫu nhiên</ErgButton>}
          </Box>
          {missing.length > 0 && <Typography variant="body2">Chưa vào: {missing.slice(0, MISSING_SHOWN).join(", ")}{missing.length > MISSING_SHOWN ? ` và ${missing.length - MISSING_SHOWN} bạn nữa` : ""}</Typography>}

          <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", display: "grid", alignContent: "start", gap: 1.25, gridTemplateColumns: `repeat(auto-fill, minmax(${mode === "TEAM" ? 220 : 170}px, 1fr))` }}>
            {mode === "SOLO"
              ? climbers.map((climber) => (
                  <Box key={climber.id} sx={{ display: "flex", alignItems: "center", gap: 1, border: glassLine, borderRadius: "12px", px: 1, py: 0.5 }}>
                    <Knight size={34} />
                    <Typography variant="subtitle2" component="span" noWrap>{climber.name}</Typography>
                  </Box>
                ))
              : groups.map(({ no, members }) => (
                  <Box key={no} component="section" aria-label={`${word} ${no}`} sx={{ border: glassLine, borderColor: bad.includes(no) ? alertColor : undefined, borderRadius: "12px", p: 1 }}>
                    <Typography variant="subtitle2" component="h3" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <GroupDot no={no} />{word} {no}
                      <Box component="span" sx={{ ml: "auto", opacity: 0.8 }}>{members.length} bạn</Box>
                    </Typography>
                    {members.map((climber) => (
                      <ButtonBase key={climber.id} aria-haspopup="menu" aria-label={`Đổi ${word.toLowerCase()} cho ${climber.name}`} onClick={(event) => setMoving({ climber, anchor: event.currentTarget })} sx={{ ...glassRowSx, px: 0.5, py: 0.25 }}>
                        <Knight size={30} red={no % 2 === 0} />
                        <Typography variant="body1" component="span" noWrap>{climber.name}</Typography>
                      </ButtonBase>
                    ))}
                  </Box>
                ))}
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, borderTop: glassLine, pt: 1.5 }}>
            <Typography role="status" variant="body2" sx={{ flex: 1 }}>{problem ?? tip}</Typography>
            <ErgButton variant="outlined" size="large" onClick={onCancel} sx={glassButtonSx}>Đổi bộ câu hỏi</ErgButton>
            <ErgButton size="large" disabled={problem !== null} onClick={onStart} sx={{ px: 5, "&.Mui-disabled": { color: "rgba(255,255,255,.5)", bgcolor: "rgba(255,255,255,.14)" } }}>Bắt đầu</ErgButton>
          </Box>
        </GlassPanel>
      </Box>
      <Menu open={moving !== null} anchorEl={moving?.anchor} onClose={() => setMoving(null)}>
        {groups.map(({ no }) => (
          <MenuItem
            key={no}
            selected={no === moving?.climber.group}
            onClick={() => {
              if (moving) onMove(moving.climber.id, no);
              setMoving(null);
            }}
            sx={{ gap: 1 }}
          >
            <GroupDot no={no} />{word} {no}
          </MenuItem>
        ))}
      </Menu>
    </HostStage>
  );
}
