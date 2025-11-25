"use client";

import { Repeat2 } from "lucide-react";
import { useRepost } from "@/hooks/useRepost";

type Props = {
  postId: string;
  initialReposted: boolean;
  initialCount: number;
};

export default function RepostButton({
  postId,
  initialReposted,
  initialCount,
}: Props) {
  const { reposted, repostCount, handleToggle, submitting } = useRepost(
    postId,
    initialReposted,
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
        reposted ? "text-green-600" : "text-gray-500 hover:text-green-600"
      }`}
      title={reposted ? "Undo Repost" : "Repost"}
    >
      <div className={`rounded-full p-2 transition-colors ${
        reposted
          ? "group-hover:bg-green-100 dark:group-hover:bg-green-900/20"
          : "group-hover:bg-green-50 dark:group-hover:bg-green-900/20"
      }`}>
        <Repeat2 className="h-[18px] w-[18px]" />
      </div>
      <span className="text-sm">{repostCount || 0}</span>
    </button>
  );
}
