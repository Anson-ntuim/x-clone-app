"use client";

import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";
import { apiClient } from "@/services/apiClient";
import toast from "react-hot-toast";

export default function OnboardingPage() {
  const { data: session, update } = useSession();
  const [username, setUsername] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  useEffect(() => {
    // 如果用戶已有 username,直接跳轉到首頁或 callbackUrl
    if (session?.user?.username) {
      const urlParams = new URLSearchParams(window.location.search);
      const callbackUrl = urlParams.get("callbackUrl") || "/";
      // 使用 window.location.href 避免 typedRoutes 類型檢查問題
      if (typeof window !== "undefined") {
        window.location.href = callbackUrl;
      }
    }
  }, [session]);

  // 防止用戶在未完成 onboarding 前離開頁面
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      // 如果已完成設定或用戶已有 username，允許離開
      if (isCompleted || session?.user?.username) {
        return;
      }
      e.preventDefault();
      e.returnValue = "";
    };

    const handlePopState = () => {
      // 如果已完成設定或用戶已有 username，允許返回
      if (isCompleted || session?.user?.username) {
        return;
      }
      toast.error("請先完成設定使用者名稱");
      // 阻止瀏覽器返回，並保持在 onboarding 頁面
      if (typeof window !== "undefined") {
        window.location.href = "/onboarding";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [session, isCompleted]);

  useEffect(() => {
    // 檢查 username 是否可用
    if (username.length < 3) {
      setIsAvailable(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsChecking(true);
      try {
        // 嘗試取得該 username 的用戶
        const response = await apiClient.get(`/users/${username}`);

        // API 返回格式: { user: { username, ... } }
        const userData = response.data?.user;
        if (!userData || !userData.username) {
          // 如果沒有 user 資料或 username，視為可用（可能是 API 格式問題）
          console.warn("[DEBUG] User data is missing or incomplete");
          setIsAvailable(true);
          return;
        }

        // 如果成功取得用戶（狀態 200），檢查是否為當前用戶
        const currentUsername = session?.user?.username;
        if (currentUsername && userData.username === currentUsername) {
          // 如果是當前用戶自己的 username，視為可用（允許保留）
          setIsAvailable(true);
        } else {
          // 其他用戶已使用此 username
          setIsAvailable(false);
        }
      } catch (error: any) {
        console.log("[DEBUG] Username check error:", {
          status: error.response?.status,
          message: error.message,
          error: error.response?.data,
        });
        if (error.response?.status === 404) {
          // 404 表示用戶不存在，可以使用
          setIsAvailable(true);
        } else {
          // 其他錯誤（網路問題、伺服器錯誤等），預設為可用但顯示警告
          console.error("Username check failed:", error);
          // 如果是網路錯誤，還是允許嘗試提交（讓 API 端驗證）
          setIsAvailable(true);
        }
      } finally {
        setIsChecking(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [username]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!username || username.length < 3) {
      toast.error("使用者名稱至少需要 3 個字元");
      return;
    }

    if (!isAvailable) {
      toast.error("此使用者名稱已被使用");
      return;
    }

    setIsSubmitting(true);
    try {
      // 使用 POST /api/users 建立或更新用戶
      await apiClient.post("/users", {
        username: username,
      });

      // 更新 session（帶入新 username，觸發 jwt(trigger: 'update') 寫回 cookie）
      await update({ user: { username } } as any);

      // 設定為已完成，這樣 beforeunload 不會阻止跳轉
      setIsCompleted(true);

      toast.success("設定完成!");

      // 等待 session 更新完成後再跳轉
      setTimeout(() => {
        if (typeof window !== "undefined") {
          // 檢查是否有 callbackUrl，如果有則跳轉到該頁面，否則跳轉到首頁
          const urlParams = new URLSearchParams(window.location.search);
          const callbackUrl = urlParams.get("callbackUrl") || "/";
          window.location.href = callbackUrl;
        }
      }, 500);
    } catch (error: any) {
      console.error("Create user error:", error);
      toast.error(error?.response?.data?.error || "設定失敗");
      setIsSubmitting(false);
    }
  };

  const validateUsername = (value: string) => {
    // 規則：3-20 字元，開頭必須是英文字母，僅允許 a-z0-9_
    return /^[a-z][a-z0-9_]{0,19}$/i.test(value);
  };

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toLowerCase();
    if (validateUsername(value) || value === "") {
      setUsername(value);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="w-full max-w-md rounded-lg bg-gray-50 p-8 shadow-lg dark:bg-gray-900">
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-3xl font-bold">歡迎!</h1>
          <p className="text-gray-600 dark:text-gray-400">
            請設定您的使用者名稱
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="username"
              className="mb-2 block text-sm font-medium"
            >
              使用者名稱
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                @
              </span>
              <input
                id="username"
                type="text"
                value={username}
                onChange={handleUsernameChange}
                className="w-full rounded-lg border border-gray-300 py-2 pl-8 pr-10 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700"
                placeholder="your_username"
                minLength={3}
                maxLength={20}
                required
              />
              {isChecking && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-blue-500"></div>
                </div>
              )}
              {!isChecking && isAvailable === true && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500">
                  ✓
                </div>
              )}
              {!isChecking && isAvailable === false && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500">
                  ✗
                </div>
              )}
            </div>
            <div className="mt-2 space-y-1">
              <p className="text-xs text-gray-500 dark:text-gray-400">• 3-20 個字元，開頭必須為英文字母</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                • 只能使用英文字母、數字和底線（_）
              </p>
              {isAvailable === false && (
                <p className="text-xs text-red-500">此使用者名稱已被使用</p>
              )}
              {isAvailable === true && (
                <p className="text-xs text-green-500">此使用者名稱可以使用!</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !isAvailable || username.length < 3}
            className="w-full rounded-lg bg-black px-4 py-3 font-semibold text-white transition-colors hover:bg-gray-800 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-gray-200"
          >
            {isSubmitting ? "設定中..." : "完成設定"}
          </button>
        </form>
      </div>
    </div>
  );
}
