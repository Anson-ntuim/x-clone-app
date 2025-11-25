"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { getFollowers, getFollowing } from "@/services/users";
import { useFollow } from "@/hooks/useFollow";
import Link from "next/link";
import { useSession } from "next-auth/react";

type User = {
  id: string;
  username: string;
  name?: string | null;
  image?: string | null;
  bio?: string | null;
  isFollowing: boolean;
};

type Props = {
  username: string;
  initialTab: "followers" | "following";
  onClose: () => void;
  onFollowChange?: () => void;
};

function UserItem({
  user,
  currentUserId,
  onFollowChange,
}: {
  user: User;
  currentUserId?: string;
  onFollowChange?: () => void;
}) {
  const { following, toggle, submitting } = useFollow(
    user.username,
    user.isFollowing,
    0
  );

  const isOwnProfile = currentUserId === user.id;

  const handleToggle = async () => {
    await toggle();
    // 通知父組件更新數據
    if (onFollowChange) {
      onFollowChange();
    }
  };

  return (
    <div className="flex items-start gap-3 border-b border-gray-200 px-4 py-3 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50">
      <Link href={`/${user.username}`} onClick={(e) => e.stopPropagation()}>
        <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-full bg-gray-300 dark:bg-gray-700">
          {user.image && (
            <img
              src={user.image}
              alt={user.username}
              className="h-full w-full object-cover"
            />
          )}
        </div>
      </Link>
      <div className="flex-1 min-w-0">
        <Link href={`/${user.username}`}>
          <div className="flex items-center gap-1">
            <span className="font-bold hover:underline">
              {user.name || user.username}
            </span>
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            @{user.username}
          </div>
        </Link>
        {user.bio && (
          <div className="mt-1 text-sm text-gray-700 dark:text-gray-300">
            {user.bio}
          </div>
        )}
      </div>
      {!isOwnProfile && (
        <button
          onClick={handleToggle}
          disabled={submitting}
          className={`rounded-full px-4 py-1.5 text-sm font-bold transition-colors ${
            following
              ? "border border-gray-300 bg-white hover:bg-red-50 hover:border-red-600 hover:text-red-600 dark:border-gray-600 dark:bg-gray-900 dark:hover:bg-red-900/20"
              : "bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
          }`}
        >
          {following ? "Following" : "Follow"}
        </button>
      )}
    </div>
  );
}

export default function FollowListModal({
  username,
  initialTab,
  onClose,
  onFollowChange,
}: Props) {
  const [tab, setTab] = useState<"followers" | "following">(initialTab);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const { data: session } = useSession();

  useEffect(() => {
    loadUsers();
  }, [tab, username]);

  async function loadUsers() {
    setLoading(true);
    try {
      const data =
        tab === "followers"
          ? await getFollowers(username)
          : await getFollowing(username);
      setUsers(data.users);
    } catch (error) {
      console.error("Failed to load users:", error);
    } finally {
      setLoading(false);
    }
  }

  const handleFollowChange = () => {
    // 重新載入列表
    loadUsers();
    // 通知父組件更新
    if (onFollowChange) {
      onFollowChange();
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="fixed left-1/2 top-1/2 z-50 w-full max-w-xl -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white shadow-xl dark:bg-gray-900">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center border-b border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
          <button
            onClick={onClose}
            className="rounded-full p-2 hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <h2 className="ml-8 text-xl font-bold">@{username}</h2>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-800">
          <button
            onClick={() => setTab("followers")}
            className={`flex-1 px-4 py-3 font-semibold ${
              tab === "followers"
                ? "border-b-4 border-black dark:border-white"
                : "border-b-4 border-transparent text-gray-500 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800"
            }`}
          >
            Followers
          </button>
          <button
            onClick={() => setTab("following")}
            className={`flex-1 px-4 py-3 font-semibold ${
              tab === "following"
                ? "border-b-4 border-black dark:border-white"
                : "border-b-4 border-transparent text-gray-500 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800"
            }`}
          >
            Following
          </button>
        </div>

        {/* Content */}
        <div className="max-h-[60vh] overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              載入中...
            </div>
          ) : users.length === 0 ? (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              {tab === "followers" ? "還沒有追蹤者" : "還沒有追蹤任何人"}
            </div>
          ) : (
            users.map((user) => (
              <UserItem
                key={user.id}
                user={user}
                currentUserId={session?.user?.id}
                onFollowChange={handleFollowChange}
              />
            ))
          )}
        </div>
      </div>
    </>
  );
}
