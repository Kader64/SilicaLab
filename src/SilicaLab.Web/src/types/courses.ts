export const COURSE_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;
export type CourseLevel = (typeof COURSE_LEVELS)[number];

export type CourseStatus = "Draft" | "Published" | "Unpublished" | "Suspended";
export type CoverType = "Gradient" | "Image";

export interface CategoryDto {
  id: string;
  name: string;
}

export interface CourseCoverData {
  coverType: CoverType;
  coverGradient?: string | null;
  coverIcon?: string | null;
  thumbnailUrl?: string | null;
}

export interface CourseSummaryDto extends CourseCoverData {
  id: string;
  title: string;
  description: string;
  category: string;
  teacher: string;
  level: CourseLevel;
  status: CourseStatus;
  lessons: number;
  createdAt: string;
}

export interface PagedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface CourseQueryParams {
  search?: string;
  category?: string;
  level?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}

export interface LessonOverviewDto {
  id: string;
  title: string;
  order: number;
  hasVideo: boolean;
}

export interface ExamOverviewDto {
  id: string;
  passMarkPercent: number;
  timeLimitMinutes: number | null;
  maxAttempts: number | null;
  questionCount: number;
}

export interface StudentCourseProgressDto {
  enrollmentId: string;
  enrolledAt: string;
  completedLessonsCount: number;
  completedLessonIds: string[];
  isExamUnlocked: boolean;
  hasPassedExam: boolean;
  certificateCode: string | null;
}

export interface CourseDetailsDto extends CourseCoverData {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  category: string;
  teacherId: string;
  teacher: string;
  level: CourseLevel;
  status: CourseStatus;
  suspensionReason: string | null;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  enrolledStudentsCount: number;
  lessons: LessonOverviewDto[];
  exam: ExamOverviewDto | null;
  studentProgress: StudentCourseProgressDto | null;
}

export interface EnrollResponseDto {
  enrollmentId: string;
  courseId: string;
  enrolledAt: string;
}

// Teacher
export interface TeacherCourseSummaryDto {
  id: string;
  title: string;
  category: string;
  level: CourseLevel;
  status: CourseStatus;
  suspensionReason: string | null;
  lessons: number;
  students: number;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface UpsertCourseRequest extends CourseCoverData {
  title: string;
  description: string;
  categoryId: string;
  level: CourseLevel;
}

export interface PublishChecklistItemDto {
  label: string;
  ok: boolean;
}

export interface CoursePublishCheckDto {
  courseId: string;
  status: CourseStatus;
  canPublish: boolean;
  checklist: PublishChecklistItemDto[];
}