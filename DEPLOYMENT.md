# Muse 兌換碼大隊接力站 / Muse Code Relay Station — 部署說明（v1.3.3）

本專案為純靜態單頁應用（React + Vite + Tailwind CSS），支援繁體中文與英文雙語一鍵切換（亦支援 `?lang=en` 直接開啟英文版），中英文介面共用同一份 Google 雲端試算表資料庫。

---

## 一、Google 雲端試算表（四個工作分頁）與 GAS 後端部署

1. 在同一個 Google 試算表點選上方 **「擴充功能」→「Apps Script」**。
2. 將本專案中 `gas/Code.gs`（v1.3.3）完整複製貼上覆蓋編輯器並儲存。
3. （選用）執行一次 **`setupSheets`** 函式，系統會自動建立或無損升級四個分頁：
   - **`Codes`**：所有 6 碼兌換碼、剩餘次數、狀態、優先權、回報次數，以及依訪客當地時區記錄的人類可讀時間（例如 `2026-12-13 15:48:23 (UTC+8)`）。
   - **`Stats`**：累計已領取次數（`total_claimed`）與可讀更新時間。
   - **`FAQ`**：中英文雙語常見問題（`order`, `question`, `answer`, `enabled`, `question_en`, `answer_en`），直接編輯試算表即可即時同步到網站。
   - **`Countries`**：全球訪客國家／地區足跡統計（`country_code`, `visits`, `last_visit_at`），每個瀏覽工作階段自動累計 1 次造訪並於網站顯示全球國家分佈。
4. 更新現有部署（可保留原本 `/exec` 網址不變）：
   - 點右上角 **「部署」→「管理部署作業」** → 點選「編輯（鉛筆圖示）」→ 版本選 **「建立新版本」**（說明填 `v1.3.3`）→ 點「部署」。

---

## 二、部署前端至 Coolify（Static Site）或 Railway

### 方式 A：Coolify（Static Site）
- Build Command：`npm run build`、Publish Directory：`dist`。

### 方式 B：Railway（Node.js 環境）
- Build Command：`npm run build`、Start Command：`npm run start`（已支援 `$PORT`）。
