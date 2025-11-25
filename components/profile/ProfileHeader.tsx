"use client";

import Link from "next/link";
import { Calendar, MapPin } from "lucide-react";
import { useFollow } from "@/hooks/useFollow";
import { useState, useEffect } from "react";
import FollowListModal from "./FollowListModal";
import { getUser } from "@/services/users";

type Props = {
  username: string;
  name?: string | null;
  bio?: string | null;
  image?: string | null;
  bannerImage?: string | null;
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
  joinedDate?: string;
  isFollowing?: boolean;
  isOwnProfile?: boolean;
};

export default function ProfileHeader({
  username,
  name,
  bio,
  image,
  bannerImage,
  followersCount = 0,
  followingCount = 0,
  postsCount = 0,
  joinedDate,
  isFollowing = false,
  isOwnProfile = false,
}: Props) {
  const {
    following,
    followersCount: liveFollowers,
    toggle,
    submitting,
  } = useFollow(username, isFollowing, followersCount);

  const [showFollowModal, setShowFollowModal] = useState(false);
  const [followModalTab, setFollowModalTab] = useState<
    "followers" | "following"
  >("followers");
  const [liveFollowingCount, setLiveFollowingCount] = useState(followingCount);
  const [refreshKey, setRefreshKey] = useState(0);

  // 同步 followingCount prop 的變化
  useEffect(() => {
    setLiveFollowingCount(followingCount);
  }, [followingCount]);

  // 當 modal 中有追蹤變化時，重新獲取數據
  const handleFollowChange = async () => {
    try {
      const data = await getUser(username);
      if (data.user) {
        setLiveFollowingCount(data.user.followingCount);
        // 強制重新渲染 modal 以更新列表
        setRefreshKey((prev) => prev + 1);
      }
    } catch (error) {
      console.error("Failed to update counts:", error);
    }
  };

  return (
    <div>
      {/* Banner */}
      <div className="h-48 bg-gray-300 overflow-hidden dark:bg-gray-700">
        {bannerImage && (
          <img
            src={bannerImage}
            alt={`${username} banner`}
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        )}
      </div>

      {/* Avatar & Info */}
      <div className="px-4">
        <div className="-mt-16 mb-4 flex items-end justify-between">
          <div className="h-32 w-32 rounded-full border-4 border-white bg-gray-400 overflow-hidden dark:border-gray-900 dark:bg-gray-700">
            {image && (
              <img
                src={image}
                alt={`${username} avatar`}
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            )}
          </div>
          {isOwnProfile ? (
            <Link
              href="/settings/profile"
              className="rounded-full border border-gray-300 px-4 py-2 font-bold transition-colors hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800"
            >
              Edit profile
            </Link>
          ) : (
            <button
              onClick={toggle}
              disabled={submitting}
              className={`rounded-full px-4 py-2 font-bold transition-colors ${
                following
                  ? "border border-gray-300 bg-white hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-900 dark:hover:bg-gray-800"
                  : "bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
              }`}
            >
              {following ? "Following" : "Follow"}
            </button>
          )}
        </div>

        <div className="mb-4">
          <h1 className="text-xl font-bold">{name || username}</h1>
          <div className="text-gray-500 dark:text-gray-400">@{username}</div>
        </div>

        {bio && <div className="mb-3 whitespace-pre-wrap">{bio}</div>}

        {joinedDate && (
          <div className="mb-3 flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
            <Calendar className="h-4 w-4" />
            <span>
              加入時間{" "}
              {new Date(joinedDate).toLocaleDateString("zh-TW", {
                year: "numeric",
                month: "long",
              })}
            </span>
          </div>
        )}

        <div className="mb-4 flex gap-4 text-sm">
          <div
            className="hover:underline cursor-pointer"
            onClick={() => {
              setFollowModalTab("following");
              setShowFollowModal(true);
            }}
          >
            <span className="font-bold text-black dark:text-white">
              {liveFollowingCount}
            </span>{" "}
            <span className="text-gray-500 dark:text-gray-400">Following</span>
          </div>
          <div
            className="hover:underline cursor-pointer"
            onClick={() => {
              setFollowModalTab("followers");
              setShowFollowModal(true);
            }}
          >
            <span className="font-bold text-black dark:text-white">
              {liveFollowers}
            </span>{" "}
            <span className="text-gray-500 dark:text-gray-400">Followers</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-800"></div>

      {/* Follow List Modal */}
      {showFollowModal && (
        <FollowListModal
          key={refreshKey}
          username={username}
          initialTab={followModalTab}
          onClose={() => setShowFollowModal(false)}
          onFollowChange={handleFollowChange}
        />
      )}
    </div>
  );
}
