import { getServerSession } from "@/lib/auth";
import { getUnreadNotificationCount } from "@/lib/notifications";

/**
 * 查詢未讀通知數量
 */
export async function GET() {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return Response.json({ count: 0 });
  }

  const count = await getUnreadNotificationCount(session.user.id);
  return Response.json({ count });
}

