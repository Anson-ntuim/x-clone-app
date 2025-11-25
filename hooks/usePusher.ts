"use client";

import { useEffect, useRef } from "react";
import PusherClient from "pusher-js";

// Pusher 客戶端實例（用於前端訂閱事件）
let pusherClient: PusherClient | null = null;
let hasWarned = false; // 標誌：是否已經警告過

function getPusherClient(): PusherClient | null {
  // 如果已經初始化，直接返回
  if (pusherClient) {
    return pusherClient;
  }

  // 檢查環境變數（在客戶端使用 NEXT_PUBLIC_ 前綴）
  const key = process.env.NEXT_PUBLIC_PUSHER_KEY;
  const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "ap1";

  // 如果沒有配置 Pusher，返回 null（不影響主要功能）
  if (!key) {
    // 靜默返回，不顯示警告
    return null;
  }

  // 初始化 Pusher 客戶端實例
  pusherClient = new PusherClient(key, {
    cluster,
    // 使用加密連接
    forceTLS: true,
    // 啟用自動重連
    enabledTransports: ['ws', 'wss'],
  });

  // 添加連接錯誤處理
  pusherClient.connection.bind('error', (err: any) => {
    console.error('[Pusher] Connection error:', err);
  });

  pusherClient.connection.bind('disconnected', () => {
    console.warn('[Pusher] Disconnected');
  });

  pusherClient.connection.bind('connected', () => {
    console.log('[Pusher] Connected successfully');
  });

  return pusherClient;
}

type PostUpdateEvent = {
  likeCount?: number;
  replyCount?: number;
  isLiked?: boolean;
  repostCount?: number;
  isReposted?: boolean;
};

type UsePostUpdateOptions = {
  postId: string;
  onLikeUpdate?: (data: { likeCount: number; isLiked?: boolean }) => void;
  onReplyUpdate?: (data: { replyCount: number }) => void;
  onRepostUpdate?: (
    data: { repostCount: number; isReposted?: boolean }
  ) => void;
};

/**
 * 訂閱貼文更新事件的 Hook
 */
export function usePostUpdate({
  postId,
  onLikeUpdate,
  onReplyUpdate,
  onRepostUpdate,
}: UsePostUpdateOptions) {
  const channelRef = useRef<any>(null);

  useEffect(() => {
    const pusher = getPusherClient();
    if (!pusher) {
      return; // Pusher 未配置，靜默失敗
    }

    // 訂閱該貼文的頻道
    const channel = pusher.subscribe(`post-${postId}`);
    channelRef.current = channel;

    // 監聽按讚事件
    if (onLikeUpdate) {
      channel.bind("like", (data: PostUpdateEvent) => {
        if (data.likeCount !== undefined) {
          onLikeUpdate({
            likeCount: data.likeCount,
            isLiked: data.isLiked,
          });
        }
      });
    }

    // 監聽回覆事件
    if (onReplyUpdate) {
      channel.bind("reply", (data: PostUpdateEvent) => {
        if (data.replyCount !== undefined) {
          onReplyUpdate({
            replyCount: data.replyCount,
          });
        }
      });
    }

    // 監聽轉發事件
    if (onRepostUpdate) {
      channel.bind("repost", (data: PostUpdateEvent) => {
        if (data.repostCount !== undefined) {
          onRepostUpdate({
            repostCount: data.repostCount,
            isReposted: data.isReposted,
          });
        }
      });
    }

    // 清理函數：取消訂閱
    return () => {
      if (channel) {
        channel.unbind_all();
        pusher.unsubscribe(`post-${postId}`);
      }
    };
  }, [postId, onLikeUpdate, onReplyUpdate, onRepostUpdate]);
}

