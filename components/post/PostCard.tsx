"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageCircle, Repeat } from "lucide-react";
import LikeButton from "./LikeButton";
import RepostButton from "./RepostButton";
import PostMenu from "./PostMenu";
import { useState } from "react";
import { usePostUpdate } from "@/hooks/usePusher";
import { PostContentWithMentions } from "./PostContent";

type PostCardProps = {
  id: string;
  content: string;
  createdAt?: string;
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
  isLiked?: boolean;
  isReposted?: boolean;
  repostedBy?: {
    id: string;
    username: string;
    name: string | null;
    image: string | null;
  } | null;
  currentUserId?: string | null;
  onDelete?: () => void;
  showMenu?: boolean;
  onReplyCountUpdate?: (count: number) => void;
};

export default function PostCard({
  id,
  content,
  createdAt,
  author,
  media,
  _count,
  isLiked = false,
  isReposted = false,
  repostedBy = null,
  currentUserId,
  onDelete,
  showMenu = true,
  onReplyCountUpdate,
}: PostCardProps) {
  const router = useRouter();
  const isOwner = currentUserId && author.id === currentUserId;
  const [imageError, setImageError] = useState(false);
  const [replyCount, setReplyCount] = useState(_count.replies);

  // 訂閱 Pusher 即時更新回覆數
  usePostUpdate({
    postId: id,
    onReplyUpdate: (data) => {
      setReplyCount(data.replyCount);
      onReplyCountUpdate?.(data.replyCount);
    },
  });

  function formatTimeAgo(iso?: string) {
    if (!iso) return "";
    const now = Date.now();
    const ts = new Date(iso).getTime();
    const diff = Math.max(0, now - ts);
    const s = Math.floor(diff / 1000);
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    const d = Math.floor(h / 24);
    if (d < 7) return `${d}d`;
    const w = Math.floor(d / 7);
    if (w < 4) return `${w}w`;
    const mo = Math.floor(d / 30);
    if (mo < 12) return `${mo}mo`;
    const y = Math.floor(d / 365);
    return `${y}y`;
  }

  return (
    <article className="border-b border-gray-200 px-4 py-3 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900/50">
      {/* 轉發資訊 */}
      {repostedBy && (
        <div className="mb-2 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 pl-8">
          <Repeat className="h-4 w-4" />
          <Link
            href={`/profiles/${repostedBy.username}`}
            className="font-semibold hover:underline"
          >
            {repostedBy.name || repostedBy.username} 轉發了
          </Link>
        </div>
      )}

      <div className="flex gap-3">
        {/* 頭像 */}
        <Link href={`/profiles/${author.username}`} className="flex-shrink-0">
        {author.image && !imageError ? (
          <img
            src={author.image}
            alt={author.name || author.username}
            className="h-10 w-10 rounded-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-300 text-sm font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
            {(author.name || author.username).slice(0, 1).toUpperCase()}
          </div>
        )}
      </Link>

      {/* 主要內容 */}
      <div className="flex-1 min-w-0">
        {/* 作者資訊與選單 */}
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/profiles/${author.username}`}
            className="flex items-center gap-1 min-w-0"
          >
            <span className="font-bold hover:underline truncate">
              {author.name || author.username}
            </span>
            <span className="text-gray-500 dark:text-gray-400 truncate">
              @{author.username}
            </span>
            {createdAt && (
              <span className="text-gray-500 dark:text-gray-400">
                · {formatTimeAgo(createdAt)}
              </span>
            )}
          </Link>
          {showMenu && (
            <PostMenu
              postId={id}
              isOwner={Boolean(isOwner)}
              onDeleteSuccess={onDelete}
            />
          )}
        </div>

        {/* 內容 */}
        <div
          onClick={(e) => {
            // 只在點擊內容區域時導航，不影響內部連結
            if ((e.target as HTMLElement).tagName !== 'A') {
              router.push(`/post/${id}`);
            }
          }}
          className="cursor-pointer"
        >
          <p className="mt-1 whitespace-pre-wrap break-words">
            <PostContentWithMentions content={content} />
          </p>

          {/* 圖片顯示 */}
          {media && media.length > 0 && (
            <div
              className={`mt-3 grid gap-0.5 overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-700 ${
                media.length === 1
                  ? "grid-cols-1"
                  : media.length === 2
                  ? "grid-cols-2"
                  : media.length === 3
                  ? "grid-cols-2"
                  : "grid-cols-2"
              }`}
            >
              {media.map((m, idx) => (
                <img
                  key={m.id}
                  src={m.url}
                  alt="Post media"
                  className={`w-full object-cover ${
                    media.length === 3 && idx === 0 ? "col-span-2" : ""
                  }`}
                  style={{
                    maxHeight: media.length === 1 ? "500px" : "280px",
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* 互動按鈕 */}
        <div className="mt-3 flex items-center justify-between max-w-md">
          <Link
            href={`/post/${id}`}
            className="group flex items-center gap-1 text-gray-500 transition-colors hover:text-blue-500"
          >
            <div className="rounded-full p-2 transition-colors group-hover:bg-blue-50 dark:group-hover:bg-blue-900/20">
              <MessageCircle className="h-[18px] w-[18px]" />
            </div>
            <span className="text-sm">{replyCount || 0}</span>
          </Link>
          <RepostButton
            postId={id}
            initialReposted={isReposted}
            initialCount={_count.reposts}
          />
          <LikeButton
            postId={id}
            initialLiked={isLiked}
            initialCount={_count.likes}
          />
          <div className="w-9"></div> {/* Spacer for balance */}
        </div>
      </div>
      </div>
    </article>
  );
}
