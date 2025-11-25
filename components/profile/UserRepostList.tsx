"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { getUserReposts } from "@/services/users";
import PostCard from "@/components/post/PostCard";
import { toggleRepost } from "@/services/reposts";
import toast from "react-hot-toast";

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
  repostedBy?: {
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

type Props = { username: string };

export default function UserRepostList({ username }: Props) {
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
        const repostsData = await getUserReposts(username, { limit: 20 });
        setItems(repostsData.items ?? []);
        setNextCursor(repostsData.nextCursor ?? null);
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
      const data = await getUserReposts(username, {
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

  async function handleUndoRepost(postId: string) {
    if (!confirm("確定要取消轉發這則貼文？")) return;
    try {
      await toggleRepost(postId, true);
      toast.success("已取消轉發");
      // 從列表中移除該貼文
      setItems((prev) => prev.filter((item) => item.id !== postId));
    } catch (e: any) {
      toast.error("取消轉發失敗");
      console.error(e);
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
        尚無轉發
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
              isLiked={false}
              isReposted={Boolean(p.reposts && p.reposts.length > 0)}
              repostedBy={p.repostedBy}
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
