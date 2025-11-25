import Pusher from "pusher";

// Pusher 伺服器端實例（用於後端推送事件）
let pusherServer: Pusher | null = null;
let hasWarned = false; // 標誌：是否已經警告過

export function getPusherServer(): Pusher | null {
  // 如果已經初始化，直接返回
  if (pusherServer) {
    return pusherServer;
  }

  // 檢查環境變數
  const appId = process.env.PUSHER_APP_ID;
  const key = process.env.PUSHER_KEY;
  const secret = process.env.PUSHER_SECRET;
  const cluster = process.env.PUSHER_CLUSTER || "ap1";

  // 如果沒有配置 Pusher，返回 null（不影響主要功能）
  if (!appId || !key || !secret) {
    // 靜默返回，不顯示警告
    return null;
  }

  // 初始化 Pusher 伺服器端實例
  pusherServer = new Pusher({
    appId,
    key,
    secret,
    cluster,
    useTLS: true,
  });

  return pusherServer;
}

/**
 * 推送貼文更新事件（按讚、回覆等）
 */
export async function triggerPostUpdate(
  postId: string,
  eventType: "like" | "reply" | "repost",
  data: {
    likeCount?: number;
    replyCount?: number;
    isLiked?: boolean;
    repostCount?: number;
    isReposted?: boolean;
  }
): Promise<void> {
  const pusher = getPusherServer();
  if (!pusher) {
    return; // Pusher 未配置，靜默失敗
  }

  try {
    await pusher.trigger(`post-${postId}`, eventType, data);
  } catch (error) {
    console.error("[Pusher] Failed to trigger post update:", error);
    // 不拋出錯誤，避免影響主要功能
  }
}

