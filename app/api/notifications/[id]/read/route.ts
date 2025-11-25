import { NextRequest } from "next/server";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * 標記通知為已讀
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const notificationId = params.id;

  // 檢查通知是否存在且屬於當前用戶
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification) {
    return Response.json({ error: "Notification not found" }, { status: 404 });
  }

  if (notification.userId !== userId) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  // 標記為已讀
  await prisma.notification.update({
    where: { id: notificationId },
    data: { readAt: new Date() },
  });

  return Response.json({ success: true });
}

