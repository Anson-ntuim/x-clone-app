import { prisma } from "./prisma";

// 從內容擷取 #hashtag（大小寫不敏感，英數與底線）
export function extractHashtags(content: string): string[] {
  if (!content) return [];
  const regex = /#(\w+)/g;
  const matches = content.matchAll(regex);
  const tags = Array.from(matches, (m) => m[1]).map((t) => t.toLowerCase());
  return [...new Set(tags)].slice(0, 20); // 最多 20 個以避免濫用
}

// 建立/連結 Hashtag 與 Post 的關聯
export async function saveHashtagsForPost(postId: string, content: string) {
  const tags = extractHashtags(content);
  if (tags.length === 0) return;

  // 先確保所有 Hashtag 存在
  await prisma.$transaction(
    tags.map((tag) =>
      prisma.hashtag.upsert({
        where: { tag },
        update: {},
        create: { tag },
      })
    )
  );

  // 建立 Post <-> Hashtag 關聯（忽略已存在）
  const hashtags = await prisma.hashtag.findMany({ where: { tag: { in: tags } } });
  if (hashtags.length === 0) return;

  await prisma.postHashtag.createMany({
    data: hashtags.map((h) => ({ postId, hashtagId: h.id })),
    skipDuplicates: true,
  });
}


