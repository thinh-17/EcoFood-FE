import { apiClient, unwrapData } from "../../../services/apiClient.js";

// POST /api/v1/files — generic image upload shared by tenant logo and
// product image fields (see FileStorageService/FileController on the
// backend). Axios sets the multipart boundary/Content-Type itself from the
// FormData instance; never set it manually here. Resolves to
// { fileId, url } — fileId is what the caller stores back onto its own
// logoUrl/imageUrl-style field, url is for immediate local preview.
export async function uploadFile(file) {
  const body = new FormData();
  body.append("file", file);
  const response = await apiClient.post("/api/v1/files", body);
  return unwrapData(response);
}
