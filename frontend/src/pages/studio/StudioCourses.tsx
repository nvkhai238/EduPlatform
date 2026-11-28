import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { CourseCard } from "@/lib/types";
import { EmptyState, ErrorBox, LevelBadge, Loading, PageHeader } from "@/components/common";
import { formatDate, formatPrice } from "@/lib/format";

export default function StudioCourses() {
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
      toast.success(c.isPublished ? "Moved to draft" : "Published");
      refresh();
    },
    onError: (err) => toast.error(apiError(err)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/courses/${id}`),
    onSuccess: () => {
      toast.success("Course deleted");
      refresh();
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Studio"
        title="Courses"
        actions={
          <Link to="/studio/courses/new" className="btn-primary gap-2">
            <Plus className="h-4 w-4" /> New course
          </Link>
        }
      />
      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={apiError(error)} />
      ) : !data?.length ? (
        <EmptyState title="No courses yet">Click "New course" to create one.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {data.map((c) => (
            <li key={c.id} className="card flex flex-col gap-4 !p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-bold text-slate-900">{c.title}</h2>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.isPublished ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>{c.isPublished ? "Published" : "Draft"}</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <LevelBadge level={c.level} />
                  <span>{c._count.sections} sections</span>
                  <span>{c._count.enrollments} students</span>
                  <span>{formatPrice(c.price)}</span>
                  <span>Updated {formatDate(c.updatedAt)}</span>
                  {c.teacher && <span>by {c.teacher.name}</span>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn-secondary !px-3" onClick={() => togglePublish.mutate(c)} disabled={togglePublish.isPending}>
                  {c.isPublished ? "Unpublish" : "Publish"}
                </button>
                <Link to={`/courses/${c.id}`} className="btn-secondary !px-3" aria-label={`Preview ${c.title}`}>
                  <Eye className="h-4 w-4" />
                </Link>
                <Link to={`/studio/courses/${c.id}`} className="btn-secondary !px-3" aria-label={`Edit ${c.title}`}>
                  <Pencil className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  className="btn-secondary !px-3 text-red-600"
                  aria-label={`Delete ${c.title}`}
                  onClick={() => window.confirm(`Delete "${c.title}"? Enrollments and progress will be removed too.`) && remove.mutate(c.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
