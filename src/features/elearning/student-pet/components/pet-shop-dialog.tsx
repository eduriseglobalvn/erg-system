import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgDialog, ergChipTabsSx } from "@/components/erg-mui";
import { formatDateVi } from "@/domain/formatters/format-date";
import { studentPetKeys, type StudentPet } from "@/features/elearning/student-pet/api/student-pet-api";
import { buyPetItem, loadMyWallet, studentWalletKeys, wearPetItems, type StudentWallet, type WalletEvent } from "@/features/elearning/student-pet/api/student-wallet-api";
import { PetFigure } from "@/features/elearning/student-pet/components/pet-art";
import { FOOD, itemName, itemPrice, petName, SHOP_ITEMS, signed, SLOT_LABELS, toggleWorn, viNumber } from "@/features/elearning/student-pet/pet-model";
import { ergEnterpriseTokens as tokens } from "@/themes/erg-enterprise-tokens";

type Props = { open: boolean; accountId: string; pet: StudentPet; onClose: () => void };
type TabKey = "wear" | "food" | "wallet";

const card = { alignItems: "center", textAlign: "center", p: 1.25, bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: `${tokens.radius.card}px` } as const;

function eventText(e: WalletEvent): [string, string] {
  const day = formatDateVi(e.at).slice(0, 5);
  const delta = [e.coinsDelta !== 0 ? signed(e.coinsDelta, " xu") : "", e.gemsDelta !== 0 ? signed(e.gemsDelta, " ngọc") : ""].filter(Boolean).join(" · ");
  if (e.kind === "BUY") return [`${day} · Mua ${itemName(e.item)}`, delta];
  if (e.kind === "STREAK") return [`${day} · Thưởng giữ chuỗi ngày`, delta];
  return [`${day} · ${e.assignmentTitle ?? "Bài tập"}${e.kind === "REDO" ? " · làm lại" : ""}`, delta || "0 xu"];
}

/** The shop, opened from the PET panel: wearables (buy once, then put on or take off), food for coins, and the coin ledger. */
export function PetShopDialog({ open, accountId, pet, onClose }: Props) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabKey>("wear");
  const key = studentWalletKeys.mine(accountId);
  const wallet = useQuery({ queryKey: key, queryFn: ({ signal }) => loadMyWallet(signal), enabled: open, refetchOnMount: "always" });
  const store = (next: StudentWallet) => queryClient.setQueryData(key, next);
  const buy = useMutation({
    mutationFn: buyPetItem,
    onSuccess: (next, item) => {
      store(next);
      if (item === FOOD.key) void queryClient.invalidateQueries({ queryKey: studentPetKeys.mine(accountId) });
    },
  });
  const wear = useMutation({ mutationFn: wearPetItems, onSuccess: store });
  const data = wallet.data;
  const busy = buy.isPending || wear.isPending;
  // Before the hatch the items show on the common owl.
  const model = pet.hatched && pet.species ? { species: pet.species, stage: pet.stage } : { species: "cu", stage: 1 };

  return (
    <ErgDialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      title="Cửa hàng PET"
      description={data ? `Bạn có ${viNumber(data.coins)} xu và ${viNumber(data.gems)} ngọc. Hôm nay đã nhận ${data.earnedToday} / ${data.dailyCap} xu từ bài nộp.` : "Đang tải ví xu"}
      actions={<Button variant="text" onClick={onClose}>Đóng</Button>}
    >
      <Stack spacing={2}>
        <Tabs aria-label="Cửa hàng PET" value={tab} onChange={(_, v: TabKey) => setTab(v)} variant="scrollable" scrollButtons={false} sx={ergChipTabsSx}>
          <Tab value="wear" label="Đồ mặc" />
          <Tab value="food" label="Thức ăn" />
          <Tab value="wallet" label="Ví xu" />
        </Tabs>

        {data && tab === "wear" ? (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" }, gap: 1 }}>
            {SHOP_ITEMS.map((item) => {
              const owned = data.owned.includes(item.key);
              const worn = data.worn.includes(item.key);
              const afford = data.coins >= item.coins && data.gems >= item.gems;
              return (
                <Stack key={item.key} spacing={0.5} sx={{ ...card, borderColor: worn ? "primary.main" : "divider" }}>
                  <PetFigure hatched species={model.species} stage={model.stage} size={88} worn={[item.key]} />
                  <Typography sx={tokens.type.label}>{item.name}</Typography>
                  <Typography sx={{ ...tokens.type.small, color: "text.secondary" }}>{SLOT_LABELS[item.slot]} · {owned ? "Đã có" : itemPrice(item)}</Typography>
                  {owned ? (
                    <Button variant={worn ? "text" : "outlined"} size="small" disabled={busy} onClick={() => wear.mutate(toggleWorn(data.worn, item.key))}>
                      {worn ? "Cởi ra" : "Mặc"}
                    </Button>
                  ) : (
                    <Button variant="outlined" size="small" disabled={busy || !afford} onClick={() => buy.mutate(item.key)}>
                      {afford ? `Mua ${itemPrice(item)}` : `Thiếu ${item.gems > 0 ? `${item.gems - data.gems} ngọc` : `${item.coins - data.coins} xu`}`}
                    </Button>
                  )}
                </Stack>
              );
            })}
          </Box>
        ) : null}

        {data && tab === "food" ? (
          <Stack direction="row" spacing={2} sx={{ ...card, textAlign: "left" }}>
            <PetFigure hatched={pet.hatched} species={pet.species} stage={pet.stage} size={88} worn={data.worn} motion={buy.isPending ? "eat" : undefined} />
            <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={tokens.type.label}>Thức ăn · {FOOD.coins} xu</Typography>
              <Typography variant="body2" color="text.secondary">
                {pet.hatched
                  ? `Cộng ${FOOD.fullness}% no bụng cho ${petName(pet)} (đang ${pet.fullness}%), dùng khi hết hạt. Không cộng EXP.`
                  : "Trứng chưa nở nên chưa cần thức ăn."}
              </Typography>
            </Stack>
            <ErgButton loading={buy.isPending} disabled={!pet.hatched || pet.fullness >= 100 || data.coins < FOOD.coins} onClick={() => buy.mutate(FOOD.key)}>
              Mua và cho ăn
            </ErgButton>
          </Stack>
        ) : null}

        {data && tab === "wallet" ? (
          <Stack spacing={0.75}>
            <Typography variant="body2" color="text.secondary">
              Mỗi câu đúng +2 xu. Bài đạt từ 80% +5 xu, đúng hết +10 xu. Nộp trước hạn +3 xu. Làm lại bài Luyện tập chỉ tính số câu đúng tăng thêm.
              Nộp bừa không có xu. Tối đa {data.dailyCap} xu mỗi ngày từ bài nộp. Giữ chuỗi 3 ngày +10 xu, 7 ngày +1 ngọc.
            </Typography>
            {data.recent.length === 0 ? <Typography variant="body2">Chưa có xu nào. Xu được tính từ bài nộp kể từ 12/12/2026.</Typography> : null}
            {data.recent.map((e) => {
              const [left, right] = eventText(e);
              return (
                <Stack key={e.id} direction="row" spacing={1} sx={{ justifyContent: "space-between", typography: "body2" }}>
                  <Box component="span" sx={{ color: "text.secondary", minWidth: 0 }}>{left}</Box>
                  <Box component="span" sx={{ flex: "none", fontWeight: tokens.type.label.fontWeight }}>{right}</Box>
                </Stack>
              );
            })}
          </Stack>
        ) : null}
      </Stack>
    </ErgDialog>
  );
}
