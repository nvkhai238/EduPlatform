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
    <main className="page-width grid min-h-screen place-items-center">
      <section className="result-card">
        <div className="ornament" aria-hidden="true" />
        <p className="eyebrow">{t("Lỗi 404", "404 error")}</p>
        <h1 className="mt-3">{t("Không tìm thấy trang", "Page not found")}</h1>
        <p className="mx-auto mt-3 max-w-lg text-sm text-ink-600 sm:text-base">{t("Trang bạn đang tìm có thể đã được chuyển, đổi tên hoặc tạm thời không khả dụng.", "The page you are looking for may have been moved, renamed, or is temporarily unavailable.")}</p>
        <Link to="/" className="btn-primary mt-6">
          {t("Về trang chủ", "Return to Home")}
        </Link>
      </section>
    </main>
  );
};

export default NotFound;
