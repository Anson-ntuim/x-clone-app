# NextAuth 快速開始指南 🚀

## 1️⃣ 設定環境變數

在專案根目錄建立 `.env` 檔案:

```bash
# 複製範例檔案
cp .env.example .env
```

編輯 `.env` 並填入以下內容:

```env
# 資料庫
DATABASE_URL="postgresql://user:password@localhost:5432/xlike_dev"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="請執行下方指令產生"

# 至少選擇一個 OAuth Provider

# Google OAuth (推薦新手使用)
GOOGLE_CLIENT_ID="你的 Google Client ID"
GOOGLE_CLIENT_SECRET="你的 Google Client Secret"

# 或使用 GitHub OAuth
# GITHUB_ID="你的 GitHub Client ID"
# GITHUB_SECRET="你的 GitHub Client Secret"
```

### 產生 NEXTAUTH_SECRET

```bash
openssl rand -base64 32
```

將產生的字串填入 `NEXTAUTH_SECRET`。

## 2️⃣ 設定 OAuth Provider

### 選項 A: Google OAuth (推薦)

1. 前往 [Google Cloud Console](https://console.cloud.google.com/)
2. 建立新專案
3. 啟用 **Google+ API**
4. 前往 **憑證** → **建立憑證** → **OAuth 用戶端 ID**
5. 應用程式類型選擇 **網頁應用程式**
6. 新增授權重新導向 URI:
   ```
   http://localhost:3000/api/auth/callback/google
   ```
7. 複製 **Client ID** 和 **Client Secret** 到 `.env`

### 選項 B: GitHub OAuth

1. 前往 [GitHub Settings > Developer settings](https://github.com/settings/developers)
2. 點選 **New OAuth App**
3. 填寫:
   - **Application name**: 你的應用程式名稱
   - **Homepage URL**: `http://localhost:3000`
   - **Authorization callback URL**: `http://localhost:3000/api/auth/callback/github`
4. 複製 **Client ID**
5. 點選 **Generate a new client secret** 並複製
6. 填入 `.env`

## 3️⃣ 執行 Migration

```bash
# 產生 Prisma Client
npm run prisma:generate

# 執行資料庫 migration
npm run prisma:migrate

# (可選) 填入測試資料
npm run db:seed
```

## 4️⃣ 檢查環境變數

```bash
npm run check:env
```

如果看到 ✅ 表示設定正確!

## 5️⃣ 啟動開發伺服器

```bash
npm run dev
```

開啟瀏覽器訪問: http://localhost:3000

## 6️⃣ 測試登入

1. 點選右下角的 **「登入」** 按鈕
2. 選擇 **Google** 或 **GitHub** 登入
3. 完成 OAuth 授權
4. 設定你的 username
5. 開始使用! 🎉

## ✅ 測試清單

- [ ] 可以成功登入
- [ ] 可以設定 username (onboarding)
- [ ] 可以發布貼文
- [ ] 可以按讚/轉發/回覆
- [ ] 可以編輯個人資料
- [ ] 可以上傳圖片
- [ ] 可以成功登出
- [ ] 未登入時無法訪問 `/compose` (會重新導向到登入頁)

## 🐛 常見問題

### 1. "Unauthorized" 錯誤

**原因**: 環境變數未正確設定或 OAuth credentials 錯誤

**解決方法**:

- 執行 `npm run check:env` 檢查環境變數
- 確認 OAuth callback URL 設定正確
- 檢查 `.env` 檔案是否在專案根目錄

### 2. "Invalid redirect_uri" 錯誤

**原因**: OAuth Provider 的 callback URL 設定錯誤

**解決方法**:

- Google: 確認 redirect URI 為 `http://localhost:3000/api/auth/callback/google`
- GitHub: 確認 callback URL 為 `http://localhost:3000/api/auth/callback/github`
- 注意: 必須完全符合,包含 http/https 和 port

### 3. "Prisma Client is not ready" 錯誤

**原因**: Prisma Client 未產生

**解決方法**:

```bash
npm run prisma:generate
```

### 4. "Username already exists" 錯誤

**原因**: Username 已被其他用戶使用

**解決方法**:

- 在 onboarding 頁面選擇不同的 username
- 系統會即時顯示 username 是否可用

### 5. 開發伺服器啟動時 check:env 失敗

**原因**: `predev` script 會在 `npm run dev` 前執行環境變數檢查

**解決方法**:

- 根據錯誤訊息補齊缺少的環境變數
- 如果要跳過檢查: 直接執行 `npx next dev`

## 📚 進階設定

詳細資訊請參考:

- [NEXTAUTH_SETUP.md](./NEXTAUTH_SETUP.md) - 完整設定說明
- [PRISMA_NEXTAUTH_NOTES.md](./PRISMA_NEXTAUTH_NOTES.md) - Prisma 整合說明

## 🆘 需要幫助?

- NextAuth 文件: https://next-auth.js.org/
- Prisma 文件: https://www.prisma.io/docs
- GitHub Issues: [在此回報問題]

---

**祝您使用愉快! 🎉**
