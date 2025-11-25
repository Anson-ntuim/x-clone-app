import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { createNotification, deleteNotification } from "@/lib/notifications";

export async function POST(
  _: Request,
  { params }: { params: { username: string } | Promise<{ username: string }> }
) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const meId = session.user.id;
  
  // 處理 params 可能是 Promise 的情況
  const resolvedParams = params instanceof Promise ? await params : params;
  const username = resolvedParams.username;

  if (!username) {
    return Response.json({ error: "Username is required" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({
    where: { username },
    select: { id: true },
  });
  if (!target)
    return Response.json({ error: "User not found" }, { status: 404 });
  if (target.id === meId)
    return Response.json({ error: "Cannot follow yourself" }, { status: 400 });

  await prisma.follow.upsert({
    where: {
      followerId_followingId: { followerId: meId, followingId: target.id },
    },
    update: {},
    create: { followerId: meId, followingId: target.id },
  });

  // 建立 FOLLOW 通知（發送給被追蹤用戶）
  await createNotification(target.id, "FOLLOW", meId, null);

  const followersCount = await prisma.follow.count({
    where: { followingId: target.id },
  });
  return Response.json({ following: true, followersCount });
}

export async function DELETE(
  _: Request,
  { params }: { params: { username: string } | Promise<{ username: string }> }
) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const meId = session.user.id;
  
  // 處理 params 可能是 Promise 的情況
  const resolvedParams = params instanceof Promise ? await params : params;
  const username = resolvedParams.username;

  if (!username) {
    return Response.json({ error: "Username is required" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({
    where: { username },
    select: { id: true },
  });
  if (!target)
    return Response.json({ error: "User not found" }, { status: 404 });
  if (target.id === meId)
    return Response.json(
      { error: "Cannot unfollow yourself" },
      { status: 400 }
    );

  await prisma.follow.deleteMany({
    where: { followerId: meId, followingId: target.id },
  });

  // 刪除對應的 FOLLOW 通知
  await deleteNotification(target.id, "FOLLOW", meId, null);

  const followersCount = await prisma.follow.count({
    where: { followingId: target.id },
  });
  return Response.json({ following: false, followersCount });
}
