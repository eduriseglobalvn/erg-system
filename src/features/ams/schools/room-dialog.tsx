import { useState } from "react";

import { ErgButton, ErgConfirmDialog, ErgTextField } from "@/components/erg-mui";
import { useAmsCreateRoomMutation, useAmsDeleteRoomMutation, useAmsUpdateRoomMutation } from "@/features/ams/api/ams-query";
import type { AmsRoom } from "@/features/ams/api/ams-types";
import { AmsFormDialog, parseCount } from "@/features/ams/components/ams-form";

interface Props {
  schoolId: string;
  /** The room to edit; null adds one. */
  room: AmsRoom | null;
  canDelete: boolean;
  onClose: () => void;
}

const numeric = { htmlInput: { inputMode: "numeric" as const } };

/** Add or edit a machine room: its name, how many seats, and the rows x columns of its map. */
export function RoomDialog({ schoolId, room, canDelete, onClose }: Props) {
  const create = useAmsCreateRoomMutation();
  const update = useAmsUpdateRoomMutation();
  const remove = useAmsDeleteRoomMutation();
  const [name, setName] = useState(room?.name ?? "");
  const [seats, setSeats] = useState(String(room?.seatCount ?? 40));
  const [rows, setRows] = useState(String(room?.rows ?? 5));
  const [cols, setCols] = useState(String(room?.cols ?? 8));
  const [confirming, setConfirming] = useState(false);

  const seatCount = parseCount(seats, 0, 500);
  const rowCount = parseCount(rows, 0, 50);
  const colCount = parseCount(cols, 0, 50);
  const numbers = [seatCount, rowCount, colCount];
  const tooSmall = numbers.every((n) => n != null && !Number.isNaN(n)) && rowCount! > 0 && colCount! > 0 && rowCount! * colCount! < seatCount!;
  const invalid = !name.trim() || numbers.some((n) => n == null || Number.isNaN(n)) || tooSmall;

  const submit = () => {
    const input = { name: name.trim(), seatCount: seatCount!, rows: rowCount!, cols: colCount! };
    if (room) update.mutate({ id: room.id, input }, { onSuccess: onClose });
    else create.mutate({ schoolId, input }, { onSuccess: onClose });
  };

  return (
    <AmsFormDialog
      extraAction={room && canDelete ? <ErgButton color="error" onClick={() => setConfirming(true)} variant="text">Xoá phòng</ErgButton> : undefined}
      loading={create.isPending || update.isPending}
      onClose={onClose}
      onSubmit={submit}
      open
      submitDisabled={invalid}
      submitLabel={room ? "Lưu" : "Thêm phòng"}
      title={room ? `Sửa ${room.name}` : "Thêm phòng máy"}
    >
      <ErgTextField error={!name.trim()} label="Tên phòng" onChange={(e) => setName(e.target.value)} placeholder="Phòng máy 1" value={name} />
      <ErgTextField error={seatCount == null || Number.isNaN(seatCount)} helperText="Từ 0 đến 500" label="Số chỗ ngồi" onChange={(e) => setSeats(e.target.value)} slotProps={numeric} value={seats} />
      <ErgTextField error={rowCount == null || Number.isNaN(rowCount)} label="Số hàng trên sơ đồ" onChange={(e) => setRows(e.target.value)} slotProps={numeric} value={rows} />
      <ErgTextField
        error={colCount == null || Number.isNaN(colCount) || tooSmall}
        helperText={tooSmall ? "Hàng x cột chưa đủ chỗ cho số chỗ ngồi" : undefined}
        label="Số cột trên sơ đồ"
        onChange={(e) => setCols(e.target.value)}
        slotProps={numeric}
        value={cols}
      />
      {room ? (
        <ErgConfirmDialog
          confirmLabel="Xoá phòng"
          description="Chỉ xoá được phòng không còn thiết bị."
          destructive
          loading={remove.isPending}
          onCancel={() => setConfirming(false)}
          onConfirm={() => remove.mutate(room.id, { onSuccess: onClose, onSettled: () => setConfirming(false) })}
          open={confirming}
          title={`Xoá ${room.name}?`}
        />
      ) : null}
    </AmsFormDialog>
  );
}
