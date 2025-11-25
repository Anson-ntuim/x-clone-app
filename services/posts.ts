import { apiClient } from "./apiClient";

export async function listPosts(params?: {
  feed?: "all" | "following";
  cursor?: string;
  limit?: number;
}) {
  const { data } = await apiClient.get("/posts", { params });
  return data;
}

export async function createPost(body: {
  content: string;
  mediaIds?: string[];
  authorId?: string;
}) {
  const { data } = await apiClient.post("/posts", body);
  return data;
}

export async function deletePost(postId: string) {
  const { data } = await apiClient.delete(`/posts/${postId}`);
  return data;
}
