import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Feather } from "lucide-react";
import { EmptyState, ErrorBox, Loading } from "@/components/common";
import { CourseEntry } from "@/components/catalogue/CourseEntry";
import { JournalEntry } from "@/components/catalogue/JournalEntry";
import api, { apiError } from "@/lib/api";
import { isStaff, useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import type { CourseCard, PublishedArticleCard } from "@/lib/types";
import readingRoom from "@/assets/british-museum-reading-room.webp";

export default function HomePage() {
  const { t } = useLanguage();
  const user = useAuth();
  const courses = useQuery({ queryKey: ["courses", "", "", ""], queryFn: async () => (await api.get<CourseCard[]>("/courses")).data });
  const articles = useQuery({ queryKey: ["articles", ""], queryFn: async () => (await api.get<PublishedArticleCard[]>("/articles")).data });
  const principles = [
    [
      t("Bài học thực chiến", "Practical lessons"),
      t("Áp dụng kiến thức qua từng bài học và bài kiểm tra.", "Put knowledge into practice with lessons and quizzes."),
    ],
    [t("AI trích dẫn nguồn", "AI with cited sources"), t("Theo dấu từng câu trả lời đến tài liệu khóa học.", "Trace each answer back to the course material.")],
    [
      t("Lộ trình cá nhân hóa", "A personal learning path"),
      t("Lập kế hoạch học theo mục tiêu và thời gian của bạn.", "Plan your week around your goals and study time."),
    ],
  ];

  const aiFeatures = [
    ["/practice", t("Luyện chỗ hay sai", "Practice your weak spots"), t("AI đọc lại các câu bạn trả lời sai và soạn câu hỏi mới về đúng ý đó, kèm bài học nên xem lại.", "AI reads the questions you got wrong and writes new ones on the same ideas, with the lesson to review.")],
    ["/interview", t("Phỏng vấn thử", "Mock interview"), t("Hỏi từng câu, chấm từng câu, đào sâu chỗ yếu. Dán tin tuyển dụng để câu hỏi sát công việc bạn nhắm tới.", "One question at a time, each scored, with follow-ups on weak points. Paste a job post to make it specific.")],
    ["/courses", t("Bài tập được chấm chi tiết", "Assignments with detailed grading"), t("Viết mã, chạy thử ngay trong trình duyệt, rồi nhận điểm và nhận xét theo từng tiêu chí.", "Write code, run the tests in your browser, then get a score and comments for each criterion.")],
    // Learners cannot open the Studio.
    ...(user && !isStaff(user.role) ? [] : [["/studio/ai-course", t("Tài liệu thành khóa học", "Documents into courses"), t("Dành cho giảng viên: dán tài liệu, nhận bản nháp gồm chương, bài học và bài kiểm tra.", "For instructors: paste a document and get a draft with sections, lessons and quizzes.")]]),
  ];

  return (
    <div className="pb-4">
      <section className="grid items-center gap-7 pb-8 pt-2 sm:pb-12 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:py-8 lg:pb-12">
        <div>
          <p className="eyebrow flex items-center gap-3">
            <span aria-hidden="true" className="h-px w-10 bg-accent-500" />
            {t("Học trực tuyến cùng Gia sư AI", "Learn online with an AI Tutor")}
          </p>
          <h1 className="mt-4 max-w-[19ch] text-balance font-display text-[2.8rem] font-semibold leading-[1.12] sm:text-[3.5rem] lg:text-[clamp(3.1rem,4.45vw,4rem)]">
            {t("Làm chủ kỹ năng ", "Master ")}
            <em className="font-medium text-primary-700">{t("mới", "new")}</em>
            {t(" với lộ trình học cá nhân hóa", " skills with a personalized learning path")}
          </h1>
          <p className="mt-5 max-w-[53ch] leading-relaxed text-ink-600">
            {t(
              "Kết hợp khóa học video bài bản, ghi chú chuyên sâu, bài kiểm tra tương tác và Gia sư AI trích dẫn trực tiếp từ từng bài giảng giúp bạn hiểu sâu và ứng dụng ngay.",
              "Combine structured video courses, detailed notes, interactive quizzes, and an AI Tutor that cites your lessons so you can understand deeply and apply what you learn.",
            )}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/courses" className="btn-primary gap-2">
              {t("Khám phá khóa học", "Explore courses")} <ArrowRight size={16} />
            </Link>
            <Link to="/ai-assistant" className="btn-secondary gap-2">
              <Feather size={16} />
              {t("Trò chuyện với Gia sư AI", "Chat with an AI Tutor")}
            </Link>
          </div>
        </div>
        <figure className="border border-accent-600/70 bg-paper-100 p-2 sm:p-3">
          <div className="border border-accent-600/70 p-1">
            <img
              src={readingRoom}
              alt={t("Tranh khắc phòng đọc hình tròn của Bảo tàng Anh với các dãy bàn bên dưới mái vòm.", "Engraving of desks radiating beneath the dome of the British Museum reading room.")}
              width="1280"
              height="773"
              fetchPriority="high"
              className="aspect-[1.76] w-full object-cover lg:aspect-[1.45]"
            />
          </div>
          <figcaption className="mt-2 flex items-center justify-between gap-2 px-1 text-xs font-semibold tracking-wider text-ink-600 [font-variant-caps:all-small-caps]">
            <span>{t("Hình I · Phòng đọc Bảo tàng Anh", "Plate I · British Museum reading room")}</span>
            <BookOpen aria-hidden="true" size={16} strokeWidth={1.3} className="text-accent-700" />
          </figcaption>
        </figure>
      </section>

      <section
        aria-label={t("Phương pháp học", "Learning principles")}
        className="grid border-y border-paper-300 bg-paper-100 px-5 py-2 sm:px-6 md:grid-cols-3 md:px-0 md:py-5"
      >
        {principles.map(([title, description], i) => (
          <div key={i} className="flex gap-4 border-paper-300 py-4 border-t first:border-t-0 md:border-l md:border-t-0 md:px-6 md:py-1 md:first:border-l-0">
            <span aria-hidden="true" className="font-display text-3xl leading-tight text-accent-700">
              {["I", "II", "III"][i]}
            </span>
            <div>
              <h2 className="font-display text-lg text-ink-900">{title}</h2>
              <p className="mt-1 text-sm leading-snug text-ink-600">{description}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="py-10 sm:py-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">{t("Học để làm được", "Learn by doing")}</p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl">{t("Khóa học nổi bật", "Featured courses")}</h2>
            <p className="mt-2 text-ink-600">
              {t(
                "Chương trình thực chiến được thiết kế cùng chuyên gia và tích hợp Gia sư AI.",
                "Practical programs designed with experts and enhanced by an AI Tutor.",
              )}
            </p>
          </div>
          <Link to="/courses" className="btn-ghost inline-flex items-center gap-2">
            {t("Tất cả khóa học", "All courses")} <ArrowRight size={16} />
          </Link>
        </div>
        {courses.isLoading ? (
          <Loading />
        ) : courses.error ? (
          <ErrorBox message={apiError(courses.error, t("Không thể tải khóa học.", "Could not load courses."))} />
        ) : !courses.data?.length ? (
          <EmptyState title={t("Chưa có khóa học", "No courses yet")}>
            <Link className="btn-secondary" to="/courses">
              {t("Tất cả khóa học", "All courses")}
            </Link>
          </EmptyState>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {courses.data.slice(0, 3).map((course) => (
              <CourseEntry key={course.id} course={course} heading="h3" />
            ))}
          </div>
        )}
      </section>
      <div className="ornament" aria-hidden="true"></div>
      <section className="my-10 grid items-center gap-7 border border-paper-300 bg-paper-100 p-5 sm:my-14 sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10">
        <div>
          <p className="eyebrow">{t("Hỗ trợ đúng lúc", "Support when you need it")}</p>
          <h2 className="mt-2 font-display text-3xl">
            {t("Gia sư AI trích dẫn nguồn & lộ trình học theo tuần", "A source-citing AI Tutor and a weekly learning path")}
          </h2>
          <p className="mt-4 max-w-prose text-ink-600">
            {t(
              "Mỗi câu trả lời bám sát tài liệu khóa học. Lộ trình được chia theo tuần để phù hợp với quỹ thời gian thực tế của bạn.",
              "Answers stay grounded in your course materials. Your learning path is divided into weeks to fit your schedule.",
            )}
          </p>
          <Link to="/ai-assistant" className="btn-primary mt-5 gap-2">
            {t("Khám phá Gia sư AI", "Explore the AI Tutor")} <ArrowRight size={16} />
          </Link>
        </div>
        <div className="rounded border border-paper-300 bg-paper-50 p-5">
          <h3 className="flex items-center gap-2 border-b border-paper-300 pb-3 font-display text-xl">
            <Feather size={20} className="text-accent-700" />
            {t("Gia sư AI", "AI Tutor")}
          </h3>
          <p className="my-4 ml-auto w-fit rounded bg-paper-200 px-3 py-2 text-sm">
            {t("RAG tìm tài liệu như thế nào?", "How does RAG find relevant material?")}
          </p>
          <p className="border-l-2 border-accent-500 bg-card p-3 text-sm leading-relaxed">
            {t(
              "Hệ thống truy xuất các đoạn văn bản liên quan nhất từ Vector DB trước khi đưa vào prompt cho LLM.",
              "The system retrieves the most relevant passages from a vector database before adding them to the LLM prompt.",
            )}{" "}
            <sup className="text-primary-700">[1]</sup>
          </p>
          <p className="mt-2 text-xs text-ink-600">{t("[1] Bài 3: Kiến trúc RAG", "[1] Lesson 3: RAG Architecture")}</p>
        </div>
      </section>
      <section className="mb-10 sm:mb-14">
        <h2 className="font-display text-3xl">{t("Không chỉ hỏi đáp", "More than a chat box")}</h2>
        <div className="mt-5 grid gap-x-8 border-t border-paper-300 sm:grid-cols-2">
          {aiFeatures.map(([to, title, text]) => (
            <Link key={title} to={to} className="group border-b border-paper-300 py-5">
              <h3 className="flex items-center gap-2 text-primary-700 group-hover:underline">{title} <ArrowRight aria-hidden="true" size={18} /></h3>
              <p className="mt-1 text-ink-600">{text}</p>
            </Link>
          ))}
        </div>
      </section>
      <div className="ornament" aria-hidden="true"></div>
      <section className="pt-10 sm:pt-14">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">{t("Góc nhìn chuyên môn", "Expert insights")}</p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl">{t("Bài viết chuyên sâu", "In-depth articles")}</h2>
          </div>
          <Link to="/articles" className="btn-ghost inline-flex items-center gap-2">
            {t("Xem tất cả bài viết", "See all articles")} <ArrowRight size={16} />
          </Link>
        </div>
        {articles.isLoading ? (
          <Loading />
        ) : articles.error ? (
          <ErrorBox message={apiError(articles.error, t("Không thể tải bài viết.", "Could not load articles."))} />
        ) : !articles.data?.length ? (
          <EmptyState title={t("Chưa có bài viết", "No articles yet")}>
            <Link className="btn-secondary" to="/articles">
              {t("Tất cả bài viết", "All articles")}
            </Link>
          </EmptyState>
        ) : (
          <div className="grid gap-x-8 md:grid-cols-2">
            {articles.data.slice(0, 4).map((article) => (
              <JournalEntry key={article.id} article={article} heading="h3" />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
