import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { examsApi } from "../api/exams.api";
import type { SaveAttemptAnswerRequest } from "../types/exams";
import { courseKeys } from "./courses.query";
import { enrollmentKeys } from "./enrollments.query";
import { lessonKeys } from "./lesson.query";

export const examKeys = {
  all: ["exams"] as const,
  overview: (courseId: string) =>
    [...examKeys.all, "overview", courseId] as const,
  attempt: (attemptId: string) =>
    [...examKeys.all, "attempt", attemptId] as const,
};

export function useExamOverview(courseId: string | undefined) {
  return useQuery({
    queryKey: examKeys.overview(courseId ?? ""),
    queryFn: () => examsApi.getOverview(courseId!),
    enabled: Boolean(courseId),
  });
}

export function useStartOrResumeAttempt(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => examsApi.startOrResumeAttempt(courseId),
    onSuccess: (attempt) => {
      queryClient.setQueryData(examKeys.attempt(attempt.attemptId), attempt);
      queryClient.invalidateQueries({ queryKey: examKeys.overview(courseId) });
    },
  });
}

export function useSaveAttemptAnswer(attemptId: string) {
  return useMutation({
    mutationFn: (payload: SaveAttemptAnswerRequest) =>
      examsApi.saveAnswer(attemptId, payload),
  });
}

export function useRecordFocusLoss(attemptId: string, courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => examsApi.recordFocusLoss(attemptId),
    onSuccess: (res) => {
      if (res.isCancelled) {
        queryClient.invalidateQueries({
          queryKey: examKeys.overview(courseId),
        });
        queryClient.invalidateQueries({ queryKey: enrollmentKeys.my() });
      }
    },
  });
}

export function useAbandonAttempt(attemptId: string, courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => examsApi.abandonAttempt(attemptId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: examKeys.overview(courseId) });
      queryClient.invalidateQueries({ queryKey: enrollmentKeys.my() });
    },
  });
}

export function useSubmitAttempt(attemptId: string, courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => examsApi.submitAttempt(attemptId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: examKeys.overview(courseId) });
      queryClient.invalidateQueries({ queryKey: enrollmentKeys.my() });
      queryClient.invalidateQueries({ queryKey: lessonKeys.course(courseId) });
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
      queryClient.invalidateQueries({ queryKey: ["certificates"] });
    },
  });
}
