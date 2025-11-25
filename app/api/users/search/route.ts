import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * 搜尋用戶（用於 @mention 自動完成）
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const query = url.searchParams.get("q")?.trim() || "";

  try {
    let users;

    if (!query || query.length === 0) {
      // 當沒有輸入時，返回一些推薦用戶（最近建立的用戶）
      users = await prisma.user.findMany({
        take: 10,
        select: {
          id: true,
          username: true,
          name: true,
          image: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      });
    } else {
      // 有輸入時，搜尋匹配的用戶
      users = await prisma.user.findMany({
        where: {
          OR: [
            {
              username: {
                contains: query,
                mode: "insensitive",
              },
            },
            {
              name: {
                contains: query,
                mode: "insensitive",
              },
            },
          ],
        },
        take: 10,
        select: {
          id: true,
          username: true,
          name: true,
          image: true,
        },
        orderBy: {
          username: "asc",
        },
      });
    }

    return Response.json({ users });
  } catch (error) {
    console.error("[GET /api/users/search] Error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
