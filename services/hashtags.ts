import { apiClient } from "./apiClient";

export async function getHashtagPosts(tag: string, params?: { limit?: number; cursor?: string }) {
  const path = `/hashtags/${encodeURIComponent(tag)}/posts`;
  const { data } = await apiClient.get(path, { params });
  return data as { items: any[]; nextCursor: string | null };
}


