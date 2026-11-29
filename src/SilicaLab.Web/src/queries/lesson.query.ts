import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { lessonsApi } from "../api/lesson.api";
import type { CourseLessonsDto } from "../types/lessons";
import { courseKeys } from "./courses.query";
import { enrollmentKeys } from "./enrollments.query";

export const lessonKeys = {
  all: ["lessons"] as const,
  course: (courseId: string) =>
    [...lessonKeys.all, "course", courseId] as const,
};

export function useCourseLessons(courseId: string | undefined) {
  return useQuery({
    queryKey: lessonKeys.course(courseId ?? ""),
    queryFn: () => lessonsApi.getCourseLessons(courseId!),
    enabled: Boolean(courseId),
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
