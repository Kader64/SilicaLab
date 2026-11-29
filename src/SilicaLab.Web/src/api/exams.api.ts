import type {
  ActiveExamAttemptDto,
  ExamAttemptResultDto,
  FocusLossResponseDto,
  SaveAttemptAnswerRequest,
  StudentExamOverviewDto,
} from "../types/exams.ts";
import { api } from "./client.ts";

export const examsApi = {
  getOverview: (courseId: string) =>
    api
      .get<StudentExamOverviewDto>(`/courses/${courseId}/exam`)
      .then((r) => r.data),

  startOrResumeAttempt: (courseId: string) =>
    api
      .post<ActiveExamAttemptDto>(`/courses/${courseId}/exam/attempts`)
      .then((r) => r.data),

  getAttemptState: (attemptId: string) =>
    api
      .get<ActiveExamAttemptDto>(`/exam-attempts/${attemptId}`)
      .then((r) => r.data),

  saveAnswer: (attemptId: string, payload: SaveAttemptAnswerRequest) =>
    api
      .put<void>(`/exam-attempts/${attemptId}/answers`, payload)
      .then((r) => r.data),

  recordFocusLoss: (attemptId: string) =>
    api
      .post<FocusLossResponseDto>(`/exam-attempts/${attemptId}/focus-loss`)
      .then((r) => r.data),

  abandonAttempt: (attemptId: string) =>
    api
      .post<ExamAttemptResultDto>(`/exam-attempts/${attemptId}/abandon`)
      .then((r) => r.data),

  submitAttempt: (attemptId: string) =>
    api
      .post<ExamAttemptResultDto>(`/exam-attempts/${attemptId}/submit`)
      .then((r) => r.data),
};
