"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { getUserPosts } from "@/services/users";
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
  media?: Array<{ id: string; url: string }>;
  _count: {
    likes: number;
    reposts: number;
    replies: number;
  };
};

type Props = {
  username: string;
};

export default function UserPostList({ username }: Props) {
  const { data: session } = useSession();
  const [items, setItems] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  // 從 session 取得當前用戶 ID（如果已登入）
  const currentUserId = session?.user?.id ?? null;

  useEffect(() => {
    (async () => {
      try {
        // 載入 posts（即使沒有登入也能載入）
        const postsData = await getUserPosts(username, { limit: 20 });
        setItems(postsData.items ?? []);
        setNextCursor(postsData.nextCursor ?? null);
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
      const data = await getUserPosts(username, {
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
      <div className="p-8 text-center text-gray-500 dark:text-gray-400">
        尚無貼文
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
              _count={{
                likes: p._count.likes,
                reposts: p._count.reposts,
                replies: p._count.replies ?? 0,
              }}
              isLiked={false}
              isReposted={false}
              currentUserId={currentUserId}
              onDelete={() =>
                setItems((prev) => prev.filter((item) => item.id !== p.id))
              }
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
