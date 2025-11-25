import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";
import { getServerSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const limit = Number(url.searchParams.get("limit") ?? 20);

  const session = await getServerSession();
  const currentUserId = session?.user?.id;

  const repostsInclude = currentUserId
    ? { where: { userId: currentUserId }, select: { userId: true } }
    : (false as const);

  const likesInclude = currentUserId
    ? { where: { userId: currentUserId }, select: { id: true } }
    : (false as const);

  // 獲取所有主貼文及其按讚數
  const posts = await prisma.post.findMany({
    where: {
      parentId: null,
    },
    take: limit,
    orderBy: {
      likes: {
        _count: "desc",
      },
    },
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

  // 將 posts 映射，加入 isLiked、isReposted 狀態和快取的留言數
  const postsWithStatus = posts.map((item) => ({
    ...item,
    isLiked: item.likes && Array.isArray(item.likes) && item.likes.length > 0,
    isReposted:
      item.reposts && Array.isArray(item.reposts) && item.reposts.length > 0,
    _count: {
      ...item._count,
      replies: item.cachedReplyCount,
    },
  }));

  return Response.json({ posts: postsWithStatus });
}
