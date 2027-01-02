import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";

import { ErgButton, ErgDialog } from "@/components/erg-mui";
import { formatDateVi } from "@/domain/formatters/format-date";
import type { StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { loadMyWalletHistory, studentWalletKeys, type StudentWallet, type WalletEvent } from "@/features/elearning/student-pet/api/student-wallet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { Row } from "@/features/elearning/student-pet/components/pet-growth";
import { HowItWorks, ShopArt } from "@/features/elearning/student-pet/components/pet-shop-kit";
import { FOOD, itemName, itemPrice, petName, SHOP_ITEMS, signed } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";
import { ergPetShopTokens } from "@/themes/erg-pet-shop-tokens";

const shop = ergPetShopTokens;
const priceOf = (key: string) => (key === FOOD.key ? FOOD : SHOP_ITEMS.find((i) => i.key === key) ?? { coins: 0, gems: 0 });

/** The things with a picture of their own. */
const ART: ReadonlySet<string> = new Set([FOOD.key, ...SHOP_ITEMS.map((i) => i.key)]);
const KIND_NOTE: Record<string, string> = { REDO: " · làm lại", PRACTICE: " · Tự ôn", RUSHFIX: " · bù xu nộp vội", PRACFIX: " · bù xu Tự ôn" };

/** Why a hand-in earned nothing (WalletEngine.zeroReason). */
const ZERO_NOTE: Record<string, string> = { NO_CORRECT: "chưa có câu đúng", NOT_BETTER: "chưa hơn lần tốt nhất", DAILY_CAP: "đã đủ xu hôm đó", RUSHED: "nộp vội" };

export function eventText(e: WalletEvent): [string, string] {
  const day = formatDateVi(e.at).slice(0, 5);
  const delta = [e.coinsDelta !== 0 ? signed(e.coinsDelta, " xu") : "", e.gemsDelta !== 0 ? signed(e.gemsDelta, " ngọc") : ""].filter(Boolean).join(" · ");
  if (e.kind === "BUY") return [`${day} · Mua ${itemName(e.item)}`, delta];
  if (e.kind === "STREAK") return [`${day} · Thưởng giữ chuỗi ngày`, delta];
  if (e.kind === "GAME") return [`${day} · Top 1 Phố Tri Thức`, delta];
  // The reason goes with the title, which wraps; on the right it squeezed the title on a phone.
  const why = delta ? undefined : ZERO_NOTE[e.zeroReason ?? ""];
  return [`${day} · ${e.assignmentTitle ?? "Bài tập"}${KIND_NOTE[e.kind] ?? ""}${why ? ` · ${why}` : ""}`, delta || "0 xu"];
}

export function ConfirmBuyDialog({ itemKey, pet, model, wallet, pending, onBuy, onClose }: { itemKey: string | null; pet: StudentPet; model: { species: string; stage: number }; wallet: StudentWallet; pending: boolean; onBuy: () => void; onClose: () => void }) {
  const key = itemKey ?? "";
  const price = priceOf(key);
  const food = key === FOOD.key;
  const after = price.gems > 0 ? `${wallet.gems - price.gems} ngọc` : `${wallet.coins - price.coins} xu`;
  return (
    <ErgDialog open={itemKey !== null} onClose={onClose} maxWidth="xs" fullWidth title={food ? "Mua thức ăn?" : `Mua ${itemName(key)}?`}
      description={food
        ? `${itemPrice(price)}: cộng ${FOOD.fullness}% no bụng cho ${petName(pet)} (đang ${pet.fullness}%). Không cộng EXP.`
        : `${itemPrice(price)}. Mua xong còn ${after}. Đồ đã mua giữ mãi, mặc hay cởi lúc nào cũng được.${pet.hatched ? "" : " Trứng nở xong PET của bạn mới mặc được."}`}
      actions={<>
        <Button variant="text" onClick={onClose}>Huỷ</Button>
        <ErgButton loading={pending} onClick={onBuy}>{food ? "Mua và cho ăn" : "Mua"}</ErgButton>
      </>}
    >
      <Stack sx={{ alignItems: "center" }}>
        {food
          ? <ShopArt name="food" size={132} />
          : <PetFigure hatched species={model.species} stage={model.stage} size={150} worn={[key]} />}
      </Stack>
    </ErgDialog>
  );
}

/** The burst after a purchase: rays behind the PET wearing the new item, a pop and falling confetti. */
export function RevealDialog({ itemKey, pet, model, onMore, onWear, onClose }: { itemKey: string | null; pet: StudentPet; model: { species: string; stage: number }; onMore: () => void; onWear: () => void; onClose: () => void }) {
  const food = itemKey === FOOD.key;
  return (
    <ErgDialog open={itemKey !== null} onClose={onClose} maxWidth="xs" fullWidth title={food ? `Đã cho ${petName(pet)} ăn` : `Bạn đã có ${itemName(itemKey)}!`}
      actions={<>
        <Button variant="text" onClick={onMore}>Mua tiếp</Button>
        {food ? null : <Button variant="outlined" onClick={onWear}>Mặc ngay</Button>}
      </>}
    >
      <Box sx={{
        position: "relative", height: 200, display: "grid", placeItems: "center", overflow: "hidden", borderRadius: `${tokens.radius.card}px`,
        "@keyframes shopSpin": { to: { transform: "rotate(360deg)" } },
        "@keyframes shopPop": { "0%": { transform: "scale(.4)", opacity: 0 }, "70%": { transform: "scale(1.08)", opacity: 1 }, "100%": { transform: "scale(1)" } },
        "@keyframes shopFall": { from: { transform: "translateY(-20px) rotate(0)" }, to: { transform: "translateY(220px) rotate(540deg)" } },
        "@media (prefers-reduced-motion: reduce)": { "& *": { animation: "none !important" } },
      }}>
        <Box sx={{ position: "absolute", inset: "-50%", background: shop.rays, animation: "shopSpin 9s linear infinite" }} />
        {shop.confetti.map((color, i) => (
          <Box key={color} sx={{ position: "absolute", top: 0, left: `${10 + i * 15}%`, width: 8, height: 12, bgcolor: color, borderRadius: "2px", animation: `shopFall ${1.4 + (i % 3) * 0.3}s ${i * 0.12}s ease-in forwards` }} />
        ))}
        <Box sx={{ position: "relative", animation: `shopPop ${tokens.motion.duration.slow}ms ${tokens.motion.easing.emphasized} both` }}>
          {food
            ? <PetFigure hatched={pet.hatched} species={pet.species} stage={pet.stage} size={150} motion="eat" />
            : <PetFigure hatched species={model.species} stage={model.stage} size={150} worn={itemKey ? [itemKey] : []} motion="happy" />}
        </Box>
      </Box>
    </ErgDialog>
  );
}

export function WalletHistoryDialog({ open, accountId, wallet, onClose }: { open: boolean; accountId: string; wallet: StudentWallet; onClose: () => void }) {
  const history = useQuery({ queryKey: studentWalletKeys.history(accountId), queryFn: ({ signal }) => loadMyWalletHistory(signal), enabled: open, refetchOnMount: "always", staleTime: 0 });
  const rows = history.data ?? wallet.recent;
  return (
    <ErgDialog open={open} onClose={onClose} maxWidth="sm" fullWidth title="Lịch sử ví" actions={<Button variant="text" onClick={onClose}>Đóng</Button>}>
      <Stack spacing={1.25}>
        {history.isError ? <Typography variant="body2" color="error">Chưa tải được toàn bộ lịch sử, đang hiện các dòng gần nhất.</Typography> : null}
        {rows.length === 0 ? <Typography variant="body2">Chưa có xu nào. Xu được tính từ bài nộp kể từ 01/09/2026.</Typography> : null}
        {rows.map((e) => {
          const [left, right] = eventText(e);
          return (
            <Stack key={e.id} direction="row" spacing={1.25} sx={{ alignItems: "center", typography: "body2" }}>
              <ShopArt name={e.kind === "BUY" && ART.has(e.item ?? "") ? e.item ?? "" : e.gemsDelta !== 0 && e.coinsDelta === 0 ? "gem" : "coin"} size={28} />
              <Box component="span" sx={{ flex: 1, minWidth: 0 }}>{left}</Box>
              <Box component="span" sx={{ ...tokens.type.smallStrong, flex: "none", color: right.startsWith("+") ? "success.main" : "text.secondary" }}>{right}</Box>
            </Stack>
          );
        })}
        <HowItWorks title="Xu và ngọc tính thế nào?">
          <Row left="Mỗi câu đúng" right="+2 xu" strong />
          <Row left="Bài đạt từ 80%" right="+5 xu" strong />
          <Row left="Đúng hết" right="+10 xu" strong />
          <Row left="Nộp trước hạn" right="+3 xu" strong />
          <Row left="Giữ chuỗi 2 ngày" right="+10 xu" strong />
          <Row left="Cứ mỗi 7 ngày chuỗi" right="+1 ngọc" strong />
          <Row left="Nhiều nhất mỗi ngày từ bài nộp" right={`${wallet.dailyCap} xu`} strong />
          <Typography variant="body2" color="text.secondary">Làm lại và Tự ôn chỉ có xu khi đúng nhiều hơn lần tốt nhất từ trước đến nay, và được 90% số xu của lần đầu. Nộp bừa không có xu.</Typography>
        </HowItWorks>
      </Stack>
    </ErgDialog>
  );
}
