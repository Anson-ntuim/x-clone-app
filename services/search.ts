import { apiClient } from "./apiClient";

export async function search(params: {
  q: string;
  limit?: number;
  cursor?: string;
}) {
  const { data } = await apiClient.get("/search", { params });
  return data;
}

export async function getTrendingPosts(params?: { limit?: number }) {
  const { data } = await apiClient.get("/trending", { params });
  return data;
}
