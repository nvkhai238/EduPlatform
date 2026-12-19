import { useGoogleLogin } from "@react-oauth/google";
import api, { apiError } from "@/lib/api";
import type { User } from "@/lib/types";
import { useLanguage } from "@/lib/i18n";

export const GOOGLE_ENABLED = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
export const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

/** Rendered only when VITE_GOOGLE_CLIENT_ID is set, because the hook needs GoogleOAuthProvider. */
export default function GoogleButton({ label, onSuccess, onError }: { label: string; onSuccess: (token: string, user: User) => void; onError: (message: string) => void }) {
  const { t } = useLanguage();
  const login = useGoogleLogin({
    flow: "implicit",
    onSuccess: async (response) => {
      try {
        const { data } = await api.post("/auth/google", { token: response.access_token });
        onSuccess(data.access_token, data.user);
      } catch (err) {
        onError(apiError(err, t("Đăng nhập Google không thành công", "Google sign-in failed")));
      }
    },
    onError: () => onError(t("Đăng nhập Google không thành công", "Google sign-in failed")),
  });

  return (
    <button type="button" className="btn-secondary w-full" onClick={() => login()}>
      {label}
    </button>
  );
}
