import KeyRound from "@mui/icons-material/KeyRounded";
import Lock from "@mui/icons-material/LockOutlined";
import Save from "@mui/icons-material/SaveRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import Typography from "@mui/material/Typography";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import {
  DescriptionList,
  Field,
  FieldGrid,
  Meter,
  NoticeBox,
  PasswordInput,
  ProfileCard,
  SectionHeader,
  StickyActionBar,
} from "@/features/profile/components/profile-primitives";
import type { PasswordFormState, ProfileFormState, ProfileNotice as Notice } from "@/features/profile/types/profile-types";
import { accountStatusLabel, passwordScoreLabel } from "@/features/profile/utils/profile-utils";
import { providerLabel } from "@/platform/auth/api/auth-storage";
import { PASSWORD_RULE_TEXT } from "@/platform/auth/password-policy";
import type { TeacherAccount } from "@/platform/auth/types/auth-types";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const bodySx = { display: "grid", gap: 2.5, px: { xs: 2.5, md: 3 }, py: 3 } as const;

export function ProfileFormPanel({
  account,
  form,
  isSaving,
  notice,
  showWorkRoleFields,
  onSave,
  onUpdate,
}: {
  account: TeacherAccount | null;
  form: ProfileFormState;
  isSaving: boolean;
  notice: Notice | null;
  showWorkRoleFields: boolean;
  onSave: () => Promise<void>;
  onUpdate: (field: keyof ProfileFormState, value: string) => void;
}) {
  const text = (id: string, field: keyof ProfileFormState, placeholder: string) => (
    <ErgTextField compact id={id} onChange={(event) => onUpdate(field, event.target.value)} placeholder={placeholder} value={form[field]} />
  );

  return (
    <ProfileCard aria-labelledby="profile-section-personal" component="section">
      <SectionHeader
        description="Tên và liên hệ hiển thị trong danh sách lớp, thông báo và các màn hình quản trị."
        id="profile-section-personal"
        title="Thông tin cá nhân"
      />
      <Box sx={bodySx}>
        <NoticeBox notice={notice} />
        <FieldGrid>
          <Field htmlFor="profile-full-name" label="Họ và tên">
            {text("profile-full-name", "fullName", "Nhập họ và tên")}
          </Field>
          <Field htmlFor="profile-phone" label="Số điện thoại">
            {text("profile-phone", "phone", "Nhập số điện thoại")}
          </Field>
          <Field fullWidth helper="Email dùng để đăng nhập, không đổi được tại đây." htmlFor="profile-email" label="Email đăng nhập">
            <ErgTextField
              compact
              id="profile-email"
              slotProps={{
                htmlInput: { readOnly: true },
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <Lock aria-hidden fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
              sx={{ "& .MuiOutlinedInput-root": { bgcolor: "action.hover" } }}
              value={account?.email ?? ""}
            />
          </Field>
        </FieldGrid>
      </Box>

      {showWorkRoleFields ? (
        <>
          <SectionHeader description="Giúp đồng nghiệp biết bạn thuộc bộ phận nào và phụ trách việc gì." title="Công việc" />
          <Box sx={bodySx}>
            <FieldGrid>
              <Field htmlFor="profile-department" label="Bộ phận">
                {text("profile-department", "department", "VD: Tổ Tin học")}
              </Field>
              <Field htmlFor="profile-title" label="Chức danh">
                {text("profile-title", "title", "VD: Giáo viên")}
              </Field>
            </FieldGrid>
          </Box>
        </>
      ) : null}

      <SectionHeader description="Vài dòng về chuyên môn hoặc vai trò của bạn." title="Giới thiệu" />
      <Box sx={bodySx}>
        <Field htmlFor="profile-bio" label="Giới thiệu ngắn">
          <ErgTextField
            id="profile-bio"
            minRows={3}
            multiline
            onChange={(event) => onUpdate("bio", event.target.value)}
            placeholder="Một vài dòng giới thiệu về bạn"
            value={form.bio}
          />
        </Field>
      </Box>

      <StickyActionBar hint="Thay đổi được áp dụng ngay sau khi lưu.">
        <ErgButton disabled={!account} loading={isSaving} onClick={() => void onSave()} startIcon={<Save />} variant="contained">
          Lưu hồ sơ
        </ErgButton>
      </StickyActionBar>
    </ProfileCard>
  );
}

const STRENGTH_TONE = ["error", "error", "warning", "success", "success"] as const;

export function SecurityPanel({
  account,
  canChangePassword,
  form,
  isSaving,
  notice,
  onChangePassword,
  onTogglePasswords,
  onUpdate,
  passwordScore,
  showPasswords,
}: {
  account: TeacherAccount | null;
  canChangePassword: boolean;
  form: PasswordFormState;
  isSaving: boolean;
  notice: Notice | null;
  onChangePassword: () => Promise<void>;
  onTogglePasswords: () => void;
  onUpdate: (field: keyof PasswordFormState, value: string) => void;
  passwordScore: number;
  showPasswords: boolean;
}) {
  const locked = !canChangePassword || isSaving;
  const password = (id: string, field: keyof PasswordFormState, placeholder: string) => (
    <PasswordInput
      autoComplete={field === "currentPassword" ? "current-password" : "new-password"}
      disabled={locked}
      id={id}
      onChange={(value) => onUpdate(field, value)}
      onToggle={onTogglePasswords}
      placeholder={placeholder}
      show={showPasswords}
      value={form[field]}
    />
  );
  const tone = STRENGTH_TONE[Math.min(passwordScore, 4)];

  return (
    <Box sx={{ display: "grid", gap: 2.5 }}>
      <ProfileCard aria-labelledby="profile-section-password" component="section">
        <SectionHeader description={`Mật khẩu mới cần ${PASSWORD_RULE_TEXT.toLowerCase()}`} id="profile-section-password" title="Đổi mật khẩu" />
        <Box sx={bodySx}>
          <NoticeBox notice={notice} />
          {!canChangePassword ? (
            <Alert severity="info" sx={{ borderRadius: `${ergEnterpriseTokens.radius.control}px` }}>
              Bạn đăng nhập bằng {account ? providerLabel(account.provider) : "tài khoản liên kết"}, nên mật khẩu được quản lý ở nơi đó.
            </Alert>
          ) : null}
          <FieldGrid>
            <Field fullWidth htmlFor="profile-current-password" label="Mật khẩu hiện tại">
              {password("profile-current-password", "currentPassword", "Nhập mật khẩu hiện tại")}
            </Field>
            <Field htmlFor="profile-next-password" label="Mật khẩu mới">
              {password("profile-next-password", "nextPassword", "Tối thiểu 8 ký tự")}
            </Field>
            <Field htmlFor="profile-confirm-password" label="Nhập lại mật khẩu mới">
              {password("profile-confirm-password", "confirmPassword", "Nhập lại mật khẩu mới")}
            </Field>
          </FieldGrid>
          <Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.75 }}>
              <Typography color="text.secondary" variant="caption">
                Độ mạnh mật khẩu mới
              </Typography>
              <Typography color={`${tone}.main`} variant="caption">
                {passwordScoreLabel(passwordScore)}
              </Typography>
            </Box>
            <Meter label="Độ mạnh mật khẩu mới" tone={tone} value={(passwordScore / 4) * 100} />
            <Typography color="text.secondary" sx={{ display: "block", mt: 0.75 }} variant="caption">
              Nên có chữ hoa, chữ thường, số và ký tự đặc biệt.
            </Typography>
          </Box>
        </Box>
        <StickyActionBar hint="Lần đăng nhập sau dùng mật khẩu mới.">
          <ErgButton disabled={!canChangePassword} loading={isSaving} onClick={() => void onChangePassword()} startIcon={<KeyRound />} variant="contained">
            Đổi mật khẩu
          </ErgButton>
        </StickyActionBar>
      </ProfileCard>

      <ProfileCard aria-labelledby="profile-section-session" component="section">
        <SectionHeader description="Cách bạn đang đăng nhập vào ERG." id="profile-section-session" title="Phiên đăng nhập" />
        <Box sx={{ px: { xs: 2.5, md: 3 }, py: 1.5 }}>
          <DescriptionList
            items={[
              { label: "Phương thức đăng nhập", value: account ? providerLabel(account.provider) : "Không rõ" },
              { label: "Trạng thái tài khoản", value: accountStatusLabel(account?.status) },
              { label: "Hồ sơ ban đầu", value: account?.isProfileCompleted ? "Đã hoàn tất" : "Cần bổ sung" },
              { label: "Đăng nhập gần nhất", value: formatDateTimeVi(account?.lastLoginAt) || "Chưa có" },
            ]}
          />
        </Box>
      </ProfileCard>
    </Box>
  );
}
