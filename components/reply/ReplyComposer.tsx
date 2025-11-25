"use client";

import { useState, useRef, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { createReply } from "@/services/replies";
import { MentionAutocomplete } from "@/components/post/MentionAutocomplete";

type Props = {
  postId: string;
  onSuccess?: () => void;
  replyingTo?: string;
};

export default function ReplyComposer({ postId, onSuccess, replyingTo }: Props) {
  const { data: session } = useSession();
  const { image: userImage, name: userName } = useCurrentUser();
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionPosition, setMentionPosition] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // 點擊外部區域時關閉自動完成
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        mentionQuery !== null &&
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setMentionQuery(null);
      }
    };

    if (mentionQuery !== null) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [mentionQuery]);

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setContent(newContent);

    // 偵測 @mention
    const cursorPosition = e.target.selectionStart;
    const textBeforeCursor = newContent.substring(0, cursorPosition);
    // 匹配 @ 後面跟著可選的字元（包括空字串）
    const mentionMatch = textBeforeCursor.match(/@(\w*)$/);

    if (mentionMatch) {
      const query = mentionMatch[1]; // 可能是空字串（當只輸入 @ 時）
      setMentionQuery(query);
      setMentionPosition(cursorPosition);
    } else {
      // 如果游標不在 @mention 範圍內，關閉自動完成
      setMentionQuery(null);
    }
  };

  const handleMentionSelect = (username: string) => {
    const textBeforeMention = content.substring(0, mentionPosition - (mentionQuery?.length || 0) - 1);
    const textAfterMention = content.substring(mentionPosition);
    const newContent = `${textBeforeMention}@${username} ${textAfterMention}`;
    setContent(newContent);
    setMentionQuery(null);

    // 設定游標位置
    setTimeout(() => {
      if (textareaRef.current) {
        const newPosition = textBeforeMention.length + username.length + 2; // +2 for @ and space
        textareaRef.current.setSelectionRange(newPosition, newPosition);
        textareaRef.current.focus();
      }
    }, 0);
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await createReply(postId, { content: content.slice(0, 280) });
      setContent("");
      setMentionQuery(null);
      onSuccess?.();
    } catch (err: any) {
      setError(err?.response?.data?.error ?? err?.message ?? "Failed to reply");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex gap-3 px-4 py-3">
      {/* 用戶頭像 */}
      {userImage && !imageError ? (
        <img
          src={userImage}
          alt={userName || "User"}
          className="h-10 w-10 flex-shrink-0 rounded-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gray-300 text-sm font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
          {userName ? userName.slice(0, 1).toUpperCase() : "U"}
        </div>
      )}

      {/* 輸入區域 */}
      <div className="flex-1 relative" ref={containerRef}>
        {replyingTo && (
          <div className="mb-2 text-sm text-gray-500 dark:text-gray-400">
            回覆給 <span className="text-blue-500">@{replyingTo}</span>
          </div>
        )}
        <textarea
          ref={textareaRef}
          className="w-full resize-none border-none bg-transparent p-0 text-lg outline-none placeholder:text-gray-500 dark:text-gray-100"
          rows={2}
          maxLength={280}
          placeholder={replyingTo ? `回覆 @${replyingTo}...` : "留言回覆..."}
          value={content}
          onChange={handleContentChange}
          onKeyDown={(e) => {
            // 如果正在顯示自動完成，讓箭頭鍵和 Enter 鍵由自動完成處理
            if (mentionQuery !== null && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === "Tab")) {
              e.preventDefault();
              // Enter 鍵會由 MentionAutocomplete 的 useEffect 處理
            }
          }}
        />

        {/* @mention 自動完成 */}
        {mentionQuery !== null && (
          <MentionAutocomplete
            query={mentionQuery}
            cursorPosition={mentionPosition}
            onSelect={handleMentionSelect}
            onClose={() => setMentionQuery(null)}
          />
        )}
        <div className="mt-2 flex items-center justify-between border-t border-gray-200 pt-2 dark:border-gray-800">
          {content.length > 0 && (
            <span
              className={`text-sm ${
                content.length > 260
                  ? "font-semibold text-orange-500"
                  : "text-gray-500"
              }`}
            >
              {280 - content.length}
            </span>
          )}
          <button
            type="submit"
            disabled={submitting || content.trim().length === 0}
            className="ml-auto rounded-full bg-blue-500 px-4 py-1.5 text-sm font-bold text-white transition-colors hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "送出中..." : "回覆"}
          </button>
        </div>
        {error && <div className="mt-2 text-sm text-red-600">{error}</div>}
      </div>
    </form>
  );
}
