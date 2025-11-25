import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";
import { getServerSession } from "@/lib/auth";
import { createMentions } from "@/lib/mentions";
import { saveHashtagsForPost } from "@/lib/hashtags";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const limit = Number(url.searchParams.get("limit") ?? 20);
  const cursor = url.searchParams.get("cursor") ?? undefined;
  const feed = url.searchParams.get("feed") ?? "all"; // "all" 或 "following"

  // Get current user (optional for public feed)
  const session = await getServerSession();
  const currentUserId = session?.user?.id;

  const repostsInclude = currentUserId
    ? { where: { userId: currentUserId }, select: { userId: true } }
    : (false as const);

  const likesInclude = currentUserId
    ? { where: { userId: currentUserId }, select: { id: true } }
    : (false as const);

  // 建立 where 條件
  let whereCondition: any = { parentId: null }; // 僅主貼文

  // 如果是 following feed，顯示已追蹤使用者的貼文和轉發
  if (feed === "following" && currentUserId) {
    // 找出當前使用者追蹤的所有使用者 ID
    const following = await prisma.follow.findMany({
      where: { followerId: currentUserId },
      select: { followingId: true },
    });
    const followingIds = following.map((f) => f.followingId);

    // 如果沒有追蹤任何人，回傳空陣列
    if (followingIds.length === 0) {
      return Response.json({ items: [], nextCursor: null });
    }

    // 包含：1) following 使用者的原創貼文，2) following 使用者轉發的貼文
    whereCondition.OR = [
      { authorId: { in: followingIds } },
      { reposts: { some: { userId: { in: followingIds } } } },
    ];
  }

  // 為 following feed 建立特殊的 reposts include，包含轉發者資訊
  const repostsIncludeForFeed =
    feed === "following" && currentUserId
      ? {
          where: {
            user: {
              followers: { some: { followerId: currentUserId } },
            },
          },
          select: {
            userId: true,
            createdAt: true,
            user: {
              select: { id: true, username: true, name: true, image: true },
            },
          },
          orderBy: { createdAt: "desc" as const },
          take: 1,
        }
      : repostsInclude;

  const items = await prisma.post.findMany({
    where: whereCondition,
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor } } : {}),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      content: true,
      createdAt: true,
      cachedReplyCount: true,
      author: {
        select: { id: true, username: true, name: true, image: true },
      },
      reposts: repostsIncludeForFeed,
      likes: likesInclude,
      media: { select: { id: true, url: true } },
      _count: { select: { likes: true, reposts: true } },
    },
  });

  let nextCursor: string | null = null;
  if (items.length > limit) {
    const next = items.pop();
    nextCursor = next ? next.id : null;
  }

  // 將 items 映射，加入 isLiked、isReposted 狀態和快取的總回覆數
  const itemsWithStatus = items.map((item) => {
    const reposts = item.reposts as any;
    let isReposted = false;
    let repostedBy = null;

    if (feed === "following" && Array.isArray(reposts) && reposts.length > 0) {
      // Following feed: reposts 包含轉發者完整資訊
      const repost = reposts[0];
      repostedBy = repost.user;
      // 檢查當前用戶是否也轉發了
      isReposted = currentUserId === repost.userId;
    } else if (Array.isArray(reposts)) {
      // 其他 feed: reposts 只是檢查當前用戶是否轉發
      isReposted = reposts.length > 0;
    }

    return {
      ...item,
      isLiked: item.likes && Array.isArray(item.likes) && item.likes.length > 0,
      isReposted,
      repostedBy,
      _count: {
        ...item._count,
        replies: item.cachedReplyCount,
      },
    };
  });

  return Response.json({ items: itemsWithStatus, nextCursor });
}

export async function POST(req: NextRequest) {
  // Check authentication
  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);

  // 至少要有內容或圖片
  if (
    !body ||
    ((!body.content || body.content.trim().length === 0) &&
      (!body.mediaIds || body.mediaIds.length === 0))
  ) {
    return Response.json(
      { error: "Content or media is required" },
      { status: 400 }
    );
  }

  const authorId = session.user.id;

  // 建立貼文
  const post = await prisma.post.create({
    data: {
      content: body.content ? String(body.content).slice(0, 280) : "",
      authorId,
      // 如果有 mediaIds，建立 Media 記錄
      ...(body.mediaIds &&
        Array.isArray(body.mediaIds) &&
        body.mediaIds.length > 0 && {
          media: {
            create: body.mediaIds.slice(0, 5).map((url: string) => ({
              url,
            })),
          },
        }),
    },
    include: {
      media: true,
    },
  });

  // 建立 Mention 通知（解析貼文內容中的 @username）
  if (post.content) {
    await createMentions(post.id, post.content, authorId);
  }

  // 解析並儲存 Hashtag 與 Post 關聯
  if (post.content) {
    try {
      await saveHashtagsForPost(post.id, post.content);
    } catch (error) {
      console.error("[POST /api/posts] saveHashtagsForPost error:", error);
      // 不中斷主流程
    }
  }

  return Response.json({ post }, { status: 201 });
}
