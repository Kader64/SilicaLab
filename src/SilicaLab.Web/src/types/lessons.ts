export interface LessonDetailDto {
  id: string;
  courseId: string;
  title: string;
  order: number;
  content: string;
  videoUrl: string | null;
  isCompleted: boolean;
}

export interface CourseLessonsDto {
  courseId: string;
  courseTitle: string;
  totalLessons: number;
  completedLessons: number;
  isExamUnlocked: boolean;
  hasPassedExam: boolean;
  lessons: LessonDetailDto[];
}

export interface LessonCompletionDto {
  lessonId: string;
  isCompleted: boolean;
  completedLessons: number;
  totalLessons: number;
  isExamUnlocked: boolean;
}

export interface CreateLessonRequest {
  title: string;
  content: string;
  videoUrl?: string | null;
}

export interface UpdateLessonRequest {
  title: string;
  content: string;
  videoUrl?: string | null;
}

export interface ReorderLessonsRequest {
  lessonIds: string[];
}