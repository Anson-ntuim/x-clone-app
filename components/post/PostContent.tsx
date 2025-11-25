"use client";

import Link from "next/link";
import { useMemo } from "react";

/**
 * 將貼文內容中的 @username 轉換為可點擊的連結
 */
export function parseMentions(content: string): Array<{ text: string; isMention: boolean; username?: string }> {
  const mentionRegex = /@(\w+)/g;
  const parts: Array<{ text: string; isMention: boolean; username?: string }> = [];
  let lastIndex = 0;
  let match;

  while ((match = mentionRegex.exec(content)) !== null) {
    // 添加 @mention 之前的文字
    if (match.index > lastIndex) {
      parts.push({
        text: content.slice(lastIndex, match.index),
        isMention: false,
      });
    }

    // 添加 @mention
    parts.push({
      text: match[0], // 包含 @ 符號
      isMention: true,
      username: match[1], // 不包含 @ 符號的 username
    });

    lastIndex = mentionRegex.lastIndex;
  }

  // 添加剩餘的文字
  if (lastIndex < content.length) {
    parts.push({
      text: content.slice(lastIndex),
      isMention: false,
    });
  }

  // 如果沒有找到任何 mention，返回原始內容
  if (parts.length === 0) {
    return [{ text: content, isMention: false }];
  }

  return parts;
}

/**
 * 渲染包含 @mention、URL 連結和 #hashtag 連結的貼文內容元件
 */
export function PostContentWithMentions({ content }: { content: string }) {
  const parts = useMemo(() => parseMentions(content), [content]);

  return (
    <>
      {parts.map((part, index) => {
        if (part.isMention && part.username) {
          return (
            <Link
              key={index}
              href={`/profiles/${part.username}`}
              onClick={(e) => e.stopPropagation()} // 防止觸發父元素的點擊事件
              className="text-blue-500 hover:underline"
            >
              {part.text}
            </Link>
          );
        }

        // 將 URL 轉為連結
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const urlParts: Array<{ text: string; url?: string }> = [];
        let lastUrl = 0;
        let urlMatch: RegExpExecArray | null;

        while ((urlMatch = urlRegex.exec(part.text)) !== null) {
          if (urlMatch.index > lastUrl) {
            urlParts.push({ text: part.text.slice(lastUrl, urlMatch.index) });
          }
          urlParts.push({ text: urlMatch[0], url: urlMatch[0] });
          lastUrl = urlRegex.lastIndex;
        }
        if (lastUrl < part.text.length) {
          urlParts.push({ text: part.text.slice(lastUrl) });
        }

        // 如果沒有找到 URL，使用原始文字
        const partsToProcess = urlParts.length > 0 ? urlParts : [{ text: part.text }];

        return (
          <span key={index}>
            {partsToProcess.map((urlPart, urlIdx) => {
              // 如果是 URL，直接渲染為連結
              if (urlPart.url) {
                return (
                  <a
                    key={`${index}-url-${urlIdx}`}
                    href={urlPart.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="text-blue-500 hover:underline"
                  >
                    {urlPart.text}
                  </a>
                );
              }

              // 處理 #hashtag
              const hashtagRegex = /#(\w+)/g;
              const subParts: Array<{ text: string; tag?: string }> = [];
              let last = 0;
              let m: RegExpExecArray | null;
              while ((m = hashtagRegex.exec(urlPart.text)) !== null) {
                if (m.index > last) {
                  subParts.push({ text: urlPart.text.slice(last, m.index) });
                }
                subParts.push({ text: m[0], tag: m[1].toLowerCase() });
                last = hashtagRegex.lastIndex;
              }
              if (last < urlPart.text.length) {
                subParts.push({ text: urlPart.text.slice(last) });
              }

              if (subParts.length === 0) {
                return <span key={`${index}-${urlIdx}`}>{urlPart.text}</span>;
              }

              return (
                <span key={`${index}-${urlIdx}`}>
                  {subParts.map((sp, i) =>
                    sp.tag ? (
                      <Link
                        key={`${index}-${urlIdx}-${i}`}
                        href={`/explore?tag=${encodeURIComponent(sp.tag)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-blue-500 hover:underline"
                      >
                        {sp.text}
                      </Link>
                    ) : (
                      <span key={`${index}-${urlIdx}-${i}`}>{sp.text}</span>
                    )
                  )}
                </span>
              );
            })}
          </span>
        );
      })}
    </>
  );
}

