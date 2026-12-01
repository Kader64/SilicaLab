import type { CourseCoverData } from "./courses";

export type AttemptStatus = "InProgress" | "Submitted" | "Expired" | "Cancelled";

export interface ExamAttemptSummaryDto {
  attemptId: string;
  status: AttemptStatus;
  startedAt: string;
  expiresAt: string | null;
  submittedAt: string | null;
  passMarkPercent: number;
  scorePercent: number | null;
  passed: boolean | null;
  certificateCode: string | null;
}

export interface StudentExamOverviewDto extends CourseCoverData {
  examId: string;
  courseId: string;
  courseTitle: string;
  passMarkPercent: number;
  timeLimitMinutes: number | null;
  maxAttempts: number | null;
  maxFocusLosses: number;
  activeQuestionsCount: number;
  isUnlocked: boolean;
  completedLessons: number;
  totalLessons: number;
  attemptsUsed: number;
  remainingAttempts: number | null;
  canStartNewAttempt: boolean;
  activeAttemptId: string | null;
  hasPassed: boolean;
  certificateCode: string | null;
  attempts: ExamAttemptSummaryDto[];
}

export interface ExamAnswerOptionDto {
  answerId: string;
  text: string;
}

export interface ExamQuestionDto {
  questionId: string;
  text: string;
  selectedAnswerId: string | null;
  answers: ExamAnswerOptionDto[];
}

export interface ActiveExamAttemptDto {
  attemptId: string;
  examId: string;
  courseId: string;
  courseTitle: string;
  status: AttemptStatus;
  startedAt: string;
  expiresAt: string | null;
  passMarkPercent: number;
  focusLossCount: number;
  maxFocusLosses: number;
  questions: ExamQuestionDto[];
}

export interface SaveAttemptAnswerRequest {
  questionId: string;
  selectedAnswerId: string | null;
}

export interface FocusLossResponseDto {
  attemptId: string;
  focusLossCount: number;
  maxFocusLosses: number;
  isCancelled: boolean;
}

export interface ExamAttemptResultDto {
  attemptId: string;
  courseId: string;
  status: AttemptStatus;
  startedAt: string;
  submittedAt: string | null;
  passMarkPercent: number;
  correctAnswers: number;
  totalQuestions: number;
  scorePercent: number;
  passed: boolean;
  certificateCode: string | null;
}

