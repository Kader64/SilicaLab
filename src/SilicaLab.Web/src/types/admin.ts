import type { UserRole } from "./auth";
import type { CourseLevel, CourseStatus } from "./courses";

export interface AdminCountItemDto {
  label: string;
  value: number;
}

export interface AdminAuditEntryDto {
  id: string;
  actor: string;
  action: string;
  targetType: string;
  targetId: string;
  target: string;
  details: string;
  createdAt: string;
}

export interface AdminDashboardDto {
  totalUsers: number;
  activeUsers: number;
  totalCourses: number;
  publishedCourses: number;
  totalEnrollments: number;
  validCertificates: number;
  coursesByStatus: AdminCountItemDto[];
  usersByRole: AdminCountItemDto[];
  recentActivity: AdminAuditEntryDto[];
}

export interface AdminUserDto {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  coursesCount: number;
  enrollmentsCount: number;
  certificatesCount: number;
  createdAt: string;
}

export interface UpdateUserRoleRequest {
  role: UserRole;
}

export interface UpdateUserActiveRequest {
  isActive: boolean;
}

export interface AdminCourseDto {
  id: string;
  title: string;
  category: string;
  teacher: string;
  level: CourseLevel;
  status: CourseStatus;
  suspensionReason: string | null;
  studentsCount: number;
  createdAt: string;
}

export interface SuspendCourseRequest {
  reason: string;
}

export interface AdminCertificateDto {
  id: string;
  code: string;
  studentName: string;
  courseTitle: string;
  scorePercent: number;
  issuedAt: string;
  isRevoked: boolean;
  revokedAt: string | null;
  revocationReason: string | null;
}

export interface RevokeCertificateRequest {
  reason: string;
}

export interface AdminCategoryDto {
  id: string;
  name: string;
  coursesCount: number;
}

export interface UpsertCategoryRequest {
  name: string;
}

export interface AdminAuditQueryParams {
  search?: string;
  action?: string;
  days?: number;
}
