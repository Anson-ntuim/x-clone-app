# Cloudflare R2 圖片上傳設定指南

## 步驟 1：建立 Cloudflare R2 Bucket

1. 登入 [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. 左側選單選擇 **R2**
3. 點擊 **Create bucket**
4. 輸入 Bucket 名稱（例如：`xlike-images`）
5. 選擇位置（建議選擇離你最近的區域）
6. 點擊 **Create bucket**

## 步驟 2：建立 API Token

1. 在 R2 頁面，點擊右上角 **Manage R2 API Tokens**
2. 點擊 **Create API token**
3. 設定 Token：
   - **Token name**: 輸入名稱（例如：`xlike-upload`）
   - **Permissions**: 選擇 **Admin Read & Write**
   - **TTL (Time To Live)**: 選擇 **Forever** 或自訂期限
4. 點擊 **Create API Token**
5. **重要**：複製並儲存以下資訊（只會顯示一次）：
   - Access Key ID
   - Secret Access Key
   - Account ID

## 步驟 3：設定 R2 Public URL（可選）

### 選項 A：使用 R2.dev 子網域（免費，有限制）

1. 進入你的 Bucket
2. 點擊 **Settings**
3. 找到 **Public access** 區域
4. 點擊 **Allow Access**
5. 勾選 **Enable R2.dev subdomain**
6. 你會得到一個 URL，例如：`https://pub-xxxx.r2.dev`
7. 將此 URL 設定到 `.env` 的 `R2_PUBLIC_URL`

### 選項 B：使用自訂網域（推薦，無限制）

1. 進入你的 Bucket
2. 點擊 **Settings**
3. 找到 **Custom Domains** 區域
4. 點擊 **Connect Domain**
5. 輸入你的網域（例如：`images.yourdomain.com`）
6. 按照指示設定 DNS（Cloudflare 會自動設定）
7. 等待 DNS 生效
8. 將此網域設定到 `.env` 的 `R2_PUBLIC_URL`

## 步驟 4：設定環境變數

1. 複製 `.env.example` 為 `.env`：

   ```bash
   cp .env.example .env
   ```

2. 編輯 `.env`，填入 Cloudflare R2 資訊：
   ```env
   R2_ACCOUNT_ID="你的 Account ID"
   R2_ACCESS_KEY_ID="你的 Access Key ID"
   R2_SECRET_ACCESS_KEY="你的 Secret Access Key"
   R2_BUCKET_NAME="你的 Bucket 名稱"
   R2_PUBLIC_URL="https://pub-xxxx.r2.dev"  # 或你的自訂網域
   ```

## 步驟 5：測試上傳

1. 啟動開發伺服器：

   ```bash
   npm run dev
   ```

2. 開啟 `http://localhost:3000/myProfile`
3. 點擊 **Edit profile**
4. 選擇圖片檔案上傳
5. 儲存後檢查圖片是否正確顯示

## 故障排除

### 錯誤：Cloudflare R2 not configured

**原因**：環境變數未正確設定

**解決方案**：

1. 檢查 `.env` 檔案是否存在
2. 檢查環境變數名稱是否正確
3. 重啟開發伺服器

### 錯誤：Upload failed

**原因**：API Token 權限不足或 Bucket 名稱錯誤

**解決方案**：

1. 確認 API Token 有 **Admin Read & Write** 權限
2. 確認 Bucket 名稱與 `.env` 中的一致
3. 檢查 Account ID 是否正確

### 圖片無法顯示

**原因**：Public URL 未設定或 Bucket 未開放公開存取

**解決方案**：

1. 確認 Bucket 的 **Public access** 已啟用
2. 確認 `R2_PUBLIC_URL` 設定正確
3. 測試直接存取圖片 URL

## 費用說明

Cloudflare R2 定價：

- **儲存空間**：$0.015/GB/月（前 10 GB 免費）
- **Class A 操作**（上傳）：$4.50/百萬次請求（前 100 萬次免費）
- **Class B 操作**（讀取）：$0.36/百萬次請求（前 1000 萬次免費）
- **Egress（流量）**：完全免費（無限制）

對於開發與測試，免費額度通常足夠使用。

## 安全建議

1. **不要將 `.env` 檔案提交到 Git**

   - 已加入 `.gitignore`

2. **定期更換 API Token**

   - 建議每 3-6 個月更換一次

3. **限制 Token 權限**

   - 只授予必要的權限
   - 考慮使用 Read-only token 給前端

4. **設定 CORS**（如果需要前端直接上傳）
   - 在 Bucket 設定中設定允許的來源網域

## 更多資訊

- [Cloudflare R2 文件](https://developers.cloudflare.com/r2/)
- [R2 定價](https://developers.cloudflare.com/r2/pricing/)
- [R2 API 參考](https://developers.cloudflare.com/r2/api/s3/)
