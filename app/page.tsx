"use client";

import { useState } from "react";
import Feed from "@/components/feed/Feed";
import PostComposer from "@/components/post/PostComposer";

type FeedType = "all" | "following";

export default function Page() {
  const [activeFeed, setActiveFeed] = useState<FeedType>("all");

  return (
    <main className="mx-auto max-w-2xl border-x border-gray-200 dark:border-gray-800">
      {/* Header with Tabs */}
      <div className="sticky top-0 z-10 border-b border-gray-200 bg-white/80 backdrop-blur-md dark:border-gray-800 dark:bg-gray-900/80">
        <div className="flex">
          <button
            onClick={() => setActiveFeed("all")}
            className={`group flex-1 px-4 py-4 font-semibold transition-colors ${
              activeFeed === "all"
                ? "border-b-4 border-blue-500"
                : "border-b-4 border-transparent text-gray-500 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800"
            }`}
          >
            For you
          </button>
          <button
            onClick={() => setActiveFeed("following")}
            className={`group flex-1 px-4 py-4 font-semibold transition-colors ${
              activeFeed === "following"
                ? "border-b-4 border-blue-500"
                : "border-b-4 border-transparent text-gray-500 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800"
            }`}
          >
            Following
          </button>
        </div>
      </div>

      {/* Post Composer */}
      <div className="border-b border-gray-200 dark:border-gray-800">
        <PostComposer
          onSuccess={() => {
            // 發送成功後刷新頁面以顯示新貼文
            if (typeof window !== "undefined") {
              window.location.reload();
            }
          }}
        />
      </div>

      {/* Feed */}
      <div>
        <Feed feed={activeFeed} />
      </div>
    </main>
  );
}
