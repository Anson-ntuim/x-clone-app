"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { search, getTrendingPosts } from "@/services/search";
import { getHashtagPosts } from "@/services/hashtags";
import PostCard from "@/components/post/PostCard";
import Link from "next/link";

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
  _count: {
    likes: number;
    reposts: number;
    replies: number;
  };
};

type User = {
  id: string;
  username: string;
  name: string | null;
  image: string | null;
  bio: string | null;
};

function UserItem({ user }: { user: User }) {
  const [imageError, setImageError] = useState(false);

  return (
    <li className="p-4 hover:bg-gray-50 dark:hover:bg-gray-800">
      <div className="flex items-start gap-3">
        <Link href={`/profiles/${user.username}`} className="flex-shrink-0">
          {user.image && !imageError ? (
            <img
              src={user.image}
              alt={user.name || user.username}
              className="h-12 w-12 rounded-full object-cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-300 text-sm font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
              {(user.name || user.username).slice(0, 1).toUpperCase()}
            </div>
          )}
        </Link>
        <Link href={`/profiles/${user.username}`} className="flex-1">
          <div className="font-semibold">
            {user.name || user.username}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            @{user.username}
          </div>
          {user.bio && (
            <div className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              {user.bio}
            </div>
          )}
        </Link>
      </div>
    </li>
  );
}

function ExplorePageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tag = (searchParams.get("tag") || "").toLowerCase();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{
    posts: Post[];
    users: User[];
  } | null>(null);
  const [trendingPosts, setTrendingPosts] = useState<Post[]>([]);
  const [tagPosts, setTagPosts] = useState<Post[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [isLoadingBackground, setIsLoadingBackground] = useState(false);

  // 載入熱門貼文或標籤貼文（漸進式載入）
  useEffect(() => {
    (async () => {
      setInitialLoading(true);
      setIsLoadingBackground(false);
      try {
        if (tag) {
          // 🚀 第一階段：快速載入前 7 筆
          const firstBatch = await getHashtagPosts(tag, { limit: 7 });
          setTagPosts((firstBatch.items as any) ?? []);
          setSearchResults(null);
          setInitialLoading(false);

          // 🔄 第二階段：背景載入剩餘 13 筆
          if (firstBatch.nextCursor) {
            setIsLoadingBackground(true);
            const secondBatch = await getHashtagPosts(tag, {
              limit: 13,
              cursor: firstBatch.nextCursor,
            });
            setTagPosts((prev) => [
              ...(prev ?? []),
              ...((secondBatch.items as any) ?? []),
            ]);
            setIsLoadingBackground(false);
          }
        } else {
          // 🚀 Trending 一次載入（因為沒有 cursor 分頁）
          const data = await getTrendingPosts({ limit: 20 });
          setTrendingPosts(data.posts ?? []);
          setTagPosts(null);
          setInitialLoading(false);
        }
      } catch (e) {
        console.error(e);
        setInitialLoading(false);
        setIsLoadingBackground(false);
      }
    })();
  }, [tag]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }

    setLoading(true);
    try {
      const data = await search({ q: searchQuery, limit: 20 });
      setSearchResults({
        posts: data.posts ?? [],
        users: data.users ?? [],
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setSearchResults(null);
  };

  const postsToShow = searchResults ? searchResults.posts : tag ? tagPosts ?? [] : trendingPosts;
  const showUsers = searchResults && searchResults.users.length > 0;

  return (
    <main className="mx-auto max-w-2xl border-x dark:border-gray-800">
      {/* Header with Search */}
      <div className="sticky top-0 z-10 border-b bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <h1 className="mb-4 text-xl font-bold">
          {tag ? (
            <span>
              Hashtag：<span className="text-blue-600 dark:text-blue-400">#{tag}</span>
            </span>
          ) : (
            "探索"
          )}
        </h1>
        <form onSubmit={handleSearch} className="relative">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder={tag ? `目前顯示 #${tag}，可搜尋其他內容...` : "搜尋貼文、用戶..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-full border border-gray-300 bg-gray-100 px-4 py-2 pr-20 outline-none focus:border-blue-500 focus:bg-white dark:border-gray-700 dark:bg-gray-800 dark:focus:bg-gray-900"
              />
              <button
                type="submit"
                disabled={loading || !searchQuery.trim()}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black px-4 py-1 text-sm font-semibold text-white disabled:opacity-50 dark:bg-white dark:text-black"
              >
                {loading ? "..." : "搜尋"}
              </button>
            </div>
            {tag && (
              <button
                type="button"
                onClick={() => router.push("/explore")}
                className="whitespace-nowrap text-sm text-gray-500 hover:underline dark:text-gray-400"
              >
                清除標籤
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Search Results - Users */}
      {showUsers && (
        <div className="border-b dark:border-gray-800">
          <div className="bg-gray-50 px-4 py-2 font-semibold dark:bg-gray-800">
            用戶
          </div>
          <ul className="divide-y border-b dark:divide-gray-800 dark:border-gray-800">
            {searchResults.users.map((user) => (
              <UserItem key={user.id} user={user} />
            ))}
          </ul>
        </div>
      )}

      {/* Posts Section */}
      <div>
        {!searchResults && !tag && (
          <div className="bg-gray-50 px-4 py-2 font-semibold dark:bg-gray-800">
            熱門貼文
          </div>
        )}
        {searchResults && (
          <div className="bg-gray-50 px-4 py-2 font-semibold dark:bg-gray-800">
            貼文結果 ({searchResults.posts.length})
          </div>
        )}
        {tag && (
          <div className="bg-gray-50 px-4 py-2 font-semibold dark:bg-gray-800">
            #{tag} 的貼文 {Array.isArray(postsToShow) ? `(${postsToShow.length})` : ""}
          </div>
        )}

        {initialLoading ? (
          <div className="p-4 text-center text-gray-500">載入中...</div>
        ) : postsToShow.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            {searchResults ? (
              <div>
                <p className="text-lg font-semibold">沒有找到相關貼文</p>
                <p className="mt-2 text-sm">試試其他搜尋詞</p>
              </div>
            ) : (
              <div>
                <p className="text-lg font-semibold">目前還沒有貼文</p>
              </div>
            )}
          </div>
        ) : (
          <>
            <ul>
              {postsToShow.map((p) => {
                console.log(p);
                return (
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
                      showMenu={false}
                    />
                  </li>
                );
              })}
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
          </>
        )}
      </div>
    </main>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={
      <main className="mx-auto max-w-2xl border-x dark:border-gray-800">
        <div className="p-4 text-center text-gray-500">載入中...</div>
      </main>
    }>
      <ExplorePageContent />
    </Suspense>
  );
}
