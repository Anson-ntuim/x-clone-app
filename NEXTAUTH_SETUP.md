# NextAuth 設定完成指南

## ✅ 已完成的實作

### 1. 套件安裝

- ✅ `next-auth@4.24.7`
- ✅ `@auth/prisma-adapter`

### 2. 資料庫設定

- ✅ Prisma schema 已包含 NextAuth 模型:
  - `Account` (OAuth 帳號資訊)
  - `Session` (Session 資訊)
  - `VerificationToken` (驗證 token)
- ✅ Migration 已執行 (或已同步)

### 3. 核心檔案實作

#### `/lib/auth.ts`

- ✅ `authOptions`: 完整的 NextAuth 設定
  - PrismaAdapter 整合
  - Google & GitHub OAuth providers
  - JWT session 策略
  - 自動產生臨時 username (email prefix + 隨機碼)
  - Session callbacks 設定
- ✅ `getServerSession()`: 伺服器端取得 session 的 helper

#### `/app/api/auth/[...nextauth]/route.ts`

- ✅ NextAuth handler 設定完成

#### `/providers/SessionProvider.tsx`

- ✅ 客戶端 SessionProvider wrapper

#### `/middleware.ts`

- ✅ 路由保護設定:
  - `/compose` - 需要登入
  - `/settings/*` - 需要登入
  - `/api/upload/*` - 需要登入
  - `/myProfile` - 需要登入
  - `/onboarding` - 需要登入

### 4. UI 實作

#### `/app/(auth)/signin/page.tsx`

- ✅ 精美的登入頁面
- ✅ Google OAuth 按鈕
- ✅ GitHub OAuth 按鈕
- ✅ Loading 狀態處理
- ✅ 支援 dark mode

#### `/app/(auth)/onboarding/page.tsx`

- ✅ 新用戶 username 設定頁面
- ✅ 即時檢查 username 是否可用
- ✅ Username 驗證規則 (3-30 字元,僅英數字與底線)
- ✅ 支援 dark mode

#### `/components/layout/Sidebar.tsx`

- ✅ 顯示登入用戶資訊 (頭像、名稱、username)
- ✅ 登出功能
- ✅ 未登入時顯示「登入」按鈕
- ✅ Loading 狀態處理

### 5. 後端 API 更新

所有需要驗證的 API 都已更新為使用 `getServerSession()`:

#### 需要登入的 API (401 if not authenticated):

- ✅ `POST /api/posts` - 建立貼文
- ✅ `DELETE /api/posts/[postId]` - 刪除貼文
- ✅ `POST /api/posts/[postId]/likes` - 按讚
- ✅ `DELETE /api/posts/[postId]/likes` - 取消按讚
- ✅ `POST /api/posts/[postId]/reposts` - 轉發
- ✅ `DELETE /api/posts/[postId]/reposts` - 取消轉發
- ✅ `POST /api/posts/[postId]/replies` - 回覆
- ✅ `POST /api/users/[username]/follow` - 追蹤
- ✅ `DELETE /api/users/[username]/follow` - 取消追蹤
- ✅ `PATCH /api/users/[username]` - 更新個人資料
- ✅ `POST /api/upload/image` - 上傳圖片
- ✅ `GET /api/me` - 取得當前用戶資訊

#### 公開 API (不需登入,但會根據 session 提供個人化資訊):

- ✅ `GET /api/posts` - 取得貼文列表
- ✅ `GET /api/posts/[postId]` - 取得單一貼文
- ✅ `GET /api/posts/[postId]/replies` - 取得回覆
- ✅ `GET /api/users/[username]` - 取得用戶資料
- ✅ `GET /api/users/[username]/posts` - 取得用戶貼文
- ✅ `GET /api/users/[username]/reposts` - 取得用戶轉發
- ✅ `GET /api/users/[username]/replies` - 取得用戶回覆
- ✅ `GET /api/users/[username]/likes` - 取得用戶按讚
- ✅ `GET /api/search` - 搜尋
- ✅ `GET /api/trending` - 熱門貼文

## 🔧 環境變數設定

在 `.env` 檔案中加入以下設定:

```env
# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-here"

# OAuth Providers (至少設定一個)
# Google OAuth
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# GitHub OAuth
GITHUB_ID="your-github-client-id"
GITHUB_SECRET="your-github-client-secret"
```

### 產生 NEXTAUTH_SECRET

```bash
openssl rand -base64 32
```

## 📝 OAuth Provider 設定

### Google OAuth

1. 前往 [Google Cloud Console](https://console.cloud.google.com/)
2. 建立新專案或選擇現有專案
3. 啟用 Google+ API
4. 建立 OAuth 2.0 Client ID
5. 設定授權重新導向 URI:
   - 本地開發: `http://localhost:3000/api/auth/callback/google`
   - 正式環境: `https://your-domain.com/api/auth/callback/google`
6. 複製 Client ID 和 Client Secret 到 `.env`

### GitHub OAuth

1. 前往 [GitHub Developer Settings](https://github.com/settings/developers)
2. 點選 "New OAuth App"
3. 填寫資訊:
   - Application name: `Your App Name`
   - Homepage URL: `http://localhost:3000`
   - Authorization callback URL: `http://localhost:3000/api/auth/callback/github`
4. 建立應用程式後,複製 Client ID
5. 產生 Client Secret 並複製到 `.env`

## 🚀 使用方式

### 前端使用 Session

```tsx
"use client";

import { useSession, signIn, signOut } from "next-auth/react";

export default function MyComponent() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return <div>載入中...</div>;
  }

  if (!session) {
    return <button onClick={() => signIn()}>登入</button>;
  }

  return (
    <div>
      <p>歡迎, {session.user?.name}!</p>
      <p>@{session.user?.username}</p>
      <button onClick={() => signOut()}>登出</button>
    </div>
  );
}
```

### 後端使用 Session

```typescript
import { getServerSession } from "@/lib/auth";

export async function GET() {
  const session = await getServerSession();

  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  // ... 使用 userId
}
```

## 🎯 使用者流程

### 首次登入流程

1. 用戶訪問 `/signin`
2. 點選 Google 或 GitHub 登入
3. 完成 OAuth 授權
4. 系統自動建立帳號並產生臨時 username (例如: `john_abc123`)
5. 重新導向到 `/onboarding`
6. 用戶設定自己的 username
7. 完成後重新導向到首頁

### 一般登入流程

1. 用戶訪問 `/signin`
2. 點選 Google 或 GitHub 登入
3. 完成 OAuth 授權
4. 直接重新導向到首頁

### 路由保護

- 未登入用戶訪問受保護路由 → 自動重新導向到 `/signin`
- 登入後自動返回原本想訪問的頁面 (callbackUrl)

## 🧪 測試步驟

1. **啟動開發伺服器**

   ```bash
   npm run dev
   ```

2. **測試登入流程**

   - 訪問 `http://localhost:3000`
   - 點選 Sidebar 的「登入」按鈕
   - 選擇 Google 或 GitHub 登入
   - 完成 OAuth 授權
   - 確認重新導向到 onboarding 頁面

3. **測試 Onboarding**

   - 輸入 username
   - 確認即時檢查功能正常
   - 提交並確認重新導向到首頁

4. **測試功能**

   - 發布貼文
   - 按讚/轉發/回覆
   - 追蹤/取消追蹤
   - 編輯個人資料
   - 上傳圖片

5. **測試登出**

   - 點選 Sidebar 用戶選單
   - 點選「登出」
   - 確認重新導向到登入頁面

6. **測試路由保護**
   - 登出狀態訪問 `/compose`
   - 確認被重新導向到 `/signin`
   - 登入後確認返回 `/compose`

## 🔄 Migration 清單

以下功能已從 `resolveCurrentUserId()` 遷移到 `getServerSession()`:

- [x] `/lib/auth.ts` - NextAuth 設定
- [x] `/providers/SessionProvider.tsx` - Session Provider
- [x] `/middleware.ts` - 路由保護
- [x] `/app/(auth)/signin/page.tsx` - 登入頁面
- [x] `/app/(auth)/onboarding/page.tsx` - Onboarding 頁面
- [x] `/components/layout/Sidebar.tsx` - 顯示用戶資訊與登出
- [x] 所有 API routes - 使用 session 驗證

## 📌 注意事項

1. **環境變數**: 確保所有環境變數都已正確設定
2. **OAuth Callback URLs**: 在 OAuth provider 設定中加入正確的 callback URL
3. **NEXTAUTH_SECRET**: 正式環境務必使用強度足夠的 secret
4. **Session 策略**: 目前使用 JWT,如需改為 database session,修改 `authOptions.session.strategy`
5. **Username 唯一性**: Onboarding 流程會檢查 username 是否已存在
6. **臨時 Username**: 首次登入會自動產生臨時 username,用戶可在 onboarding 頁面修改
7. **Dark Mode**: 所有 UI 都已支援 dark mode

## 🎉 完成!

NextAuth 已完全整合到應用程式中。您現在可以:

- ✅ 使用 Google 或 GitHub OAuth 登入
- ✅ 保護需要驗證的路由和 API
- ✅ 在前端和後端取得當前用戶資訊
- ✅ 管理用戶 session
- ✅ 自訂 username (透過 onboarding 流程)

## 🚀 後續可加強功能

1. **Email Magic Link**: 加入 Email provider 支援無密碼登入
2. **帳號連結**: 允許用戶連結多個 OAuth provider
3. **Session 策略**: 改用 database session 以獲得更好的控制
4. **Profile 完整度**: 在 onboarding 加入更多欄位 (bio, avatar 等)
5. **Email 驗證**: 要求用戶驗證 email
6. **2FA**: 加入兩步驟驗證
7. **Activity Logs**: 記錄用戶登入歷史

## 📖 相關文件

- [NextAuth.js 官方文件](https://next-auth.js.org/)
- [Prisma Adapter](https://authjs.dev/reference/adapter/prisma)
- [Google OAuth Setup](https://developers.google.com/identity/protocols/oauth2)
- [GitHub OAuth Setup](https://docs.github.com/en/developers/apps/building-oauth-apps)
