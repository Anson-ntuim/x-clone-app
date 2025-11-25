import { apiClient } from "./apiClient";

export async function me() {
  const { data } = await apiClient.get(`/me`);
  return data;
}

export async function getUser(username: string) {
  const { data } = await apiClient.get(`/users/${username}`);
  return data;
}

export async function getUserPosts(
  username: string,
  params?: { limit?: number; cursor?: string }
) {
  const { data } = await apiClient.get(`/users/${username}/posts`, { params });
  return data;
}

export async function getUserReposts(
  username: string,
  params?: { limit?: number; cursor?: string }
) {
  const { data } = await apiClient.get(`/users/${username}/reposts`, {
    params,
  });
  return data;
}

export async function getUserReplies(
  username: string,
  params?: { limit?: number; cursor?: string }
) {
  const { data } = await apiClient.get(`/users/${username}/replies`, {
    params,
  });
  return data;
}

export async function getUserLikes(
  username: string,
  params?: { limit?: number; cursor?: string }
) {
  const { data } = await apiClient.get(`/users/${username}/likes`, {
    params,
  });
  return data;
}

export async function follow(username: string) {
  const { data } = await apiClient.post(`/users/${username}/follow`);
  return data;
}

export async function unfollow(username: string) {
  const { data } = await apiClient.delete(`/users/${username}/follow`);
  return data;
}

export async function updateUser(
  username: string,
  updates: { name?: string; bio?: string; bannerImage?: string; image?: string }
) {
  const { data } = await apiClient.patch(`/users/${username}`, updates);
  return data;
}

export async function getFollowers(username: string) {
  const { data } = await apiClient.get(`/users/${username}/followers`);
  return data;
}

export async function getFollowing(username: string) {
  const { data } = await apiClient.get(`/users/${username}/following`);
  return data;
}
