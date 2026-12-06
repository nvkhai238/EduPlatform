import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useLanguage } from "@/lib/i18n";

const NotFound = () => {
  const location = useLocation();
  const { t } = useLanguage();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] w-full max-w-3xl items-center justify-center py-12">
      <div className="w-full rounded-xl border border-stone-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">404 error</p>
        <h1 className="mt-3 text-4xl font-extrabold text-zinc-900 sm:text-5xl">{t("Không tìm thấy trang", "Page not found")}</h1>
        <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-600 sm:text-base">{t("Trang bạn đang tìm có thể đã được chuyển, đổi tên hoặc tạm thời không khả dụng.", "The page you are looking for may have been moved, renamed, or is temporarily unavailable.")}</p>
        <Link to="/" className="btn-primary mt-6">
          {t("Về trang chủ", "Return to Home")}
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
