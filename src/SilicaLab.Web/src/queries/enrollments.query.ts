import { useQuery } from "@tanstack/react-query";
import { enrollmentsApi } from "../api/enrollments.api";

export const enrollmentKeys = {
  all: ["enrollments"] as const,
  my: () => [...enrollmentKeys.all, "my"] as const,
};

export function useMyEnrollments() {
  return useQuery({
    queryKey: enrollmentKeys.my(),
    queryFn: enrollmentsApi.getMyEnrollments,
  });
}