import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Bot, Check, Clock3, Play, Sparkles } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

export default function HomePage() {
  const { t } = useLanguage();
  const featured = [
    { category: t("AI & Dữ liệu", "AI & Data"), level: t("Trung cấp", "Intermediate"), title: t("Xây dựng hệ thống RAG & Trợ lý AI doanh nghiệp", "Build RAG systems and enterprise AI assistants"), teacher: "TS. Nguyễn Thảo Linh", lessons: t("24 bài học · 8 giờ 15 phút", "24 lessons · 8 hr 15 min"), price: "499.000 ₫", color: "bg-[#E8F3F0]" },
    { category: t("Lập trình", "Programming"), level: t("Cơ bản", "Beginner"), title: "TypeScript & Modern Frontend Architecture with Next.js", teacher: "Trần Hoàng Minh", lessons: t("18 bài học · 6 giờ 30 phút", "18 lessons · 6 hr 30 min"), price: "499.000 ₫", color: "bg-stone-100" },
    { category: t("Thiết kế", "Design"), level: t("Cơ bản", "Beginner"), title: t("Hệ thống thiết kế cho sản phẩm SaaS", "Design systems for SaaS products"), teacher: "Lê Anh Tuấn", lessons: t("12 bài học · 4 giờ 10 phút", "12 lessons · 4 hr 10 min"), price: t("Miễn phí", "Free"), color: "bg-[#FFEDE3]" },
  ];
  const articles = [
    { category: t("Kỹ thuật AI", "AI Engineering"), time: t("7 phút đọc", "7 min read"), title: t("Cách đánh giá chất lượng câu trả lời RAG", "How to evaluate RAG answer quality"), summary: t("Thiết lập bộ kiểm thử tự động trước khi đưa trợ lý AI vào môi trường sản xuất.", "Set up automated tests before deploying an AI assistant to production.") },
    { category: t("Thiết kế sản phẩm", "Product Design"), time: t("5 phút đọc", "5 min read"), title: t("Thiết kế giao diện trích dẫn AI rõ ràng", "Design clear AI citation interfaces"), summary: t("Sắp xếp nguồn tham khảo giúp người học kiểm chứng thông tin nhanh hơn.", "Organize references so learners can verify information faster.") },
    { category: t("Phương pháp học", "Learning Methods"), time: t("6 phút đọc", "6 min read"), title: t("Duy trì thói quen học mỗi ngày", "Build a daily learning habit"), summary: t("Chia nhỏ kiến thức và ôn tập chủ động với bài kiểm tra ngắn cuối mỗi bài.", "Break topics into smaller parts and review with a short quiz after each lesson.") },
  ];
  return (
    <div className="space-y-16 pb-6 sm:space-y-20">
      <section className="grid items-center gap-10 border-b border-stone-200 py-8 sm:py-12 lg:grid-cols-[1.1fr_.9fr] lg:gap-16 lg:py-16">
        <div className="space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#E8F3F0] px-3 py-1.5 text-xs font-semibold text-teal-900"><Sparkles className="h-3.5 w-3.5" /> {t("Học trực tuyến cùng Gia sư AI", "Learn online with an AI Tutor")}</span>
          <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight text-zinc-950 sm:text-5xl lg:text-[52px]">{t("Làm chủ kỹ năng mới với lộ trình học cá nhân hóa", "Master new skills with a personalized learning path")}</h1>
          <p className="max-w-xl text-base leading-7 text-zinc-600">{t("Kết hợp khóa học video bài bản, ghi chú chuyên sâu, bài kiểm tra tương tác và Gia sư AI trích dẫn trực tiếp từ từng bài giảng giúp bạn hiểu sâu và ứng dụng ngay.", "Combine structured video courses, detailed notes, interactive quizzes, and an AI Tutor that cites your lessons so you can understand deeply and apply what you learn.")}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link to="/courses" className="btn-primary gap-2 px-5 py-3">{t("Khám phá khóa học", "Explore courses")} <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/ai-assistant" className="btn-secondary gap-2 px-5 py-3"><Bot className="h-4 w-4" /> {t("Trò chuyện với Gia sư AI", "Chat with an AI Tutor")}</Link>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-sm text-zinc-600">
            <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-teal-700" />120+ {t("bài học thực chiến", "practical lessons")}</span>
            <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-teal-700" />{t("AI trích dẫn nguồn", "AI with cited sources")}</span>
            <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-teal-700" />{t("Chứng nhận hoàn thành", "Course certificates")}</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-xl rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-4 border-b border-stone-200 pb-4">
            <div className="min-w-0"><p className="text-xs font-medium text-zinc-500">{t("Đang học · Chương 2", "Now learning · Section 2")}</p><h2 className="mt-1 truncate text-sm font-semibold text-zinc-900 sm:text-base">{t("Bài 3: Kiến trúc RAG & Vector Search", "Lesson 3: RAG Architecture & Vector Search")}</h2></div>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-teal-800">65%</span>
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-stone-100"><div className="h-full w-[65%] rounded-full bg-teal-700" /></div>
          <div className="mt-5 grid aspect-video place-items-center rounded-xl bg-zinc-900 text-white"><div className="grid h-14 w-14 place-items-center rounded-full bg-white/15"><Play className="ml-1 h-6 w-6 fill-white" /></div></div>
          <div className="mt-4 rounded-xl bg-[#F4F4F5] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900"><Bot className="h-4 w-4 text-teal-700" /> {t("Gia sư AI", "AI Tutor")} <span className="font-normal text-zinc-500">· {t("Trả lời theo giáo trình", "Answers grounded in your course")}</span></div>
            <p className="mt-2 text-sm leading-6 text-zinc-600">{t("Hệ thống truy xuất các đoạn văn bản liên quan nhất từ Vector DB trước khi đưa vào prompt cho LLM.", "The system retrieves the most relevant passages from a vector database before adding them to the LLM prompt.")}</p>
            <span className="mt-3 inline-flex rounded-md bg-[#E8F3F0] px-2 py-1 text-xs font-medium text-teal-900">[1] Bài 3: Kiến trúc RAG</span>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-semibold text-teal-800">{t("Học để làm được", "Learn by doing")}</p><h2 className="mt-1 text-2xl font-bold text-zinc-950 sm:text-3xl">{t("Khóa học nổi bật", "Featured courses")}</h2><p className="mt-2 text-sm text-zinc-600">{t("Chương trình thực chiến được thiết kế cùng chuyên gia và tích hợp Gia sư AI.", "Practical programs designed with experts and enhanced by an AI Tutor.")}</p></div><Link to="/courses" className="inline-flex items-center gap-1 text-sm font-semibold text-teal-800 hover:text-teal-950">{t("Tất cả khóa học", "All courses")} <ArrowRight className="h-4 w-4" /></Link></div>
        <div className="grid gap-4 md:grid-cols-3">{featured.map((course) => <article key={course.title} className="flex flex-col rounded-xl border border-stone-200 bg-white p-4 transition-colors hover:border-stone-300 sm:p-5"><div className={`mb-5 grid h-36 place-items-center rounded-lg ${course.color}`}><BookOpen className="h-9 w-9 text-teal-800" /></div><div className="flex flex-wrap items-center gap-2 text-xs"><span className="rounded-full bg-[#F4F4F5] px-2.5 py-1 font-medium text-zinc-700">{course.category}</span><span className="text-zinc-500">{course.level}</span></div><h3 className="mt-3 min-h-12 text-base font-semibold leading-6 text-zinc-950">{course.title}</h3><p className="mt-2 text-sm text-zinc-500">{course.teacher}</p><div className="mt-auto flex items-center justify-between gap-3 border-t border-stone-100 pt-4"><span className="inline-flex items-center gap-1 text-xs text-zinc-500"><Clock3 className="h-3.5 w-3.5" />{course.lessons}</span><span className="text-sm font-semibold tabular-nums text-zinc-900">{course.price}</span></div></article>)}</div>
      </section>

      <section className="grid gap-8 rounded-2xl border border-stone-200 bg-[#F4F4F5] p-6 sm:p-8 lg:grid-cols-2 lg:items-center lg:p-10">
        <div><p className="text-sm font-semibold text-teal-800">{t("Hỗ trợ đúng lúc", "Support when you need it")}</p><h2 className="mt-2 text-2xl font-bold text-zinc-950 sm:text-3xl">{t("Gia sư AI trích dẫn nguồn & lộ trình học theo tuần", "A source-citing AI Tutor and a weekly learning path")}</h2><p className="mt-3 max-w-xl text-sm leading-6 text-zinc-600">{t("Mỗi câu trả lời bám sát tài liệu khóa học. Lộ trình được chia theo tuần để phù hợp với quỹ thời gian thực tế của bạn.", "Answers stay grounded in your course materials. Your learning path is divided into weeks to fit your schedule.")}</p><Link to="/ai-assistant" className="btn-primary mt-5 gap-2">{t("Khám phá Gia sư AI", "Explore the AI Tutor")} <ArrowRight className="h-4 w-4" /></Link></div>
        <div className="rounded-xl border border-stone-200 bg-white p-5"><div className="flex items-center justify-between"><div><p className="text-xs text-zinc-500">{t("Lộ trình học cá nhân hóa", "Personalized learning path")}</p><h3 className="mt-1 font-semibold text-zinc-900">5 {t("giờ / tuần", "hours / week")}</h3></div><span className="rounded-full bg-[#FFEDE3] px-3 py-1 text-xs font-semibold text-amber-900">4 {t("tuần", "weeks")}</span></div><div className="mt-5 space-y-4">{[t("Nền tảng Embeddings & Chunking", "Embeddings & Chunking foundations"), t("Kiến trúc RAG & Reranking", "RAG architecture & reranking")].map((week, i) => <div className="flex items-start gap-3" key={week}><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#E8F3F0] text-xs font-semibold text-teal-900">{i + 1}</span><div className="flex-1"><p className="text-sm font-medium text-zinc-800">{t("Tuần", "Week")} {i + 1}: {week}</p><p className="mt-1 text-xs text-zinc-500">{i ? t("5 bài học · Thực hành API · 5 giờ", "5 lessons · API practice · 5 hours") : t("4 bài học · 1 bài Quiz · 4,5 giờ", "4 lessons · 1 quiz · 4.5 hours")}</p></div></div>)}</div></div>
      </section>

      <section className="space-y-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-semibold text-teal-800">{t("Góc nhìn chuyên môn", "Expert insights")}</p><h2 className="mt-1 text-2xl font-bold text-zinc-950 sm:text-3xl">{t("Bài viết chuyên sâu", "In-depth articles")}</h2></div><Link to="/articles" className="text-sm font-semibold text-teal-800">{t("Xem tất cả bài viết", "See all articles")} <ArrowRight className="inline h-4 w-4" /></Link></div><div className="grid gap-4 md:grid-cols-3">{articles.map((article) => <article key={article.title} className="rounded-xl border border-stone-200 bg-white p-5"><p className="text-xs font-semibold text-teal-800">{article.category} <span className="px-1 text-zinc-300">·</span><span className="font-normal text-zinc-500">{article.time}</span></p><h3 className="mt-3 text-base font-semibold leading-6 text-zinc-950">{article.title}</h3><p className="mt-2 text-sm leading-6 text-zinc-600">{article.summary}</p><Link to="/articles" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal-800">{t("Đọc bài viết", "Read article")} <ArrowRight className="h-4 w-4" /></Link></article>)}</div></section>
    </div>
  );
}
