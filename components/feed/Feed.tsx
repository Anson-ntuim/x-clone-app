"use client";

import { useEffect, useState } from "react";
import { listPosts } from "@/services/posts";
import PostCard from "@/components/post/PostCard";

type Post = {
  id: string;
  content: string;
  createdAt: string;
  author: {
    id: string;
    username: string;
    name: string | null;
    image: string | null;
  };
  reposts?: Array<{ userId: string }>;
  likes?: Array<{ id: string }>;
  media?: Array<{ id: string; url: string }>;
  isLiked?: boolean;
  isReposted?: boolean;
  repostedBy?: {
    id: string;
    username: string;
    name: string | null;
    image: string | null;
  } | null;
  _count: {
    likes: number;
    reposts: number;
    replies: number;
  };
};

type FeedProps = {
  feed?: "all" | "following";
};

export default function Feed({ feed = "all" }: FeedProps) {
  const [items, setItems] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isLoadingBackground, setIsLoadingBackground] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        // 🚀 第一階段：快速載入前 7 筆
        const firstBatch = await listPosts({ feed, limit: 7 });
        setItems(firstBatch.items ?? []);
        setNextCursor(firstBatch.nextCursor ?? null);
        setLoading(false); // 立即顯示首屏

        // 🔄 第二階段：背景載入剩餘 13 筆（共 20 筆）
        if (firstBatch.nextCursor) {
          setIsLoadingBackground(true);
          const secondBatch = await listPosts({
            feed,
            limit: 13,
            cursor: firstBatch.nextCursor,
          });
          // 去重：過濾掉已存在的 post
          const newItems = (secondBatch.items ?? []).filter(
            (item: Post) => !firstBatch.items?.some((existing: Post) => existing.id === item.id)
          );
          setItems((prev) => [...prev, ...newItems]);
          setNextCursor(secondBatch.nextCursor ?? null);
          setIsLoadingBackground(false);
        }
      } catch (e: any) {
        setError(e?.message ?? "Failed to load");
        setLoading(false);
      }
    })();
  }, [feed]);

  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await listPosts({ feed, limit: 20, cursor: nextCursor });
      // 去重：過濾掉已存在的 post
      setItems((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const newItems = (data.items ?? []).filter((item: Post) => !existingIds.has(item.id));
        return [...prev, ...newItems];
      });
      setNextCursor(data.nextCursor ?? null);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load more");
    } finally {
      setLoadingMore(false);
    }
  }

  if (loading)
    return (
      <div className="p-8 text-center text-gray-500 dark:text-gray-400">
        Loading…
      </div>
    );
  if (error) return <div className="p-8 text-center text-red-600">{error}</div>;
  if (items.length === 0) {
    return (
      <div className="p-12 text-center text-gray-500 dark:text-gray-400">
        {feed === "following" ? (
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              還沒有追蹤任何人
            </p>
            <p className="mt-2 text-sm">
              開始追蹤一些使用者，他們的貼文就會出現在這裡
            </p>
          </div>
        ) : (
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              尚無貼文
            </p>
            <p className="mt-2 text-sm">成為第一個發文的人吧！</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <ul>
        {items.map((p) => (
          <li key={p.id}>
            <PostCard
              id={p.id}
              content={p.content}
              createdAt={p.createdAt}
              author={p.author}
              media={p.media}
              _count={p._count}
              isLiked={p.isLiked}
              isReposted={p.isReposted}
              repostedBy={p.repostedBy ?? null}
              showMenu={false}
            />
          </li>
        ))}
      </ul>

      {/* 背景載入指示器（骨架屏） */}
      {isLoadingBackground && (
        <div className="border-b border-gray-200 dark:border-gray-800">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="animate-pulse border-t border-gray-200 p-4 dark:border-gray-800"
            >
              <div className="flex gap-3">
                <div className="h-12 w-12 rounded-full bg-gray-200 dark:bg-gray-700"></div>
                <div className="flex-1 space-y-3">
                  <div className="h-4 w-1/4 rounded bg-gray-200 dark:bg-gray-700"></div>
                  <div className="h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-700"></div>
                  <div className="h-4 w-1/2 rounded bg-gray-200 dark:bg-gray-700"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 載入更多按鈕 */}
      {nextCursor && !isLoadingBackground && (
        <div className="border-t border-gray-200 p-4 text-center dark:border-gray-800">
          <button
            onClick={loadMore}
            disabled={loadingMore}
            className="rounded-full border border-gray-300 px-6 py-2 font-semibold transition-colors hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-800"
          >
            {loadingMore ? "載入中..." : "載入更多"}
          </button>
        </div>
      )}
    </div>
  );
}
