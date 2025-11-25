import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";
import { getServerSession } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: { tag: string } }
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

  const tag = params.tag.toLowerCase();

  // 找到 hashtag
  const hashtag = await prisma.hashtag.findUnique({ where: { tag } });
  if (!hashtag) {
    return Response.json({ items: [], nextCursor: null });
  }

  // 查詢含該 hashtag 的貼文（僅主貼文）
  const items = await prisma.post.findMany({
    where: {
      parentId: null,
      hashtags: { some: { hashtagId: hashtag.id } },
    },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      content: true,
      createdAt: true,
      cachedReplyCount: true,
      author: { select: { id: true, username: true, name: true, image: true } },
      reposts: repostsInclude,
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

  const itemsWithStatus = items.map((item) => ({
    ...item,
    isLiked: item.likes && Array.isArray(item.likes) && item.likes.length > 0,
    isReposted:
      item.reposts && Array.isArray(item.reposts) && item.reposts.length > 0,
    _count: { ...item._count, replies: item.cachedReplyCount },
  }));

  return Response.json({ items: itemsWithStatus, nextCursor });
}


