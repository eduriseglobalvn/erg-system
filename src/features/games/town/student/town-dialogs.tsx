// The cards over the middle of the board: the result of a round and every choice a player makes there.
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { GROUPS, TILES, type HandCard } from "@/features/games/town/engine/town-board";
import { buildCost, DETENTION_ROUNDS, FREE_STREAK, leastBid, rentAt, roundEvents, saleOf, squaresOf, type Seat } from "@/features/games/town/engine/town-table";
import { Avatar, count, money, nameIn, petOf, pillSx, seatColor, Seconds, Sheet, SquareName, type TableProps } from "@/features/games/town/student/town-parts";
import { HAND, LEVELS, tellEvent } from "@/features/games/town/ui/town-copy";

type DialogProps = TableProps & { me: Seat; /** Where the board begins, right of the column. */ left: number };

const softButton = { justifyContent: "space-between", gap: 1, textAlign: "left" } as const;

function RoundResult({ table, meId, left }: DialogProps) {
  const nameOf = nameIn(table, meId);
  const told = roundEvents(table).map((event) => tellEvent(event, nameOf)).filter((line) => line !== null);
  const forAll = told.filter(({ by }) => by === null);
  return (
    <Sheet label={`Kết quả vòng ${table.round}`} width={680} left={left} sx={{ gap: 0 }}>
      <Typography variant="h4" component="h2" sx={{ mb: 0.5 }}>Kết quả vòng {table.round}</Typography>
      {table.seats.map((seat, index) => {
        const lines = told.filter(({ by }) => by === seat.id);
        return (
          <Box key={seat.id} sx={{ display: "flex", alignItems: "center", gap: 1.5, py: 1, borderTop: 1, borderColor: "divider" }}>
            <Avatar pet={petOf(seat, index)} color={seatColor(index)} size={38} />
            <Typography variant="subtitle2" component="span" noWrap sx={{ width: 84 }}>{nameOf(seat.id)}</Typography>
            <Typography variant="body2" component="span" sx={{ flex: 1, minWidth: 0 }}>{lines.length > 0 ? lines.map(({ text }) => text).join(" · ") : `đang ở ${TILES[seat.pos].name}`}</Typography>
            {seat.right !== null && <Box component="span" sx={{ ...pillSx, bgcolor: seat.right ? "success.main" : "error.main", color: "common.white" }}>{seat.right ? "Đúng" : "Sai"}</Box>}
          </Box>
        );
      })}
      {forAll.map(({ text }) => <Typography key={text} variant="body2" component="p" sx={{ pt: 1, borderTop: 1, borderColor: "divider" }}>{text}</Typography>)}
    </Sheet>
  );
}

function Build({ table, me, left, held, act, ...clock }: DialogProps) {
  const deal = table.deal!;
  const tile = TILES[deal.tile];
  const levels = Array.from({ length: Math.max(0, deal.most - deal.level) + 1 }, (_, index) => deal.level + index);
  const missingGroup = deal.most < LEVELS.length - 1 && tile.group;
  // The whole group and the last minutes each double the rent, as TownTable.rent on the server.
  const times = (deal.most === LEVELS.length - 1 ? 2 : 1) * (table.rush ? 2 : 1);
  const step = tile.kind === "bus" ? "Bến xe" : null;
  return (
    <Sheet label={`Chọn công trình cho ${tile.name}`} width={600} left={left} sx={{ textAlign: "center" }}>
      <Typography variant="h4" component="h2">{deal.level === 0 ? `Mua ${tile.name}? Xây gì ở đây?` : `${tile.name} của bạn: xây cao thêm?`}</Typography>
      <Box sx={{ display: "grid", gridAutoFlow: "column", gridAutoColumns: "1fr", gap: 1 }}>
        {levels.map((level) => {
          const keep = level === deal.level;
          const pay = buildCost(deal, level);
          return (
            <ErgButton key={level} variant={level === deal.level + 1 ? "contained" : "outlined"} disabled={held || (!keep && me.cash < pay)} onClick={() => act({ type: "town.deal", data: { level } })} sx={{ flexDirection: "column", py: 1.25, lineHeight: 1.3 }}>
              <Typography variant="subtitle1" component="span">{keep ? (level === 0 ? "Không mua" : "Giữ nguyên") : (step ?? LEVELS[level])}</Typography>
              {!keep && <Typography variant="body2" component="span">trả {money(pay)}</Typography>}
              {level > 0 && tile.kind === "plot" && <Typography variant="caption" component="span">thuê {money(rentAt(deal.tile, level) * times)}</Typography>}
            </ErgButton>
          );
        })}
      </Box>
      <Typography variant="caption" component="p" color="text.secondary">
        {missingGroup ? `Đủ cả nhóm ${GROUPS[missingGroup].name} mới xây được Toà nhà. ` : ""}Còn <Seconds table={table} {...clock} deadline={table.deadline} /> giây; hết giờ máy xây giúp 1 bậc.
      </Typography>
    </Sheet>
  );
}

function Takeover({ table, meId, me, left, held, act, ...clock }: DialogProps) {
  const deal = table.deal!;
  const name = TILES[deal.tile].name;
  return (
    <Sheet label={`Mua lại ${name}`} width={460} left={left} sx={{ textAlign: "center" }}>
      <Typography variant="h4" component="h2">Mua lại {name}?</Typography>
      <Typography variant="body2">Ô này của {nameIn(table, meId)(table.plots[deal.tile]?.owner ?? "")}, đang là {LEVELS[deal.level]}. Trả gấp đôi giá trị là {money(deal.cost)} thì ô thuộc về bạn. Còn <Seconds table={table} {...clock} deadline={table.deadline} /> giây.</Typography>
      <Box sx={{ display: "flex", gap: 1 }}>
        <ErgButton disabled={held || me.cash < deal.cost} onClick={() => act({ type: "town.deal", data: { level: 1 } })} sx={{ flex: 1.4 }}>Mua lại · {money(deal.cost)}</ErgButton>
        <ErgButton variant="outlined" disabled={held} onClick={() => act({ type: "town.deal", data: { level: 0 } })} sx={{ flex: 1 }}>Thôi</ErgButton>
      </Box>
    </Sheet>
  );
}

function Debt({ table, me, left, held, act, ...clock }: DialogProps) {
  return (
    <Sheet label="Bán bớt để trả nợ" width={480} left={left}>
      <Typography variant="h4" component="h2">Bạn còn thiếu {money(me.debt)}</Typography>
      <Typography variant="body2" color="text.secondary">Chọn tầng hoặc ô đất để bán lại nửa giá. Còn <Seconds table={table} {...clock} deadline={table.deadline} /> giây; hết giờ máy bán ô rẻ nhất trước.</Typography>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}>
        {squaresOf(table, me.id).map((tile) => (
          <ErgButton key={tile} variant="outlined" disabled={held} onClick={() => act({ type: "town.sell", data: { tile } })} sx={softButton}>
            <SquareName tile={tile}>{TILES[tile].kind === "plot" ? ` · ${LEVELS[table.plots[tile].level]}` : ""}</SquareName>
            <span>+{count(saleOf(tile, table.plots[tile].level))}</span>
          </ErgButton>
        ))}
      </Box>
    </Sheet>
  );
}

function Auction({ table, meId, me, left, held, act, ...clock }: DialogProps) {
  const auction = table.auction!;
  const least = leastBid(auction);
  const tile = TILES[auction.tile];
  const mine = auction.bidder === meId;
  return (
    <Sheet label={`Đấu giá ${tile.name}`} width={420} left={left} sx={{ textAlign: "center", borderTop: "10px solid", borderTopColor: tile.group ? GROUPS[tile.group].color : "primary.main" }}>
      <Typography variant="body2" color="text.secondary">Đấu giá · còn <Seconds table={table} {...clock} deadline={auction.deadline} /> giây</Typography>
      <Typography variant="h3" component="h2">{tile.name}</Typography>
      <Typography variant="body1" role="status">{auction.bidder ? `${nameIn(table, meId)(auction.bidder)} đang trả ${money(auction.bid)}` : `Giá khởi điểm ${money(auction.bid)} (giá gốc ${money(tile.price ?? 0)})`}</Typography>
      <Box sx={{ display: "flex", gap: 1 }}>
        {[0, 20, 50].map((more) => <ErgButton key={more} variant={more === 0 ? "contained" : "outlined"} disabled={held || mine || me.cash < least + more} onClick={() => act({ type: "town.bid", data: { amount: least + more } })} sx={{ flex: more === 0 ? 1.4 : 1 }}>Trả {least + more}</ErgButton>)}
      </Box>
      <Typography variant="caption" color="text.secondary">Bạn đang có {money(me.cash)}. Hết giờ, ai trả cao nhất được ô này.</Typography>
    </Sheet>
  );
}

function Fly({ table, meId, left, held, act, ...clock }: DialogProps) {
  const nameOf = nameIn(table, meId);
  return (
    <Sheet label="Chọn ô để bay tới" width={820} left={left}>
      <Typography variant="h4" component="h2">Xe buýt nhanh: bạn muốn tới ô nào? · <Seconds table={table} {...clock} deadline={table.deadline} />s</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 0.5 }}>
        {TILES.map((tile, index) => tile.kind !== "express" && (
          <ErgButton key={index} size="small" variant="outlined" disabled={held} onClick={() => act({ type: "town.fly", data: { tile: index } })} sx={softButton}>
            <SquareName tile={index}>{table.plots[index] ? ` · ${nameOf(table.plots[index].owner)}` : ""}</SquareName>
          </ErgButton>
        ))}
      </Box>
    </Sheet>
  );
}

/** Shown before the throw: a detained player does not throw, they pay or answer. */
function Detention({ table, me, left, held, act }: DialogProps) {
  const poor = me.cash < table.bail;
  return (
    <Sheet label="Phòng giám thị" width={520} left={left}>
      <Typography variant="h4" component="h2">Bạn đang ở phòng giám thị</Typography>
      <Typography variant="body2" color="text.secondary">Ở trong này bạn không đi và không thu được tiền thuê. Sau {DETENTION_ROUNDS} vòng thì tự được ra (đang là vòng {Math.min(DETENTION_ROUNDS, me.detainedRounds + 1)}).</Typography>
      <Divider />
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <Box><Typography variant="subtitle1" component="h3">Trả lời đúng {FREE_STREAK} câu liền</Typography><Typography variant="body2" color="text.secondary">Câu hỏi tới lúc cả bàn đang đi. Sai một câu là đếm lại.</Typography></Box>
        <Typography variant="h3" component="span" sx={{ whiteSpace: "nowrap" }}>{me.freeStreak}/{FREE_STREAK}</Typography>
      </Box>
      <Divider />
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <Box><Typography variant="subtitle1" component="h3">Nộp 20% tài sản</Typography><Typography variant="body2" color="text.secondary">{poor ? `Cần ${money(table.bail)}, bạn chưa đủ tiền mặt.` : "Ra ngay và được đổ trong vòng này."}</Typography></Box>
        <ErgButton disabled={held || poor} onClick={() => act({ type: "town.bail", data: {} })} sx={{ whiteSpace: "nowrap" }}>Nộp {money(table.bail)}</ErgButton>
      </Box>
    </Sheet>
  );
}

/** Against whom a card of the hand is played. */
export function CardTarget({ card, table, meId, left, held, act, onClose }: DialogProps & { card: HandCard; onClose: () => void }) {
  const { name, text } = HAND[card];
  return (
    <Sheet label={`Dùng thẻ ${name}`} width={440} left={left}>
      <Typography variant="h4" component="h2">{name}: chọn một bạn</Typography>
      <Typography variant="body2" color="text.secondary">{text}</Typography>
      <Box sx={{ display: "flex", gap: 1 }}>
        {table.seats.map((seat, index) => seat.id !== meId && (
          <ButtonBase
            key={seat.id} disabled={held || seat.detained}
            onClick={() => {
              act({ type: "town.card", data: { card, to: seat.id } });
              onClose();
            }}
            sx={{ flex: 1, minWidth: 0, flexDirection: "column", gap: 0.5, p: 1, borderRadius: "14px", border: 1, borderColor: "divider", opacity: seat.detained ? 0.5 : 1, "&:hover, &.Mui-focusVisible": { borderColor: "primary.main", bgcolor: "action.hover" } }}
          >
            <Avatar pet={petOf(seat, index)} color={seatColor(index)} size={56} />
            <Typography variant="subtitle2" component="span" noWrap sx={{ maxWidth: "100%" }}>{seat.name}</Typography>
            <Typography variant="caption" component="span" color="text.secondary">{seat.detained ? "đang ở trong" : money(seat.cash)}</Typography>
          </ButtonBase>
        ))}
      </Box>
      <ErgButton variant="text" onClick={onClose} sx={{ alignSelf: "flex-end" }}>Để sau</ErgButton>
    </Sheet>
  );
}

/** The card of this moment, or none. */
export function TownDialog(props: DialogProps) {
  const { table, me } = props;
  if (me.debt > 0 && (table.phase === "RESULT" || table.phase === "DEAL")) return <Debt {...props} />;
  if (table.phase === "ROLL" && me.detained) return <Detention {...props} />;
  if (table.phase === "WALK" && me.flying) return <Fly {...props} />;
  if (table.phase === "RESULT") return <RoundResult {...props} />;
  if (table.phase === "DEAL" && table.deal) return table.deal.kind === "BUILD" ? <Build {...props} /> : <Takeover {...props} />;
  if (table.phase === "AUCTION" && table.auction) return <Auction {...props} />;
  return null;
}
