import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { lessonsApi } from "../api/lesson.api";
import type {
  CourseLessonsDto,
  CreateLessonRequest,
  ReorderLessonsRequest,
  UpdateLessonRequest,
} from "../types/lessons";
import { courseKeys } from "./courses.query";
import { enrollmentKeys } from "./enrollments.query";

export const lessonKeys = {
  all: ["lessons"] as const,
  course: (courseId: string) =>
    [...lessonKeys.all, "course", courseId] as const,
  details: (courseId: string) =>
    [...lessonKeys.all, "detail", courseId] as const,
  detail: (courseId: string, lessonId: string) =>
    [...lessonKeys.all, "detail", courseId, lessonId] as const,
};

// Student
export function useCourseLessons(courseId: string | undefined) {
  return useQuery({
    queryKey: lessonKeys.course(courseId ?? ""),
    queryFn: () => lessonsApi.getCourseLessons(courseId!),
    enabled: Boolean(courseId),
  });
}

export function useLessonDetail(
  courseId: string | undefined,
  lessonId: string | undefined,
) {
  return useQuery({
    queryKey: lessonKeys.detail(courseId ?? "", lessonId ?? ""),
    queryFn: () => lessonsApi.getLessonById(courseId!, lessonId!),
    enabled: Boolean(courseId && lessonId && lessonId !== "new"),
  });
}

export function useToggleLessonCompletion(courseId: string) {
  const queryClient = useQueryClient();
  const queryKey = lessonKeys.course(courseId);

  return useMutation({
    mutationFn: ({
      lessonId,
      completed,
    }: {
      lessonId: string;
      completed: boolean;
    }) =>
      completed
        ? lessonsApi.markComplete(courseId, lessonId)
        : lessonsApi.unmarkComplete(courseId, lessonId),

    onMutate: async ({ lessonId, completed }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<CourseLessonsDto>(queryKey);

      if (previous) {
        const updatedLessons = previous.lessons.map((l) =>
          l.id === lessonId ? { ...l, isCompleted: completed } : l,
        );
        const completedLessons = updatedLessons.filter(
          (l) => l.isCompleted,
        ).length;

        queryClient.setQueryData<CourseLessonsDto>(queryKey, {
          ...previous,
          lessons: updatedLessons,
          completedLessons,
          isExamUnlocked:
            previous.totalLessons > 0 &&
            completedLessons === previous.totalLessons,
        });
      }

      return { previous };
    },

    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous);
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: enrollmentKeys.my() });
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
    },
  });
}

// Teacher
export function useCreateLesson(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateLessonRequest) =>
      lessonsApi.createLesson(courseId, payload),
    onSuccess: (createdLesson) => {
      queryClient.setQueryData(
        lessonKeys.detail(courseId, createdLesson.id),
        createdLesson,
      );
      queryClient.invalidateQueries({ queryKey: lessonKeys.course(courseId) });
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
      queryClient.invalidateQueries({
        queryKey: courseKeys.publishCheck(courseId),
      });
    },
  });
}

export function useUpdateLesson(courseId: string, lessonId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateLessonRequest) =>
      lessonsApi.updateLesson(courseId, lessonId, payload),
    onSuccess: (updatedLesson) => {
      queryClient.setQueryData(
        lessonKeys.detail(courseId, lessonId),
        updatedLesson,
      );
      queryClient.invalidateQueries({ queryKey: lessonKeys.course(courseId) });
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
      queryClient.invalidateQueries({
        queryKey: courseKeys.publishCheck(courseId),
      });
    },
  });
}

export function useDeleteLesson(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (lessonId: string) =>
      lessonsApi.deleteLesson(courseId, lessonId),
    onSuccess: (_data, lessonId) => {
      queryClient.removeQueries({
        queryKey: lessonKeys.detail(courseId, lessonId),
      });
      queryClient.invalidateQueries({ queryKey: lessonKeys.details(courseId) });
      queryClient.invalidateQueries({ queryKey: lessonKeys.course(courseId) });
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
      queryClient.invalidateQueries({
        queryKey: courseKeys.publishCheck(courseId),
      });
    },
  });
}

export function useReorderLessons(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ReorderLessonsRequest) =>
      lessonsApi.reorderLessons(courseId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: lessonKeys.details(courseId) });
      queryClient.invalidateQueries({ queryKey: lessonKeys.course(courseId) });
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
    },
  });
}
