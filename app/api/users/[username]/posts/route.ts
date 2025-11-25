import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: { username: string } }
) {
  const url = new URL(req.url);
  const limit = Number(url.searchParams.get("limit") ?? 20);
  const cursor = url.searchParams.get("cursor") ?? undefined;

  // 嘗試取得 session，但即使沒有 session 也繼續執行
  let currentUserId: string | undefined = undefined;
  try {
    const session = await getServerSession();
    currentUserId = session?.user?.id;
  } catch (error) {
    // 如果獲取 session 失敗，繼續執行（沒有 session 也可以查看 posts）
    console.log(
      "[GET /api/users/[username]/posts] No session, continuing without authentication"
    );
  }

  // 先找使用者
  const user = await prisma.user.findUnique({
    where: { username: params.username },
    select: { id: true },
  });

  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }

  const selectConfig: any = {
    id: true,
    content: true,
    createdAt: true,
    cachedReplyCount: true,
    author: {
      select: { id: true, username: true, name: true, image: true },
    },
    media: { select: { id: true, url: true } },
    _count: { select: { likes: true, reposts: true } },
  };

  if (currentUserId) {
    selectConfig.reposts = {
      where: { userId: currentUserId },
      select: { userId: true },
    };
    selectConfig.likes = {
      where: { userId: currentUserId },
      select: { userId: true },
    };
  }

  const items = (await prisma.post.findMany({
    where: { authorId: user.id, parentId: null },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: { createdAt: "desc" },
    select: selectConfig,
  })) as any[];

  let nextCursor: string | null = null;
  if (items.length > limit) {
    const next = items.pop();
    nextCursor = next ? next.id : null;
  }

  const itemsWithCounts = items.map((item: any) => {
    const count = item._count ?? { likes: 0, reposts: 0 };
    const { cachedReplyCount, ...rest } = item;
    return {
      ...rest,
      _count: {
        ...count,
        replies: cachedReplyCount,
      },
    };
  });

  return NextResponse.json({ items: itemsWithCounts, nextCursor });
}
