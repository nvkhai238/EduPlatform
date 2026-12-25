import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api, { apiError } from "@/lib/api";
import { getToken, setAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import type { User } from "@/lib/types";
import { inputClass, labelClass } from "@/components/common";

function ProfileForm({ user }: { user: User }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio || "");
  const save = useMutation({
    mutationFn: async () => (await api.patch<User>("/users/me", { name, bio })).data,
    onSuccess: (updated) => {
      queryClient.setQueryData(["me"], updated);
      // The navbar reads the name from the stored session.
      setAuth(getToken()!, { id: updated.id, email: updated.email, name: updated.name, role: updated.role });
      toast.success(t("Đã lưu hồ sơ", "Profile saved"));
    },
    onError: (err) => toast.error(apiError(err, t("Chưa lưu được hồ sơ.", "Could not save your profile."))),
  });
  return (
    <form
      className="card space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <h2 className="font-display text-2xl">{t("Thông tin cá nhân", "Personal details")}</h2>
      <div>
        <label htmlFor="profile-name" className={labelClass}>{t("Tên hiển thị (in trên chứng chỉ)", "Display name (printed on certificates)")}</label>
        <input id="profile-name" required maxLength={100} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor="profile-bio" className={labelClass}>{t("Giới thiệu", "About you")}</label>
        <textarea id="profile-bio" rows={3} maxLength={500} value={bio} onChange={(e) => setBio(e.target.value)} className={inputClass} />
      </div>
      <button type="submit" className="btn-primary" disabled={!name.trim() || save.isPending}>{t("Lưu thay đổi", "Save changes")}</button>
    </form>
  );
}

function PasswordForm() {
  const { t } = useLanguage();
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const change = useMutation({
    mutationFn: () => api.post("/users/me/password", { currentPassword, password }),
    onSuccess: () => {
      setCurrentPassword("");
      setPassword("");
      toast.success(t("Đã đổi mật khẩu", "Password changed"));
    },
    onError: (err) => {
      const status = (err as { response?: { status?: number } }).response?.status;
      toast.error(
        status === 400
          ? t("Mật khẩu hiện tại không đúng.", "Current password is incorrect.")
          : status === 429
            ? t("Bạn đã thử quá nhiều lần. Vui lòng thử lại sau 15 phút.", "Too many attempts. Please try again in 15 minutes.")
            : t("Chưa đổi được mật khẩu. Vui lòng thử lại.", "Could not change your password. Please try again."),
      );
    },
  });
  return (
    <form
      className="card space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        change.mutate();
      }}
    >
      <h2 className="font-display text-2xl">{t("Đổi mật khẩu", "Change password")}</h2>
      <div>
        <label htmlFor="current-password" className={labelClass}>{t("Mật khẩu hiện tại", "Current password")}</label>
        <input id="current-password" type="password" required autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor="new-password" className={labelClass}>{t("Mật khẩu mới (từ 6 ký tự)", "New password (at least 6 characters)")}</label>
        <input id="new-password" type="password" required minLength={6} maxLength={128} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
      </div>
      <button type="submit" className="btn-primary" disabled={change.isPending}>{t("Đổi mật khẩu", "Change password")}</button>
      <p className="text-sm text-ink-600">
        {t("Đăng nhập bằng Google hoặc không nhớ mật khẩu?", "Signed up with Google, or forgot it?")} <Link to="/forgot-password" className="text-primary-700 underline">{t("Đặt lại qua email", "Reset it by email")}</Link>
      </p>
    </form>
  );
}

export default function AccountForms() {
  const me = useQuery({ queryKey: ["me"], queryFn: async () => (await api.get<User>("/auth/me")).data });
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-6">
      {me.data && <ProfileForm user={me.data} />}
      <PasswordForm />
    </div>
  );
}
