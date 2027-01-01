import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { useAccessConsole } from "@/features/iam/components/access-console-context";
import { GrantCard } from "@/features/iam/components/grants/grant-card";
import { AddGroupMembersDialog, GroupFormDialog } from "@/features/iam/components/groups/group-dialogs";
import { AccessAvatar, AccessChip, Meta, NoteBox, QueryState, SectionTitle } from "@/features/iam/components/shared/access-parts";
import { SidePanel } from "@/features/iam/components/shared/side-panel";
import { iamApi } from "@/features/iam/api/iam-api";
import { useIamCommand } from "@/features/iam/hooks/use-iam-command";
import { iamRootKey, useGroup } from "@/features/iam/hooks/use-iam-queries";
import { activeGrants } from "@/features/iam/lib/access-text";
import type { GrantPrincipal } from "@/features/iam/lib/grant-draft";
import { iamErrorText } from "@/features/iam/lib/iam-errors";
import type { GroupDetail, GroupMember } from "@/features/iam/types/iam-types";
import { formatDateVi } from "@/domain/formatters/format-date";

type PanelProps = { onClose: () => void; onGrant: (principal: GrantPrincipal) => void };

export function GroupPanel({ groupId, ...rest }: PanelProps & { groupId: string }) {
  const query = useGroup(groupId);
  return (
    <SidePanel onClose={rest.onClose} title={query.data?.name ?? "Chi tiết nhóm"}>
      {query.data ? <GroupBody group={query.data} key={groupId} {...rest} /> : <QueryState query={query} rows={6} title="Không tải được nhóm" />}
    </SidePanel>
  );
}

function GroupBody({ group, onClose, onGrant }: PanelProps & { group: GroupDetail }) {
  const { abilities } = useAccessConsole();
  const [dialog, setDialog] = useState<"add" | "delete" | "edit">();
  const [removing, setRemoving] = useState<GroupMember>();
  const close = () => setDialog(undefined);
  const grants = activeGrants(group.grants);
  const remove = useIamCommand((userId: string) => iamApi.removeGroupMember(group.id, userId), { showError: false, success: "Đã gỡ khỏi nhóm" });
  const destroy = useIamCommand(() => iamApi.deleteGroup(group.id), { forget: [...iamRootKey(), "group", group.id], showError: false, success: "Đã xoá nhóm" });

  return (
    <>
      <Box sx={{ alignItems: "center", display: "flex", gap: 1.25, pr: 4 }}>
        <AccessAvatar name={group.name} size={44} square />
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h2" variant="h4">{group.name}</Typography>
          <Meta>{group.members.length} thành viên{group.description ? ` · ${group.description}` : ""}</Meta>
        </Box>
      </Box>
      <SectionTitle>Vai trò của nhóm</SectionTitle>
      <Box sx={{ display: "grid", gap: 1 }}>
        {grants.map((grant) => <GrantCard grant={{ ...grant, source: "DIRECT" }} key={grant.id} origin={grant.expiresAt ? `Đến ${formatDateVi(grant.expiresAt)}` : "Không thời hạn"} owner={`Mọi người trong nhóm ${group.name}`} />)}
        {grants.length ? null : <Meta>Nhóm chưa có vai trò nào.</Meta>}
        {abilities.assign ? <Box><ErgButton onClick={() => onGrant({ external: false, id: group.id, name: group.name, type: "GROUP" })} size="small" variant="outlined">Cấp vai trò cho nhóm</ErgButton></Box> : null}
      </Box>
      <SectionTitle>Thành viên</SectionTitle>
      {group.members.map((member) => (
        <Box key={member.userId} sx={{ alignItems: "center", display: "flex", gap: 1.25, py: 0.75 }}>
          <AccessAvatar name={member.fullName} />
          <Box sx={{ flex: 1, minWidth: 0 }}><Typography variant="body2">{member.fullName}</Typography><Meta>{member.email}</Meta></Box>
          {member.external ? <AccessChip tone="warning">Ngoài tổ chức</AccessChip> : null}
          {abilities.manage ? <ErgButton aria-label={`Gỡ ${member.fullName}`} color="error" onClick={() => setRemoving(member)} size="small" variant="text">Gỡ</ErgButton> : null}
        </Box>
      ))}
      {group.members.length ? null : <Meta>Nhóm chưa có ai.</Meta>}
      {abilities.manage ? (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1.5 }}>
          <ErgButton onClick={() => setDialog("add")} size="small" variant="outlined">Thêm thành viên</ErgButton>
          <ErgButton onClick={() => setDialog("edit")} size="small" variant="text">Đổi tên</ErgButton>
          <ErgButton color="error" onClick={() => setDialog("delete")} size="small" variant="text">Xoá nhóm</ErgButton>
        </Box>
      ) : null}
      {dialog === "add" ? <AddGroupMembersDialog group={group} onClose={close} /> : null}
      {dialog === "edit" ? <GroupFormDialog group={group} onClose={close} onSaved={close} /> : null}
      <ErgConfirmDialog
        confirmLabel="Xoá nhóm"
        description="Mọi vai trò của nhóm bị thu hồi. Tài khoản và quyền cấp riêng cho từng người vẫn giữ."
        destructive
        impact={`Ảnh hưởng ${group.members.length} người.`}
        loading={destroy.isPending}
        onCancel={() => { close(); destroy.reset(); }}
        onConfirm={() => destroy.mutate(undefined, { onSuccess: onClose })}
        open={dialog === "delete"}
        title={`Xoá nhóm «${group.name}»?`}
      >
        {destroy.isError ? <NoteBox tone="error">{iamErrorText(destroy.error)}</NoteBox> : null}
      </ErgConfirmDialog>
      <ErgConfirmDialog
        confirmLabel="Gỡ khỏi nhóm"
        description={`${removing?.fullName ?? ""} mất ngay các vai trò đến từ nhóm này. Quyền cấp riêng vẫn giữ.`}
        destructive
        loading={remove.isPending}
        onCancel={() => { setRemoving(undefined); remove.reset(); }}
        onConfirm={() => { if (removing) remove.mutate(removing.userId, { onSuccess: () => setRemoving(undefined) }); }}
        open={Boolean(removing)}
        title="Gỡ khỏi nhóm?"
      >
        {remove.isError ? <NoteBox tone="error">{iamErrorText(remove.error)}</NoteBox> : null}
      </ErgConfirmDialog>
    </>
  );
}
