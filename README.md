## Anson's X

- `Production`：([x-clone-app-seven.vercel.app/](https://x-clone-app-seven.vercel.app/))

### 專案簡介
- 以 Next.js 14 打造的 Twitter 風格社群平台，支援貼文、轉發、按讚、通知等功能
- 使用 NextAuth 串接多種登入方式（Google、GitHub 等）並加入 Onboarding 流程
- 透過 Prisma + PostgreSQL 管理資料庫，搭配 Cloudflare R2 儲存上傳媒體
- 部署於 Vercel，整合 CI/CD 與環境變數設定

### 主要功能
- 首頁 `For you` 與 `Following` 雙流量頁面，支援草稿、圖片上傳等貼文體驗
- 個人檔案頁面串連貼文、轉發、回覆與喜歡清單
- 通知系統整合追蹤、按讚、轉發、回覆等事件並顯示未讀數
- 支援哈希標籤、提及功能與關鍵字搜尋
- 前端具備深色模式與響應式設計

### 技術棧
- 前端：Next.js 14、React、Tailwind CSS、Lucide Icons
- 認證：NextAuth（Google、GitHub、Facebook、Credentials）
- 後端：Next.js Route Handlers、Prisma ORM、PostgreSQL
- 即時互動：Pusher (WebSockets)
- 檔案儲存：Cloudflare R2
- 部署：Vercel（含環境變數、Preview/Production Workflow）

### 快速啟動
1. 安裝套件：`npm install`
2. 複製 `.env.example` 為 `.env` 並設定必要環境變數（OAuth、資料庫、R2 等）
3. 執行資料庫遷移：`npx prisma migrate dev`
4. 啟動開發伺服器：`npm run dev`
5. 透過 `http://localhost:3000` 使用，第一次登入會導向 Onboarding 設定 `username`

### 部署重點
- 建議使用 `VERCEL_DEPLOY.md`、`IMAGE_UPLOAD_README.md` 等文件了解部署與上傳設定
- Vercel 需設定所有環境變數，包含 OAuth、資料庫、Cloudflare R2、NextAuth 等
- 若需手動觸發資料庫種子資料，可執行 `npx prisma db seed`

### 其他參考文件
- `FEATURES_ROADMAP.md`：功能 Roadmap
- `PRISMA_NEXTAUTH_NOTES.md`：Prisma / NextAuth 整合筆記
- `CLOUDFLARE_R2_SETUP.md`：媒體檔案儲存設定
- `NEXTAUTH_SETUP.md`、`NEXTAUTH_QUICKSTART.md`：登入流程與設定說明
- `VERCEL_DEPLOY.md`：部署流程詳細說明
