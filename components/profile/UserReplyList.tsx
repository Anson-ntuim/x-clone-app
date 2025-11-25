"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { getUserReplies } from "@/services/users";
import ReplyWithParent from "./ReplyWithParent";

type ParentPost = {
  id: string;
  content: string;
  createdAt: string;
  parentId?: string | null;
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

type Reply = {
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
  media?: Array<{ id: string; url: string }>;
  _count: {
    likes: number;
    reposts: number;
    replies: number;
  };
  parent: ParentPost | null;
};

type Props = { username: string };

export default function UserReplyList({ username }: Props) {
  const { data: session } = useSession();
  const [items, setItems] = useState<Reply[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const repliesData = await getUserReplies(username, { limit: 20 });
        setItems(repliesData.items ?? []);
        setNextCursor(repliesData.nextCursor ?? null);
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
      const data = await getUserReplies(username, {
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
    return <div className="p-8 text-center text-gray-500 dark:text-gray-400">Loading…</div>;
  if (error)
    return (
      <div className="p-8 text-center text-red-600">
        {error}
      </div>
    );
  if (items.length === 0)
    return (
      <div className="p-8 text-center text-gray-500 dark:text-gray-400">
        尚無留言
      </div>
    );

  return (
    <div>
      <div>
        {items.map((reply) => (
          <ReplyWithParent key={reply.id} reply={reply} />
        ))}
      </div>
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
