import type { CourseCoverData, CourseLevel } from "./courses";

export interface MyEnrollmentDto extends CourseCoverData {
  enrollmentId: string;
  courseId: string;
  title: string;
  category: string;
  teacher: string;
  level: CourseLevel;
  totalLessons: number;
  completedLessons: number;
  isExamUnlocked: boolean;
  hasPassedExam: boolean;
  certificateCode: string | null;
  enrolledAt: string;
}