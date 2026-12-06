import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Role, User } from "@/lib/types";
import { ErrorBox, Loading, PageHeader } from "@/components/common";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";

type AdminUser = User & { _count: { enrollments: number; teachingCourses: number; articles: number } };

export default function StudioUsers() {
  const { t } = useLanguage();
  const me = useAuth();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ["admin-users"], queryFn: async () => (await api.get<AdminUser[]>("/users")).data });

  const setRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) => api.patch(`/users/${id}/role`, { role }),
    onSuccess: () => {
      toast.success(t("Đã cập nhật vai trò", "Role updated"));
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("Quản trị", "Administration")} title={t("Người dùng và vai trò", "Users and roles")} description={t("Quản lý vai trò học viên, giảng viên và quản trị viên. Thay đổi có hiệu lực từ yêu cầu tiếp theo của người dùng.", "Manage student, instructor, and administrator roles. Changes take effect on the user's next request.")} />
      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={apiError(error, t("Không thể tải dữ liệu. Vui lòng thử lại.", "Could not load data. Please try again."))} />
      ) : (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-stone-50 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3">{t("Người dùng", "User")}</th>
                <th className="px-4 py-3">{t("Ngày tham gia", "Joined")}</th>
                <th className="px-4 py-3">{t("Hoạt động", "Activity")}</th>
                <th className="px-4 py-3">{t("Vai trò", "Role")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {data?.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-zinc-900">{u.name}</p>
                    <p className="text-zinc-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3 text-zinc-500">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3 text-zinc-500">
                    {u._count.enrollments} {t("lượt đăng ký", "enrollments")}, {u._count.teachingCourses} {t("khóa học", "courses")}, {u._count.articles} {t("bài viết", "articles")}
                  </td>
                  <td className="px-4 py-3">
                    <label htmlFor={`role-${u.id}`} className="sr-only">
                      {t("Vai trò của", "Role of")} {u.name}
                    </label>
                    <select
                      id={`role-${u.id}`}
                      value={u.role}
                      disabled={u.id === me?.id || setRole.isPending}
                      onChange={(e) => setRole.mutate({ id: u.id, role: e.target.value as Role })}
                      className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm disabled:opacity-60"
                    >
                      <option value="STUDENT">{t("Học viên", "Student")}</option>
                      <option value="TEACHER">{t("Giảng viên", "Instructor")}</option>
                      <option value="ADMIN">{t("Quản trị", "Administrator")}</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
