"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { createPost } from "@/services/posts";
import { uploadImage } from "@/services/uploads";
import { saveDraft, getDrafts, deleteDraft, type Draft } from "@/services/drafts";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { X, Image as ImageIcon, FileText, Trash2, Save } from "lucide-react";

export default function DetailPostComposer() {
  const { data: session } = useSession();
  const { image: userImage, name: userName } = useCurrentUser();
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [draftImageUrls, setDraftImageUrls] = useState<string[]>([]); // 從草稿載入的圖片 URL
  const [uploading, setUploading] = useState(false);
  const [currentDraftId, setCurrentDraftId] = useState<string | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);
  const [showDraftMenu, setShowDraftMenu] = useState(false);
  const [availableDrafts, setAvailableDrafts] = useState<Draft[]>([]);
  const [imageError, setImageError] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + selectedImages.length + draftImageUrls.length > 5) {
      toast.error("最多只能上傳 5 張圖片");
      return;
    }

    const validFiles = files.filter((file) => {
      if (!file.type.startsWith("image/")) {
        toast.error(`${file.name} 不是圖片檔案`);
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} 超過 5MB`);
        return false;
      }
      return true;
    });

    setSelectedImages((prev) => [...prev, ...validFiles]);

    // 產生預覽（加入到現有的預覽中）
    validFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews((prev) => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  // 載入草稿列表
  useEffect(() => {
    loadDrafts();
  }, []);

  // 點擊外部區域關閉草稿選單
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        showDraftMenu &&
        menuRef.current &&
        !menuRef.current.contains(e.target as Node)
      ) {
        setShowDraftMenu(false);
      }
    };

    if (showDraftMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showDraftMenu]);

  const loadDrafts = async () => {
    try {
      const { drafts } = await getDrafts();
      setAvailableDrafts(drafts);
    } catch (error) {
      console.error("Failed to load drafts:", error);
    }
  };

  const handleSaveDraft = async () => {
    if (content.trim().length === 0 && selectedImages.length === 0 && draftImageUrls.length === 0) {
      toast.error("請輸入內容或選擇圖片");
      return;
    }
    
    if (savingDraft || submitting) return;

    setSavingDraft(true);
    try {
      // 先上傳新選擇的圖片（如果有的話）
      let mediaIds: string[] = [...draftImageUrls]; // 先保留草稿中的圖片 URL
      
      if (selectedImages.length > 0) {
        setUploading(true);
        const uploadPromises = selectedImages.map((file) => uploadImage(file));
        const uploadResults = await Promise.all(uploadPromises);
        const newUrls = uploadResults.map((result) => result.url);
        mediaIds = [...mediaIds, ...newUrls]; // 合併新上傳的圖片
        setUploading(false);
      }

      const { draft } = await saveDraft(content, mediaIds);
      setCurrentDraftId(draft.id);
      setDraftSaved(true);
      
      // 3 秒後隱藏「已儲存」提示
      setTimeout(() => {
        setDraftSaved(false);
      }, 3000);

      // 重新載入草稿列表
      await loadDrafts();
      toast.success("草稿已儲存");
    } catch (error) {
      console.error("Failed to save draft:", error);
      toast.error("儲存草稿失敗");
    } finally {
      setSavingDraft(false);
      setUploading(false);
    }
  };

  const loadDraft = async (draft: Draft) => {
    try {
      setContent(draft.content);
      setCurrentDraftId(draft.id);
      
      // 載入草稿中的圖片
      if (draft.media && draft.media.length > 0) {
        const urls = draft.media.map((m) => m.url);
        setImagePreviews(urls);
        setDraftImageUrls(urls);
        setSelectedImages([]); // 清除新選擇的圖片
      } else {
        setImagePreviews([]);
        setDraftImageUrls([]);
      }
      
      setShowDraftMenu(false);
      toast.success("已載入草稿");
    } catch (error) {
      toast.error("載入草稿失敗");
    }
  };

  const handleDeleteDraft = async (draftId: string) => {
    if (!confirm("確定要刪除這個草稿嗎？")) return;
    
    try {
      await deleteDraft(draftId);
      toast.success("已刪除草稿");
      
      // 如果刪除的是當前草稿，清除狀態
      if (currentDraftId === draftId) {
        setCurrentDraftId(null);
      }
      
      // 重新載入草稿列表
      await loadDrafts();
    } catch (error) {
      toast.error("刪除草稿失敗");
    }
  };

  const removeImage = (index: number) => {
    // imagePreviews 的順序：先草稿圖片，後新選擇的圖片
    const draftCount = draftImageUrls.length;
    
    if (index < draftCount) {
      // 刪除的是草稿圖片
      setDraftImageUrls((prev) => prev.filter((_, i) => i !== index));
      setImagePreviews((prev) => {
        const newPreviews = [...prev];
        newPreviews.splice(index, 1);
        return newPreviews;
      });
    } else {
      // 刪除的是新選擇的圖片
      const selectedIndex = index - draftCount;
      setSelectedImages((prev) => prev.filter((_, i) => i !== selectedIndex));
      setImagePreviews((prev) => {
        const newPreviews = [...prev];
        newPreviews.splice(index, 1);
        return newPreviews;
      });
    }
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim() && selectedImages.length === 0 && draftImageUrls.length === 0) return;
    setSubmitting(true);
    setError(null);

    try {
      // 準備圖片 URL
      let mediaIds: string[] = [];
      
      // 先加入草稿中的圖片 URL（直接使用，已經是 URL 字符串）
      if (draftImageUrls.length > 0) {
        mediaIds = [...draftImageUrls];
        console.log("[DetailPostComposer] Adding draft URLs:", draftImageUrls);
      }
      
      // 如果有新選擇的圖片，需要上傳並取得 URL
      if (selectedImages.length > 0) {
        setUploading(true);
        console.log("[DetailPostComposer] Uploading new images:", selectedImages.length);
        const uploadPromises = selectedImages.map((file) => uploadImage(file));
        const uploadResults = await Promise.all(uploadPromises);
        const newUrls = uploadResults.map((result) => result.url);
        console.log("[DetailPostComposer] New image URLs:", newUrls);
        mediaIds = [...mediaIds, ...newUrls]; // 合併新上傳的圖片
        setUploading(false);
      }

      // Debug: 檢查最終的 mediaIds
      console.log("[DetailPostComposer] Final mediaIds to send:", mediaIds);
      console.log("[DetailPostComposer] Total images:", mediaIds.length);

      await createPost({
        content: content.slice(0, 280),
        mediaIds: mediaIds.length > 0 ? mediaIds : undefined,
      });

      // 發布成功後刪除草稿
      if (currentDraftId) {
        try {
          await deleteDraft(currentDraftId);
        } catch (error) {
          console.error("Failed to delete draft after posting:", error);
        }
      }

      setContent("");
      setSelectedImages([]);
      setImagePreviews([]);
      setDraftImageUrls([]);
      setCurrentDraftId(null);

      // 發送成功後返回首頁
      router.push("/");
    } catch (err: any) {
      setError(err?.response?.data?.error ?? err?.message ?? "Failed to post");
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  }

  function handleCancel() {
    router.back();
  }

  return (
    <form onSubmit={onSubmit} className="border-b border-gray-200 dark:border-gray-800">
      <div className="flex gap-3 px-4 py-3">
        {/* 用戶頭像 */}
        {userImage && !imageError ? (
          <img
            src={userImage}
            alt={userName || "User"}
            className="h-10 w-10 flex-shrink-0 rounded-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gray-300 text-sm font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
            {userName ? userName.slice(0, 1).toUpperCase() : "U"}
          </div>
        )}

        {/* 輸入區域 */}
        <div className="flex-1 relative">
          <textarea
            className="w-full resize-none border-none bg-transparent p-0 text-xl outline-none placeholder:text-gray-500 dark:text-gray-100"
            rows={4}
            maxLength={280}
            placeholder="有什麼新鮮事？"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            autoFocus
          />

          {/* 圖片預覽 */}
          {imagePreviews.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl overflow-hidden">
              {imagePreviews.map((preview, index) => (
                <div key={index} className="relative group">
                  <img
                    src={preview}
                    alt={`Preview ${index + 1}`}
                    className="h-40 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/80"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* 工具欄 */}
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-1">
              {/* 圖片選擇按鈕 */}
              <label
                className={`group cursor-pointer rounded-full p-2 transition-colors hover:bg-blue-50 dark:hover:bg-blue-900/20 ${
                  selectedImages.length + draftImageUrls.length >= 5
                    ? "cursor-not-allowed opacity-50"
                    : ""
                }`}
              >
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageSelect}
                  className="hidden"
                  disabled={selectedImages.length + draftImageUrls.length >= 5 || submitting}
                />
                <ImageIcon className="h-5 w-5 text-blue-500" />
              </label>

              {/* 草稿按鈕 */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setShowDraftMenu(!showDraftMenu)}
                  className="group rounded-full p-2 transition-colors hover:bg-blue-50 dark:hover:bg-blue-900/20"
                >
                  <FileText className="h-5 w-5 text-blue-500" />
                  {availableDrafts.length > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-500 text-[10px] font-bold text-white">
                      {availableDrafts.length}
                    </span>
                  )}
                </button>
                
                {/* 草稿選單 */}
                {showDraftMenu && (
                  <div className="absolute bottom-full left-0 mb-2 w-80 rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-800 z-50">
                    <div className="p-2 border-b border-gray-200 dark:border-gray-700">
                      <div className="px-3 py-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                        草稿
                      </div>
                    </div>
                    {availableDrafts.length === 0 ? (
                      <div className="p-8 text-center text-sm text-gray-500 dark:text-gray-400">
                        沒有草稿
                      </div>
                    ) : (
                      <div className="max-h-64 overflow-y-auto">
                        {availableDrafts.map((draft) => (
                          <div
                            key={draft.id}
                            className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700 transition-colors"
                          >
                            <div className="flex items-start gap-3 p-3">
                              <button
                                type="button"
                                onClick={() => loadDraft(draft)}
                                className="flex-1 text-left min-w-0"
                              >
                                <div className="truncate text-sm text-gray-900 dark:text-gray-100">
                                  {draft.content || "（無內容）"}
                                </div>
                                {draft.media && draft.media.length > 0 && (
                                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                    {draft.media.length} 張圖片
                                  </div>
                                )}
                                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                  {new Date(draft.updatedAt).toLocaleString("zh-TW")}
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDraft(draft.id)}
                                className="rounded-full p-1.5 text-gray-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* 字數顯示 */}
              {content.length > 0 && (
                <span
                  className={`text-sm ${
                    content.length > 260
                      ? "font-semibold text-orange-500"
                      : content.length > 240
                      ? "text-gray-500"
                      : "text-gray-400"
                  }`}
                >
                  {280 - content.length}
                </span>
              )}

              {/* 儲存草稿按鈕 */}
              {(content.trim().length > 0 || selectedImages.length > 0 || draftImageUrls.length > 0) && (
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={savingDraft || uploading || submitting}
                  className="rounded-full px-4 py-1.5 text-sm font-semibold text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 transition-colors hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                >
                  {savingDraft ? (
                    <>
                      <Save className="h-4 w-4 animate-pulse" />
                      儲存中...
                    </>
                  ) : draftSaved ? (
                    <>
                      <Save className="h-4 w-4" />
                      已儲存
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      儲存草稿
                    </>
                  )}
                </button>
              )}

              {/* 發布按鈕 */}
              <button
                type="submit"
                disabled={
                  submitting ||
                  uploading ||
                  (content.trim().length === 0 && selectedImages.length === 0 && draftImageUrls.length === 0)
                }
                className="rounded-full bg-blue-500 px-4 py-1.5 text-sm font-bold text-white transition-colors hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploading ? "上傳中..." : submitting ? "發送中..." : "發佈"}
              </button>
            </div>
          </div>

          {error && (
            <div className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</div>
          )}
        </div>
      </div>
    </form>
  );
}
