import { Link } from "react-router-dom";
import BrandLogo from "@/components/BrandLogo";
import { useLanguage } from "@/lib/i18n";

export default function Footer() {
  const { t } = useLanguage();
  const groups = [
    { title: t("Khám phá", "Explore"), links: [["/", t("Trang chủ", "Home")], ["/courses", t("Khóa học", "Courses")], ["/articles", t("Bài viết", "Articles")]] },
    { title: t("Tài khoản", "Account"), links: [["/login", t("Đăng nhập", "Sign in")], ["/register", t("Tạo tài khoản", "Create account")], ["/dashboard", t("Bảng điều khiển", "Dashboard")]] },
  ];
  return (
    <>
      <div className="ornament mb-8" aria-hidden="true" />
      <footer className="border-t-[5px] border-double border-accent-500 bg-ink-950 text-paper-100">
        <div className="page-width grid grid-cols-2 gap-x-6 gap-y-8 py-10 lg:grid-cols-[2fr_1fr_1fr_1.4fr]">
          <div className="col-span-2 lg:col-span-1">
            <Link to="/" className="inline-flex items-center gap-3 font-display text-2xl"><BrandLogo variant="inverse" />EduPlatform</Link>
            <p className="mt-3 max-w-sm text-sm">{t("Học kỹ năng thực tiễn qua bài giảng có cấu trúc và sự đồng hành của Gia sư AI.", "Learn practical skills through structured lessons and support from an AI Tutor.")}</p>
          </div>
          {groups.map(({ title, links }) => <section key={title}>
            <h2 className="small-caps mb-2 font-serif text-base text-accent-200">{title}</h2>
            <ul className="space-y-1 text-sm">{links.map(([to, label]) => <li key={to}><Link className="hover:underline" to={to}>{label}</Link></li>)}</ul>
          </section>)}
          <section className="col-span-2 lg:col-span-1">
            <h2 className="small-caps mb-2 font-serif text-base text-accent-200">{t("Liên hệ", "Contact")}</h2>
            <Link className="text-sm hover:underline" to="/contact">{t("Gửi câu hỏi hỗ trợ", "Send us a question")}</Link>
            <address className="text-sm not-italic"><a href="mailto:support@eduplatform.io.vn">support@eduplatform.io.vn</a><p>{t("Thứ Hai – Thứ Sáu, 09:00 – 18:00", "Monday – Friday, 09:00 – 18:00")}</p></address>
          </section>
        </div>
        <div className="border-t border-ink-600"><p className="page-width py-4 text-xs">© 2026 EduPlatform</p></div>
      </footer>
    </>
  );
}
