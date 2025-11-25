"use client";

import { Heart } from "lucide-react";
import { useLike } from "@/hooks/useLike";

type Props = {
  postId: string;
  initialLiked: boolean;
  initialCount: number;
};

export default function LikeButton({
  postId,
  initialLiked,
  initialCount,
}: Props) {
  const { liked, likeCount, handleToggle, submitting } = useLike(
    postId,
    initialLiked,
    initialCount
  );

  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        handleToggle();
      }}
      disabled={submitting}
      className={`group flex items-center gap-1 transition-colors disabled:opacity-50 ${
        liked ? "text-pink-600" : "text-gray-500 hover:text-pink-600"
      }`}
    >
      <div className={`rounded-full p-2 transition-colors ${
        liked
          ? "group-hover:bg-pink-100 dark:group-hover:bg-pink-900/20"
          : "group-hover:bg-pink-50 dark:group-hover:bg-pink-900/20"
      }`}>
        <Heart
          className={`h-[18px] w-[18px] transition-all ${
            liked ? "fill-current" : ""
          }`}
        />
      </div>
      <span className="text-sm">{likeCount || 0}</span>
    </button>
  );
}
