export interface MyCertificateDto {
  id: string;
  code: string;
  courseId: string;
  studentName: string;
  courseTitle: string;
  teacherName: string;
  scorePercent: number;
  issuedAt: string;
  isRevoked: boolean;
  revokedAt: string | null;
  revocationReason: string | null;
}

export interface CertificateVerificationDto {
  code: string;
  isValid: boolean;
  studentName: string;
  courseTitle: string;
  teacherName: string;
  scorePercent: number;
  issuedAt: string;
  isRevoked: boolean;
  revokedAt: string | null;
  revocationReason: string | null;
}