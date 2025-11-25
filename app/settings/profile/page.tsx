"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { updateUser } from "@/services/users";
import { uploadImage } from "@/services/uploads";
import toast from "react-hot-toast";

export default function SettingsProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { user, refresh } = useCurrentUser();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    bio: "",
    bannerImage: "",
    image: "",
  });

  const [uploading, setUploading] = useState<"avatar" | "banner" | null>(null);

  useEffect(() => {
    // 如果 session 還在載入中，等待
    if (status === "loading") return;

    // 如果沒有 session，導向登入頁
    if (status === "unauthenticated" || !session || !session.user?.username) {
      router.push("/signin");
      return;
    }

    // 當 user 資料載入完成後，初始化表單
    if (user) {
      setFormData({
        name: user.name || "",
        bio: user.bio || "",
        bannerImage: user.bannerImage || "",
        image: user.image || "",
      });
      setLoading(false);
    }
  }, [session, status, router, user]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;

    setSubmitting(true);
    try {
      const updates = {
        name: formData.name,
        bio: formData.bio,
        bannerImage: formData.bannerImage,
        image: formData.image,
      };
      await updateUser(user.username, updates);

      // 刷新用戶資料
      await refresh();

      toast.success("更新成功！");
      router.push("/myProfile");
    } catch (e: any) {
      console.error(e);
      toast.error(e?.response?.data?.error || "更新失敗");
    } finally {
      setSubmitting(false);
    }
  }

  const handleCancel = () => {
    router.back();
  };

  async function handleImageUpload(
    event: React.ChangeEvent<HTMLInputElement>,
    type: "avatar" | "banner"
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    // 驗證檔案類型
    if (!file.type.startsWith("image/")) {
      toast.error("請選擇圖片檔案");
      return;
    }

    // 驗證檔案大小（5MB）
    if (file.size > 5 * 1024 * 1024) {
      toast.error("檔案大小不能超過 5MB");
      return;
    }

    setUploading(type);
    try {
      const result = await uploadImage(file);
      if (type === "avatar") {
        setFormData({ ...formData, image: result.url });
      } else {
        setFormData({ ...formData, bannerImage: result.url });
      }
      toast.success("圖片上傳成功！");
    } catch (e: any) {
      console.error(e);
      toast.error(e?.response?.data?.error || "圖片上傳失敗");
    } finally {
      setUploading(null);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="text-center text-gray-500 dark:text-gray-400">
          載入中...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="text-red-600 dark:text-red-400">找不到使用者</div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      {/* Header */}
      <div className="sticky top-0 z-10 flex items-center gap-4 border-b bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
        <button
          onClick={handleCancel}
          className="text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-gray-100"
        >
          ← 取消
        </button>
        <h1 className="flex-1 text-xl font-bold dark:text-gray-100">
          編輯個人資料
        </h1>
        <button
          type="submit"
          form="profile-form"
          disabled={submitting}
          className="rounded-full bg-black px-4 py-2 font-semibold text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {submitting ? "儲存中..." : "儲存"}
        </button>
      </div>

      {/* Form */}
      <form
        id="profile-form"
        onSubmit={handleSubmit}
        className="p-4 dark:bg-gray-900"
      >
        {/* Banner Preview */}
        <div className="mb-4">
          <label className="mb-2 block text-sm font-semibold dark:text-gray-100">
            背景圖
          </label>
          <div className="mb-2 h-32 w-full overflow-hidden rounded-lg bg-gray-200 dark:bg-gray-700">
            {formData.bannerImage ? (
              <img
                src={formData.bannerImage}
                alt="Banner preview"
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-gray-400 dark:text-gray-500">
                沒有背景圖
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleImageUpload(e, "banner")}
              className="hidden"
              id="banner-upload"
              disabled={uploading !== null}
            />
            <label
              htmlFor="banner-upload"
              className={`flex-1 cursor-pointer rounded border border-gray-300 bg-white px-4 py-2 text-center text-sm font-medium hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700 ${
                uploading === "banner" ? "opacity-50" : ""
              }`}
            >
              {uploading === "banner" ? "上傳中..." : "選擇檔案"}
            </label>
            <input
              type="url"
              value={formData.bannerImage}
              onChange={(e) =>
                setFormData({ ...formData, bannerImage: e.target.value })
              }
              className="flex-1 rounded border border-gray-300 bg-white p-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-400"
              placeholder="或輸入 URL"
              disabled={uploading !== null}
            />
          </div>
        </div>

        {/* Avatar Preview */}
        <div className="mb-4">
          <label className="mb-2 block text-sm font-semibold dark:text-gray-100">
            頭像
          </label>
          <div className="mb-2 h-24 w-24 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
            {formData.image ? (
              <img
                src={formData.image}
                alt="Avatar preview"
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-400 dark:text-gray-500">
                沒有頭像
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleImageUpload(e, "avatar")}
              className="hidden"
              id="avatar-upload"
              disabled={uploading !== null}
            />
            <label
              htmlFor="avatar-upload"
              className={`flex-1 cursor-pointer rounded border border-gray-300 bg-white px-4 py-2 text-center text-sm font-medium hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700 ${
                uploading === "avatar" ? "opacity-50" : ""
              }`}
            >
              {uploading === "avatar" ? "上傳中..." : "選擇檔案"}
            </label>
            <input
              type="url"
              value={formData.image}
              onChange={(e) =>
                setFormData({ ...formData, image: e.target.value })
              }
              className="flex-1 rounded border border-gray-300 bg-white p-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-400"
              placeholder="或輸入 URL"
              disabled={uploading !== null}
            />
          </div>
        </div>

        {/* Name */}
        <div className="mb-4">
          <label className="mb-2 block text-sm font-semibold dark:text-gray-100">
            名稱
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full rounded border border-gray-300 bg-white p-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-400"
            placeholder="你的名字"
            maxLength={50}
          />
        </div>

        {/* Bio */}
        <div className="mb-4">
          <label className="mb-2 block text-sm font-semibold dark:text-gray-100">
            個人簡介
          </label>
          <textarea
            value={formData.bio}
            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
            className="w-full rounded border border-gray-300 bg-white p-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-400"
            placeholder="簡單介紹一下自己..."
            rows={4}
            maxLength={160}
          />
          <div className="mt-1 text-right text-sm text-gray-500 dark:text-gray-400">
            {formData.bio.length}/160
          </div>
        </div>

        {/* Username (read-only) */}
        <div className="mb-4">
          <label className="mb-2 block text-sm font-semibold dark:text-gray-100">
            使用者名稱
          </label>
          <input
            type="text"
            value={user.username}
            disabled
            className="w-full rounded border border-gray-300 bg-gray-100 p-2 text-gray-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-400"
          />
          <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            使用者名稱無法修改
          </div>
        </div>
      </form>
    </div>
  );
}
