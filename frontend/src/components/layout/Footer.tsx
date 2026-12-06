import { Link } from "react-router-dom";
import BrandLogo from "@/components/BrandLogo";
import { useLanguage } from "@/lib/i18n";

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="border-t border-stone-200 bg-white">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-9 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="space-y-3"><div className="inline-flex items-center gap-2.5"><BrandLogo size="sm" /><h2 className="text-base font-bold text-zinc-900">EduPlatform</h2></div><p className="max-w-xs text-sm leading-6 text-zinc-600">{t("Học kỹ năng thực tiễn qua bài giảng có cấu trúc và sự đồng hành của Gia sư AI.", "Learn practical skills through structured lessons and support from an AI Tutor.")}</p></div>
        <div><h2 className="mb-3 text-sm font-semibold text-zinc-900">{t("Khám phá", "Explore")}</h2><ul className="space-y-2 text-sm text-zinc-600"><li><Link to="/">{t("Trang chủ", "Home")}</Link></li><li><Link to="/courses">{t("Khóa học", "Courses")}</Link></li><li><Link to="/articles">{t("Bài viết", "Articles")}</Link></li></ul></div>
        <div><h2 className="mb-3 text-sm font-semibold text-zinc-900">{t("Tài khoản", "Account")}</h2><ul className="space-y-2 text-sm text-zinc-600"><li><Link to="/login">{t("Đăng nhập", "Sign in")}</Link></li><li><Link to="/register">{t("Tạo tài khoản", "Create account")}</Link></li><li><Link to="/dashboard">{t("Bảng điều khiển", "Dashboard")}</Link></li></ul></div>
        <div className="space-y-2"><h2 className="text-sm font-semibold text-zinc-900">{t("Liên hệ", "Contact")}</h2><p className="text-sm text-zinc-600">hello@eduplatform.dev</p><p className="text-sm text-zinc-600">{t("Thứ Hai – Thứ Sáu, 09:00 – 18:00", "Monday – Friday, 09:00 – 18:00")}</p></div>
      </div>
      <div className="border-t border-stone-200 py-4"><div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-zinc-500 sm:flex-row sm:px-6 lg:px-8"><p>© 2026 EduPlatform</p><p>{t("Tối ưu cho mọi thiết bị", "Optimized for every device")}</p></div></div>
    </footer>
  );
}
