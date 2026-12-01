import type {
  CategoryDto,
  CourseDetailsDto,
  CoursePublishCheckDto,
  CourseQueryParams,
  CourseSummaryDto,
  EnrollResponseDto,
  PagedResponse,
  TeacherCourseSummaryDto,
  UpsertCourseRequest,
} from "../types/courses";
import { api } from "./client";

export const coursesApi = {
  getCategories: () =>
    api.get<CategoryDto[]>("/courses/categories").then((r) => r.data),

  getCourses: (params: CourseQueryParams) =>
    api
      .get<PagedResponse<CourseSummaryDto>>("/courses", {
        params: {
          search: params.search || undefined,
          category:
            params.category && params.category !== "all"
              ? params.category
              : undefined,
          level:
            params.level && params.level !== "all" ? params.level : undefined,
          sort: params.sort || undefined,
          page: params.page ?? 1,
          pageSize: params.pageSize ?? 9,
        },
      })
      .then((r) => r.data),

  getCourseById: (id: string) =>
    api.get<CourseDetailsDto>(`/courses/${id}`).then((r) => r.data),

  enroll: (courseId: string) =>
    api.post<EnrollResponseDto>(`/courses/${courseId}/enroll`).then((r) => r.data),

  // teacher
  getTeacherCourses: () =>
    api.get<TeacherCourseSummaryDto[]>("/teach/courses").then((r) => r.data),

  createCourse: (payload: UpsertCourseRequest) =>
    api.post<CourseDetailsDto>("/courses", payload).then((r) => r.data),

  updateCourse: (id: string, payload: UpsertCourseRequest) =>
    api.put<CourseDetailsDto>(`/courses/${id}`, payload).then((r) => r.data),

  getPublishCheck: (id: string) =>
    api.get<CoursePublishCheckDto>(`/courses/${id}/publish-check`).then((r) => r.data),

  publishCourse: (id: string) =>
    api.post<CourseDetailsDto>(`/courses/${id}/publish`).then((r) => r.data),

  unpublishCourse: (id: string) =>
    api.post<CourseDetailsDto>(`/courses/${id}/unpublish`).then((r) => r.data),
};
