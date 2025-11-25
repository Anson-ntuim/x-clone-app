import { apiClient } from "./apiClient";

export async function toggleLike(postId: string, currentlyLiked: boolean) {
  if (currentlyLiked) {
    const { data } = await apiClient.delete(`/posts/${postId}/likes`);
    return data;
  } else {
    const { data } = await apiClient.post(`/posts/${postId}/likes`);
    return data;
  }
}
