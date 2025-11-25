import { prisma } from "./prisma";

/**
 * 更新貼文的快取留言數（包含所有層級）
 * 當有留言新增或刪除時呼叫此函數
 */
export async function updateCachedReplyCount(postId: string): Promise<void> {
  // 使用遞歸查詢計算總留言數
  const count = await getTotalReplyCountOptimized(postId);
  
  // 更新資料庫
  await prisma.post.update({
    where: { id: postId },
    data: { cachedReplyCount: count },
  });
}

/**
 * 更新從某貼文到根貼文的所有父層快取計數
 * 當有留言新增或刪除時呼叫此函數
 */
export async function updateParentCachedCounts(postId: string): Promise<void> {
  // 找出所有父層貼文
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { parentId: true },
  });
  
  if (!post?.parentId) return;
  
  // 更新父層計數
  await updateCachedReplyCount(post.parentId);
  
  // 遞歸更新祖父層
  await updateParentCachedCounts(post.parentId);
}

/**
 * 遞歸計算貼文的總回覆數（包含所有層級的回覆）
 */
export async function getTotalReplyCount(postId: string): Promise<number> {
  // 獲取直接回覆
  const directReplies = await prisma.post.findMany({
    where: { parentId: postId },
    select: { id: true },
  });

  if (directReplies.length === 0) {
    return 0;
  }

  // 計算每個直接回覆的子回覆數
  let totalCount = directReplies.length;

  for (const reply of directReplies) {
    const childCount = await getTotalReplyCount(reply.id);
    totalCount += childCount;
  }

  return totalCount;
}

/**
 * 批量計算多個貼文的總回覆數
 */
export async function getTotalReplyCountsForPosts(
  postIds: string[]
): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};

  for (const postId of postIds) {
    counts[postId] = await getTotalReplyCount(postId);
  }

  return counts;
}

/**
 * 使用更高效的方式計算總回覆數（一次查詢所有相關回覆）
 */
export async function getTotalReplyCountOptimized(
  postId: string
): Promise<number> {
  // 使用 Prisma 的 raw query 或遞歸 CTE 來一次性獲取所有子回覆
  const result = await prisma.$queryRaw<Array<{ count: bigint }>>`
    WITH RECURSIVE reply_tree AS (
      -- 基礎查詢：獲取直接回覆
      SELECT id, "parentId"
      FROM "Post"
      WHERE "parentId" = ${postId}

      UNION ALL

      -- 遞歸查詢：獲取回覆的回覆
      SELECT p.id, p."parentId"
      FROM "Post" p
      INNER JOIN reply_tree rt ON p."parentId" = rt.id
    )
    SELECT COUNT(*)::int as count
    FROM reply_tree
  `;

  return Number(result[0]?.count || 0);
}

/**
 * 批量計算多個貼文的總回覆數（優化版本）
 */
export async function getTotalReplyCountsForPostsOptimized(
  postIds: string[]
): Promise<Record<string, number>> {
  if (postIds.length === 0) {
    return {};
  }

  // 使用單一查詢獲取所有貼文的回覆樹
  const result = await prisma.$queryRaw<
    Array<{ post_id: string; count: bigint }>
  >`
    WITH RECURSIVE reply_tree AS (
      SELECT id, "parentId", "parentId" as root_id
      FROM "Post"
      WHERE "parentId" = ANY(${postIds}::text[])

      UNION ALL

      SELECT p.id, p."parentId", rt.root_id
      FROM "Post" p
      INNER JOIN reply_tree rt ON p."parentId" = rt.id
    )
    SELECT root_id as post_id, COUNT(*)::int as count
    FROM reply_tree
    GROUP BY root_id
  `;

  const counts: Record<string, number> = {};

  // 初始化所有貼文的計數為 0
  for (const postId of postIds) {
    counts[postId] = 0;
  }

  // 填入實際計數
  for (const row of result) {
    counts[row.post_id] = Number(row.count);
  }

  return counts;
}
