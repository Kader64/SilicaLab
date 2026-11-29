import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { coursesApi } from "../api/courses.api";
import type { CourseQueryParams } from "../types/courses";

export const courseKeys = {
  all: ["courses"] as const,
  categories: () => [...courseKeys.all, "categories"] as const,
  lists: () => [...courseKeys.all, "list"] as const,
  list: (params: CourseQueryParams) => [...courseKeys.lists(), params] as const,
  details: () => [...courseKeys.all, "detail"] as const,
  detail: (id: string) => [...courseKeys.details(), id] as const,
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