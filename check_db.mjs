import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const postId = 'cmhh6v87e003i14k0o8c6ii1v';
const currentUserId = 'cmheh8utt0000oh1idwuvxzwi';

// 查看這篇貼文的所有按讚
const likes = await prisma.like.findMany({
  where: { postId },
  include: { user: { select: { id: true, username: true } } }
});

console.log('Post likes:', JSON.stringify(likes, null, 2));

// 查看當前用戶是否有按讚這篇貼文
const userLike = await prisma.like.findMany({
  where: { 
    postId,
    userId: currentUserId 
  }
});

console.log('\nCurrent user like:', JSON.stringify(userLike, null, 2));

await prisma.$disconnect();
