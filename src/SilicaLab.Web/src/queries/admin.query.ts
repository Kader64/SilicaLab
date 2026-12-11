import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { adminApi } from "../api/admin.api";
import type { AdminAuditQueryParams } from "../types/admin";
import type { UserRole } from "../types/auth";
import { courseKeys } from "./courses.query";

export const adminKeys = {
  all: ["admin"] as const,
  stats: () => [...adminKeys.all, "stats"] as const,
  users: () => [...adminKeys.all, "users"] as const,
  courses: () => [...adminKeys.all, "courses"] as const,
  certificates: () => [...adminKeys.all, "certificates"] as const,
  categories: () => [...adminKeys.all, "categories"] as const,
  auditList: () => [...adminKeys.all, "audit"] as const,
  audit: (params?: AdminAuditQueryParams) =>
    [...adminKeys.auditList(), params ?? {}] as const,
};

export function useAdminStats() {
  return useQuery({
    queryKey: adminKeys.stats(),
    queryFn: () => adminApi.getStats(),
  });
}

export function useAdminUsers() {
  return useQuery({
    queryKey: adminKeys.users(),
    queryFn: () => adminApi.getUsers(),
  });
}

export function useChangeUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) =>
      adminApi.changeUserRole(id, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.users() });
      queryClient.invalidateQueries({ queryKey: adminKeys.stats() });
      queryClient.invalidateQueries({ queryKey: adminKeys.auditList() });
    },
  });
}

export function useSetUserActive() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.setUserActive(id, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.users() });
      queryClient.invalidateQueries({ queryKey: adminKeys.stats() });
      queryClient.invalidateQueries({ queryKey: adminKeys.auditList() });
    },
  });
}

export function useAdminCourses() {
  return useQuery({
    queryKey: adminKeys.courses(),
    queryFn: () => adminApi.getCourses(),
  });
}

export function useSuspendCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      adminApi.suspendCourse(id, { reason }),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: adminKeys.courses() });
      queryClient.invalidateQueries({ queryKey: adminKeys.stats() });
      queryClient.invalidateQueries({ queryKey: adminKeys.auditList() });
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(id) });
    },
  });
}

export function useRestoreCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => adminApi.restoreCourse(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: adminKeys.courses() });
      queryClient.invalidateQueries({ queryKey: adminKeys.stats() });
      queryClient.invalidateQueries({ queryKey: adminKeys.auditList() });
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(id) });
    },
  });
}

export function useAdminCertificates() {
  return useQuery({
    queryKey: adminKeys.certificates(),
    queryFn: () => adminApi.getCertificates(),
  });
}

export function useRevokeCertificate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ code, reason }: { code: string; reason: string }) =>
      adminApi.revokeCertificate(code, { reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.certificates() });
      queryClient.invalidateQueries({ queryKey: adminKeys.stats() });
      queryClient.invalidateQueries({ queryKey: adminKeys.auditList() });
    },
  });
}

export function useRestoreCertificate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (code: string) => adminApi.restoreCertificate(code),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.certificates() });
      queryClient.invalidateQueries({ queryKey: adminKeys.stats() });
      queryClient.invalidateQueries({ queryKey: adminKeys.auditList() });
    },
  });
}

export function useAdminCategories() {
  return useQuery({
    queryKey: adminKeys.categories(),
    queryFn: () => adminApi.getCategories(),
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (name: string) => adminApi.createCategory({ name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.categories() });
      queryClient.invalidateQueries({ queryKey: courseKeys.categories() });
      queryClient.invalidateQueries({ queryKey: adminKeys.auditList() });
    },
  });
}

export function useRenameCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      adminApi.renameCategory(id, { name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.categories() });
      queryClient.invalidateQueries({ queryKey: courseKeys.categories() });
      queryClient.invalidateQueries({ queryKey: adminKeys.auditList() });
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => adminApi.deleteCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.categories() });
      queryClient.invalidateQueries({ queryKey: courseKeys.categories() });
      queryClient.invalidateQueries({ queryKey: adminKeys.auditList() });
    },
  });
}

export function useAdminAuditLogs(params?: AdminAuditQueryParams) {
  return useQuery({
    queryKey: adminKeys.audit(params),
    queryFn: () => adminApi.getAuditLogs(params),
    placeholderData: keepPreviousData,
  });
}
