"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { zhTW } from "date-fns/locale";
import { MessageCircle, Heart, Repeat2 } from "lucide-react";

type Post = {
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

type ReplyWithParentType = {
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
  parent: Post | null;
};

type Props = {
  reply: ReplyWithParentType;
};

export default function ReplyWithParent({ reply }: Props) {
  const router = useRouter();
  const [parentImageError, setParentImageError] = useState(false);
  const [replyImageError, setReplyImageError] = useState(false);

  if (!reply.parent) {
    return null;
  }

  // 找到 root post ID
  // 如果 parent 有 parentId，說明 parent 也是 reply，需要往上追溯到 root
  // 如果 parent 沒有 parentId，說明 parent 就是 root post
  const rootPostId = reply.parent.parentId || reply.parent.id;

  const handleClick = () => {
    router.push(`/post/${rootPostId}`);
  };

  return (
    <div
      onClick={handleClick}
      className="cursor-pointer border-b border-gray-200 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900"
    >
      {/* Parent Post */}
      <div className="px-4 py-3">
        <div className="flex gap-3">
          {/* Parent 頭像 */}
          {reply.parent.author.image && !parentImageError ? (
            <img
              src={reply.parent.author.image}
              alt={reply.parent.author.name || reply.parent.author.username}
              className="h-10 w-10 flex-shrink-0 rounded-full object-cover"
              onError={() => setParentImageError(true)}
            />
          ) : (
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gray-300 text-sm font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
              {reply.parent.author.name
                ? reply.parent.author.name.slice(0, 1).toUpperCase()
                : reply.parent.author.username.slice(0, 1).toUpperCase()}
            </div>
          )}

          {/* Parent 內容 */}
          <div className="flex-1 min-w-0">
            {/* Parent 作者資訊 */}
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {reply.parent.author.name || reply.parent.author.username}
              </span>
              <span className="text-gray-500 dark:text-gray-400">
                @{reply.parent.author.username}
              </span>
              <span className="text-gray-500 dark:text-gray-400">·</span>
              <span className="text-gray-500 dark:text-gray-400 text-sm">
                {formatDistanceToNow(new Date(reply.parent.createdAt), {
                  locale: zhTW,
                  addSuffix: true,
                })}
              </span>
            </div>

            {/* Parent 內容 */}
            <div className="mt-1 text-gray-900 dark:text-gray-100 whitespace-pre-wrap break-words">
              {reply.parent.content}
            </div>

            {/* Parent 媒體 */}
            {reply.parent.media && reply.parent.media.length > 0 && (
              <div className="mt-2">
                {reply.parent.media.map((m) => (
                  <img
                    key={m.id}
                    src={m.url}
                    alt="media"
                    className="rounded-2xl max-w-full"
                  />
                ))}
              </div>
            )}

            {/* Parent 統計 */}
            <div className="mt-2 flex items-center gap-4 text-gray-500 dark:text-gray-400">
              <div className="flex items-center gap-1 text-sm">
                <MessageCircle size={16} />
                <span>{reply.parent._count.replies}</span>
              </div>
              <div className="flex items-center gap-1 text-sm">
                <Repeat2 size={16} />
                <span>{reply.parent._count.reposts}</span>
              </div>
              <div className="flex items-center gap-1 text-sm">
                <Heart size={16} />
                <span>{reply.parent._count.likes}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* User's Reply - 帶縮排 */}
      <div className="px-4 py-3 pl-16 bg-gray-50 dark:bg-gray-900/50">
        <div className="flex gap-3">
          {/* Reply 頭像 */}
          {reply.author.image && !replyImageError ? (
            <img
              src={reply.author.image}
              alt={reply.author.name || reply.author.username}
              className="h-10 w-10 flex-shrink-0 rounded-full object-cover"
              onError={() => setReplyImageError(true)}
            />
          ) : (
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gray-300 text-sm font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
              {reply.author.name
                ? reply.author.name.slice(0, 1).toUpperCase()
                : reply.author.username.slice(0, 1).toUpperCase()}
            </div>
          )}

          {/* Reply 內容 */}
          <div className="flex-1 min-w-0">
            {/* Reply 作者資訊 */}
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {reply.author.name || reply.author.username}
              </span>
              <span className="text-gray-500 dark:text-gray-400">
                @{reply.author.username}
              </span>
              <span className="text-gray-500 dark:text-gray-400">·</span>
              <span className="text-gray-500 dark:text-gray-400 text-sm">
                {formatDistanceToNow(new Date(reply.createdAt), {
                  locale: zhTW,
                  addSuffix: true,
                })}
              </span>
            </div>

            {/* Reply 內容 */}
            <div className="mt-1 text-gray-900 dark:text-gray-100 whitespace-pre-wrap break-words">
              {reply.content}
            </div>

            {/* Reply 媒體 */}
            {reply.media && reply.media.length > 0 && (
              <div className="mt-2">
                {reply.media.map((m) => (
                  <img
                    key={m.id}
                    src={m.url}
                    alt="media"
                    className="rounded-2xl max-w-full"
                  />
                ))}
              </div>
            )}

            {/* Reply 統計 */}
            <div className="mt-2 flex items-center gap-4 text-gray-500 dark:text-gray-400">
              <div className="flex items-center gap-1 text-sm">
                <MessageCircle size={16} />
                <span>{reply._count.replies}</span>
              </div>
              <div className="flex items-center gap-1 text-sm">
                <Repeat2 size={16} />
                <span>{reply._count.reposts}</span>
              </div>
              <div className="flex items-center gap-1 text-sm">
                <Heart size={16} />
                <span>{reply._count.likes}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
