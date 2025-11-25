import { useState, useEffect } from "react";
import { apiClient } from "@/services/apiClient";

export type NotificationType = "LIKE" | "REPOST" | "REPLY" | "FOLLOW" | "MENTION";

export type NotificationActor = {
  id: string;
  username: string;
  name: string | null;
  image: string | null;
};

export type NotificationItem = {
  type: NotificationType;
  postId: string | null;
  actors: NotificationActor[];
  actorCount: number;
  latestAt: string;
  isRead: boolean;
  post: {
    id: string;
    content: string;
    authorId: string;
    createdAt: string;
    media: Array<{ id: string; url: string }>;
  } | null;
  notificationIds: string[];
};

export function useNotifications() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = async (cursor?: string | null) => {
    try {
      const params = new URLSearchParams();
      if (cursor) params.set("cursor", cursor);
      params.set("limit", "20");

      const response = await apiClient.get<{
        items: NotificationItem[];
        nextCursor: string | null;
      }>(`/notifications?${params.toString()}`);

      if (cursor) {
        setNotifications((prev) => [...prev, ...response.data.items]);
      } else {
        setNotifications(response.data.items);
      }
      setNextCursor(response.data.nextCursor);
      // 計算未讀數量（只計算當前頁面的）
      const unread = response.data.items.filter((n) => !n.isRead).length;
      setUnreadCount(unread);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationIds: string[]) => {
    try {
      // 批量標記為已讀
      await Promise.all(
        notificationIds.map((id) => apiClient.patch(`/notifications/${id}/read`))
      );

      // 更新本地狀態
      setNotifications((prev) =>
        prev.map((notif) =>
          notif.notificationIds.some((id) => notificationIds.includes(id))
            ? { ...notif, isRead: true }
            : notif
        )
      );

      // 更新未讀數量
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  return {
    notifications,
    loading,
    nextCursor,
    unreadCount,
    fetchMore: () => fetchNotifications(nextCursor),
    markAsRead,
    refresh: () => fetchNotifications(),
  };
}

