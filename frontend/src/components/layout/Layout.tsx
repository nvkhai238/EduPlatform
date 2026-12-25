import { Outlet, useLocation } from "react-router-dom";
import { useLanguage } from "@/lib/i18n";
import Navbar from "./Navbar";
import Footer from "./Footer";
import VerifyEmailBanner from "./VerifyEmailBanner";

export default function Layout() {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const workspace = pathname.startsWith("/learn/") || pathname === "/ai-assistant" || pathname.startsWith("/studio");

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-[60] focus:bg-card focus:p-2">
        {t("Đến nội dung chính", "Skip to content")}
      </a>
      <Navbar />
      <VerifyEmailBanner />
      <main id="main-content" tabIndex={-1} className={`min-w-0 flex-1 ${pathname.startsWith("/studio") ? "" : "page-width pb-14 pt-7 md:pt-10"}`}><Outlet /></main>
      {!workspace && <div className="print:hidden"><Footer /></div>}
    </div>
  );
}
