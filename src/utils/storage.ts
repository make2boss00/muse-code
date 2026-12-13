import { CLAIMED_STORAGE_KEY, REDEEM_WINDOW_MS } from "../config";
import type { ClaimedRecord } from "../types";

/**
 * 讀取使用者自己領取的邀請碼（僅供顯示 48 小時倒數計時器，不做任何領取限制）
 */
export function loadClaimedRecord(): ClaimedRecord | null {
  try {
    const raw = window.localStorage.getItem(CLAIMED_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ClaimedRecord>;
    if (
      typeof parsed.code === "string" &&
      /^[A-Z0-9]{6}$/.test(parsed.code) &&
      typeof parsed.claimedAt === "number" &&
      Number.isFinite(parsed.claimedAt)
    ) {
      // 若已超過 48 小時且使用者重新整理，仍保留讓畫面提示已逾時，使用者可手動關閉或重領
      return {
        code: parsed.code,
        claimedAt: parsed.claimedAt,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveClaimedRecord(record: ClaimedRecord): void {
  try {
    window.localStorage.setItem(CLAIMED_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // 忽略無痕模式或 storage 受限環境的寫入錯誤
  }
}

export function clearClaimedRecord(): void {
  try {
    window.localStorage.removeItem(CLAIMED_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function getRemainingCountdownMs(claimedAt: number, now: number): number {
  return Math.max(0, claimedAt + REDEEM_WINDOW_MS - now);
}
