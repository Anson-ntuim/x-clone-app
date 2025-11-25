import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createNotification, deleteNotification } from "@/lib/notifications";
import { triggerPostUpdate } from "@/lib/pusher";

export async function POST(
  req: NextRequest,
  { params }: { params: { postId: string } }
) {
  const { postId } = params;

  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  // 先取得貼文資訊以便建立通知
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  await prisma.repost.upsert({
    where: {
      userId_postId: {
        userId,
        postId,
      },
    },
    create: {
      userId,
      postId,
    },
    update: {},
  });

  // 建立 REPOST 通知（發送給貼文作者）
  await createNotification(post.authorId, "REPOST", userId, postId);

  const repostCount = await prisma.repost.count({
    where: { postId },
  });

  await triggerPostUpdate(postId, "repost", {
    repostCount,
    isReposted: true,
  });

  return NextResponse.json({ reposted: true, repostCount });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { postId: string } }
) {
  const { postId } = params;

  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  // 先取得貼文資訊以便刪除通知
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  try {
    await prisma.repost.delete({
      where: {
        userId_postId: {
          userId,
          postId,
        },
      },
    });
  } catch (e) {
    // Ignore if not found
  }

  // 刪除對應的 REPOST 通知
  await deleteNotification(post.authorId, "REPOST", userId, postId);

  const repostCount = await prisma.repost.count({
    where: { postId },
  });

  await triggerPostUpdate(postId, "repost", {
    repostCount,
    isReposted: false,
  });

  return NextResponse.json({ reposted: false, repostCount });
}
