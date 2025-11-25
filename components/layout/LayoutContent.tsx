"use client";

import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import type { ReactNode } from "react";

export default function LayoutContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  // 不顯示 sidebar 的路徑
  const noSidebarPaths = ["/onboarding"];
  const shouldShowSidebar = !noSidebarPaths.includes(pathname);

  if (!shouldShowSidebar) {
    // onboarding 頁面：全屏顯示，無 sidebar
    return (
      <div className="min-h-screen bg-white text-black dark:bg-gray-950 dark:text-gray-100">
        {children}
      </div>
    );
  }

  // 一般頁面：顯示 sidebar
  return (
    <div className="flex min-h-screen bg-white text-black dark:bg-gray-950 dark:text-gray-100">
      <Sidebar />
      <main className="ml-72 flex-1">{children}</main>
    </div>
  );
}
