"use client";

import { useRouter } from "next/navigation";
import { useNotifications } from "@/hooks/useNotifications";
import { Heart, RotateCcw, MessageCircle, UserPlus, AtSign } from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";

function getNotificationIcon(type: string) {
  switch (type) {
    case "LIKE":
      return <Heart className="h-5 w-5 fill-red-500 text-red-500" />;
    case "REPOST":
      return <RotateCcw className="h-5 w-5 text-green-500" />;
    case "REPLY":
      return <MessageCircle className="h-5 w-5 text-blue-500" />;
    case "FOLLOW":
      return <UserPlus className="h-5 w-5 text-blue-500" />;
    case "MENTION":
      return <AtSign className="h-5 w-5 text-purple-500" />;
    default:
      return null;
  }
}

function getNotificationText(type: string, actorCount: number) {
  switch (type) {
    case "LIKE":
      return actorCount === 1
        ? "按讚了你的貼文"
        : `${actorCount} 人按讚了你的貼文`;
    case "REPOST":
      return actorCount === 1
        ? "轉發了你的貼文"
        : `${actorCount} 人轉發了你的貼文`;
    case "REPLY":
      return actorCount === 1
        ? "回覆了你的貼文"
        : `${actorCount} 人回覆了你的貼文`;
    case "FOLLOW":
      return actorCount === 1
        ? "開始追蹤你"
        : `${actorCount} 人開始追蹤你`;
    case "MENTION":
      return actorCount === 1
        ? "在貼文中提及你"
        : `${actorCount} 人在貼文中提及你`;
    default:
      return "";
  }
}

function formatTimeAgo(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "剛剛";
  if (diffMins < 60) return `${diffMins}分鐘前`;
  if (diffHours < 24) return `${diffHours}小時前`;
  if (diffDays < 7) return `${diffDays}天前`;
  return date.toLocaleDateString("zh-TW");
}

export default function NotificationsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const {
    notifications,
    loading,
    nextCursor,
    fetchMore,
    markAsRead,
  } = useNotifications();
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [mounted, setMounted] = useState(false);

  // 確保只在客戶端執行
  useEffect(() => {
    setMounted(true);
  }, []);

  // 標記已讀後，觸發頁面重新載入以更新未讀數量（可以通過事件或 context 優化）
  useEffect(() => {
    if (!mounted) return;
    
    // 當頁面可見時，觸發 window 事件來更新 Sidebar 的未讀數量
    const handleVisibilityChange = () => {
      if (typeof window !== "undefined" && !document.hidden) {
        window.dispatchEvent(new Event("notificationUpdated"));
      }
    };
    
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
      return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
    }
  }, [mounted]);

  // 如果未登入，導向登入頁（只在客戶端執行）
  useEffect(() => {
    if (mounted && !session) {
      router.push("/signin");
    }
  }, [mounted, session, router]);

  // 如果未登入或未掛載，顯示載入中
  if (!mounted || !session) {
    return (
      <div className="mx-auto max-w-2xl border-x p-4 dark:border-gray-800">
        <h1 className="mb-4 text-2xl font-bold">通知</h1>
        <div className="p-4 text-center text-gray-500">載入中...</div>
      </div>
    );
  }

  const handleNotificationClick = async (
    notificationIds: string[],
    postId: string | null,
    type: string
  ) => {
    // 標記為已讀
    await markAsRead(notificationIds);

    // 觸發 window 事件來更新 Sidebar 的未讀數量
    window.dispatchEvent(new Event("notificationUpdated"));

    // 跳轉到對應頁面
    if (postId) {
      router.push(`/post/${postId}`);
    } else if (type === "FOLLOW") {
      // FOLLOW 類型可以跳轉到第一個 actor 的個人頁面
      const firstActor = notifications.find(
        (n) => n.notificationIds[0] === notificationIds[0]
      )?.actors[0];
      if (firstActor) {
        router.push(`/profiles/${firstActor.username}`);
      }
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl border-x p-4 dark:border-gray-800">
        <h1 className="mb-4 text-2xl font-bold">通知</h1>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse rounded-lg border p-4">
              <div className="flex gap-3">
                <div className="h-10 w-10 rounded-full bg-gray-300"></div>
                <div className="flex-1">
                  <div className="h-4 w-32 rounded bg-gray-300"></div>
                  <div className="mt-2 h-4 w-48 rounded bg-gray-300"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl border-x p-4 dark:border-gray-800">
      <h1 className="mb-4 text-2xl font-bold">通知</h1>

      {notifications.length === 0 ? (
        <div className="py-12 text-center text-gray-500">
          <p>目前沒有通知</p>
        </div>
      ) : (
        <div className="space-y-1">
          {notifications.map((notif, index) => {
            const isUnread = !notif.isRead;
            const mainActor = notif.actors[0];
            const actorImageError = imageErrors[mainActor.id] || false;

            return (
              <button
                key={`${notif.type}_${notif.postId}_${index}`}
                onClick={() =>
                  handleNotificationClick(
                    notif.notificationIds,
                    notif.postId,
                    notif.type
                  )
                }
                className={`w-full rounded-lg border p-4 text-left transition-colors hover:bg-gray-50 dark:hover:bg-gray-800 ${
                  isUnread
                    ? "bg-blue-50 dark:bg-blue-900/20"
                    : "bg-white dark:bg-gray-900"
                } dark:border-gray-800`}
              >
                <div className="flex gap-3">
                  {/* 動作用戶頭像 */}
                  <div className="flex-shrink-0">
                    {mainActor.image && !actorImageError ? (
                      <img
                        src={mainActor.image}
                        alt={mainActor.name || mainActor.username}
                        className="h-10 w-10 rounded-full object-cover"
                        onError={() =>
                          setImageErrors((prev) => ({
                            ...prev,
                            [mainActor.id]: true,
                          }))
                        }
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-300 text-sm font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                        {(mainActor.name || mainActor.username || "U")
                          .slice(0, 1)
                          .toUpperCase()}
                      </div>
                    )}
                  </div>

                  {/* 通知內容 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2">
                      <div className="mt-0.5">{getNotificationIcon(notif.type)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className="font-semibold truncate">
                            {mainActor.name || mainActor.username}
                          </span>
                          {notif.actorCount > 1 && (
                            <span className="text-gray-500 dark:text-gray-400">
                              和其他 {notif.actorCount - 1} 人
                            </span>
                          )}
                          <span className="text-gray-500 dark:text-gray-400">
                            {getNotificationText(notif.type, notif.actorCount)}
                          </span>
                        </div>

                        {/* 貼文預覽 */}
                        {notif.post && (
                          <div className="mt-2 rounded-lg border bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800">
                            <p className="line-clamp-2 text-sm text-gray-700 dark:text-gray-300">
                              {notif.post.content}
                            </p>
                            {notif.post.media && notif.post.media.length > 0 && (
                              <div className="mt-2 text-xs text-gray-500">
                                📷 {notif.post.media.length} 張圖片
                              </div>
                            )}
                          </div>
                        )}

                        {/* 時間 */}
                        <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          {formatTimeAgo(notif.latestAt)}
                        </div>
                      </div>

                      {/* 未讀標記 */}
                      {isUnread && (
                        <div className="h-2 w-2 rounded-full bg-blue-500 flex-shrink-0 mt-2"></div>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* 載入更多 */}
      {nextCursor && (
        <div className="mt-4 text-center">
          <button
            onClick={() => fetchMore()}
            className="rounded-full border px-4 py-2 text-sm hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
          >
            載入更多
          </button>
        </div>
      )}
    </div>
  );
}
