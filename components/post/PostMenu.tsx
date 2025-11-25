"use client";

import { useState } from "react";
import { deletePost } from "@/services/posts";
import toast from "react-hot-toast";

type Props = {
  postId: string;
  isOwner: boolean;
  onDeleteSuccess?: () => void;
};

export default function PostMenu({ postId, isOwner, onDeleteSuccess }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!confirm("確定要刪除這則貼文？")) return;
    setDeleting(true);
    try {
      await deletePost(postId);
      toast.success("刪除成功");
      onDeleteSuccess?.();
      setMenuOpen(false);
    } catch (e: any) {
      const errorMessage =
        e?.response?.data?.error || "刪除失敗";
      toast.error(errorMessage);
      console.error(e);
    } finally {
      setDeleting(false);
    }
  }

  if (!isOwner) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setMenuOpen(!menuOpen)}
        className="text-gray-500 hover:text-gray-700"
        aria-label="More"
      >
        ...
      </button>
      {menuOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute right-0 top-8 z-20 w-48 rounded border bg-white shadow-lg">
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="w-full px-4 py-2 text-left text-red-600 hover:bg-gray-50 disabled:opacity-50"
            >
              {deleting ? "刪除中..." : "刪除"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
