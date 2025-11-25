import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";
import { getServerSession } from "@/lib/auth";
import { createNotification, deleteNotification } from "@/lib/notifications";
import { triggerPostUpdate } from "@/lib/pusher";

export async function POST(
  req: NextRequest,
  { params }: { params: { postId: string } }
) {
  const { postId } = params;

  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  // 檢查貼文是否存在
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) return Response.json({ error: "Post not found" }, { status: 404 });

  // upsert：若已按讚就不重複建立
  await prisma.like.upsert({
    where: { userId_postId: { userId, postId } },
    update: {},
    create: { userId, postId },
  });

  // 建立 LIKE 通知（發送給貼文作者）
  await createNotification(post.authorId, "LIKE", userId, postId);

  const likeCount = await prisma.like.count({ where: { postId } });
  const isLiked = true; // 因為剛剛按讚了

  // 推送 Pusher 事件即時更新
  await triggerPostUpdate(postId, "like", {
    likeCount,
    isLiked,
  });

  return Response.json({ liked: true, likeCount });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { postId: string } }
) {
  const { postId } = params;

  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  // 先取得貼文資訊以便刪除通知
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) return Response.json({ error: "Post not found" }, { status: 404 });

  await prisma.like.deleteMany({
    where: { userId, postId },
  });

  // 刪除對應的 LIKE 通知
  await deleteNotification(post.authorId, "LIKE", userId, postId);

  const likeCount = await prisma.like.count({ where: { postId } });
  const isLiked = false; // 因為剛剛取消按讚了

  // 推送 Pusher 事件即時更新
  await triggerPostUpdate(postId, "like", {
    likeCount,
    isLiked,
  });

  return Response.json({ liked: false, likeCount });
}
