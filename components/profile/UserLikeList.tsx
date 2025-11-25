"use client";

import { useEffect, useState } from "react";
import { getUserLikes } from "@/services/users";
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
  likes?: Array<{ userId: string }>;
  media?: Array<{ id: string; url: string }>;
  _count: {
    likes: number;
    reposts: number;
    replies: number;
  };
};

type Props = { username: string };

export default function UserLikeList({ username }: Props) {
  const [items, setItems] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const likesData = await getUserLikes(username, { limit: 20 });
        setItems(likesData.items ?? []);
        setNextCursor(likesData.nextCursor ?? null);
      } catch (e: any) {
        setError(e?.message ?? "Failed to load");
      } finally {
        setLoading(false);
      }
    })();
  }, [username]);

  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await getUserLikes(username, {
        limit: 20,
        cursor: nextCursor,
      });
      setItems((prev) => [...prev, ...(data.items ?? [])]);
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
  if (items.length === 0)
    return (
      <div className="p-12 text-center text-gray-500 dark:text-gray-400">
        <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          尚無按讚
        </p>
        <p className="mt-2 text-sm">按讚的貼文會出現在這裡</p>
      </div>
    );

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
              isLiked={p.likes && Array.isArray(p.likes) && p.likes.length > 0}
              isReposted={
                p.reposts && Array.isArray(p.reposts) && p.reposts.length > 0
              }
              showMenu={false}
            />
          </li>
        ))}
      </ul>
      {nextCursor && (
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
