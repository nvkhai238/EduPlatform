import StudioTable from "./StudioTable";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Role, User } from "@/lib/types";
import { ErrorBox, Loading, PageHeader } from "@/components/common";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";

type AdminUser = User & { _count: { enrollments: number; teachingCourses: number; articles: number }; aiUsage: { tokens: number }[] };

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
        <StudioTable title={t("Người dùng và vai trò", "Users and roles")} columns={[t("Người dùng", "User"), t("Ngày tham gia", "Joined"), t("Hoạt động", "Activity"), t("Token AI hôm nay", "AI tokens today"), t("Vai trò", "Role")]}>
          {data?.map((u) => (
            <tr key={u.id}>
              <td className="px-4 py-3">
                <p className="font-semibold text-ink-900">{u.name}</p>
                <p className="text-ink-500">{u.email}</p>
              </td>
              <td className="px-4 py-3 text-ink-500">{formatDate(u.createdAt)}</td>
              <td className="px-4 py-3 text-ink-500">
                {u._count.enrollments} {t("lượt đăng ký", "enrollments")}, {u._count.teachingCourses} {t("khóa học", "courses")}, {u._count.articles} {t("bài viết", "articles")}
              </td>
              <td className="px-4 py-3 tabular-nums text-ink-500">{(u.aiUsage[0]?.tokens || 0).toLocaleString("vi-VN")}</td>
              <td className="px-4 py-3">
                <label htmlFor={`role-${u.id}`} className="sr-only">
                  {t("Vai trò của", "Role of")} {u.name}
                </label>
                <select
                  id={`role-${u.id}`}
                  value={u.role}
                  disabled={u.id === me?.id || setRole.isPending}
                  onChange={(e) => setRole.mutate({ id: u.id, role: e.target.value as Role })}
                  className="input min-w-28 !py-1.5"
                >
                  <option value="STUDENT">{t("Học viên", "Student")}</option>
                  <option value="TEACHER">{t("Giảng viên", "Instructor")}</option>
                  <option value="ADMIN">{t("Quản trị", "Administrator")}</option>
                </select>
              </td>
            </tr>
          ))}
        </StudioTable>
      )}
    </div>
  );
}
