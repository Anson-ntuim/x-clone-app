import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export async function GET(
  _: Request,
  { params }: { params: { username: string } }
) {
  const session = await getServerSession();
  const meId = session?.user?.id;

  // 查找目標用戶
  const targetUser = await prisma.user.findUnique({
    where: { username: params.username },
    select: { id: true },
  });

  if (!targetUser) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }

  // 獲取 following 列表
  const following = await prisma.follow.findMany({
    where: { followerId: targetUser.id },
    orderBy: { createdAt: "desc" },
    select: {
      following: {
        select: {
          id: true,
          username: true,
          name: true,
          image: true,
          bio: true,
        },
      },
    },
  });

  // 如果有登入，檢查當前用戶是否追蹤這些用戶
  let followingStatus: Record<string, boolean> = {};
  if (meId) {
    const myFollowing = await prisma.follow.findMany({
      where: {
        followerId: meId,
        followingId: {
          in: following.map((f) => f.following.id),
        },
      },
      select: { followingId: true },
    });
    followingStatus = Object.fromEntries(
      myFollowing.map((f) => [f.followingId, true])
    );
  }

  const result = following.map((f) => ({
    ...f.following,
    isFollowing: followingStatus[f.following.id] || false,
  }));

  return Response.json({ users: result });
}

