# 圖片上傳功能說明

## 功能概述

已實作完整的圖片上傳功能，使用 Cloudflare R2（與 S3 相容）作為儲存服務。

## 已實作的功能

### 1. 後端 API

- ✅ `/api/upload/image` - 圖片上傳 API
- ✅ Cloudflare R2 整合（`lib/r2.ts`）
- ✅ 檔案驗證（類型、大小）
- ✅ 自動產生唯一檔名

### 2. 前端功能

- ✅ Edit Profile 頁面支援檔案上傳
- ✅ 支援兩種方式：
  - 選擇檔案上傳
  - 手動輸入 URL
- ✅ 即時預覽
- ✅ 上傳進度顯示
- ✅ 錯誤處理與 Toast 通知

### 3. 圖片顯示

- ✅ ProfileHeader 顯示頭像與背景圖
- ✅ 所有 Profile 頁面已更新
- ✅ 圖片載入失敗處理

## 使用方式

### 編輯個人資料

1. 進入個人 Profile 頁面（`/myProfile`）
2. 點擊 **Edit profile** 按鈕
3. 上傳圖片：
   - **背景圖**：點擊「選擇檔案」或輸入 URL
   - **頭像**：點擊「選擇檔案」或輸入 URL
4. 點擊「儲存」按鈕
5. 圖片會自動顯示在 Profile 頁面

### 檔案限制

- **支援格式**：JPEG, PNG, WebP, GIF
- **檔案大小**：最大 5MB
- **建議尺寸**：
  - 頭像：至少 400x400 px
  - 背景圖：至少 1500x500 px

## 技術架構

### 檔案結構

```
├── lib/
│   └── r2.ts                      # Cloudflare R2 儲存工具
├── app/
│   └── api/
│       └── upload/
│           └── image/
│               └── route.ts       # 圖片上傳 API
├── services/
│   └── uploads.ts                 # 前端上傳服務
├── components/
│   └── profile/
│       └── ProfileHeader.tsx      # 顯示頭像與背景圖
└── app/
    └── settings/
        └── profile/
            └── page.tsx           # Edit Profile 頁面
```

### API 流程

```
客戶端選擇檔案
    ↓
前端驗證（類型、大小）
    ↓
FormData → POST /api/upload/image
    ↓
後端驗證
    ↓
上傳到 Cloudflare R2
    ↓
回傳公開 URL
    ↓
更新 User.image 或 User.bannerImage
    ↓
顯示圖片
```

## 設定步驟

請參考 `CLOUDFLARE_R2_SETUP.md` 完成 Cloudflare R2 設定。

簡要步驟：

1. 建立 Cloudflare R2 Bucket
2. 建立 API Token
3. 設定 `.env` 環境變數
4. 啟用 Public access（R2.dev 或自訂網域）
5. 測試上傳

## 環境變數

必要的環境變數：

```env
R2_ACCOUNT_ID="your_account_id"
R2_ACCESS_KEY_ID="your_access_key_id"
R2_SECRET_ACCESS_KEY="your_secret_access_key"
R2_BUCKET_NAME="your_bucket_name"
R2_PUBLIC_URL="https://pub-xxxx.r2.dev"  # 或自訂網域
```

## 未來改進建議

### 短期

- [ ] 圖片裁剪功能（頭像圓形裁剪）
- [ ] 圖片壓縮（減少檔案大小）
- [ ] 上傳進度條

### 中期

- [ ] 貼文圖片上傳（多檔案）
- [ ] 圖片編輯器（濾鏡、旋轉）
- [ ] 拖放上傳

### 長期

- [ ] 影片上傳
- [ ] GIF 動圖優化
- [ ] CDN 優化

## 故障排除

### 圖片無法上傳

1. 檢查環境變數是否正確設定
2. 檢查 Cloudflare R2 API Token 權限
3. 查看瀏覽器 Console 與伺服器 Log

### 圖片無法顯示

1. 檢查 Bucket Public access 是否啟用
2. 檢查 `R2_PUBLIC_URL` 是否正確
3. 測試直接存取圖片 URL

### 上傳速度慢

1. 考慮壓縮圖片再上傳
2. 檢查網路連線
3. 考慮使用離你更近的 R2 區域

## 相關文件

- `CLOUDFLARE_R2_SETUP.md` - Cloudflare R2 設定指南
- `.env.example` - 環境變數範例
