"use client";

import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import ReplyComposer from "@/components/reply/ReplyComposer";
import ReplyList from "@/components/reply/ReplyList";
import LikeButton from "@/components/post/LikeButton";
import RepostButton from "@/components/post/RepostButton";
import Link from "next/link";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { PostContentWithMentions } from "./PostContent";
import { usePostUpdate } from "@/hooks/usePusher";

type Props = {
  id: string;
  authorUsername?: string;
  authorName?: string | null;
  authorImage?: string | null;
  content?: string;
  media?: Array<{ id: string; url: string }>;
  likeCount?: number;
  repostCount?: number;
  replyCount?: number;
  initiallyLiked?: boolean;
  initiallyReposted?: boolean;
};

export default function PostDetailWithReplies(props: Props) {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const { user, loading } = useCurrentUser();
  const [authorImageError, setAuthorImageError] = useState(false);
  const [replyCount, setReplyCount] = useState(props.replyCount ?? 0);

  function handleReplySuccess() {
    setRefreshTrigger((prev) => prev + 1);
  }

  usePostUpdate({
    postId: props.id,
    onReplyUpdate: (data) => {
      if (typeof data.replyCount === "number") {
        setReplyCount(data.replyCount);
      }
    },
  });

  useEffect(() => {
    setReplyCount(props.replyCount ?? 0);
  }, [props.replyCount]);

  return (
    <div>
      <div className="border-b border-gray-200 px-4 py-3 dark:border-gray-800">
        {/* 作者資訊 */}
        <div className="flex items-center gap-3">
          <Link
            href={`/profiles/${props.authorUsername}`}
            className="flex-shrink-0"
          >
            {props.authorImage && !authorImageError ? (
              <img
                src={props.authorImage}
                alt={props.authorName || props.authorUsername || "author"}
                className="h-10 w-10 rounded-full object-cover"
                onError={() => setAuthorImageError(true)}
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-300 text-sm font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                {(props.authorName || props.authorUsername || "U")
                  .slice(0, 1)
                  .toUpperCase()}
              </div>
            )}
          </Link>
          <div className="min-w-0">
            <Link
              href={`/profiles/${props.authorUsername}`}
              className="flex items-center gap-1 min-w-0"
            >
              <span className="font-bold hover:underline truncate">
                {props.authorName || props.authorUsername}
              </span>
              <span className="text-gray-500 dark:text-gray-400 truncate">
                @{props.authorUsername ?? "unknown"}
              </span>
            </Link>
          </div>
        </div>

        <div className="mt-3 whitespace-pre-wrap text-xl">
          <PostContentWithMentions content={props.content ?? ""} />
        </div>

        {/* 圖片顯示 */}
        {props.media && props.media.length > 0 && (
          <div
            className={`mt-3 grid gap-0.5 overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-700 ${
              props.media.length === 1
                ? "grid-cols-1"
                : props.media.length === 2
                ? "grid-cols-2"
                : props.media.length === 3
                ? "grid-cols-2"
                : "grid-cols-2"
            }`}
          >
            {props.media.map((media, idx) => (
              <img
                key={media.id}
                src={media.url}
                alt="Post media"
                className={`w-full object-cover ${
                  props.media!.length === 3 && idx === 0 ? "col-span-2" : ""
                }`}
                style={{
                  maxHeight: props.media!.length === 1 ? "500px" : "280px",
                }}
              />
            ))}
          </div>
        )}

        {/* 互動按鈕 */}
        <div className="mt-4 flex items-center justify-between max-w-md border-b border-gray-200 pb-3 dark:border-gray-800">
          <div className="flex items-center gap-1 text-gray-500">
            <div className="rounded-full p-2">
              <MessageCircle className="h-[18px] w-[18px]" />
            </div>
            <span className="text-sm">{replyCount}</span>
          </div>
          <RepostButton
            postId={props.id}
            initialReposted={props.initiallyReposted ?? false}
            initialCount={props.repostCount ?? 0}
          />
          <LikeButton
            postId={props.id}
            initialLiked={props.initiallyLiked ?? false}
            initialCount={props.likeCount ?? 0}
          />
          <div className="w-9"></div> {/* Spacer for balance */}
        </div>
      </div>

      <div className="border-b border-gray-200 dark:border-gray-800">
        {loading ? (
          <div className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
            Loading…
          </div>
        ) : user ? (
          <ReplyComposer postId={props.id} onSuccess={handleReplySuccess} />
        ) : (
          <div className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
            請先登入以回覆。
          </div>
        )}
      </div>

      <div>
        <ReplyList postId={props.id} refreshTrigger={refreshTrigger} />
      </div>
    </div>
  );
}
