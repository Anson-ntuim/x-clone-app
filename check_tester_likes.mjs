import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const currentUserId = 'cmheh8utt0000oh1idwuvxzwi'; // tester

// 查看 tester 按讚的所有貼文
const likes = await prisma.like.findMany({
  where: { userId: currentUserId },
  include: {
    post: { select: { id: true, content: true } },
    user: { select: { username: true } }
  }
});

console.log(`Tester 按讚了 ${likes.length} 篇貼文:`);
console.log(JSON.stringify(likes, null, 2));

// 查看所有用戶
const users = await prisma.user.findMany({
  select: { id: true, username: true, name: true }
});

console.log('\n所有用戶:');
console.log(JSON.stringify(users, null, 2));

await prisma.$disconnect();
