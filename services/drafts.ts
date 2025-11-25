import { apiClient } from "./apiClient";

export type Draft = {
  id: string;
  authorId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  media: Array<{
    id: string;
    url: string;
    width?: number | null;
    height?: number | null;
    mimeType?: string | null;
  }>;
};

/**
 * 儲存草稿（建立或更新）
 */
export async function saveDraft(content: string, mediaIds: string[] = []) {
  const { data } = await apiClient.post<{ draft: Draft }>("/drafts", {
    content,
    mediaIds,
  });
  return data;
}

/**
 * 取得當前用戶的所有草稿
 */
export async function getDrafts() {
  const { data } = await apiClient.get<{ drafts: Draft[] }>("/drafts");
  return data;
}

/**
 * 取得單個草稿
 */
export async function getDraft(id: string) {
  const { data } = await apiClient.get<{ draft: Draft }>(`/drafts/${id}`);
  return data;
}

/**
 * 刪除草稿
 */
export async function deleteDraft(id: string) {
  const { data } = await apiClient.delete<{ success: boolean }>(
    `/drafts/${id}`
  );
  return data;
}

