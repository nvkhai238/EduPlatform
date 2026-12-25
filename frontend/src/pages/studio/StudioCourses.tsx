import StudioTable from "./StudioTable";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Eye, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { CourseCard } from "@/lib/types";
import { EmptyState, ErrorBox, LevelBadge, Loading, PageHeader } from "@/components/common";
import { formatDate, formatPrice } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";

export default function StudioCourses() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ["studio-courses"], queryFn: async () => (await api.get<CourseCard[]>("/courses/teacher/me")).data });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["studio-courses"] });
    queryClient.invalidateQueries({ queryKey: ["courses"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };
  const togglePublish = useMutation({
    mutationFn: (c: CourseCard) => api.patch(`/courses/${c.id}`, { isPublished: !c.isPublished }),
    onSuccess: (_r, c) => {
      toast.success(c.isPublished ? t("Đã chuyển sang bản nháp", "Moved to draft") : t("Đã xuất bản", "Published"));
      refresh();
    },
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/courses/${id}`),
    onSuccess: () => {
      toast.success(t("Đã xóa khóa học", "Course deleted"));
      refresh();
    },
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Studio"
        title={t("Khóa học", "Courses")}
        actions={
          <>
            <Link to="/studio/ai-course" className="btn-secondary gap-2">
              <Sparkles className="h-4 w-4" /> {t("Tạo từ tài liệu", "From a document")}
            </Link>
            <Link to="/studio/courses/new" className="btn-primary gap-2">
              <Plus className="h-4 w-4" /> {t("Khóa học mới", "New course")}
            </Link>
          </>
        }
      />
      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={apiError(error, t("Không thể tải dữ liệu. Vui lòng thử lại.", "Could not load data. Please try again."))} />
      ) : !data?.length ? (
        <EmptyState title={t("Chưa có khóa học", "No courses yet")}>
          <Link to="/studio/courses/new" className="btn-secondary">{t("Khóa học mới", "New course")}</Link>
        </EmptyState>
      ) : (
        <StudioTable
          title={t("Khóa học", "Courses")}
          columns={[t("Khóa học", "Course"), t("Trạng thái", "Status"), t("Thao tác", "Actions")]}
        >
          {data.map((c) => (
            <tr key={c.id}>
              <td className="px-4 py-3">
                <h2 className="font-display text-lg font-semibold text-ink-900">{c.title}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-500">
                  <LevelBadge level={c.level} />
                  <span>{c._count.sections} {t("chương", "sections")}</span>
                  <span>{c._count.enrollments} {t("học viên", "students")}</span>
                  <span>{formatPrice(c.price)}</span>
                  <span>{t("Cập nhật", "Updated")} {formatDate(c.updatedAt)}</span>
                  {c.teacher && <span>{t("bởi", "by")} {c.teacher.name}</span>}
                </div>
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <span className={`rounded-full tracking-wide [font-variant-caps:all-small-caps] px-2.5 py-0.5 text-xs font-semibold ${c.isPublished ? "bg-olive-100 text-olive-700" : "bg-accent-100 text-accent-700"}`}>{c.isPublished ? t("Đã xuất bản", "Published") : t("Bản nháp", "Draft")}</span>
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-start gap-1">
                  <button type="button" className="btn-secondary !px-2.5 !py-1.5" onClick={() => togglePublish.mutate(c)} disabled={togglePublish.isPending}>
                    {c.isPublished ? t("Gỡ xuất bản", "Unpublish") : t("Xuất bản", "Publish")}
                  </button>
                  <Link to={`/courses/${c.id}`} className="btn-secondary !px-2.5 !py-1.5" aria-label={`${t("Xem trước", "Preview")} ${c.title}`}>
                    <Eye className="h-4 w-4" />
                  </Link>
                  <Link to={`/studio/courses/${c.id}`} className="btn-secondary !px-2.5 !py-1.5" aria-label={`${t("Chỉnh sửa", "Edit")} ${c.title}`}>
                    <Pencil className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    className="btn-danger !px-2.5 !py-1.5"
                    aria-label={`${t("Xóa", "Delete")} ${c.title}`}
                    onClick={() => window.confirm(`${t("Xóa", "Delete")} "${c.title}"? ${t("Học viên và tiến độ cũng sẽ bị xóa.", "Enrollments and progress will also be removed.")}`) && remove.mutate(c.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </StudioTable>
      )}
    </div>
  );
}
