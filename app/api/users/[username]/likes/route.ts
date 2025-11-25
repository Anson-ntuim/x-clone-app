import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";
import { getServerSession } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: { username: string } }
) {
  const url = new URL(req.url);
  const limit = Number(url.searchParams.get("limit") ?? 20);
  const cursor = url.searchParams.get("cursor") ?? undefined;
  const session = await getServerSession();
  const currentUserId = session?.user?.id;

  // 找到目標使用者
  const user = await prisma.user.findUnique({
    where: { username: params.username },
    select: { id: true },
  });
  if (!user) return Response.json({ error: "User not found" }, { status: 404 });

  // 如果有當前使用者，查詢他是否有按讚/轉發這些貼文
  const repostsInclude = currentUserId
    ? { where: { userId: currentUserId }, select: { userId: true } }
    : (false as const);

  const likesInclude = currentUserId
    ? { where: { userId: currentUserId }, select: { userId: true } }
    : (false as const);

  // 查詢該使用者按讚過的所有貼文
  const items = await prisma.post.findMany({
    where: {
      parentId: null,
      likes: { some: { userId: user.id } },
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

  const itemsWithCounts = items.map((item) => ({
    ...item,
    _count: {
      ...item._count,
      replies: item.cachedReplyCount,
    },
  }));

  return Response.json({ items: itemsWithCounts, nextCursor });
}
