import { apiClient } from "./apiClient";

export async function uploadImage(
  file: File
): Promise<{ url: string; size: number; type: string }> {
  const formData = new FormData();
  formData.append("file", file);

  const { data } = await apiClient.post("/upload/image", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return data;
}
