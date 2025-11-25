import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

/**
 * POST /api/drafts - 建立或更新草稿
 * 如果用戶已有草稿，則更新；否則建立新草稿
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body.content !== "string") {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { content, mediaIds = [] } = body;
  const authorId = session.user.id;

  try {
    // 檢查是否已有草稿
    const existingDraft = await prisma.draft.findFirst({
      where: { authorId },
      include: { media: true },
    });

    let draft;
    if (existingDraft) {
      // 更新現有草稿
      // 先刪除舊的 media
      if (existingDraft.media.length > 0) {
        await prisma.media.deleteMany({
          where: { draftId: existingDraft.id },
        });
      }

      // 更新草稿內容和 media
      draft = await prisma.draft.update({
        where: { id: existingDraft.id },
        data: {
          content,
          media: {
            create: mediaIds.map((url: string) => ({
              url,
              mimeType: "image/jpeg", // 預設值，實際應該從上傳 API 取得
            })),
          },
        },
        include: {
          media: true,
        },
      });
    } else {
      // 建立新草稿
      draft = await prisma.draft.create({
        data: {
          authorId,
          content,
          media: {
            create: mediaIds.map((url: string) => ({
              url,
              mimeType: "image/jpeg",
            })),
          },
        },
        include: {
          media: true,
        },
      });
    }

    return Response.json({ draft });
  } catch (error) {
    console.error("[POST /api/drafts] Error:", error);
    return Response.json(
      { error: "Failed to save draft" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/drafts - 取得當前用戶的草稿列表
 */
export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const drafts = await prisma.draft.findMany({
      where: { authorId: session.user.id },
      include: {
        media: {
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return Response.json({ drafts });
  } catch (error) {
    console.error("[GET /api/drafts] Error:", error);
    return Response.json(
      { error: "Failed to fetch drafts" },
      { status: 500 }
    );
  }
}

