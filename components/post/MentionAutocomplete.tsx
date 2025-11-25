"use client";

import { useState, useEffect, useRef } from "react";
import { apiClient } from "@/services/apiClient";

type User = {
  id: string;
  username: string;
  name: string | null;
  image: string | null;
};

type MentionAutocompleteProps = {
  query: string;
  cursorPosition: number;
  onSelect: (username: string) => void;
  onClose: () => void;
};

export function MentionAutocomplete({
  query,
  cursorPosition,
  onSelect,
  onClose,
}: MentionAutocompleteProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const searchUsers = async () => {
      setLoading(true);
      try {
        const response = await apiClient.get<{ users: User[] }>(
          `/users/search?q=${encodeURIComponent(query || "")}`
        );
        setUsers(response.data.users || []);
        setSelectedIndex(0);
      } catch (error) {
        console.error("Failed to search users:", error);
        setUsers([]);
      } finally {
        setLoading(false);
      }
    };

    // 防抖（debounce）- 但當 query 為空時立即搜尋（顯示推薦用戶）
    if (!query || query.length === 0) {
      searchUsers();
    } else {
      const timeoutId = setTimeout(searchUsers, 300);
      return () => clearTimeout(timeoutId);
    }
  }, [query]);

  useEffect(() => {
    // 當選中項目改變時，滾動到可見區域
    if (listRef.current && selectedIndex >= 0) {
      const selectedElement = listRef.current.children[selectedIndex] as HTMLElement;
      if (selectedElement) {
        selectedElement.scrollIntoView({ block: "nearest" });
      }
    }
  }, [selectedIndex]);

  // 處理鍵盤導航
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 只有在有用戶列表時才處理鍵盤事件
      if (users.length === 0 && !loading) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (users.length > 0) {
          setSelectedIndex((prev) => (prev + 1) % users.length);
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (users.length > 0) {
          setSelectedIndex((prev) => (prev - 1 + users.length) % users.length);
        }
      } else if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        if (users.length > 0 && users[selectedIndex]) {
          onSelect(users[selectedIndex].username);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [users, selectedIndex, loading, onSelect, onClose]);

  // 即使沒有用戶或正在載入，也要顯示自動完成容器
  return (
    <div
      ref={listRef}
      className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800"
      style={{
        top: "100%",
        left: 0,
      }}
      onClick={(e) => {
        // 防止點擊自動完成列表時關閉
        e.stopPropagation();
      }}
    >
      {loading ? (
        <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
          搜尋中...
        </div>
      ) : users.length === 0 ? (
        <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
          找不到用戶
        </div>
      ) : (
        users.map((user, index) => (
          <button
            key={user.id}
            type="button"
            onClick={() => onSelect(user.username)}
            className={`w-full flex items-center gap-3 px-4 py-2 text-left transition-colors ${
              index === selectedIndex
                ? "bg-blue-50 dark:bg-blue-900/20"
                : "hover:bg-gray-50 dark:hover:bg-gray-700"
            }`}
          >
            {user.image ? (
              <img
                src={user.image}
                alt={user.name || user.username}
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-300 text-xs font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                {(user.name || user.username).slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="font-semibold truncate">
                {user.name || user.username}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400 truncate">
                @{user.username}
              </div>
            </div>
          </button>
        ))
      )}
    </div>
  );
}

