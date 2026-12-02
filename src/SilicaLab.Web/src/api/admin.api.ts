import type {
  AdminAuditEntryDto,
  AdminAuditQueryParams,
  AdminCategoryDto,
  AdminCertificateDto,
  AdminCourseDto,
  AdminDashboardDto,
  AdminUserDto,
  RevokeCertificateRequest,
  SuspendCourseRequest,
  UpdateUserActiveRequest,
  UpdateUserRoleRequest,
  UpsertCategoryRequest,
} from "../types/admin";
import {
  COURSE_LEVELS,
  type CourseLevel,
  type CourseStatus,
} from "../types/courses";
import { api } from "./client";

const COURSE_STATUSES: readonly CourseStatus[] = [
  "Draft",
  "Published",
  "Unpublished",
  "Suspended",
];

function normalizeAdminCourse(
  raw: Omit<AdminCourseDto, "level" | "status"> & {
    level: CourseLevel | number;
    status: CourseStatus | number;
  },
): AdminCourseDto {
  return {
    ...raw,
    level:
      typeof raw.level === "number"
        ? (COURSE_LEVELS[raw.level] ?? "Beginner")
        : raw.level,
    status:
      typeof raw.status === "number"
        ? (COURSE_STATUSES[raw.status] ?? "Draft")
        : raw.status,
  };
}

export const adminApi = {
  // AdminController
  getStats: () =>
    api.get<AdminDashboardDto>("/admin/stats").then((r) => r.data),

  getUsers: () => api.get<AdminUserDto[]>("/admin/users").then((r) => r.data),

  changeUserRole: (id: string, body: UpdateUserRoleRequest) =>
    api.put<AdminUserDto>(`/admin/users/${id}/role`, body).then((r) => r.data),

  setUserActive: (id: string, body: UpdateUserActiveRequest) =>
    api
      .put<AdminUserDto>(`/admin/users/${id}/active`, body)
      .then((r) => r.data),

  getAuditLogs: (params?: AdminAuditQueryParams) =>
    api
      .get<AdminAuditEntryDto[]>("/admin/audit", { params })
      .then((r) => r.data),

  // CoursesController
  getCourses: () =>
    api
      .get<AdminCourseDto[]>("/courses/manage")
      .then((r) => r.data.map(normalizeAdminCourse)),

  suspendCourse: (id: string, body: SuspendCourseRequest) =>
    api
      .put<AdminCourseDto>(`/courses/${id}/suspend`, body)
      .then((r) => normalizeAdminCourse(r.data)),

  restoreCourse: (id: string) =>
    api
      .put<AdminCourseDto>(`/courses/${id}/restore`)
      .then((r) => normalizeAdminCourse(r.data)),

  getCategories: () =>
    api
      .get<AdminCategoryDto[]>("/courses/categories/manage")
      .then((r) => r.data),

  createCategory: (body: UpsertCategoryRequest) =>
    api.post<AdminCategoryDto>("/courses/categories", body).then((r) => r.data),

  renameCategory: (id: string, body: UpsertCategoryRequest) =>
    api
      .put<AdminCategoryDto>(`/courses/categories/${id}`, body)
      .then((r) => r.data),

  deleteCategory: (id: string) =>
    api.delete(`/courses/categories/${id}`).then(() => undefined),

  // CertificatesController
  getCertificates: () =>
    api.get<AdminCertificateDto[]>("/certificates").then((r) => r.data),

  revokeCertificate: (code: string, body: RevokeCertificateRequest) =>
    api
      .put<AdminCertificateDto>(
        `/certificates/${encodeURIComponent(code)}/revoke`,
        body,
      )
      .then((r) => r.data),

  restoreCertificate: (code: string) =>
    api
      .put<AdminCertificateDto>(
        `/certificates/${encodeURIComponent(code)}/restore`,
      )
      .then((r) => r.data),
};
