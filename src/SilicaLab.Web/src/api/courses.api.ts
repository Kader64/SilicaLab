import type {
  CategoryDto,
  CourseDetailsDto,
  CourseQueryParams,
  CourseSummaryDto,
  EnrollResponseDto,
  PagedResponse,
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
    api
      .post<EnrollResponseDto>(`/courses/${courseId}/enroll`)
      .then((r) => r.data),
};