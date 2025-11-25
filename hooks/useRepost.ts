"use client";

import { useState } from "react";
import { toggleRepost } from "@/services/reposts";
import { usePostUpdate } from "./usePusher";

export function useRepost(
  postId: string,
  initialReposted: boolean,
  initialCount: number
) {
  const [reposted, setReposted] = useState<boolean>(initialReposted);
  const [repostCount, setRepostCount] = useState<number>(initialCount);
  const [submitting, setSubmitting] = useState(false);

  usePostUpdate({
    postId,
    onRepostUpdate: (data) => {
      if (typeof data.repostCount === "number") {
        setRepostCount(data.repostCount);
      }
      if (typeof data.isReposted === "boolean") {
        setReposted(data.isReposted);
      }
    },
  });

  async function handleToggle() {
    if (submitting) return;

    const prevReposted = reposted;
    const prevCount = repostCount;

    // optimistic
    setReposted(!prevReposted);
    setRepostCount(prevReposted ? prevCount - 1 : prevCount + 1);
    setSubmitting(true);

    try {
      const data = await toggleRepost(postId, prevReposted);
      setReposted(data.reposted);
      setRepostCount(data.repostCount);
    } catch (e) {
      setReposted(prevReposted);
      setRepostCount(prevCount);
    } finally {
      setSubmitting(false);
    }
  }

  return { reposted, repostCount, handleToggle, submitting };
}
