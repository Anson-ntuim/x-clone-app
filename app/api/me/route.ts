import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession();
  console.log("[GET /api/me] session", session);

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      username: true,
      name: true,
      email: true,
      image: true,
      bio: true,
      bannerImage: true,
    },
  });

  if (!user) {
    console.warn(
      "[GET /api/me] user not found for id",
      session.user.id,
      "session user",
      session.user
    );
    return Response.json({ error: "User not found" }, { status: 404 });
  }

  // 如果 DB 尚未有 image，但 session 帶有 provider 回來的 image，暫時用 session 的 image 作為回傳
  const mergedUser = {
    ...user,
    image: user.image ?? (session.user.image || null),
  };

  return Response.json({ user: mergedUser });
}
