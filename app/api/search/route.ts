import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";
import { getServerSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const query = url.searchParams.get("q") ?? "";
  const limit = Number(url.searchParams.get("limit") ?? 20);
  const cursor = url.searchParams.get("cursor") ?? undefined;

  const session = await getServerSession();
  const currentUserId = session?.user?.id;

  if (!query || query.trim().length === 0) {
    return Response.json({ posts: [], users: [], nextCursor: null });
  }

  const searchTerm = `%${query.trim()}%`;

  const repostsInclude = currentUserId
    ? { where: { userId: currentUserId }, select: { userId: true } }
    : (false as const);

  const likesInclude = currentUserId
    ? { where: { userId: currentUserId }, select: { id: true } }
    : (false as const);

  // 搜尋貼文（內容）- 限制在最近 1000 筆提升效能
  const posts = await prisma.post.findMany({
    where: {
      parentId: null,
      content: {
        contains: query.trim(),
        mode: "insensitive",
      },
    },
    take: Math.min(limit + 1, 50), // 限制最多 50 筆
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      content: true,
      createdAt: true,
      cachedReplyCount: true,
      author: {
        select: { id: true, username: true, name: true, image: true },
      },
      reposts: repostsInclude,
      likes: likesInclude,
      media: { select: { id: true, url: true } },
      _count: { select: { likes: true, reposts: true } },
    },
  });

  let nextCursor: string | null = null;
  if (posts.length > limit) {
    const next = posts.pop();
    nextCursor = next ? next.id : null;
  }

  // 搜尋用戶（username 或 name）
  const users = await prisma.user.findMany({
    where: {
      OR: [
        {
          username: {
            contains: query.trim(),
            mode: "insensitive",
          },
        },
        {
          name: {
            contains: query.trim(),
            mode: "insensitive",
          },
        },
      ],
    },
    take: 10,
    select: {
      id: true,
      username: true,
      name: true,
      image: true,
      bio: true,
    },
  });

  // 將 posts 映射，加入 isLiked、isReposted 狀態和快取的留言數
  const postsWithStatus = posts.map((item) => ({
    ...item,
    isLiked: item.likes && Array.isArray(item.likes) && item.likes.length > 0,
    isReposted:
      item.reposts && Array.isArray(item.reposts) && item.reposts.length > 0,
    _count: {
      ...item._count,
      replies: item.cachedReplyCount || 0,
    },
  }));

  return Response.json({ posts: postsWithStatus, users, nextCursor });
}
