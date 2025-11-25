import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export async function GET(
  _: Request,
  { params }: { params: { username: string } }
) {
  const user = await prisma.user.findUnique({
    where: { username: params.username },
    select: {
      id: true,
      username: true,
      name: true,
      image: true,
      bio: true,
      bannerImage: true,
      createdAt: true,
      _count: {
        select: {
          followers: true,
          following: true,
          posts: true,
        },
      },
    },
  });

  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }

  const session = await getServerSession();
  const meId = session?.user?.id;
  let isFollowing = false;
  if (meId) {
    const f = await prisma.follow.findUnique({
      where: {
        followerId_followingId: { followerId: meId, followingId: user.id },
      },
      select: { id: true },
    });
    isFollowing = !!f;
  }

  return Response.json({
    user: {
      ...user,
      followersCount: user._count.following,
      followingCount: user._count.followers,
      postsCount: user._count.posts,
      isFollowing,
    },
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: { username: string } }
) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 查找當前用戶
  const me = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!me) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }

  // 驗證是否為自己的帳號
  if (params.username !== me.username) {
    return Response.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }

  const allowedFields = ["name", "bio", "bannerImage", "image", "username"];
  const updates: any = {};

  for (const field of allowedFields) {
    if (body[field] !== undefined && body[field] !== null) {
      updates[field] = body[field];
    }
  }

  // 如果更新 username，需要檢查唯一性
  if (updates.username) {
    if (typeof updates.username !== "string") {
      return Response.json({ error: "Invalid username" }, { status: 400 });
    }
    if (updates.username.length < 3 || updates.username.length > 30) {
      return Response.json(
        { error: "Username must be between 3 and 30 characters" },
        { status: 400 }
      );
    }
    // 檢查 username 是否已被其他用戶使用
    const existingUser = await prisma.user.findUnique({
      where: { username: updates.username },
    });
    if (existingUser && existingUser.id !== me.id) {
      return Response.json(
        { error: "Username already taken" },
        { status: 400 }
      );
    }
  }

  if (updates.bannerImage && typeof updates.bannerImage !== "string") {
    return Response.json({ error: "Invalid bannerImage" }, { status: 400 });
  }
  if (updates.image && typeof updates.image !== "string") {
    return Response.json({ error: "Invalid image" }, { status: 400 });
  }

  if (Object.keys(updates).length === 0) {
    return Response.json({ error: "No updates provided" }, { status: 400 });
  }

  const updatedUser = await prisma.user.update({
    where: { id: me.id },
    data: updates,
    select: {
      id: true,
      username: true,
      name: true,
      image: true,
      bio: true,
      bannerImage: true,
    },
  });

  return Response.json({ user: updatedUser });
}
