import { apiClient } from "./apiClient";

export async function listReplies(
  postId: string,
  params?: { limit?: number; cursor?: string }
) {
  const { data } = await apiClient.get(`/posts/${postId}/replies`, { params });
  return data;
}

export async function createReply(postId: string, body: { content: string }) {
  const { data } = await apiClient.post(`/posts/${postId}/replies`, body);
  return data;
}
