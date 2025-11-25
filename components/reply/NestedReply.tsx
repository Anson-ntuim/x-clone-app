"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { formatDistanceToNow } from "date-fns";
import { zhTW } from "date-fns/locale";
import { MessageCircle, Trash2 } from "lucide-react";
import { deletePost } from "@/services/posts";
import ReplyComposer from "./ReplyComposer";
import { listReplies } from "@/services/replies";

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
  _count: {
    likes: number;
    reposts: number;
    replies: number;
  };
};

type Props = {
  reply: Reply;
  depth?: number;
  currentUserId: string | null;
  onDelete?: () => void;
  rootPostId: string;
};

export default function NestedReply({
  reply,
  depth = 0,
  currentUserId,
  onDelete,
  rootPostId,
}: Props) {
  const [showReplies, setShowReplies] = useState(false);
  const [showReplyComposer, setShowReplyComposer] = useState(false);
  const [childReplies, setChildReplies] = useState<Reply[]>([]);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [imageError, setImageError] = useState(false);

  const hasReplies = reply._count.replies > 0;
  const indentStyle = depth > 0 ? { paddingLeft: `${depth * 2}rem` } : {};

  const handleToggleReplies = async () => {
    if (!showReplies && childReplies.length === 0) {
      // 載入子回覆
      setLoadingReplies(true);
      try {
        const data = await listReplies(reply.id, { limit: 50 });
        setChildReplies(data.items ?? []);
      } catch (error) {
        console.error("Failed to load replies:", error);
      } finally {
        setLoadingReplies(false);
      }
    }
    setShowReplies(!showReplies);
  };

  const handleDelete = async () => {
    if (!confirm("確定要刪除這則回覆嗎？")) return;
    try {
      await deletePost(reply.id);
      onDelete?.();
    } catch (error) {
      console.error("Failed to delete reply:", error);
      alert("刪除失敗");
    }
  };

  const handleReplySuccess = async () => {
    setShowReplyComposer(false);
    // 重新載入子回覆
    try {
      const data = await listReplies(reply.id, { limit: 50 });
      setChildReplies(data.items ?? []);
      setShowReplies(true);
    } catch (error) {
      console.error("Failed to reload replies:", error);
    }
  };

  return (
    <div>
      <div
        className="relative border-b border-gray-200 py-3 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900"
        style={indentStyle}
      >
        {/* 連接線 */}
        {depth > 0 && (
          <div className="absolute left-0 top-0 h-full w-8 border-l-2 border-gray-300 dark:border-gray-700" />
        )}

        <div className="flex gap-3 px-4">
          {/* 頭像 */}
          {reply.author.image && !imageError ? (
            <img
              src={reply.author.image}
              alt={reply.author.name || reply.author.username}
              className="h-10 w-10 flex-shrink-0 rounded-full object-cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gray-300 text-sm font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
              {reply.author.name
                ? reply.author.name.slice(0, 1).toUpperCase()
                : reply.author.username.slice(0, 1).toUpperCase()}
            </div>
          )}

          {/* 內容區 */}
          <div className="flex-1 min-w-0">
            {/* 作者資訊 */}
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

            {/* 回覆內容 */}
            <div className="mt-1 text-gray-900 dark:text-gray-100 whitespace-pre-wrap break-words">
              {reply.content}
            </div>

            {/* 操作按鈕 */}
            <div className="mt-2 flex items-center gap-4 text-gray-500 dark:text-gray-400">
              {/* 回覆按鈕 */}
              <button
                onClick={() => setShowReplyComposer(!showReplyComposer)}
                className="flex items-center gap-1 text-sm transition-colors hover:text-blue-500"
              >
                <MessageCircle size={16} />
                <span>回覆</span>
              </button>

              {/* 顯示回覆按鈕 */}
              {hasReplies && (
                <button
                  onClick={handleToggleReplies}
                  className="text-sm text-blue-500 hover:underline"
                  disabled={loadingReplies}
                >
                  {loadingReplies
                    ? "載入中..."
                    : showReplies
                      ? `隱藏回覆 (${reply._count.replies})`
                      : `顯示回覆 (${reply._count.replies})`}
                </button>
              )}

              {/* 刪除按鈕 */}
              {currentUserId === reply.author.id && (
                <button
                  onClick={handleDelete}
                  className="ml-auto flex items-center gap-1 text-sm transition-colors hover:text-red-500"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 回覆輸入框 */}
      {showReplyComposer && (
        <div
          className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900"
          style={depth > 0 ? { paddingLeft: `${(depth + 1) * 2}rem` } : { paddingLeft: "2rem" }}
        >
          <ReplyComposer
            postId={reply.id}
            onSuccess={handleReplySuccess}
            replyingTo={reply.author.username}
          />
        </div>
      )}

      {/* 子回覆 */}
      {showReplies && childReplies.length > 0 && (
        <div>
          {childReplies.map((childReply) => (
            <NestedReply
              key={childReply.id}
              reply={childReply}
              depth={depth + 1}
              currentUserId={currentUserId}
              onDelete={() =>
                setChildReplies((prev) =>
                  prev.filter((r) => r.id !== childReply.id)
                )
              }
              rootPostId={rootPostId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
