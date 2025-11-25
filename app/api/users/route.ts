import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { uploadImageToR2 } from "@/lib/r2";

/**
 * POST /api/users
 * 建立或更新用戶（用於 onboarding）
 */
export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }

  const { username, name, bio, image, bannerImage } = body;

  // 驗證必要欄位
  if (!username || typeof username !== "string") {
    return Response.json({ error: "Username is required" }, { status: 400 });
  }

  if (username.length < 3 || username.length > 30) {
    return Response.json(
      { error: "Username must be between 3 and 30 characters" },
      { status: 400 }
    );
  }

  // 驗證 username 格式（只允許英文字母、數字、底線）
  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    return Response.json(
      { error: "Username can only contain letters, numbers, and underscores" },
      { status: 400 }
    );
  }

  // 檢查 username 是否已被其他用戶使用
  const existingUser = await prisma.user.findUnique({
    where: { username },
    select: { id: true },
  });

  if (existingUser && existingUser.id !== session.user.id) {
    return Response.json({ error: "Username already taken" }, { status: 400 });
  }

  async function landImageIfNeeded(
    inputUrl?: string | null
  ): Promise<string | null> {
    const url = inputUrl || null;
    if (!url) return null;
    try {
      // 如果已經是我們自己的公開 URL，直接回傳
      const publicBase = process.env.R2_PUBLIC_URL;
      if (publicBase && url.startsWith(publicBase)) return url;
      // 下載並上傳到 R2
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to fetch image: ${res.status}`);
      const contentType = res.headers.get("content-type") || "image/jpeg";
      const arrayBuf = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      const filename = `avatar.${contentType.split("/")[1] || "jpg"}`;
      const landedUrl = await uploadImageToR2(buffer, filename, contentType);
      return landedUrl;
    } catch (e) {
      console.error("[POST /api/users] Failed to land image:", e);
      return url; // fallback: 使用原始 URL
    }
  }

  try {
    const landedImage = await landImageIfNeeded(
      image ?? session.user.image ?? null
    );
    // 使用 upsert 建立或更新用戶
    const user = await prisma.user.upsert({
      where: { id: session.user.id },
      create: {
        id: session.user.id,
        email: session.user.email || null,
        username,
        name: name || session.user.name || null,
        image: landedImage,
        bio: bio || null,
        bannerImage: bannerImage || null,
      },
      update: {
        username,
        ...(name !== undefined && { name }),
        ...(bio !== undefined && { bio }),
        ...(image !== undefined && { image: landedImage }),
        ...(bannerImage !== undefined && { bannerImage }),
      },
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

    return Response.json({ user });
  } catch (error: any) {
    console.error("[POST /api/users] Error:", error);
    return Response.json(
      { error: error.message || "Failed to create user" },
      { status: 500 }
    );
  }
}
