import type { CourseLessonsDto, LessonCompletionDto } from "../types/lessons";
import { api } from "./client";

export const lessonsApi = {
  getCourseLessons: (courseId: string) =>
    api
      .get<CourseLessonsDto>(`/courses/${courseId}/lessons`)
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
};
