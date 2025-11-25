"use client";

import { useEffect, useState } from "react";
import { getUser } from "@/services/users";
import ProfileHeader from "@/components/profile/ProfileHeader";
import UserPostList from "@/components/profile/UserPostList";
import UserRepostList from "@/components/profile/UserRepostList";
import UserReplyList from "@/components/profile/UserReplyList";
import { useCurrentUser } from "@/hooks/useCurrentUser";

type Tab = "posts" | "reposts" | "replies";

export default function ProfileByUsernamePage({
  params,
}: {
  params: { username: string };
}) {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("posts");
  const { username: currentUsername } = useCurrentUser();

  useEffect(() => {
    (async () => {
      try {
        const data = await getUser(params.username);
        setUser(data.user);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [params.username]);

  if (loading) return <div className="p-4">Loading…</div>;
  if (!user) return <div className="p-4">User not found</div>;

  return (
    <div className="mx-auto max-w-2xl border-x dark:border-gray-800">
      <ProfileHeader
        username={user.username}
        name={user.name}
        bio={user.bio}
        image={user.image}
        bannerImage={user.bannerImage}
        followersCount={user.followersCount}
        followingCount={user.followingCount}
        postsCount={user.postsCount}
        joinedDate={user.createdAt}
        isFollowing={user.isFollowing}
        isOwnProfile={currentUsername === user.username}
      />

      <div className="sticky top-0 z-10 flex bg-white shadow-[inset_0_-1px_0_0_#e5e7eb] dark:bg-gray-900">
        <button
          onClick={() => setTab("posts")}
          className={`flex-1 px-4 py-3 font-semibold ${
            tab === "posts"
              ? "border-b-4 border-black dark:border-white"
              : "border-b-4 border-transparent text-gray-500 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800"
          }`}
        >
          貼文
        </button>
        <button
          onClick={() => setTab("reposts")}
          className={`flex-1 px-4 py-3 font-semibold ${
            tab === "reposts"
              ? "border-b-4 border-black dark:border-white"
              : "border-b-4 border-transparent text-gray-500 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800"
          }`}
        >
          轉發
        </button>
        <button
          onClick={() => setTab("replies")}
          className={`flex-1 px-4 py-3 font-semibold ${
            tab === "replies"
              ? "border-b-4 border-black dark:border-white"
              : "border-b-4 border-transparent text-gray-500 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800"
          }`}
        >
          留言
        </button>
      </div>

      {tab === "posts" && <UserPostList username={user.username} />}
      {tab === "reposts" && <UserRepostList username={user.username} />}
      {tab === "replies" && <UserReplyList username={user.username} />}
    </div>
  );
}
