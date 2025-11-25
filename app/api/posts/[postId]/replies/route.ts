import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";
import { getServerSession } from "@/lib/auth";
import {
  getTotalReplyCountsForPostsOptimized,
  updateParentCachedCounts,
} from "@/lib/postHelpers";
import { createNotification } from "@/lib/notifications";
import { createMentions } from "@/lib/mentions";
import { triggerPostUpdate } from "@/lib/pusher";

export async function GET(
  req: NextRequest,
  { params }: { params: { postId: string } }
) {
  const url = new URL(req.url);
  const limit = Number(url.searchParams.get("limit") ?? 20);
  const cursor = url.searchParams.get("cursor") ?? undefined;

  const session = await getServerSession();
  const currentUserId = session?.user?.id;

  const repostsInclude = currentUserId
    ? { where: { userId: currentUserId }, select: { userId: true } }
    : (false as const);
  const likesInclude = currentUserId
    ? { where: { userId: currentUserId }, select: { id: true } }
    : (false as const);

  const items = await prisma.post.findMany({
    where: { parentId: params.postId },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor } } : {}),
    orderBy: { createdAt: "desc" },
    include: {
      author: {
        select: { id: true, username: true, name: true, image: true },
      },
      reposts: repostsInclude,
      likes: likesInclude,
      media: { select: { id: true, url: true } },
      _count: { select: { likes: true, reposts: true, replies: true } },
    },
  });

  let nextCursor: string | null = null;
  if (items.length > limit) {
    const next = items.pop();
    nextCursor = next ? next.id : null;
  }

  // 計算所有回覆的總回覆數（包含嵌套回覆）
  const replyIds = items.map((item) => item.id);
  const totalReplyCounts = await getTotalReplyCountsForPostsOptimized(replyIds);

  const itemsWithStatus = items.map((item) => ({
    ...item,
    isLiked: item.likes && Array.isArray(item.likes) && item.likes.length > 0,
    isReposted:
      item.reposts && Array.isArray(item.reposts) && item.reposts.length > 0,
    _count: {
      ...item._count,
      replies: totalReplyCounts[item.id] || 0,
    },
  }));

  return Response.json({ items: itemsWithStatus, nextCursor });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { postId: string } }
) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.content !== "string" || body.content.length === 0) {
    return Response.json({ error: "Invalid content" }, { status: 400 });
  }

  // 檢查父貼文是否存在
  const parent = await prisma.post.findUnique({ where: { id: params.postId } });
  if (!parent) {
    return Response.json({ error: "Parent post not found" }, { status: 404 });
  }

  // 檢查認證
  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const authorId = session.user.id;

  const reply = await prisma.post.create({
    data: {
      content: String(body.content).slice(0, 280),
      authorId,
      parentId: params.postId,
    },
    include: {
      author: {
        select: { id: true, username: true, name: true, image: true },
      },
      _count: { select: { likes: true } },
    },
  });

  // 建立 REPLY 通知（發送給父貼文作者）
  await createNotification(parent.authorId, "REPLY", authorId, params.postId);

  // 建立 Mention 通知（解析回覆內容中的 @username）
  await createMentions(reply.id, reply.content, authorId);

  // 更新父層貼文的快取留言數
  await updateParentCachedCounts(reply.id);

  // 讀取更新後的快取計數
  const updatedParent = await prisma.post.findUnique({
    where: { id: params.postId },
    select: { cachedReplyCount: true },
  });

  // 推送 Pusher 事件即時更新
  await triggerPostUpdate(params.postId, "reply", {
    replyCount: updatedParent?.cachedReplyCount || 0,
  });

  return Response.json({ reply }, { status: 201 });
}
