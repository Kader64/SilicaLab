import type { MyEnrollmentDto } from "../types/enrollments";
import { api } from "./client";

export const enrollmentsApi = {
  getMyEnrollments: () =>
    api.get<MyEnrollmentDto[]>("/enrollments/my").then((r) => r.data),
};