"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { apiClient } from "@/services/apiClient";
import { useRouter } from "next/navigation";

export interface CurrentUser {
  id: string;
  username: string;
  name: string | null;
  email: string | null;
  image: string | null;
  bio: string | null;
  bannerImage: string | null;
}

export function useCurrentUser() {
  const { data: session, status, update } = useSession();
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // 從資料庫獲取最新用戶資料
  const fetchUser = useCallback(async () => {
    if (status !== "authenticated" || !session?.user?.id) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.get("/me");
      setUser(response.data.user);
    } catch (err: any) {
      console.error("[useCurrentUser] Failed to fetch user:", err);
      if (err?.response?.status === 404) {
        // 尚未完成 onboarding，導向設定頁
        router.push("/onboarding");
        return;
      }
      setError(err);
      // 如果 API 失敗，使用 session 的資料作為 fallback
      if (session?.user) {
        setUser({
          id: session.user.id,
          username: session.user.username || "",
          name: session.user.name || null,
          email: session.user.email || null,
          image: session.user.image || null,
          bio: null,
          bannerImage: null,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [status, session?.user?.id, router]);

  // 當 session 改變時重新獲取用戶資料
  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  // 手動刷新用戶資料（例如更新頭像後）
  const refresh = useCallback(async () => {
    await fetchUser();
    // 同時更新 session，確保一致性
    await update();
  }, [fetchUser, update]);

  return {
    user,
    loading,
    error,
    refresh,
    // 便利屬性
    image: user?.image || session?.user?.image || null,
    name: user?.name || session?.user?.name || null,
    username: user?.username || session?.user?.username || null,
    bio: user?.bio || null,
    bannerImage: user?.bannerImage || null,
  };
}
