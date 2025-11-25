import { useState, useEffect } from "react";
import { toggleLike } from "@/services/likes";
import { usePostUpdate } from "./usePusher";

export function useLike(
  postId: string,
  initialLiked: boolean,
  initialCount: number
) {
  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState(initialCount);
  const [submitting, setSubmitting] = useState(false);

  // 訂閱 Pusher 即時更新
  usePostUpdate({
    postId,
    onLikeUpdate: (data) => {
      // 只有在不是自己操作時才更新（避免重複更新）
      // 這個邏輯可以進一步優化，但目前先簡單處理
      setLikeCount(data.likeCount);
      if (data.isLiked !== undefined) {
        // 只有在數據明確提供 isLiked 時才更新
        // 因為 Pusher 事件可能來自其他用戶
      }
    },
  });

  async function handleToggle() {
    if (submitting) return;

    // Optimistic update
    const prevLiked = liked;
    const prevCount = likeCount;
    setLiked(!liked);
    setLikeCount(liked ? likeCount - 1 : likeCount + 1);
    setSubmitting(true);

    try {
      const data = await toggleLike(postId, prevLiked);
      setLiked(data.liked);
      setLikeCount(data.likeCount);
    } catch (err) {
      // Rollback on error
      setLiked(prevLiked);
      setLikeCount(prevCount);
    } finally {
      setSubmitting(false);
    }
  }

  return { liked, likeCount, handleToggle, submitting };
}
