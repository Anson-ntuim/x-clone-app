"use client";

import { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { apiClient } from "@/services/apiClient";
import {
  Home,
  Search,
  Heart,
  Bell,
  User,
  MoreHorizontal,
  Moon,
  Sun,
} from "lucide-react";

type NavItem = {
  name: string;
  href: Route;
  icon: React.ComponentType<{ className?: string }>;
};

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const {
    user,
    image: userImage,
    name: userName,
    username: userUsername,
  } = useCurrentUser();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(false);
  const [imageError, setImageError] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // 初始化主題（localStorage > 系統偏好）
    const stored =
      typeof window !== "undefined" ? localStorage.getItem("theme") : null;
    const prefersDark =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    const shouldDark = stored ? stored === "dark" : prefersDark;
    setIsDark(shouldDark);
    if (shouldDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }

    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  // 當 user image 改變時，重置 imageError
  useEffect(() => {
    setImageError(false);
  }, [userImage]);

  // 載入未讀通知數量
  useEffect(() => {
    if (session) {
      const fetchUnreadCount = async () => {
        try {
          const response = await apiClient.get<{ count: number }>(
            "/notifications/unread-count"
          );
          setUnreadCount(response.data.count);
        } catch (error) {
          console.error("Failed to fetch unread count:", error);
        }
      };
      fetchUnreadCount();
      // 每 30 秒更新一次
      const interval = setInterval(fetchUnreadCount, 30000);
      // 監聽通知更新事件
      const handleNotificationUpdate = () => {
        fetchUnreadCount();
      };
      window.addEventListener("notificationUpdated", handleNotificationUpdate);
      return () => {
        clearInterval(interval);
        window.removeEventListener("notificationUpdated", handleNotificationUpdate);
      };
    }
  }, [session]);

  const navItems: NavItem[] = [
    { name: "Home", href: "/", icon: Home },
    { name: "Explore", href: "/explore", icon: Search },
    { name: "Liked", href: "/liked", icon: Heart },
    { name: "Notifications", href: "/notifications", icon: Bell },
    { name: "Profile", href: "/myProfile", icon: User },
  ];

  return (
    <aside className="fixed left-0 top-0 h-screen w-72 border-r bg-white px-6 py-8 dark:border-gray-800 dark:bg-gray-900">
      <div className="mb-8 flex items-center gap-3">
        <img
          src="/logo.jpg"
          alt="Logo"
          className="h-10 w-10 rounded-full object-cover"
        />
        <h1 className="text-2xl font-bold">Anson's X</h1>
      </div>

      <nav className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          const isNotifications = item.href === "/notifications";
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group relative flex items-center gap-4 rounded-full px-5 py-3 text-xl transition-all ${
                isActive
                  ? "font-bold"
                  : "font-normal hover:bg-gray-100 dark:hover:bg-gray-800"
              }`}
            >
              <div className="relative">
                <Icon
                  className={`h-7 w-7 ${
                    isActive
                      ? "stroke-[2.5]"
                      : "stroke-[2] group-hover:stroke-[2.5]"
                  }`}
                />
                {isNotifications && unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </div>
              <span className={isActive ? "font-bold" : ""}>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <Link
        href="/compose"
        className="mt-6 block w-full rounded-full bg-black px-6 py-3 text-center font-bold text-white transition-colors hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
      >
        Post
      </Link>

      <div className="absolute bottom-4 left-4 right-4">
        {status === "loading" ? (
          <div className="flex items-center gap-3 rounded-full p-3">
            <div className="h-10 w-10 animate-pulse rounded-full bg-gray-300"></div>
            <div className="flex-1">
              <div className="h-4 w-24 animate-pulse rounded bg-gray-300"></div>
              <div className="mt-1 h-3 w-16 animate-pulse rounded bg-gray-300"></div>
            </div>
          </div>
        ) : session ? (
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="flex w-full items-center gap-3 rounded-full p-3 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {userImage && !imageError ? (
                <img
                  src={userImage}
                  alt={userName || "User"}
                  className="h-10 w-10 rounded-full object-cover"
                  onError={() => setImageError(true)}
                />
              ) : (
                <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center text-gray-500 text-xs dark:bg-gray-700">
                  {(userName || "U").slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="flex-1 text-left">
                <div className="font-semibold">{userName || "User"}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  @{userUsername || "user"}
                </div>
              </div>
              <MoreHorizontal className="h-5 w-5 text-gray-500 dark:text-gray-300" />
            </button>

            {menuOpen && (
              <div className="absolute bottom-14 right-0 z-20 w-56 overflow-hidden rounded-xl border bg-white shadow-lg dark:border-gray-800 dark:bg-gray-900">
                <div className="px-4 py-2 text-sm font-semibold text-gray-500 dark:text-gray-400">
                  設定
                </div>
                <button
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-800"
                  onClick={() => {
                    const nextDark = !isDark;
                    setIsDark(nextDark);
                    if (nextDark) {
                      document.documentElement.classList.add("dark");
                      localStorage.setItem("theme", "dark");
                    } else {
                      document.documentElement.classList.remove("dark");
                      localStorage.setItem("theme", "light");
                    }
                    setMenuOpen(false);
                  }}
                >
                  <span>深色模式</span>
                  {isDark ? (
                    <Moon className="h-5 w-5" />
                  ) : (
                    <Sun className="h-5 w-5" />
                  )}
                </button>
                <div className="border-t dark:border-gray-800"></div>
                <button
                  className="flex w-full items-center px-4 py-3 text-left text-sm text-red-600 hover:bg-gray-50 dark:text-red-400 dark:hover:bg-gray-800"
                  onClick={() => {
                    signOut({ callbackUrl: "/signin" });
                  }}
                >
                  登出 @{userUsername || session.user?.username}
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link
            href="/signin"
            className="block w-full rounded-full bg-black px-6 py-3 text-center font-bold text-white transition-colors hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
          >
            登入
          </Link>
        )}
      </div>
    </aside>
  );
}
