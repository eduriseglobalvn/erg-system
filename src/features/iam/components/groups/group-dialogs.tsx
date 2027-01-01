import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import { useForm, useStore } from "@tanstack/react-form";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { ErgDialog } from "@/components/erg-mui/erg-overlays";
import { NoteBox } from "@/features/iam/components/shared/access-parts";
import { iamApi } from "@/features/iam/api/iam-api";
import { useIamCommand } from "@/features/iam/hooks/use-iam-command";
import { useMembers } from "@/features/iam/hooks/use-iam-queries";
import { iamErrorText } from "@/features/iam/lib/iam-errors";
import type { GroupDetail, GroupInput, GroupMember } from "@/features/iam/types/iam-types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

/** Create a group, or rename one. */
export function GroupFormDialog({ group, onClose, onSaved }: { group?: GroupDetail; onClose: () => void; onSaved: (groupId: string) => void }) {
  const form = useForm({ defaultValues: { description: group?.description ?? "", name: group?.name ?? "" } });
  const values = useStore(form.store, (state) => state.values);
  const [attempted, setAttempted] = useState(false);
  const save = useIamCommand(async (input: GroupInput) => {
    if (!group) return (await iamApi.createGroup(input)).id;
    await iamApi.updateGroup(group.id, input);
    return group.id;
  }, { showError: false, success: group ? "Đã lưu nhóm" : "Đã tạo nhóm" });
  const nameError = attempted && !values.name.trim() ? "Nhập tên nhóm" : "";
  const submit = () => {
    setAttempted(true);
    if (values.name.trim()) save.mutate({ description: values.description.trim(), name: values.name.trim() }, { onSuccess: onSaved });
  };
  return (
    <ErgDialog
      actions={<><ErgButton onClick={onClose} variant="text">Huỷ</ErgButton><ErgButton loading={save.isPending} onClick={submit}>{group ? "Lưu nhóm" : "Tạo nhóm"}</ErgButton></>}
      onClose={onClose}
      open
      title={group ? "Sửa nhóm" : "Tạo nhóm"}
    >
      <Box sx={{ display: "grid", gap: 2, pt: 1 }}>
        <ErgTextField autoFocus compact error={Boolean(nameError)} helperText={nameError} label="Tên nhóm" onChange={(event) => form.setFieldValue("name", event.target.value)} required slotProps={{ htmlInput: { maxLength: 120 } }} value={values.name} />
        <ErgTextField compact label="Mô tả" multiline onChange={(event) => form.setFieldValue("description", event.target.value)} slotProps={{ htmlInput: { maxLength: 500 } }} value={values.description} />
        {save.isError ? <NoteBox tone="error">{iamErrorText(save.error)}</NoteBox> : null}
      </Box>
    </ErgDialog>
  );
}

export function AddGroupMembersDialog({ group, onClose }: { group: GroupDetail; onClose: () => void }) {
  const [picked, setPicked] = useState<GroupMember[]>([]);
  const [text, setText] = useState("");
  const members = useMembers({ page: 0, query: useDebouncedValue(text.trim()), size: 20 });
  const add = useIamCommand((userIds: string[]) => iamApi.addGroupMembers(group.id, userIds), { showError: false, success: "Đã thêm thành viên" });
  const inside = new Set(group.members.map((member) => member.userId));
  const options: GroupMember[] = (members.data?.items ?? []).filter((member) => !inside.has(member.userId));
  return (
    <ErgDialog
      actions={
        <>
          <ErgButton onClick={onClose} variant="text">Huỷ</ErgButton>
          <ErgButton disabled={!picked.length} loading={add.isPending} onClick={() => add.mutate(picked.map((member) => member.userId), { onSuccess: onClose })}>Thêm {picked.length || ""} người</ErgButton>
        </>
      }
      description="Người vào nhóm nhận ngay mọi vai trò của nhóm."
      onClose={onClose}
      open
      title={`Thêm người vào «${group.name}»`}
    >
      <Box sx={{ display: "grid", gap: 2, pt: 1 }}>
        <Autocomplete
          filterOptions={(items) => items}
          filterSelectedOptions
          getOptionKey={(option) => option.userId}
          getOptionLabel={(option) => `${option.fullName} (${option.email})`}
          isOptionEqualToValue={(option, value) => option.userId === value.userId}
          loading={members.isFetching}
          loadingText="Đang tìm..."
          multiple
          noOptionsText={members.isError ? "Không tải được danh sách" : "Không tìm thấy"}
          onChange={(_, next) => setPicked(next)}
          onInputChange={(_, next) => setText(next)}
          options={options}
          renderInput={(params) => <ErgTextField {...params} compact label="Tìm theo tên hoặc email" />}
          value={picked}
        />
        {add.isError ? <NoteBox tone="error">{iamErrorText(add.error)}</NoteBox> : null}
      </Box>
    </ErgDialog>
  );
}
