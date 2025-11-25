import PostDetailWithReplies from "@/components/post/PostDetailWithReplies";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { notFound } from "next/navigation";

export default async function PostPage({
  params,
}: {
  params: { postId: string };
}) {
  const session = await getServerSession();
  const currentUserId = session?.user?.id;

  // 從資料庫直接查詢貼文
  const postdata = await prisma.post.findUnique({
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

  if (!postdata) {
    notFound();
  }

  const post = {
    id: postdata.id,
    authorUsername: postdata.author?.username || postdata.author?.name || undefined,
    authorName: postdata.author?.name ?? null,
    authorImage: postdata.author?.image ?? null,
    content: postdata.content,
    media: postdata.media || [],
    likeCount: postdata._count?.likes || 0,
    repostCount: postdata._count?.reposts || 0,
    replyCount: postdata.cachedReplyCount || 0,
    initiallyLiked: (postdata.likes && Array.isArray(postdata.likes) && postdata.likes.length > 0) || false,
    initiallyReposted: (postdata.reposts && Array.isArray(postdata.reposts) && postdata.reposts.length > 0) || false,
  };

  return (
    <main className="mx-auto max-w-2xl border-x p-4 dark:border-gray-800">
      <PostDetailWithReplies {...post} />
    </main>
  );
}
    