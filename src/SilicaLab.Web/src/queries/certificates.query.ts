import { useMutation, useQuery } from "@tanstack/react-query";
import { certificatesApi } from "../api/certificates.api";

export const certificateKeys = {
  all: ["certificates"] as const,
  my: () => [...certificateKeys.all, "my"] as const,
  verify: (code: string) =>
    [...certificateKeys.all, "verify", code.trim().toUpperCase()] as const,
};

export function useMyCertificates() {
  return useQuery({
    queryKey: certificateKeys.my(),
    queryFn: certificatesApi.getMy,
  });
}

export function useVerifyCertificate(code: string | undefined) {
  return useQuery({
    queryKey: certificateKeys.verify(code ?? ""),
    queryFn: () => certificatesApi.verify(code!),
    enabled: Boolean(code?.trim()),
    retry: false,
  });
}

export function useDownloadCertificatePdf() {
  return useMutation({
    mutationFn: (code: string) => certificatesApi.downloadPdf(code),
  });
}