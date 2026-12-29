// Two players of a table change squares: writing an offer, and answering one.
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { GROUPS, TILES } from "@/features/games/town/engine/town-board";
import { OFFER_SQUARES, squaresOf, type Offer, type Seat, type TableView } from "@/features/games/town/engine/town-table";
import { Avatar, money, nameIn, petOf, seatColor, Seconds, Sheet, SquareName, type TableProps } from "@/features/games/town/student/town-parts";

const CASH_STEP = 50;

/** The groups a player would complete by getting `gained` for `given`. */
export function groupsWon(table: Pick<TableView, "plots">, id: string, gained: readonly number[], given: readonly number[]): string[] {
  const after = new Set([...squaresOf(table, id).filter((tile) => !given.includes(tile)), ...gained]);
  return Object.entries(GROUPS)
    .filter(([group]) => gained.some((tile) => TILES[tile].group === Number(group)) && TILES.every((tile, index) => tile.group !== Number(group) || after.has(index)))
    .map(([, { name }]) => name);
}

const toggled = (tiles: readonly number[], tile: number) => (tiles.includes(tile) ? tiles.filter((each) => each !== tile) : [...tiles, tile].slice(-OFFER_SQUARES));

function Pick({ title, tiles, chosen, onToggle }: { title: string; tiles: readonly number[]; chosen: readonly number[]; onToggle: (tile: number) => void }) {
  return (
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography variant="subtitle2" component="h3" sx={{ mb: 0.75 }}>{title}</Typography>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5, maxHeight: 210, overflowY: "auto", p: "2px" }}>
        {tiles.length === 0 && <Typography variant="body2" color="text.secondary">Chưa có ô nào.</Typography>}
        {tiles.map((tile) => (
          <ErgButton key={tile} size="small" variant="outlined" aria-pressed={chosen.includes(tile)} onClick={() => onToggle(tile)} sx={{ justifyContent: "flex-start", bgcolor: chosen.includes(tile) ? "action.selected" : undefined, borderColor: chosen.includes(tile) ? "primary.main" : "divider" }}>
            <SquareName tile={tile} />
          </ErgButton>
        ))}
      </Box>
    </Box>
  );
}

type TradeProps = TableProps & { me: Seat; left: number };

export function OfferMaker({ table, meId, me, left, held, act, onClose }: TradeProps & { onClose: () => void }) {
  const others = table.seats.filter(({ id }) => id !== meId);
  const [to, setTo] = useState(() => others.find(({ id }) => squaresOf(table, id).length > 0)?.id ?? others[0]?.id ?? "");
  const [give, setGive] = useState<number[]>([]);
  const [want, setWant] = useState<number[]>([]);
  const [cash, setCash] = useState(0);
  const other = table.seats.find(({ id }) => id === to);
  // Squares change hands while this is open: only what each still owns counts.
  const [mine, theirs] = [squaresOf(table, meId), squaresOf(table, to)];
  const [giving, wanting] = [give.filter((tile) => mine.includes(tile)), want.filter((tile) => theirs.includes(tile))];
  const late = table.phase === "WALK" || table.phase === "QUESTION";
  const fair = giving.length + wanting.length > 0 && cash <= me.cash && -cash <= (other?.cash ?? 0);
  const won = groupsWon(table, meId, wanting, giving);
  return (
    <Sheet label="Đổi đất" width={640} left={left}>
      <Typography variant="h4" component="h2">Đổi đất với bạn cùng bàn</Typography>
      <Box role="group" aria-label="Đổi với ai" sx={{ display: "flex", gap: 1 }}>
        {table.seats.map((seat, index) => seat.id !== meId && (
          <ErgButton
            key={seat.id} variant="outlined" aria-pressed={seat.id === to}
            onClick={() => {
              setTo(seat.id);
              setWant([]);
            }}
            sx={{ flex: 1, minWidth: 0, gap: 1, bgcolor: seat.id === to ? "action.selected" : undefined, borderColor: seat.id === to ? "primary.main" : "divider" }}
          >
            <Avatar pet={petOf(seat, index)} color={seatColor(index)} size={30} />
            <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{seat.name}</Box>
          </ErgButton>
        ))}
      </Box>
      <Box sx={{ display: "flex", gap: 2 }}>
        <Pick title="Bạn đưa" tiles={mine} chosen={giving} onToggle={(tile) => setGive(toggled(giving, tile))} />
        <Pick title={`${other?.name ?? "Bạn ấy"} đưa`} tiles={theirs} chosen={wanting} onToggle={(tile) => setWant(toggled(wanting, tile))} />
      </Box>
      <Box role="group" aria-label="Tiền bù" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <ErgIconButton label={`Bớt ${CASH_STEP} xu`} onClick={() => setCash(cash - CASH_STEP)}><RemoveIcon /></ErgIconButton>
        <Typography variant="body1" component="output" sx={{ flex: 1, textAlign: "center" }}>{cash === 0 ? "Không bù tiền" : cash > 0 ? `Bạn bù thêm ${money(cash)}` : `Bạn xin thêm ${money(-cash)}`}</Typography>
        <ErgIconButton label={`Thêm ${CASH_STEP} xu`} onClick={() => setCash(cash + CASH_STEP)}><AddIcon /></ErgIconButton>
      </Box>
      <Typography variant="body2" color="text.secondary">{won.length > 0 ? `Đổi xong bạn đủ nhóm ${won.join(", ")}: tiền thuê gấp đôi, xây được Toà nhà.` : "Mỗi vòng gửi được 1 đề nghị. Bạn kia có 10 giây để đồng ý."}</Typography>
      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
        <ErgButton variant="text" onClick={onClose}>Đóng</ErgButton>
        <ErgButton
          disabled={held || late || !fair || table.offered}
          onClick={() => {
            act({ type: "town.offer", data: { to, give: giving, want: wanting, cash } });
            onClose();
          }}
        >
          {late ? "Chờ hết câu hỏi" : "Gửi đề nghị"}
        </ErgButton>
      </Box>
    </Sheet>
  );
}

function Side({ title, tiles, cash }: { title: string; tiles: readonly number[]; cash: number }) {
  return (
    <Box sx={{ flex: 1, minWidth: 0, border: 1, borderColor: "divider", borderRadius: "14px", p: 1.25, display: "flex", flexDirection: "column", gap: 0.75 }}>
      <Typography variant="subtitle2" component="h3">{title}</Typography>
      {tiles.map((tile) => <SquareName key={tile} tile={tile} />)}
      {cash > 0 && <Typography variant="body2">{money(cash)}</Typography>}
      {tiles.length === 0 && cash <= 0 && <Typography variant="body2" color="text.secondary">Không gì cả</Typography>}
    </Box>
  );
}

export function OfferReply({ offer, table, meId, me, left, held, act, ...clock }: TradeProps & { offer: Offer }) {
  const name = nameIn(table, meId)(offer.from);
  const reply = (yes: boolean) => act({ type: "town.reply", data: { id: offer.id, yes } });
  const mine = groupsWon(table, meId, offer.give, offer.want);
  const theirs = groupsWon(table, offer.from, offer.want, offer.give);
  return (
    <Sheet label={`${name} muốn đổi đất`} width={600} left={left}>
      <Typography variant="body2" color="text.secondary">{name} gửi đề nghị · còn <Seconds table={table} {...clock} deadline={offer.until} /> giây</Typography>
      <Typography variant="h4" component="h2">Đổi đất</Typography>
      <Box sx={{ display: "flex", gap: 1.5 }}>
        <Side title={`${name} đưa`} tiles={offer.give} cash={offer.cash} />
        <Side title="Bạn đưa" tiles={offer.want} cash={-offer.cash} />
      </Box>
      {(mine.length > 0 || theirs.length > 0) && <Typography variant="body2">{mine.length > 0 ? `Bạn sẽ đủ nhóm ${mine.join(", ")}. ` : ""}{theirs.length > 0 ? `${name} sẽ đủ nhóm ${theirs.join(", ")}.` : ""}</Typography>}
      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
        <ErgButton variant="outlined" disabled={held} onClick={() => reply(false)}>Từ chối</ErgButton>
        <ErgButton disabled={held || -offer.cash > me.cash} onClick={() => reply(true)}>Đồng ý</ErgButton>
      </Box>
    </Sheet>
  );
}
