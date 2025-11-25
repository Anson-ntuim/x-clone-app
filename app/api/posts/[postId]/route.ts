import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { getTotalReplyCountOptimized } from "@/lib/postHelpers";

export async function GET(
  _: Request,
  { params }: { params: { postId: string } }
) {
  try {
    const session = await getServerSession();
    const currentUserId = session?.user?.id;

    const post = await prisma.post.findUnique({
      where: { id: params.postId },
      select: {
        id: true,
        content: true,
        createdAt: true,
        cachedReplyCount: true,
        author: {
          select: {
            id: true,
            username: true,
            name: true,
            image: true,
          },
        },
        media: { select: { id: true, url: true } },
        _count: {
          select: {
            likes: true,
            reposts: true,
          },
        },
        reposts: currentUserId
          ? {
              where: { userId: currentUserId },
              select: { userId: true },
            }
          : false,
        likes: currentUserId
          ? {
              where: { userId: currentUserId },
              select: { id: true },
            }
          : false,
      },
    });

    if (!post) {
      return Response.json({ error: "Post not found" }, { status: 404 });
    }

    return Response.json({
      ...post,
      isLiked: post.likes && post.likes.length > 0,
      isReposted: post.reposts && post.reposts.length > 0,
      _count: {
        ...post._count,
        replies: post.cachedReplyCount,
      },
    });
  } catch (error) {
    console.error("Error fetching post:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _: Request,
  { params }: { params: { postId: string } }
) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const currentUserId = session.user.id;

  const post = await prisma.post.findUnique({
    where: { id: params.postId },
    select: {
      authorId: true,
      // 檢查是否有其他人 repost 了這篇貼文
      reposts: {
        select: {
          userId: true,
        },
      },
    },
  });

  if (!post) {
    return Response.json({ error: "Post not found" }, { status: 404 });
  }

  if (post.authorId !== currentUserId) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  // 檢查是否有其他人 repost 了這篇貼文
  // 如果這篇貼文被其他人 repost 了，則不能刪除
  const repostedByOthers = post.reposts.some(
    (repost) => repost.userId !== currentUserId
  );

  if (repostedByOthers) {
    return Response.json(
      { error: "Cannot delete post that has been reposted by others" },
      { status: 403 }
    );
  }

  await prisma.post.delete({ where: { id: params.postId } });
  return Response.json({ success: true }, { status: 200 });
}
