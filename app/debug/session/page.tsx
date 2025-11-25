"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";

export default function DebugSessionPage() {
  const { data: session, status } = useSession();
  const [sessionData, setSessionData] = useState<any>(null);

  useEffect(() => {
    // 從 API 取得 session
    fetch("/api/auth/session")
      .then((res) => res.json())
      .then((data) => {
        setSessionData(data);
      })
      .catch((err) => {
        console.error("Error fetching session:", err);
      });
  }, []);

  return (
    <div className="mx-auto max-w-2xl p-6">
      <h1 className="mb-4 text-2xl font-bold">Session 診斷頁面</h1>

      <div className="space-y-4">
        {/* useSession Hook 狀態 */}
        <div className="rounded-lg border p-4 dark:border-gray-800">
          <h2 className="mb-2 font-semibold">useSession Hook 狀態</h2>
          <div className="space-y-1 text-sm">
            <div>
              <span className="font-medium">Status:</span>{" "}
              <span
                className={
                  status === "authenticated" ? "text-green-600" : "text-red-600"
                }
              >
                {status}
              </span>
            </div>
            <div>
              <span className="font-medium">Session:</span>
              <pre className="mt-1 overflow-auto rounded bg-gray-100 p-2 text-xs dark:bg-gray-800">
                {JSON.stringify(session, null, 2)}
              </pre>
            </div>
          </div>
        </div>

        {/* API Session 回應 */}
        <div className="rounded-lg border p-4 dark:border-gray-800">
          <h2 className="mb-2 font-semibold">API Session 回應</h2>
          <div className="space-y-1 text-sm">
            {sessionData ? (
              <pre className="mt-1 overflow-auto rounded bg-gray-100 p-2 text-xs dark:bg-gray-800">
                {JSON.stringify(sessionData, null, 2)}
              </pre>
            ) : (
              <p className="text-gray-500">載入中...</p>
            )}
          </div>
        </div>

        {/* 診斷資訊 */}
        <div className="rounded-lg border p-4 dark:border-gray-800">
          <h2 className="mb-2 font-semibold">診斷資訊</h2>
          <div className="space-y-1 text-sm">
            <div>
              <span className="font-medium">SessionProvider 存在:</span>{" "}
              <span className="text-green-600">✓</span>
            </div>
            <div>
              <span className="font-medium">Session 有 user:</span>{" "}
              <span
                className={session?.user ? "text-green-600" : "text-red-600"}
              >
                {session?.user ? "✓" : "✗"}
              </span>
            </div>
            <div>
              <span className="font-medium">User ID:</span>{" "}
              <span
                className={
                  session?.user?.id ? "text-green-600" : "text-red-600"
                }
              >
                {(session?.user as any)?.id || "無"}
              </span>
            </div>
            <div>
              <span className="font-medium">Username:</span>{" "}
              <span
                className={
                  (session?.user as any)?.username
                    ? "text-green-600"
                    : "text-red-600"
                }
              >
                {(session?.user as any)?.username || "無"}
              </span>
            </div>
            <div>
              <span className="font-medium">Email:</span>{" "}
              <span
                className={
                  session?.user?.email ? "text-green-600" : "text-red-600"
                }
              >
                {session?.user?.email || "無"}
              </span>
            </div>
          </div>
        </div>

        {/* 操作建議 */}
        <div className="rounded-lg border border-yellow-500 bg-yellow-50 p-4 dark:bg-yellow-900/20">
          <h2 className="mb-2 font-semibold">如果 Session 為空，請檢查：</h2>
          <ul className="list-inside list-disc space-y-1 text-sm">
            <li>瀏覽器 Console 是否有錯誤訊息</li>
            <li>Network 標籤中 /api/auth/session 的回應</li>
            <li>是否正確完成 OAuth 授權</li>
            <li>資料庫中是否有 User 記錄</li>
            <li>清除 cookies 後重新登入</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
