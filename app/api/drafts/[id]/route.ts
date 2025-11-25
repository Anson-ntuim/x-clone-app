import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

/**
 * GET /api/drafts/[id] - 取得單個草稿
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const draft = await prisma.draft.findUnique({
      where: { id },
      include: {
        media: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!draft) {
      return Response.json({ error: "Draft not found" }, { status: 404 });
    }

    // 檢查是否為當前用戶的草稿
    if (draft.authorId !== session.user.id) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    return Response.json({ draft });
  } catch (error) {
    console.error("[GET /api/drafts/[id]] Error:", error);
    return Response.json(
      { error: "Failed to fetch draft" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/drafts/[id] - 刪除草稿
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const draft = await prisma.draft.findUnique({
      where: { id },
    });

    if (!draft) {
      return Response.json({ error: "Draft not found" }, { status: 404 });
    }

    // 檢查是否為當前用戶的草稿
    if (draft.authorId !== session.user.id) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    // 刪除草稿（media 會自動刪除，因為 onDelete: SetNull 或 Cascade）
    await prisma.draft.delete({
      where: { id },
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error("[DELETE /api/drafts/[id]] Error:", error);
    return Response.json(
      { error: "Failed to delete draft" },
      { status: 500 }
    );
  }
}

