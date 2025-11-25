import { prisma } from "@/lib/prisma";

export async function resolveCurrentUserId(): Promise<string | null> {
  const username = process.env.DEMO_USER_USERNAME || "tester";

  // 確保有一個測試使用者存在，沒有就建立
  const user = await prisma.user.upsert({
    where: { username },
    update: {},
    create: { username, name: "Tester" },
    select: { id: true },
  });

  return user.id;
}
