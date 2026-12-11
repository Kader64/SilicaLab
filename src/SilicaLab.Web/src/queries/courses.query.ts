import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { coursesApi } from "../api/courses.api";
import type { CourseQueryParams, UpsertCourseRequest } from "../types/courses";

export const courseKeys = {
  all: ["courses"] as const,
  categories: () => [...courseKeys.all, "categories"] as const,
  lists: () => [...courseKeys.all, "list"] as const,
  list: (params: CourseQueryParams) => [...courseKeys.lists(), params] as const,
  details: () => [...courseKeys.all, "detail"] as const,
  detail: (id: string) => [...courseKeys.details(), id] as const,
  teacherList: () => [...courseKeys.all, "teacher"] as const,
  publishCheck: (id: string) =>
    [...courseKeys.detail(id), "publish-check"] as const,
};

export function useCategories() {
  return useQuery({
    queryKey: courseKeys.categories(),
    queryFn: coursesApi.getCategories,
    staleTime: 10 * 60 * 1000,
  });
}

export function useCourses(params: CourseQueryParams) {
  return useQuery({
    queryKey: courseKeys.list(params),
    queryFn: () => coursesApi.getCourses(params),
    placeholderData: keepPreviousData,
  });
}

export function useCourseDetails(courseId?: string) {
  return useQuery({
    queryKey: courseKeys.detail(courseId ?? ""),
    queryFn: () => coursesApi.getCourseById(courseId!),
    enabled: Boolean(courseId),
  });
}

export function useEnrollInCourse(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => coursesApi.enroll(courseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
      queryClient.invalidateQueries({ queryKey: ["enrollments"] });
    },
  });
}

// teacher
export function useTeacherCourses() {
  return useQuery({
    queryKey: courseKeys.teacherList(),
    queryFn: coursesApi.getTeacherCourses,
  });
}

export function useCoursePublishCheck(courseId?: string) {
  return useQuery({
    queryKey: courseKeys.publishCheck(courseId ?? ""),
    queryFn: () => coursesApi.getPublishCheck(courseId!),
    enabled: Boolean(courseId),
  });
}

export function useCreateCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpsertCourseRequest) =>
      coursesApi.createCourse(payload),
    onSuccess: (created) => {
      queryClient.setQueryData(courseKeys.detail(created.id), created);
      queryClient.invalidateQueries({ queryKey: courseKeys.teacherList() });
    },
  });
}

export function useUpdateCourse(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpsertCourseRequest) =>
      coursesApi.updateCourse(courseId, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(courseKeys.detail(courseId), updated);
      queryClient.invalidateQueries({ queryKey: courseKeys.teacherList() });
      queryClient.invalidateQueries({ queryKey: courseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: courseKeys.publishCheck(courseId) });
    },
  });
}

export function usePublishCourse(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => coursesApi.publishCourse(courseId),
    onSuccess: (updated) => {
      queryClient.setQueryData(courseKeys.detail(courseId), updated);
      queryClient.invalidateQueries({ queryKey: courseKeys.teacherList() });
      queryClient.invalidateQueries({ queryKey: courseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: courseKeys.publishCheck(courseId)});
    },
  });
}

export function useUnpublishCourse(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => coursesApi.unpublishCourse(courseId),
    onSuccess: (updated) => {
      queryClient.setQueryData(courseKeys.detail(courseId), updated);
      queryClient.invalidateQueries({ queryKey: courseKeys.teacherList() });
      queryClient.invalidateQueries({ queryKey: courseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: courseKeys.publishCheck(courseId) });
    },
  });
}
