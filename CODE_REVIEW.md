# Code Review - Twitter/X Clone Project

**日期**: 2025-11-03  
**專案**: Twitter/X-like 社群平台 (Next.js + PostgreSQL + Prisma)

---

## 📊 專案概況

### 技術棧

- **前端**: Next.js 14 (App Router), React, TypeScript, Tailwind CSS
- **後端**: Next.js API Routes
- **資料庫**: PostgreSQL + Prisma ORM
- **儲存**: Cloudflare R2 (圖片上傳)
- **狀態管理**: React Hooks (useState, useEffect)
- **API 通訊**: Axios
- **通知**: react-hot-toast

### 已實作功能

✅ 貼文發布（文字 + 最多 5 張圖片）  
✅ 按讚/取消按讚  
✅ 轉發/取消轉發  
✅ 留言/回覆  
✅ 追蹤/取消追蹤  
✅ 個人資料頁面（Posts/Reposts/Replies 分頁）  
✅ 編輯個人資料（頭像、背景圖、名稱、簡介）  
✅ Following Feed（追蹤動態）  
✅ Explore 頁面（搜尋 + 熱門貼文）  
✅ Liked 頁面（按讚的貼文）  
✅ 游標分頁（Cursor Pagination）  
✅ 貼文刪除功能  
✅ 統一的 PostCard 元件

---

## 🎯 架構優勢

### 1. **元件化設計**

```typescript
✅ PostCard - 統一的貼文卡片元件
✅ PostComposer / DetailPostComposer - 發文元件
✅ LikeButton / RepostButton - 可重用的互動按鈕
✅ Custom Hooks (useLike, useRepost, useFollow) - 狀態邏輯封裝
```

**優點**:

- 代碼重用率高
- 易於維護和修改
- UI 一致性佳

### 2. **RESTful API 設計**

```
GET    /api/posts                    # 貼文列表 (支援 Following Feed)
POST   /api/posts                    # 發布貼文
GET    /api/posts/[postId]           # 單篇貼文
DELETE /api/posts/[postId]           # 刪除貼文
POST   /api/posts/[postId]/likes     # 按讚
DELETE /api/posts/[postId]/likes     # 取消按讚
POST   /api/posts/[postId]/reposts   # 轉發
DELETE /api/posts/[postId]/reposts   # 取消轉發
GET    /api/posts/[postId]/replies   # 留言列表
POST   /api/posts/[postId]/replies   # 發布留言
```

**優點**:

- 符合 REST 規範
- 路由清晰易懂
- 易於擴展

### 3. **資料庫設計**

```prisma
✅ User (使用者)
✅ Post (貼文，支援 parentId 實現留言樹)
✅ Like (按讚)
✅ Repost (轉發)
✅ Follow (追蹤)
✅ Media (圖片)
✅ Hashtag / Mention (預留擴展)
```

**優點**:

- 關聯清晰
- 支援階層式留言
- 預留擴展空間

### 4. **游標分頁 (Cursor Pagination)**

```typescript
// API 範例
const items = await prisma.post.findMany({
  take: limit + 1,
  ...(cursor ? { cursor: { id: cursor } } : {}),
  orderBy: [{ createdAt: "desc" }, { id: "desc" }],
});
```

**優點**:

- 效能優於 offset pagination
- 適合即時更新的社群應用
- 避免資料重複或遺漏

---

## 🚨 發現的問題

### 🔴 Critical（嚴重）

#### 1. **缺少身份驗證系統**

**問題**:

- 目前使用 `resolveCurrentUserId()` 模擬登入
- 沒有真正的 session 管理
- 任何人都可以以任何身份操作

**影響**:

- 🔥 安全性嚴重不足
- 無法用於生產環境

**建議**:

```typescript
// 實作 NextAuth.js
// 1. 配置 app/api/auth/[...nextauth]/route.ts
// 2. 實作 OAuth providers (Google, GitHub, Twitter)
// 3. 更新所有 API 使用真實 session
// 4. 新增 middleware 保護 API routes
```

#### 2. **SQL 注入風險（已大幅降低但仍需注意）**

**問題**:

- Prisma ORM 已提供保護，但部分動態查詢需注意

**建議**:

- 繼續使用 Prisma 的參數化查詢
- 避免原始 SQL (`$queryRaw`) 除非必要
- 所有用戶輸入都需驗證

#### 3. **圖片上傳無檔案類型驗證（後端）**

**問題**:

```typescript
// app/api/upload/image/route.ts
// 僅在前端驗證檔案類型
if (!file.type.startsWith("image/")) { ... }
```

**建議**:

```typescript
// 後端也應驗證 MIME type 和實際檔案內容
import { fileTypeFromBuffer } from "file-type";

const buffer = Buffer.from(await file.arrayBuffer());
const fileType = await fileTypeFromBuffer(buffer);
if (!fileType || !fileType.mime.startsWith("image/")) {
  return NextResponse.json({ error: "Invalid file type" }, { status: 400 });
}
```

---

### 🟡 Major（重要）

#### 1. **N+1 查詢問題**

**問題**:

```typescript
// 部分 API 可能產生 N+1 查詢
// 例如：查詢貼文後，再逐一查詢作者、按讚數等
```

**建議**:

```typescript
// ✅ 已使用 Prisma include，但需持續監控
// 使用 Prisma 的 dataloader 或手動 batch 查詢
// 定期檢查 Prisma 查詢日誌
```

#### 2. **錯誤處理不夠完善**

**問題**:

```typescript
// 部分 API 的錯誤處理過於簡略
catch (err: any) {
  setError(err?.message ?? "Failed to load");
}
```

**建議**:

```typescript
// 1. 統一錯誤格式
type ApiError = {
  error: string;
  code: string;
  details?: any;
};

// 2. 中央錯誤處理
export function handleApiError(error: unknown) {
  if (error instanceof PrismaClientKnownRequestError) {
    // 處理 Prisma 錯誤
  }
  // ...
}

// 3. 前端錯誤邊界
<ErrorBoundary>
  <App />
</ErrorBoundary>;
```

#### 3. **缺少資料驗證層**

**建議**:

```typescript
// 使用 zod 進行資料驗證
import { z } from "zod";

const createPostSchema = z.object({
  content: z.string().min(1).max(280),
  mediaIds: z.array(z.string()).max(5).optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const validated = createPostSchema.parse(body); // 自動驗證
  // ...
}
```

#### 4. **圖片 URL 沒有過期機制**

**問題**:

- Cloudflare R2 URL 是永久公開的
- 刪除貼文後圖片仍可訪問

**建議**:

```typescript
// 1. 實作 signed URLs
// 2. 貼文刪除時同時刪除 R2 物件
// 3. 定期清理孤立圖片
```

---

### 🟢 Minor（次要）

#### 1. **TypeScript 類型定義可改善**

```typescript
// 建議：統一類型定義到 types/ 目錄
// types/post.ts
export type Post = {
  id: string;
  content: string;
  author: Author;
  media?: Media[];
  _count: PostCount;
  // ...
};
```

#### 2. **載入狀態可優化**

```typescript
// 使用 Skeleton UI 取代 "Loading..."
<div className="animate-pulse">
  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
  <div className="h-4 bg-gray-200 rounded w-1/2 mt-2"></div>
</div>
```

#### 3. **部分元件檔案過大**

```typescript
// app/explore/page.tsx - 195 行
// 建議：拆分為更小的元件
// - SearchBar.tsx
// - UserSearchResults.tsx
// - PostSearchResults.tsx
// - TrendingPosts.tsx
```

#### 4. **缺少國際化 (i18n)**

```typescript
// 目前所有文字都是中文硬編碼
// 建議：使用 next-intl 或 react-i18next
"按讚的貼文" → t('liked.title')
```

#### 5. **沒有 API Rate Limiting**

**建議**:

```typescript
// 使用 upstash/ratelimit
import { Ratelimit } from "@upstash/ratelimit";

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, "10 s"),
});

export async function POST(req: NextRequest) {
  const ip = req.ip ?? "127.0.0.1";
  const { success } = await ratelimit.limit(ip);
  if (!success) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  // ...
}
```

---

## ✨ 代碼品質亮點

### 1. **使用 Custom Hooks**

```typescript
// hooks/useLike.ts
export function useLike(
  postId: string,
  initialLiked: boolean,
  initialCount: number
) {
  // 封裝複雜的狀態邏輯
  // 樂觀更新 + 錯誤處理
}
```

✅ 邏輯重用  
✅ 關注點分離  
✅ 易於測試

### 2. **PostCard 元件重構**

✅ 統一 UI  
✅ 減少代碼重複  
✅ 易於維護

### 3. **API 響應格式一致**

```typescript
// 成功
{ items: Post[], nextCursor: string | null }

// 錯誤
{ error: string }
```

---

## 📈 效能建議

### 1. **前端優化**

```typescript
// 1. 使用 React.memo 避免不必要的重新渲染
export default React.memo(PostCard);

// 2. 圖片懶加載
<Image src={media.url} loading="lazy" alt="Post media" />;

// 3. 虛擬滾動（大列表）
import { useVirtualizer } from "@tanstack/react-virtual";
```

### 2. **後端優化**

```typescript
// 1. Redis 快取熱門資料
const cachedPosts = await redis.get('trending:posts');
if (cachedPosts) return cachedPosts;

// 2. Database 索引
@@index([createdAt, id]) // 支援分頁排序
@@index([authorId])       // 支援查詢使用者貼文
@@index([parentId])       // 支援查詢留言

// 3. CDN 快取圖片
// Cloudflare R2 已提供 CDN
```

### 3. **資料庫優化**

```sql
-- 分析慢查詢
EXPLAIN ANALYZE SELECT * FROM "Post" WHERE "authorId" = '...';

-- 新增複合索引
CREATE INDEX idx_post_author_created ON "Post"("authorId", "createdAt" DESC);
```

---

## 🔒 安全性檢查清單

| 項目                       | 狀態       | 優先級      |
| -------------------------- | ---------- | ----------- |
| ✅ SQL 注入防護 (Prisma)   | 完成       | 🔴 Critical |
| ❌ 身份驗證 (NextAuth)     | **缺少**   | 🔴 Critical |
| ❌ CSRF 保護               | **缺少**   | 🔴 Critical |
| ⚠️ XSS 防護 (React 轉義)   | 部分       | 🟡 Major    |
| ❌ Rate Limiting           | **缺少**   | 🟡 Major    |
| ⚠️ 檔案上傳驗證            | 前端 only  | 🟡 Major    |
| ❌ Content Security Policy | **缺少**   | 🟢 Minor    |
| ❌ HTTPS 強制              | 部署時處理 | 🟢 Minor    |

---

## 📝 代碼風格建議

### 1. **一致的命名規範**

```typescript
✅ 元件: PascalCase (PostCard, UserProfile)
✅ 函數: camelCase (getUserPosts, handleSubmit)
✅ 常數: UPPER_SNAKE_CASE (MAX_FILE_SIZE)
✅ 檔案: kebab-case (post-card.tsx) 或 PascalCase (PostCard.tsx)
```

### 2. **統一的註解風格**

```typescript
/**
 * 按讚或取消按讚貼文
 * @param postId - 貼文 ID
 * @param currentlyLiked - 當前是否已按讚
 * @returns Promise<{ liked: boolean, likeCount: number }>
 */
export async function toggleLike(postId: string, currentlyLiked: boolean) {
  // ...
}
```

### 3. **ESLint + Prettier**

```json
// .eslintrc.json
{
  "extends": ["next/core-web-vitals", "prettier"],
  "rules": {
    "no-console": "warn",
    "@typescript-eslint/no-unused-vars": "error"
  }
}
```

---

## 🧪 測試建議

### 目前狀態

❌ 無單元測試  
❌ 無整合測試  
❌ 無 E2E 測試

### 建議測試策略

#### 1. **單元測試 (Jest + React Testing Library)**

```typescript
// __tests__/components/PostCard.test.tsx
describe("PostCard", () => {
  it("should render post content", () => {
    render(<PostCard {...mockPost} />);
    expect(screen.getByText("Test content")).toBeInTheDocument();
  });

  it("should show like button", () => {
    render(<PostCard {...mockPost} />);
    expect(screen.getByRole("button", { name: /like/i })).toBeInTheDocument();
  });
});
```

#### 2. **API 測試 (Supertest)**

```typescript
// __tests__/api/posts.test.ts
describe("POST /api/posts", () => {
  it("should create a new post", async () => {
    const res = await request(app)
      .post("/api/posts")
      .send({ content: "Test post" })
      .expect(201);
    expect(res.body.post.content).toBe("Test post");
  });
});
```

#### 3. **E2E 測試 (Playwright)**

```typescript
// e2e/post-flow.spec.ts
test("user can create and like a post", async ({ page }) => {
  await page.goto("/");
  await page.fill("textarea", "My first post!");
  await page.click('button:has-text("發佈")');
  await expect(page.locator("text=My first post!")).toBeVisible();
  await page.click('button[title="Like"]');
  await expect(page.locator("text=1")).toBeVisible();
});
```

---

## 📦 依賴管理

### 目前依賴

```json
{
  "next": "latest",
  "react": "latest",
  "prisma": "latest",
  "@aws-sdk/client-s3": "latest",
  "axios": "latest",
  "react-hot-toast": "latest"
}
```

### 建議新增

```json
{
  "next-auth": "^4.24.7", // 身份驗證
  "zod": "^3.22.4", // 資料驗證
  "@tanstack/react-query": "^5.0.0", // 資料快取
  "sharp": "^0.33.0", // 圖片處理
  "@upstash/ratelimit": "^1.0.0" // Rate limiting
}
```

---

## 🎨 UI/UX 改進建議

### 1. **視覺回饋**

```typescript
// 載入動畫
<div className="animate-spin">⏳</div>

// 成功動畫
<div className="animate-bounce">✅</div>

// Toast 通知
toast.success('貼文已發布！', {
  icon: '🎉',
  duration: 3000
});
```

### 2. **無障礙性 (a11y)**

```typescript
// 加入 ARIA 標籤
<button
  aria-label="按讚此貼文"
  aria-pressed={isLiked}
>
  ❤️ {likeCount}
</button>

// 鍵盤導航
<Link href="/post/123" tabIndex={0}>
  查看貼文
</Link>
```

### 3. **響應式設計**

```typescript
// 確保在手機上也好用
<div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8">{/* 內容 */}</div>
```

---

## 🚀 部署檢查清單

### Vercel 部署準備

- [ ] 設定環境變數 (DATABASE_URL, Cloudflare credentials)
- [ ] 配置 Prisma generate 在 build 時執行
- [ ] 設定 CORS headers
- [ ] 配置 Content Security Policy
- [ ] 啟用 HTTPS
- [ ] 設定 domain
- [ ] 配置 database connection pooling (Prisma Data Proxy)
- [ ] 監控設定 (Vercel Analytics, Sentry)

---

## 📊 總結評分

| 類別           | 評分 | 說明                            |
| -------------- | ---- | ------------------------------- |
| **架構設計**   | 8/10 | RESTful API 清晰，元件化良好    |
| **代碼品質**   | 7/10 | TypeScript 使用充分，但可更嚴謹 |
| **安全性**     | 3/10 | ⚠️ **缺少身份驗證系統**         |
| **效能**       | 7/10 | 游標分頁佳，但可加入快取        |
| **可維護性**   | 8/10 | PostCard 重構優秀               |
| **測試覆蓋率** | 0/10 | ⚠️ **完全缺少測試**             |
| **文件完整性** | 6/10 | 有基本註解，但缺少 API 文件     |

**綜合評分**: 7/10 ⭐⭐⭐⭐⭐⭐⭐☆☆☆

---

## 🎯 優先改進順序

### Phase 1 - 安全性 (2-3 天)

1. 實作 NextAuth.js 身份驗證
2. 新增 API middleware 保護
3. 後端檔案驗證

### Phase 2 - 穩定性 (1-2 天)

4. 新增 zod 資料驗證
5. 改善錯誤處理
6. 新增 Rate Limiting

### Phase 3 - 測試 (3-4 天)

7. 單元測試 (至少 60% 覆蓋率)
8. API 整合測試
9. E2E 核心流程測試

### Phase 4 - 優化 (2-3 天)

10. 新增 Redis 快取
11. 前端效能優化
12. Database 索引優化

---

## 💬 最後評價

這是一個**結構良好且功能完整**的 MVP 專案！

**優點**:

- ✅ 架構清晰，RESTful API 設計良好
- ✅ 元件化重構做得很好 (PostCard)
- ✅ 圖片上傳功能完整
- ✅ 游標分頁實作正確
- ✅ UI 一致性佳

**需要改進**:

- 🔴 **身份驗證必須盡快實作**
- 🟡 測試覆蓋率需提升
- 🟡 錯誤處理可更完善
- 🟢 效能可持續優化

**總體來說**，這是一個展示用的優質專案，但**要用於生產環境前必須先實作身份驗證和測試**。

---

**審查人**: AI Code Reviewer  
**審查日期**: 2025-11-03  
**下次審查**: 建議在實作身份驗證後再次 Review
