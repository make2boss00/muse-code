import type { Lang } from "../types";

/**
 * 將 6 碼兌換碼中間兩碼做隱碼處理（例如 R8K260 -> R8**60）
 */
export function maskInviteCode(code: string): string {
  if (!code || code.length < 6) return code;
  return `${code.slice(0, 2)}**${code.slice(4)}`;
}

/**
 * 取得訪客所在國家的 IANA 時區（例如 Asia/Taipei, America/Los_Angeles, Europe/London）
 */
export function getVisitorTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz || "Asia/Taipei";
  } catch {
    return "Asia/Taipei";
  }
}

/**
 * 將當下時間格式化為訪客所在時區的人類可讀格式：
 * 例如：2026-12-13 15:48:23 (UTC+8) 或 2026-12-12 23:48:23 (UTC-8)
 */
export function formatVisitorLocalTime(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());

  // getTimezoneOffset() 回傳 UTC - local（分鐘），台北為 -480 => +8
  const offsetTotalMins = -date.getTimezoneOffset();
  const sign = offsetTotalMins >= 0 ? "+" : "-";
  const absMins = Math.abs(offsetTotalMins);
  const offsetHours = Math.floor(absMins / 60);
  const offsetRemMins = absMins % 60;
  const utcLabel =
    offsetRemMins === 0
      ? `UTC${sign}${offsetHours}`
      : `UTC${sign}${offsetHours}:${pad(offsetRemMins)}`;

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds} (${utcLabel})`;
}

/**
 * 格式化剩餘毫秒為 HH:MM:SS（48 小時倒數用）
 */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

/**
 * 格式化預估輪到時間（支援中英文）
 */
export function formatEstimatedWait(minutes?: number, lang: Lang = "zh"): string {
  if (!minutes || minutes <= 0) {
    return lang === "en" ? "Up next" : "即將發放";
  }
  if (minutes < 60) {
    return lang === "en" ? `~${minutes} min` : `約 ${minutes} 分鐘`;
  }
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (lang === "en") {
    return mins > 0 ? `~${hrs}h ${mins}m` : `~${hrs}h`;
  }
  return mins > 0 ? `約 ${hrs} 小時 ${mins} 分` : `約 ${hrs} 小時`;
}

/**
 * 跨瀏覽器與 iframe 相容的剪貼簿複製工具
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 失敗時自動降級使用 textarea fallback
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/**
 * 產生專屬分享文案（支援中英文）
 */
export function buildShareText(code: string, lang: Lang = "zh"): string {
  const baseUrl =
    typeof window !== "undefined"
      ? window.location.origin + window.location.pathname
      : "";
  const shareUrl = lang === "en" && baseUrl ? `${baseUrl}?lang=en` : baseUrl;

  if (lang === "en") {
    return [
      `I just added my Muse AI invite code [${code}] to the Muse Code Relay Station!`,
      `Redeem within 48 hours of joining Muse and we both earn 1 Billion tokens!`,
      `Grab & relay a code: ${shareUrl}`,
      `Redeem on Muse: https://muse.ai/join`,
    ].join("\n");
  }

  return [
    `我剛把我的 Muse AI 兌換碼【${code}】放進「Muse 兌換碼大隊接力站」啦！`,
    `加入 Muse 後 48 小時內兌換，你跟我都能各拿 10 億枚代幣！`,
    `前往領碼大隊接力：${shareUrl}`,
    `Muse 官方兌換：https://muse.ai/join`,
  ].join("\n");
}
