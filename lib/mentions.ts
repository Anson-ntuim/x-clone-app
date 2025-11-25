import { prisma } from "./prisma";
import { createNotification } from "./notifications";

/**
 * 從貼文內容解析 @username
 * @param content 貼文內容
 * @returns username 陣列（不包含 @ 符號）
 */
export function extractMentions(content: string): string[] {
  const mentionRegex = /@(\w+)/g;
  const matches = content.matchAll(mentionRegex);
  const usernames = Array.from(matches, (match) => match[1]);
  // 去除重複
  return [...new Set(usernames)];
}

/**
 * 建立 Mention 記錄和通知
 * @param postId 貼文 ID
 * @param content 貼文內容
 * @param authorId 貼文作者 ID（不通知自己）
 */
export async function createMentions(
  postId: string,
  content: string,
  authorId: string
): Promise<void> {
  const usernames = extractMentions(content);
  if (usernames.length === 0) {
    return;
  }

  try {
    // 查詢所有被提及的用戶
    const mentionedUsers = await prisma.user.findMany({
      where: {
        username: {
          in: usernames,
        },
      },
      select: {
        id: true,
        username: true,
      },
    });

    // 為每個被提及的用戶建立 Mention 記錄和通知
    for (const user of mentionedUsers) {
      // 不通知自己
      if (user.id === authorId) {
        continue;
      }

      try {
        // 建立 Mention 記錄（如果不存在）
        await prisma.mention.upsert({
          where: {
            postId_mentionedUserId: {
              postId,
              mentionedUserId: user.id,
            },
          },
          create: {
            postId,
            mentionedUserId: user.id,
          },
          update: {},
        });

        // 建立 MENTION 通知
        await createNotification(
          user.id,
          "MENTION",
          authorId,
          postId
        );
      } catch (error) {
        console.error(
          `[createMentions] Error creating mention for user ${user.username}:`,
          error
        );
        // 繼續處理其他用戶
      }
    }
  } catch (error) {
    console.error("[createMentions] Error:", error);
    // 不拋出錯誤，避免影響主要功能
  }
}

