import type { LessonOverviewDto } from "../types/courses";
import type {
  CourseLessonsDto,
  CreateLessonRequest,
  LessonCompletionDto,
  LessonDetailDto,
  ReorderLessonsRequest,
  UpdateLessonRequest,
} from "../types/lessons";
import { api } from "./client";

export const lessonsApi = {
  getCourseLessons: (courseId: string) =>
    api
      .get<CourseLessonsDto>(`/courses/${courseId}/lessons`)
      .then((r) => r.data),

  getLessonById: (courseId: string, lessonId: string) =>
    api
      .get<LessonDetailDto>(`/courses/${courseId}/lessons/${lessonId}`)
      .then((r) => r.data),

  markComplete: (courseId: string, lessonId: string) =>
    api
      .post<LessonCompletionDto>(
        `/courses/${courseId}/lessons/${lessonId}/complete`,
      )
      .then((r) => r.data),

  unmarkComplete: (courseId: string, lessonId: string) =>
    api
      .delete<LessonCompletionDto>(
        `/courses/${courseId}/lessons/${lessonId}/complete`,
      )
      .then((r) => r.data),

  // Teacher
  createLesson: (courseId: string, payload: CreateLessonRequest) =>
    api
      .post<LessonDetailDto>(`/courses/${courseId}/lessons`, payload)
      .then((r) => r.data),

  updateLesson: (
    courseId: string,
    lessonId: string,
    payload: UpdateLessonRequest,
  ) =>
    api
      .put<LessonDetailDto>(`/courses/${courseId}/lessons/${lessonId}`, payload)
      .then((r) => r.data),

  deleteLesson: (courseId: string, lessonId: string) =>
    api
      .delete(`/courses/${courseId}/lessons/${lessonId}`)
      .then(() => undefined),

  reorderLessons: (courseId: string, payload: ReorderLessonsRequest) =>
    api
      .put<LessonOverviewDto[]>(`/courses/${courseId}/lessons/reorder`, payload)
      .then((r) => r.data),
};
