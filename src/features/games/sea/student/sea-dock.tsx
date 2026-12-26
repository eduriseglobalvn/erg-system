// The dock at the bottom of the screen while the ships are placed: drag them up onto the sea, turn them, say when done.
import CheckIcon from "@mui/icons-material/Check";
import RotateRightIcon from "@mui/icons-material/RotateRight";
import ShuffleIcon from "@mui/icons-material/Shuffle";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { gamePanelSx } from "@/features/games/climb/ui/game-panel";
import { SHIP_NAMES } from "@/features/games/sea/engine/sea-fleet";
import { cellName, type SeaView } from "@/features/games/sea/engine/sea-view";
import { PetBubble } from "@/features/games/sea/student/pet-talk";
import { PetFace } from "@/features/games/sea/student/sea-pets";
import type { Placing } from "@/features/games/sea/student/sea-placing";
import { LevelCard } from "@/features/games/sea/student/sea-level";
import { ShipPicture } from "@/features/games/sea/student/ship-picture";
import { glassButtonSx } from "@/features/games/teacher/host/host-styles";

const UNIT = 40;

/** Who is in the group and who is done, for the panel beside the sea. */
function Crew({ view }: { view: SeaView }) {
  const people = view.rivals.filter(({ id }) => id !== "");
  return (
    <Box component="section" aria-label="Các bạn trong phòng" sx={{ ...gamePanelSx, position: "absolute", left: 16, top: 128, px: 2, py: 1.25, width: 250 }}>
      <Typography variant="subtitle1" component="h2">{people.length > 1 ? `Phòng của bạn có ${people.length + 1} người` : people.length === 1 ? "Đấu tay đôi" : "Bạn đấu với máy"}</Typography>
      {people.length > 1 && <Typography variant="caption" component="p" sx={{ mb: 0.5 }}>Không chia đội: bạn bắn được cả {people.length} bạn kia, và ai cũng bắn được bạn.</Typography>}
      {people.map(({ id, name, ready, online }) => (
        <Typography key={id} variant="body2" component="p" sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
          <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</Box>
          <Box component="span" sx={{ flex: "none", opacity: 0.85 }}>{!online ? "đang vắng" : ready ? "đã sẵn sàng" : "đang xếp tàu"}</Box>
        </Typography>
      ))}
    </Box>
  );
}

type SeaDockProps = { view: SeaView; /** What the player's PET says now. */ talk: string | null; placing: Placing; pictures: Readonly<Record<number, string>> };

export function SeaDock({ view, talk, placing, pictures }: SeaDockProps) {
  const { layout, held, ghost, note, all } = placing;
  const { sizes } = view;
  const spot = ghost ? `${cellName(ghost.cells[0], view.side)}${ghost.ok ? "" : ", không đặt được"}` : null;
  const word = view.ready
    ? "Đội tàu đã vào vị trí. Chờ các bạn khác xếp xong…"
    : held?.keys ? `${SHIP_NAMES[sizes[held.index]]} ở ô ${spot}. Mũi tên để dời, R để xoay, Enter để đặt, Esc để thôi.`
      : (note ?? (all ? "Bấm vào tàu trên biển để xoay, kéo để dời. Vừa ý thì bấm Sẵn sàng." : "Kéo tàu từ bến lên biển. Đang giữ tàu thì bấm R, chuột phải hoặc lăn chuột để xoay."));
  return (
    <>
      <Crew view={view} />
      <LevelCard level={view.level} />
      <Box aria-hidden sx={{ position: "absolute", left: 24, bottom: 190, pointerEvents: "none" }}>
        {talk && <PetBubble words={talk} />}
        <PetFace look={view.pet} size={104} />
      </Box>
      <Box component="section" aria-label="Bến tàu" sx={{ ...gamePanelSx, position: "absolute", left: "50%", bottom: 14, transform: "translateX(-50%)", px: 2, pt: 1, pb: 1.25, width: "min(1080px, calc(100vw - 32px))", display: "flex", flexDirection: "column", gap: 0.75 }}>
        <Typography role="status" variant="body2" component="p" sx={{ textAlign: "center", minHeight: "1.5em" }}>{word}</Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Box sx={{ flex: 1, display: "flex", alignItems: "stretch", justifyContent: "space-between", gap: 1, minWidth: 0 }}>
            {sizes.map((size, index) => {
              const [lies, away] = [layout[index] !== null, held?.index === index];
              return (
                <ButtonBase
                  key={size}
                  disabled={view.ready}
                  aria-label={`${SHIP_NAMES[size]}, ${size} ô, ${away ? "đang cầm" : lies ? "đã đặt, bấm Enter để dời" : "chưa đặt, bấm Enter để cầm"}`}
                  onPointerDown={(event) => {
                    if (event.button !== 0) return;
                    // Touch would keep the pointer on this button, and with it the squares under it.
                    event.currentTarget.releasePointerCapture(event.pointerId);
                    placing.take(index, event.clientX, event.clientY);
                  }}
                  // A click without a pointer: Enter, Space or a screen reader.
                  onClick={(event) => event.detail === 0 && !held && placing.take(index, 0, 0, true)}
                  sx={{ flex: `${size + 1} 1 0`, minWidth: 0, flexDirection: "column", justifyContent: "flex-end", gap: 0.25, px: 1, py: 0.5, borderRadius: "10px", border: "1px solid rgba(255,255,255,.2)", bgcolor: lies ? "rgba(70,200,130,.16)" : "rgba(255,255,255,.08)", cursor: "grab", touchAction: "none", "&:hover, &.Mui-focusVisible": { bgcolor: "rgba(255,255,255,.2)" }, "&.Mui-focusVisible": { outline: "3px solid white" } }}
                >
                  <Box sx={{ opacity: away || lies ? 0.28 : 1, maxWidth: "100%" }}><ShipPicture size={size} picture={pictures[size]} unit={UNIT} /></Box>
                  <Typography variant="caption" component="span" noWrap sx={{ maxWidth: "100%" }}>{SHIP_NAMES[size]} · {size} ô{lies ? " ✓" : ""}</Typography>
                </ButtonBase>
              );
            })}
          </Box>
          {!view.ready && (
            <Box sx={{ flex: "none", display: "flex", flexDirection: "column", gap: 0.75, width: 176 }}>
              <Box sx={{ display: "flex", gap: 0.75 }}>
                <ErgButton variant="outlined" size="small" aria-label={`Xoay tàu trong bến, đang nằm ${placing.lying ? "ngang" : "dọc"}`} onClick={placing.flip} startIcon={<RotateRightIcon sx={{ transform: placing.lying ? "none" : "rotate(90deg)" }} />} sx={{ ...glassButtonSx, flex: 1 }}>{placing.lying ? "Ngang" : "Dọc"}</ErgButton>
                <ErgButton variant="outlined" size="small" aria-label="Xếp ngẫu nhiên" onClick={placing.shuffle} startIcon={<ShuffleIcon />} sx={{ ...glassButtonSx, flex: 1 }}>Trộn</ErgButton>
              </Box>
              <ErgButton size="large" fullWidth disabled={!all} onClick={placing.done} startIcon={<CheckIcon />} sx={{ "&.Mui-disabled": { color: "rgba(255,255,255,.5)", bgcolor: "rgba(255,255,255,.14)" } }}>Sẵn sàng</ErgButton>
            </Box>
          )}
        </Box>
      </Box>
      {/* Until it is over the sea, the ship hangs on the pointer; over the sea its shadow shows where it lands. */}
      {held && !held.keys && !ghost && (
        <Box aria-hidden sx={{ position: "fixed", left: held.x, top: held.y, transform: `translate(-50%, -60%) rotate(${held.across ? 0 : -90}deg)`, pointerEvents: "none", filter: "drop-shadow(0 10px 8px rgba(8,16,40,.5))" }}>
          <ShipPicture size={sizes[held.index]} picture={pictures[sizes[held.index]]} unit={UNIT * 1.35} />
        </Box>
      )}
    </>
  );
}
