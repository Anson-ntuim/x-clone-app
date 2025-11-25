"use client";

import { useState } from "react";
import { follow, unfollow } from "@/services/users";

export function useFollow(
  username: string,
  initialFollowing: boolean,
  initialFollowersCount: number
) {
  const [following, setFollowing] = useState<boolean>(initialFollowing);
  const [followersCount, setFollowersCount] = useState<number>(
    initialFollowersCount
  );
  const [submitting, setSubmitting] = useState(false);

  async function toggle() {
    if (submitting) return;
    setSubmitting(true);

    const prevFollowing = following;
    const prevCount = followersCount;

    // optimistic
    setFollowing(!prevFollowing);
    setFollowersCount(prevFollowing ? prevCount - 1 : prevCount + 1);

    try {
      const res = prevFollowing
        ? await unfollow(username)
        : await follow(username);
      setFollowing(res.following);
      if (typeof res.followersCount === "number")
        setFollowersCount(res.followersCount);
    } catch (e) {
      // rollback
      setFollowing(prevFollowing);
      setFollowersCount(prevCount);
    } finally {
      setSubmitting(false);
    }
  }

  return { following, followersCount, toggle, submitting };
}
