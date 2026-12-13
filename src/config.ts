/**
 * Muse 兌換碼大隊接力站設定檔
 * 請將下方的 GAS_API_URL 替換為你部署完成的 Google Apps Script Web App 網址
 */
export const GAS_API_URL =
  "https://script.google.com/macros/s/AKfycbx6ABGsG7yde5rUOFIXrM34ci5OLr6AbFV4eMDOQBbqbpMFap7VhVpyzh84xqoMZoxw/exec";

/** 全站統一版本編號（與 package.json、gas/Code.gs 同步） */
export const APP_VERSION = "v1.3.3";

/** 全站顯示名稱 */
export const SITE_NAME = "Muse 兌換碼大隊接力站";

/** Muse 官方加入與兌換網址 */
export const MUSE_JOIN_URL = "https://muse.ai/join";

/** 兌換有效期限（48 小時，毫秒） */
export const REDEEM_WINDOW_MS = 48 * 60 * 60 * 1000;

/** LocalStorage 鍵值（僅用於記錄使用者自己領到的碼與 48 小時倒數計時器，不做任何領取限制） */
export const CLAIMED_STORAGE_KEY = "muse_relay_claimed_code_v1";

/** 判斷是否已設定真實的 GAS Web App 網址 */
export function isGasConfigured(): boolean {
  return (
    typeof GAS_API_URL === "string" &&
    GAS_API_URL.startsWith("https://script.google.com/")
  );
}
