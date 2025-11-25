# 🚀 Vercel 部署指南

## 📋 部署前準備

### 1. 確保所有變更已提交
```bash
git add .
git commit -m "準備部署到 Vercel"
git push origin master
```

### 2. 環境變數清單（需要在 Vercel 設定）

#### 🔴 必要環境變數
- `DATABASE_URL` - Neon 資料庫連線字串
- `NEXTAUTH_URL` - 你的 Vercel 網址（例如：https://your-app.vercel.app）
- `NEXTAUTH_SECRET` - 隨機字串（可用 `openssl rand -base64 32` 生成）

#### 🟡 OAuth Providers（至少需要一個）
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`
- `GITHUB_ID` / `GITHUB_SECRET`
- `FACEBOOK_CLIENT_ID` / `FACEBOOK_CLIENT_SECRET`

#### 🟢 其他服務
- `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET_NAME` / `R2_PUBLIC_URL`
- `NEXT_PUBLIC_PUSHER_APP_ID` / `NEXT_PUBLIC_PUSHER_KEY` / `NEXT_PUBLIC_PUSHER_SECRET` / `NEXT_PUBLIC_PUSHER_CLUSTER`
- `NEXT_PUBLIC_BASE_URL` - 你的 Vercel 網址

## 🚀 部署步驟

### 方法 1：透過 Vercel Dashboard（推薦）

1. **前往 [vercel.com](https://vercel.com)**
   - 用 GitHub 帳號登入

2. **匯入專案**
   - 點擊 "Add New..." → "Project"
   - 選擇你的 GitHub repository
   - 點擊 "Import"

3. **設定專案**
   - **Framework Preset**: Next.js（應該自動偵測）
   - **Root Directory**: `./`（預設）
   - **Build Command**: `npm run build`（預設）
   - **Output Directory**: `.next`（預設）
   - **Install Command**: `npm install`（預設）

4. **設定環境變數**
   - 在 "Environment Variables" 區塊
   - 逐一加入所有環境變數（參考上面的清單）
   - ⚠️ **重要**：`NEXTAUTH_URL` 先填 `https://your-app.vercel.app`（部署後會自動生成）

5. **部署**
   - 點擊 "Deploy"
   - 等待建置完成（約 2-5 分鐘）

6. **部署後設定**
   - 部署完成後，Vercel 會給你一個網址（例如：`https://your-app.vercel.app`）
   - 回到 Vercel Dashboard → Settings → Environment Variables
   - 更新 `NEXTAUTH_URL` 為實際的 Vercel 網址
   - 更新 `NEXT_PUBLIC_BASE_URL` 為實際的 Vercel 網址
   - 重新部署（Redeploy）

### 方法 2：透過 Vercel CLI

```bash
# 安裝 Vercel CLI
npm i -g vercel

# 登入
vercel login

# 部署（第一次會問問題）
vercel

# 生產環境部署
vercel --prod
```

## 🔧 部署後檢查

### 1. 資料庫遷移
Vercel 會自動執行 `prisma generate`，但需要手動執行 migration：

```bash
# 在 Vercel Dashboard → Functions → 執行
# 或使用 Vercel CLI
vercel env pull .env.production
npx prisma migrate deploy
```

### 2. 測試功能
- [ ] 註冊/登入
- [ ] 發文
- [ ] 按讚/留言/轉發
- [ ] 上傳圖片
- [ ] 通知功能
- [ ] 即時互動（Pusher）

## ⚠️ 常見問題

### 問題 1：建置失敗
- 檢查環境變數是否全部設定
- 檢查 `package.json` 的 `build` script
- 查看 Vercel 建置日誌

### 問題 2：資料庫連線失敗
- 確認 `DATABASE_URL` 使用 Neon 的 Pooler URL（port 6543）
- 確認 Neon 專案沒有暫停

### 問題 3：OAuth 回調失敗
- 確認 `NEXTAUTH_URL` 設定正確
- 在 OAuth Provider（Google/GitHub/Facebook）設定回調 URL：
  - `https://your-app.vercel.app/api/auth/callback/google`
  - `https://your-app.vercel.app/api/auth/callback/github`
  - `https://your-app.vercel.app/api/auth/callback/facebook`

### 問題 4：圖片上傳失敗
- 確認 R2 環境變數設定正確
- 確認 R2 Bucket 的 CORS 設定允許 Vercel 網域

## 📝 注意事項

1. **不要提交 `.env` 檔案**（已在 `.gitignore`）
2. **生產環境的 `NEXTAUTH_URL` 必須是 HTTPS**
3. **OAuth Provider 的回調 URL 必須包含實際的 Vercel 網址**
4. **Neon 資料庫建議使用 Connection Pooling（port 6543）**

## 🎉 完成！

部署完成後，你的應用程式就可以在網路上使用了！

