"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import UserLikeList from "@/components/profile/UserLikeList";

export default function LikedPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // 等待 session 載入
  if (status === "loading") {
    return (
      <div className="mx-auto max-w-2xl border-x p-4">
        <div className="text-center text-gray-500">Loading…</div>
      </div>
    );
  }

  // 如果沒有 session，導向登入頁
  if (status === "unauthenticated" || !session || !session.user?.username) {
    router.push("/signin");
    return (
      <div className="mx-auto max-w-2xl border-x p-4">
        <div className="text-center text-red-600">請先登入</div>
      </div>
    );
  }

  const username = session.user.username;

  return (
    <main className="mx-auto max-w-2xl border-x">
      <div className="sticky top-0 z-10 border-b bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <h1 className="text-xl font-bold">按讚的貼文</h1>
      </div>
      <div className="p-4 dark:border-gray-800">
        <UserLikeList username={username} />
      </div>
    </main>
  );
}
