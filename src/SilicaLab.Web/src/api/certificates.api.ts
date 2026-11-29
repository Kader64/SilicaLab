import type {
  CertificateVerificationDto,
  MyCertificateDto,
} from "../types/certificates";
import { api } from "./client";

export const certificatesApi = {
  getMy: () =>
    api.get<MyCertificateDto[]>("/certificates/my").then((r) => r.data),

  verify: (code: string) =>
    api
      .get<CertificateVerificationDto>(
        `/certificates/verify/${encodeURIComponent(code.trim().toUpperCase())}`,
      )
      .then((r) => r.data),

  downloadPdf: async (code: string) => {
    const normalized = code.trim().toUpperCase();
    const response = await api.get<Blob>(
      `/certificates/${encodeURIComponent(normalized)}/pdf`,
      { responseType: "blob" },
    );

    const blobUrl = URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = `SilicaLab-Certificate-${normalized}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(blobUrl);
  },
};