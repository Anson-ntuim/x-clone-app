"use client";

import { useState, useRef, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { Image as ImageIcon, X, Save, Trash2 } from "lucide-react";
import { createPost } from "@/services/posts";
import { uploadImage } from "@/services/uploads";
import { getDrafts, saveDraft, deleteDraft, type Draft } from "@/services/drafts";
import toast from "react-hot-toast";
import { MentionAutocomplete } from "./MentionAutocomplete";

interface PostComposerProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function PostComposer({
  onSuccess,
  onCancel,
}: PostComposerProps) {
  const { data: session } = useSession();
  const { image: userImage, name: userName } = useCurrentUser();
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [draftImageUrls, setDraftImageUrls] = useState<string[]>([]); // 從草稿載入的圖片 URL
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionPosition, setMentionPosition] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [availableDrafts, setAvailableDrafts] = useState<Draft[]>([]);
  const [showDraftMenu, setShowDraftMenu] = useState(false);
  const [currentDraftId, setCurrentDraftId] = useState<string | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);

  // 載入草稿列表（只能在 home page 讀取）
  useEffect(() => {
    loadDrafts();
  }, []);

  // 點擊外部區域時關閉自動完成和草稿選單
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        mentionQuery !== null &&
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setMentionQuery(null);
      }
      if (
        showDraftMenu &&
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setShowDraftMenu(false);
      }
    };

    if (mentionQuery !== null || showDraftMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [mentionQuery, showDraftMenu]);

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

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setContent(newContent);

    // 偵測 @mention
    const cursorPosition = e.target.selectionStart;
    const textBeforeCursor = newContent.substring(0, cursorPosition);
    // 匹配 @ 後面跟著可選的字元（包括空字串）
    const mentionMatch = textBeforeCursor.match(/@(\w*)$/);

    if (mentionMatch) {
      const query = mentionMatch[1]; // 可能是空字串（當只輸入 @ 時）
      setMentionQuery(query);
      setMentionPosition(cursorPosition);
    } else {
      // 如果游標不在 @mention 範圍內，關閉自動完成
      setMentionQuery(null);
    }
  };

  const handleMentionSelect = (username: string) => {
    const textBeforeMention = content.substring(0, mentionPosition - (mentionQuery?.length || 0) - 1);
    const textAfterMention = content.substring(mentionPosition);
    const newContent = `${textBeforeMention}@${username} ${textAfterMention}`;
    setContent(newContent);
    setMentionQuery(null);

    // 設定游標位置
    setTimeout(() => {
      if (textareaRef.current) {
        const newPosition = textBeforeMention.length + username.length + 2; // +2 for @ and space
        textareaRef.current.setSelectionRange(newPosition, newPosition);
        textareaRef.current.focus();
      }
    }, 0);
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
      }
      
      // 如果有新選擇的圖片，需要上傳並取得 URL
      if (selectedImages.length > 0) {
        setUploading(true);
        const uploadPromises = selectedImages.map((file) => uploadImage(file));
        const uploadResults = await Promise.all(uploadPromises);
        const newUrls = uploadResults.map((result) => result.url);
        mediaIds = [...mediaIds, ...newUrls]; // 合併新上傳的圖片
        setUploading(false);
      }

      await createPost({
        content: content.slice(0, 280),
        mediaIds: mediaIds.length > 0 ? mediaIds : undefined,
      });

      setContent("");
      setSelectedImages([]);
      setImagePreviews([]);
      setDraftImageUrls([]);

      // 如果有 onSuccess callback，使用它；否則刷新頁面
      if (onSuccess) {
        onSuccess();
      } else {
        window.location.reload();
      }
    } catch (err: any) {
      setError(err?.response?.data?.error ?? err?.message ?? "Failed to post");
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex gap-3 px-4 py-3">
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
      <div className="flex-1 relative" ref={containerRef}>
        <textarea
          ref={textareaRef}
          className="w-full resize-none border-none bg-transparent p-0 text-xl outline-none placeholder:text-gray-500 dark:text-gray-100"
          rows={3}
          maxLength={280}
          placeholder="有什麼新鮮事？"
          value={content}
          onChange={handleContentChange}
          onKeyDown={(e) => {
            // 如果正在顯示自動完成，讓箭頭鍵和 Enter 鍵由自動完成處理
            if (mentionQuery !== null && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === "Tab")) {
              e.preventDefault();
              // Enter 鍵會由 MentionAutocomplete 的 useEffect 處理
            }
          }}
          autoFocus
        />

        {/* @mention 自動完成 */}
        {mentionQuery !== null && (
          <MentionAutocomplete
            query={mentionQuery}
            cursorPosition={mentionPosition}
            onSelect={handleMentionSelect}
            onClose={() => setMentionQuery(null)}
          />
        )}

        {/* 圖片預覽 */}
        {imagePreviews.length > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {imagePreviews.map((preview, index) => (
              <div key={index} className="relative">
                <img
                  src={preview}
                  alt={`Preview ${index + 1}`}
                  className="h-40 w-full rounded-2xl object-cover"
                />
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  className="absolute right-2 top-2 rounded-full bg-gray-900/80 p-1.5 text-white transition-colors hover:bg-gray-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* 工具欄與發布按鈕 */}
        <div className="mt-3 flex items-center justify-between border-t border-gray-200 pt-3 dark:border-gray-800">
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
            {availableDrafts.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowDraftMenu(!showDraftMenu)}
                  className="rounded-full p-2 text-sm text-gray-500 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
                >
                  草稿 ({availableDrafts.length})
                </button>

                {/* 草稿選單 */}
                {showDraftMenu && (
                  <div className="absolute bottom-full left-0 mb-2 w-80 rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
                    <div className="max-h-64 overflow-y-auto">
                      {availableDrafts.map((draft) => (
                        <div
                          key={draft.id}
                          className="flex items-center justify-between border-b border-gray-100 p-3 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700"
                        >
                          <button
                            type="button"
                            onClick={() => loadDraft(draft)}
                            className="flex-1 text-left"
                          >
                            <div className="truncate text-sm text-gray-900 dark:text-gray-100">
                              {draft.content || "（無內容）"}
                            </div>
                            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                              {new Date(draft.updatedAt).toLocaleString("zh-TW")}
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteDraft(draft.id);
                            }}
                            className="ml-2 rounded p-1.5 text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-900/20"
                            title="刪除草稿"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {content.length > 0 && (
              <span
                className={`text-sm ${
                  content.length > 260
                    ? "font-semibold text-orange-500"
                    : "text-gray-500"
                }`}
              >
                {280 - content.length}
              </span>
            )}

            {/* 儲存草稿按鈕 */}
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={
                savingDraft ||
                uploading ||
                submitting ||
                (content.trim().length === 0 && selectedImages.length === 0 && draftImageUrls.length === 0)
              }
              className="flex items-center gap-1.5 rounded-full border border-gray-300 px-4 py-1.5 text-sm font-semibold transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700"
            >
              {draftSaved ? (
                <>✓ 已儲存</>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {savingDraft ? "儲存中..." : "儲存草稿"}
                </>
              )}
            </button>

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
        {error && <div className="mt-2 text-sm text-red-600">{error}</div>}
      </div>
    </form>
  );
}
