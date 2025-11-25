import { apiClient } from "./apiClient";

export async function toggleRepost(postId: string, currentlyReposted: boolean) {
  if (currentlyReposted) {
    const { data } = await apiClient.delete(`/posts/${postId}/reposts`);
    return data;
  } else {
    const { data } = await apiClient.post(`/posts/${postId}/reposts`);
    return data;
  }
}
