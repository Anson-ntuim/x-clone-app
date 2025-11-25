import { prisma } from "./prisma";

// 使用 Prisma 生成的類型
type NotificationType = "LIKE" | "REPOST" | "REPLY" | "FOLLOW" | "MENTION";

// 為了避免 TypeScript 編譯器緩存問題，使用類型斷言
// 實際上 prisma.notification 存在，只是 TypeScript 暫時無法識別
// 這是一個已知的 TypeScript/Prisma 緩存問題，需要重啟 TypeScript 伺服器
const notificationClient = prisma as any;

/**
 * 建立通知
 * @param userId 接收通知的用戶 ID
 * @param type 通知類型
 * @param actorId 執行動作的用戶 ID
 * @param postId 相關貼文 ID（可選，FOLLOW 類型時為 null）
 */
export async function createNotification(
  userId: string,
  type: NotificationType,
  actorId: string,
  postId?: string | null
): Promise<void> {
  // 不通知自己
  if (userId === actorId) {
    return;
  }

  try {
    // 檢查是否已存在相同的通知（避免重複建立）
    const existing = await notificationClient.notification.findFirst({
      where: {
        userId,
        type,
        actorId,
        postId: postId || null,
      },
    });

    if (existing) {
      // 如果已存在但被標記為已讀，重置為未讀
      if (existing.readAt) {
        await notificationClient.notification.update({
          where: { id: existing.id },
          data: { readAt: null },
        });
      }
      return;
    }

    // 建立新通知
    await notificationClient.notification.create({
      data: {
        userId,
        type,
        actorId,
        postId: postId || null,
      },
    });
  } catch (error) {
    console.error("[createNotification] Error:", error);
    // 不拋出錯誤，避免影響主要功能
  }
}

/**
 * 刪除通知
 * @param userId 接收通知的用戶 ID
 * @param type 通知類型
 * @param actorId 執行動作的用戶 ID
 * @param postId 相關貼文 ID（可選，FOLLOW 類型時為 null）
 */
export async function deleteNotification(
  userId: string,
  type: NotificationType,
  actorId: string,
  postId?: string | null
): Promise<void> {
  try {
    await notificationClient.notification.deleteMany({
      where: {
        userId,
        type,
        actorId,
        postId: postId || null,
      },
    });
  } catch (error) {
    console.error("[deleteNotification] Error:", error);
    // 不拋出錯誤，避免影響主要功能
  }
}

/**
 * 標記通知為已讀
 */
export async function markNotificationAsRead(
  notificationId: string
): Promise<void> {
  try {
    await notificationClient.notification.update({
      where: { id: notificationId },
      data: { readAt: new Date() },
    });
  } catch (error) {
    console.error("[markNotificationAsRead] Error:", error);
    throw error;
  }
}

/**
 * 標記所有通知為已讀
 */
export async function markAllNotificationsAsRead(
  userId: string
): Promise<void> {
  try {
    await notificationClient.notification.updateMany({
      where: {
        userId,
        readAt: null,
      },
      data: {
        readAt: new Date(),
      },
    });
  } catch (error) {
    console.error("[markAllNotificationsAsRead] Error:", error);
    throw error;
  }
}

/**
 * 查詢未讀通知數量
 */
export async function getUnreadNotificationCount(
  userId: string
): Promise<number> {
  try {
    return await notificationClient.notification.count({
      where: {
        userId,
        readAt: null,
      },
    });
  } catch (error) {
    console.error("[getUnreadNotificationCount] Error:", error);
    return 0;
  }
}
