import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // 建立兩個測試使用者
  const [alice, bob] = await Promise.all([
    prisma.user.upsert({
      where: { username: "alice" },
      update: {},
      create: { username: "alice", name: "Alice" },
    }),
    prisma.user.upsert({
      where: { username: "bob" },
      update: {},
      create: { username: "bob", name: "Bob" },
    }),
  ]);

  // 建立幾篇貼文
  const postsCount = await prisma.post.count();
  if (postsCount === 0) {
    await prisma.post.createMany({
      data: [
        { authorId: alice.id, content: "Hello from Alice" },
        { authorId: bob.id, content: "Bob here, first post" },
        { authorId: alice.id, content: "Another day with Next.js" },
      ],
    });
  }

  console.log("Seed done");
}

main().finally(async () => {
  await prisma.$disconnect();
});
