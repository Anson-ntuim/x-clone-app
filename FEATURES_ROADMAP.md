# 功能開發路線圖 (Features Roadmap)

**專案**: Twitter/X Clone  
**更新日期**: 2025-11-03

---

## 🎯 Phase 1: 核心安全性與穩定性（必須優先）

### 1.1 身份驗證系統 ⭐⭐⭐⭐⭐

**優先級**: 🔴 Critical  
**預估時間**: 2-3 天  
**技術**: NextAuth.js + OAuth

#### 功能說明

- OAuth 登入 (Google, GitHub, Twitter)
- Email + Password 登入
- Session 管理
- Protected Routes
- API Middleware

#### 實作步驟

```typescript
// 1. 安裝依賴
npm install next-auth @auth/prisma-adapter

// 2. 配置 NextAuth
// app/api/auth/[...nextauth]/route.ts
import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
};

// 3. 更新所有 API 使用真實 session
const session = await getServerSession(authOptions);
if (!session?.user?.id) {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
```

#### 相關檔案

- `app/api/auth/[...nextauth]/route.ts`
- `lib/auth.ts`
- `middleware.ts`
- 所有 `app/api/**/route.ts`

---

### 1.2 資料驗證層 ⭐⭐⭐⭐

**優先級**: 🟡 Major  
**預估時間**: 1 天  
**技術**: Zod

#### 功能說明

- 統一的資料驗證
- 自動 TypeScript 類型推導
- 友善的錯誤訊息

#### 實作範例

```typescript
// lib/validations/post.ts
import { z } from "zod";

export const createPostSchema = z.object({
  content: z.string().min(1, "貼文不能為空").max(280, "貼文不能超過 280 字"),
  mediaIds: z
    .array(z.string().cuid())
    .max(5, "最多只能上傳 5 張圖片")
    .optional(),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;

// app/api/posts/route.ts
export async function POST(req: NextRequest) {
  const body = await req.json();
  const result = createPostSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      { error: result.error.flatten() },
      { status: 400 }
    );
  }

  const { content, mediaIds } = result.data;
  // ...
}
```

---

### 1.3 Rate Limiting ⭐⭐⭐

**優先級**: 🟡 Major  
**預估時間**: 0.5 天  
**技術**: Upstash Redis

#### 功能說明

- API 請求頻率限制
- 防止濫用
- 按 IP / 使用者 ID 限制

#### 實作範例

```typescript
// lib/ratelimit.ts
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, "10 s"),
});

// app/api/posts/route.ts
export async function POST(req: NextRequest) {
  const ip = req.ip ?? "127.0.0.1";
  const { success } = await ratelimit.limit(`post_create_${ip}`);

  if (!success) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 }
    );
  }
  // ...
}
```

---

## 🎨 Phase 2: 核心社交功能擴展

### 2.1 通知系統 ⭐⭐⭐⭐⭐

**優先級**: 🟡 Major  
**預估時間**: 2-3 天  
**技術**: Prisma + WebSocket (optional) / Polling

#### 功能說明

- 按讚通知
- 留言通知
- 轉發通知
- 追蹤通知
- 提及 (@mention) 通知
- 即時/批次通知

#### Database Schema

```prisma
model Notification {
  id        String   @id @default(cuid())
  userId    String   // 通知接收者
  type      NotificationType
  actorId   String?  // 執行動作的人
  postId    String?  // 相關貼文
  content   String?  // 通知內容
  read      Boolean  @default(false)
  createdAt DateTime @default(now())

  user  User  @relation("notifications", fields: [userId], references: [id])
  actor User? @relation("notificationActors", fields: [actorId], references: [id])
  post  Post? @relation(fields: [postId], references: [id])

  @@index([userId, read])
  @@index([createdAt])
}

enum NotificationType {
  LIKE
  REPOST
  REPLY
  FOLLOW
  MENTION
}
```

#### API Routes

```
GET    /api/notifications          # 通知列表
PATCH  /api/notifications/[id]     # 標記為已讀
PATCH  /api/notifications/read-all # 全部標記為已讀
```

#### UI 元件

- `NotificationBell` - 通知圖示 + 未讀數量
- `NotificationList` - 通知列表
- `NotificationItem` - 單一通知

---

### 2.2 私人訊息 (Direct Messages) ⭐⭐⭐⭐

**優先級**: 🟢 Nice to have  
**預估時間**: 3-4 天  
**技術**: Prisma + Pusher / WebSocket

#### 功能說明

- 一對一聊天
- 訊息列表
- 即時訊息 (optional)
- 已讀狀態
- 訊息搜尋

#### Database Schema

```prisma
model Conversation {
  id        String   @id @default(cuid())
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  participants ConversationParticipant[]
  messages     Message[]
}

model ConversationParticipant {
  id             String   @id @default(cuid())
  conversationId String
  userId         String
  lastReadAt     DateTime @default(now())

  conversation Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  user         User         @relation(fields: [userId], references: [id])

  @@unique([conversationId, userId])
}

model Message {
  id             String   @id @default(cuid())
  conversationId String
  senderId       String
  content        String
  createdAt      DateTime @default(now())

  conversation Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  sender       User         @relation(fields: [senderId], references: [id])

  @@index([conversationId, createdAt])
}
```

---

### 2.3 Hashtag 功能 ⭐⭐⭐⭐

**優先級**: 🟡 Major  
**預估時間**: 2 天

#### 功能說明

- 自動解析 #hashtag
- Hashtag 點擊可查看相關貼文
- 熱門 Hashtag 列表
- Trending Topics

#### 實作步驟

```typescript
// 1. 解析貼文中的 hashtag
function extractHashtags(content: string): string[] {
  const regex = /#(\w+)/g;
  const matches = content.match(regex);
  return matches ? matches.map((tag) => tag.slice(1)) : [];
}

// 2. 發文時儲存 hashtag
const hashtags = extractHashtags(content);
await prisma.post.create({
  data: {
    content,
    authorId,
    hashtags: {
      connectOrCreate: hashtags.map((tag) => ({
        where: { tag },
        create: { tag },
      })),
    },
  },
});

// 3. 查詢特定 hashtag 的貼文
GET / api / hashtags / [tag] / posts;
```

#### UI 元件

- `HashtagLink` - 可點擊的 hashtag
- `TrendingHashtags` - 熱門標籤側邊欄
- `HashtagFeed` - 特定標籤的貼文流

---

### 2.4 @Mention 功能 ⭐⭐⭐

**優先級**: 🟢 Nice to have  
**預估時間**: 1-2 天

#### 功能說明

- 自動解析 @username
- 提及時發送通知
- 點擊跳轉到使用者頁面
- 自動完成（輸入 @ 時搜尋使用者）

#### 實作範例

```typescript
// 1. 解析 @mention
function extractMentions(content: string): string[] {
  const regex = /@(\w+)/g;
  const matches = content.match(regex);
  return matches ? matches.map((m) => m.slice(1)) : [];
}

// 2. 儲存 mention + 發送通知
const mentions = extractMentions(content);
const users = await prisma.user.findMany({
  where: { username: { in: mentions } },
  select: { id: true },
});

// 建立 mention 記錄
await prisma.mention.createMany({
  data: users.map((user) => ({
    postId: post.id,
    userId: user.id,
  })),
});

// 發送通知
for (const user of users) {
  await createNotification({
    userId: user.id,
    type: "MENTION",
    actorId: authorId,
    postId: post.id,
  });
}
```

---

### 2.5 書籤功能 (Bookmarks) ⭐⭐⭐

**優先級**: 🟢 Nice to have  
**預估時間**: 1 天

#### 功能說明

- 收藏貼文
- 書籤列表
- 分類管理（optional）

#### Database Schema

```prisma
model Bookmark {
  id        String   @id @default(cuid())
  userId    String
  postId    String
  createdAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  post Post @relation(fields: [postId], references: [id], onDelete: Cascade)

  @@unique([userId, postId])
  @@index([userId, createdAt])
}
```

#### API Routes

```
POST   /api/bookmarks          # 新增書籤
DELETE /api/bookmarks/[postId] # 移除書籤
GET    /api/bookmarks          # 書籤列表
```

---

## 🎨 Phase 3: 進階內容功能

### 3.1 草稿功能 ⭐⭐⭐

**優先級**: 🟢 Nice to have  
**預估時間**: 1-2 天

#### 功能說明

- 儲存未發布的貼文
- 自動儲存（debounce）
- 草稿列表
- 恢復編輯

#### Database Schema

```prisma
model Draft {
  id        String   @id @default(cuid())
  authorId  String
  content   String
  media     Media[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  author User @relation(fields: [authorId], references: [id], onDelete: Cascade)

  @@index([authorId, updatedAt])
}
```

---

### 3.2 投票功能 (Polls) ⭐⭐⭐⭐

**優先級**: 🟢 Nice to have  
**預估時間**: 2-3 天

#### 功能說明

- 建立投票（2-4 個選項）
- 設定投票時限
- 即時結果顯示
- 防止重複投票

#### Database Schema

```prisma
model Poll {
  id        String   @id @default(cuid())
  postId    String   @unique
  endDate   DateTime
  createdAt DateTime @default(now())

  post    Post         @relation(fields: [postId], references: [id], onDelete: Cascade)
  options PollOption[]
  votes   PollVote[]
}

model PollOption {
  id      String @id @default(cuid())
  pollId  String
  text    String
  poll    Poll   @relation(fields: [pollId], references: [id], onDelete: Cascade)
  votes   PollVote[]
}

model PollVote {
  id        String   @id @default(cuid())
  pollId    String
  optionId  String
  userId    String
  createdAt DateTime @default(now())

  poll   Poll       @relation(fields: [pollId], references: [id], onDelete: Cascade)
  option PollOption @relation(fields: [optionId], references: [id], onDelete: Cascade)
  user   User       @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([pollId, userId])
}
```

---

### 3.3 影片上傳 ⭐⭐⭐

**優先級**: 🟢 Nice to have  
**預估時間**: 2-3 天  
**技術**: Cloudflare Stream / Mux

#### 功能說明

- 影片上傳（最大 100MB）
- 自動轉碼
- 影片播放器
- 縮圖生成

#### 實作要點

```typescript
// 1. 限制檔案類型
const allowedVideoTypes = ["video/mp4", "video/quicktime", "video/webm"];

// 2. 上傳到 Cloudflare Stream
const response = await fetch(
  `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream`,
  {
    method: "POST",
    headers: { Authorization: `Bearer ${apiToken}` },
    body: formData,
  }
);

// 3. 儲存影片 metadata
await prisma.media.create({
  data: {
    postId,
    url: videoUrl,
    type: "VIDEO",
    duration: videoDuration,
  },
});
```

---

### 3.4 GIF 搜尋整合 ⭐⭐

**優先級**: 🟢 Nice to have  
**預估時間**: 0.5 天  
**技術**: Giphy API / Tenor API

#### 功能說明

- GIF 搜尋介面
- 熱門 GIF
- 插入 GIF 到貼文

---

## 📊 Phase 4: 數據分析與洞察

### 4.1 貼文分析 (Analytics) ⭐⭐⭐

**優先級**: 🟢 Nice to have  
**預估時間**: 2-3 天

#### 功能說明

- 貼文觸及數 (Impressions)
- 互動率 (Engagement Rate)
- 點擊連結追蹤
- 時間序列圖表

#### Database Schema

```prisma
model PostAnalytics {
  id          String   @id @default(cuid())
  postId      String   @unique
  impressions Int      @default(0)
  clicks      Int      @default(0)
  updatedAt   DateTime @updatedAt

  post Post @relation(fields: [postId], references: [id], onDelete: Cascade)
}
```

---

### 4.2 使用者統計 ⭐⭐

**優先級**: 🟢 Nice to have  
**預估時間**: 1 天

#### 功能說明

- 追蹤者成長曲線
- 互動統計
- 最熱門貼文
- 活躍時間分析

---

## 🎨 Phase 5: UI/UX 優化

### 5.1 暗黑模式 ⭐⭐⭐⭐

**優先級**: 🟡 Major  
**預估時間**: 1-2 天  
**技術**: next-themes

#### 實作範例

```typescript
// 1. 安裝 next-themes
npm install next-themes

// 2. 配置 ThemeProvider
// app/layout.tsx
import { ThemeProvider } from 'next-themes';

export default function RootLayout({ children }) {
  return (
    <html suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system">
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}

// 3. 主題切換按鈕
import { useTheme } from 'next-themes';

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
      {theme === 'dark' ? '🌙' : '☀️'}
    </button>
  );
}

// 4. Tailwind 配置
// tailwind.config.ts
module.exports = {
  darkMode: 'class',
  // ...
};
```

---

### 5.2 PWA 支援 ⭐⭐⭐

**優先級**: 🟢 Nice to have  
**預估時間**: 1 天

#### 功能說明

- 可安裝到桌面
- Offline 支援
- Push Notifications
- App-like 體驗

---

### 5.3 無限滾動優化 ⭐⭐⭐

**優先級**: 🟡 Major  
**預估時間**: 1 天  
**技術**: Intersection Observer

#### 實作範例

```typescript
// hooks/useInfiniteScroll.ts
export function useInfiniteScroll(loadMore: () => void) {
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { threshold: 1.0 }
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => observerRef.current?.disconnect();
  }, [loadMore]);

  return loadMoreRef;
}
```

---

### 5.4 虛擬滾動 (Virtual Scrolling) ⭐⭐

**優先級**: 🟢 Nice to have  
**預估時間**: 1-2 天  
**技術**: @tanstack/react-virtual

#### 適用場景

- 超長列表（>1000 項）
- 提升效能
- 減少 DOM 節點

---

## 🔧 Phase 6: 開發者體驗

### 6.1 API 文件 (Swagger/OpenAPI) ⭐⭐⭐

**優先級**: 🟡 Major  
**預估時間**: 1-2 天

#### 工具

- Swagger UI
- Postman Collection
- API Blueprint

---

### 6.2 測試套件 ⭐⭐⭐⭐⭐

**優先級**: 🔴 Critical  
**預估時間**: 4-5 天

#### 測試類型

- 單元測試 (Jest)
- 整合測試 (Supertest)
- E2E 測試 (Playwright)
- 視覺回歸測試 (Chromatic)

#### 目標覆蓋率

- 單元測試: 70%+
- 整合測試: 核心 API 100%
- E2E 測試: 主要使用者流程

---

### 6.3 CI/CD Pipeline ⭐⭐⭐⭐

**優先級**: 🟡 Major  
**預估時間**: 1 天

#### 流程

```yaml
# .github/workflows/ci.yml
name: CI

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run lint
      - run: npm run test
      - run: npm run build

  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: vercel/actions/deploy@v1
```

---

### 6.4 Monitoring & Logging ⭐⭐⭐⭐

**優先級**: 🟡 Major  
**預估時間**: 1-2 天

#### 工具

- **錯誤追蹤**: Sentry
- **效能監控**: Vercel Analytics / New Relic
- **日誌管理**: LogTail / Papertrail
- **APM**: Prisma Pulse

#### 實作範例

```typescript
// lib/sentry.ts
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
  integrations: [new Sentry.BrowserTracing(), new Sentry.Replay()],
});

// 使用
try {
  await createPost(data);
} catch (error) {
  Sentry.captureException(error);
  throw error;
}
```

---

## 🌍 Phase 7: 國際化與可及性

### 7.1 多語系支援 (i18n) ⭐⭐⭐

**優先級**: 🟢 Nice to have  
**預估時間**: 2-3 天  
**技術**: next-intl

#### 支援語言

- 繁體中文 (zh-TW)
- 英文 (en)
- 日文 (ja)
- 韓文 (ko)

---

### 7.2 無障礙性 (a11y) ⭐⭐⭐⭐

**優先級**: 🟡 Major  
**預估時間**: 2-3 天

#### 改進項目

- ARIA 標籤
- 鍵盤導航
- 螢幕閱讀器支援
- 顏色對比度
- Focus 狀態

#### 工具

- axe DevTools
- Lighthouse Accessibility Audit
- WAVE

---

## 🔐 Phase 8: 進階安全性

### 8.1 Two-Factor Authentication (2FA) ⭐⭐⭐

**優先級**: 🟢 Nice to have  
**預估時間**: 2-3 天

#### 功能說明

- TOTP (Google Authenticator)
- SMS 驗證碼
- 備用碼

---

### 8.2 Content Moderation ⭐⭐⭐⭐

**優先級**: 🟡 Major  
**預估時間**: 3-4 天

#### 功能說明

- 檢舉系統
- 自動內容過濾 (AI)
- 管理員審核介面
- 封鎖/靜音使用者

#### Database Schema

```prisma
model Report {
  id         String       @id @default(cuid())
  reporterId String
  targetType ReportTarget
  targetId   String       // postId or userId
  reason     String
  status     ReportStatus @default(PENDING)
  createdAt  DateTime     @default(now())

  reporter User @relation(fields: [reporterId], references: [id])

  @@index([status, createdAt])
}

enum ReportTarget {
  POST
  USER
}

enum ReportStatus {
  PENDING
  REVIEWED
  RESOLVED
  DISMISSED
}
```

---

## 📊 優先級總結

### 立即實作（1-2 週）

1. ⭐⭐⭐⭐⭐ NextAuth 身份驗證
2. ⭐⭐⭐⭐ Zod 資料驗證
3. ⭐⭐⭐ Rate Limiting
4. ⭐⭐⭐⭐⭐ 通知系統

### 短期目標（1 個月）

5. ⭐⭐⭐⭐ Hashtag 功能
6. ⭐⭐⭐ @Mention 功能
7. ⭐⭐⭐ 書籤功能
8. ⭐⭐⭐⭐ 暗黑模式
9. ⭐⭐⭐⭐ 測試套件

### 中期目標（2-3 個月）

10. ⭐⭐⭐⭐ 私人訊息
11. ⭐⭐⭐⭐ 投票功能
12. ⭐⭐⭐ 影片上傳
13. ⭐⭐⭐ 貼文分析
14. ⭐⭐⭐⭐ Content Moderation

### 長期目標（3+ 個月）

15. ⭐⭐⭐ 多語系支援
16. ⭐⭐⭐ PWA 支援
17. ⭐⭐⭐ 2FA
18. ⭐⭐ 虛擬滾動
19. ⭐⭐ GIF 整合

---

## 🎯 建議開發順序

```mermaid
graph TD
    A[NextAuth 身份驗證] --> B[資料驗證 Zod]
    B --> C[Rate Limiting]
    A --> D[通知系統]
    D --> E[Hashtag 功能]
    E --> F[@Mention 功能]
    C --> G[暗黑模式]
    F --> H[書籤功能]
    G --> I[測試套件]
    H --> J[私人訊息]
    I --> K[投票功能]
    J --> L[Content Moderation]
```

---

## 📈 預估總開發時間

| Phase              | 時間   | 優先級          |
| ------------------ | ------ | --------------- |
| Phase 1 (安全性)   | 3-4 天 | 🔴 Critical     |
| Phase 2 (社交功能) | 2-3 週 | 🟡 Major        |
| Phase 3 (內容功能) | 1-2 週 | 🟢 Nice to have |
| Phase 4 (數據分析) | 1 週   | 🟢 Nice to have |
| Phase 5 (UI/UX)    | 1-2 週 | 🟡 Major        |
| Phase 6 (開發者)   | 1-2 週 | 🟡 Major        |
| Phase 7 (國際化)   | 1 週   | 🟢 Nice to have |
| Phase 8 (進階安全) | 2-3 週 | 🟡 Major        |

**總計**: 約 3-4 個月（全職開發）

---

## 💡 快速勝利 (Quick Wins)

以下功能可以在 **1 天內** 完成，且能顯著提升使用者體驗：

1. ✅ 暗黑模式
2. ✅ 書籤功能
3. ✅ 草稿自動儲存
4. ✅ 無限滾動優化
5. ✅ Loading Skeleton UI
6. ✅ GIF 搜尋整合
7. ✅ 複製連結功能
8. ✅ 分享到社群媒體

---

**最後更新**: 2025-11-03  
**建議下一步**: 優先實作 NextAuth 身份驗證系統
