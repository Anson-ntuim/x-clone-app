"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import ProfileHeader from "@/components/profile/ProfileHeader";
import UserPostList from "@/components/profile/UserPostList";

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { user, loading: userLoading } = useCurrentUser();
  const [loading, setLoading] = useState(true);
  const [fullUser, setFullUser] = useState<any>(null);

  useEffect(() => {
    // 如果 session 還在載入中，等待
    if (status === "loading" || userLoading) return;

    // 如果沒有 session，導向登入頁
    if (status === "unauthenticated" || !session || !session.user?.username) {
      router.push("/signin");
      return;
    }

    // 如果有 useCurrentUser 的資料，使用它；否則需要獲取完整資料（包含 followersCount 等）
    if (user) {
      // 使用 useCurrentUser 的資料，但需要獲取統計資訊
      (async () => {
        try {
          const { getUser } = await import("@/services/users");
          const data = await getUser(user.username);
          setFullUser(data.user);
        } catch (e) {
          console.error(e);
          // 如果獲取失敗，至少使用 useCurrentUser 的資料
          setFullUser({
            ...user,
            followersCount: 0,
            followingCount: 0,
            postsCount: 0,
            createdAt: new Date(),
          });
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [session, status, router, user, userLoading]);

  // 等待 session 載入
  if (status === "loading" || loading || userLoading) {
    return <div className="p-4">Loading…</div>;
  }

  // 如果沒有 session，不顯示內容（會導向登入）
  if (status === "unauthenticated" || !session) {
    return null;
  }

  if (!fullUser) return <div className="p-4">User not found</div>;

  return (
    <div className="mx-auto max-w-2xl border-x">
      <ProfileHeader
        username={fullUser.username}
        name={fullUser.name}
        bio={fullUser.bio}
        image={fullUser.image}
        bannerImage={fullUser.bannerImage}
        followersCount={fullUser.followersCount}
        followingCount={fullUser.followingCount}
        postsCount={fullUser.postsCount}
        joinedDate={fullUser.createdAt}
        isFollowing={false}
        isOwnProfile
      />
      <UserPostList username={fullUser.username} />
    </div>
  );
}
