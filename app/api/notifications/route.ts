import { NextRequest } from "next/server";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * 查詢通知列表（支援分頁、合併顯示）
 */
export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const url = new URL(req.url);
  const limit = Number(url.searchParams.get("limit") ?? 20);
  const cursor = url.searchParams.get("cursor") ?? undefined;

  // 查詢所有通知
  const notifications = await prisma.notification.findMany({
    where: { userId },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: { createdAt: "desc" },
    include: {
      actor: {
        select: {
          id: true,
          username: true,
          name: true,
          image: true,
        },
      },
      post: {
        select: {
          id: true,
          content: true,
          authorId: true,
        },
      },
    },
  });

  let nextCursor: string | null = null;
  if (notifications.length > limit) {
    const next = notifications.pop();
    nextCursor = next ? next.id : null;
  }

  // 合併通知：按 type + postId 分組
  const groupedMap = new Map<
    string,
    {
      type: string;
      postId: string | null;
      actors: Array<{
        id: string;
        username: string;
        name: string | null;
        image: string | null;
      }>;
      actorCount: number;
      latestAt: Date;
      isRead: boolean;
      post: any;
      notificationIds: string[];
    }
  >();

  for (const notif of notifications) {
    const key = `${notif.type}_${notif.postId || "null"}`;
    const existing = groupedMap.get(key);

    if (existing) {
      // 檢查 actor 是否已存在
      const actorExists = existing.actors.some(
        (a) => a.id === notif.actor.id
      );
      if (!actorExists) {
        existing.actors.push(notif.actor);
      }
      existing.actorCount = existing.actors.length;
      existing.notificationIds.push(notif.id);
      // 更新最新時間
      if (notif.createdAt > existing.latestAt) {
        existing.latestAt = notif.createdAt;
      }
      // 如果任何一個通知未讀，則整組顯示為未讀
      if (!notif.readAt) {
        existing.isRead = false;
      }
    } else {
      groupedMap.set(key, {
        type: notif.type,
        postId: notif.postId,
        actors: [notif.actor],
        actorCount: 1,
        latestAt: notif.createdAt,
        isRead: notif.readAt !== null,
        post: notif.post,
        notificationIds: [notif.id],
      });
    }
  }

  // 將 Map 轉換為陣列並按最新時間排序
  const groupedItems = Array.from(groupedMap.values()).sort(
    (a, b) => b.latestAt.getTime() - a.latestAt.getTime()
  );

  return Response.json({
    items: groupedItems.map((item) => ({
      type: item.type,
      postId: item.postId,
      actors: item.actors,
      actorCount: item.actorCount,
      latestAt: item.latestAt.toISOString(),
      isRead: item.isRead,
      post: item.post,
      notificationIds: item.notificationIds,
    })),
    nextCursor,
  });
}

