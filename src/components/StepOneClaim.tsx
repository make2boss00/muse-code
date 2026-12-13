import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Flag,
  RefreshCw,
  Send,
  X,
} from "lucide-react";
import { MUSE_JOIN_URL } from "../config";
import { TRANSLATIONS } from "../i18n";
import type { ClaimedRecord, InviteCodeItem, Lang, ReportReason } from "../types";
import { copyTextToClipboard, formatCountdown } from "../utils/format";
import { getRemainingCountdownMs } from "../utils/storage";

interface StepOneClaimProps {
  lang: Lang;
  currentCode: InviteCodeItem | null;
  loading: boolean;
  actionLoading: boolean;
  claimedRecord: ClaimedRecord | null;
  feedback: { type: "success" | "info" | "error"; text: string } | null;
  onClaim: (code: string) => Promise<void>;
  onReport: (code: string, reason: ReportReason) => Promise<void>;
  onRefresh: () => Promise<void>;
  onClearClaimed: () => void;
}

export function StepOneClaim({
  lang,
  currentCode,
  loading,
  actionLoading,
  claimedRecord,
  feedback,
  onClaim,
  onReport,
  onRefresh,
  onClearClaimed,
}: StepOneClaimProps) {
  const t = TRANSLATIONS[lang].step1;
  const [now, setNow] = useState<number>(() => Date.now());
  const [copiedClaimed, setCopiedClaimed] = useState(false);

  useEffect(() => {
    if (!claimedRecord) return;
    setNow(Date.now());
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [claimedRecord]);

  const remainingMs = claimedRecord
    ? getRemainingCountdownMs(claimedRecord.claimedAt, now)
    : 0;
  const isExpired = claimedRecord !== null && remainingMs <= 0;

  const handleCopyClaimedAgain = async () => {
    if (!claimedRecord) return;
    const ok = await copyTextToClipboard(claimedRecord.code);
    if (ok) {
      setCopiedClaimed(true);
      window.setTimeout(() => setCopiedClaimed(false), 2000);
    }
  };

  const quotaPercent =
    currentCode && currentCode.max_quota > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round((currentCode.remaining / currentCode.max_quota) * 100)
          )
        )
      : 0;

  return (
    <section id="claim" className="clay-card p-5 sm:p-7 scroll-mt-20">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-wider text-[#E0527B]">
            {t.kicker}
          </p>
          <h2 className="mt-1 text-lg sm:text-xl font-extrabold text-[#352B42]">
            {t.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading || actionLoading}
          className="clay-btn clay-btn-lavender inline-flex items-center gap-1.5 px-3.5 py-2 text-xs whitespace-nowrap shrink-0"
          title={t.refreshTitle}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>{t.refresh}</span>
        </button>
      </div>

      {/* 目前兌換碼展示區 */}
      <div className="mt-5 rounded-3xl bg-[#FFF6FA] border-[1.5px] border-[#F8DCE9] px-4 py-6 sm:py-7 text-center shadow-[inset_0_2px_6px_rgba(244,148,180,0.12)]">
        {loading && !currentCode ? (
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="h-12 w-52 rounded-2xl bg-[#F5DCE8]/80 animate-pulse" />
            <div className="h-4 w-36 rounded-lg bg-[#F5DCE8]/80 animate-pulse" />
          </div>
        ) : currentCode ? (
          <>
            <div className="flex items-center justify-center gap-2 text-xs font-medium text-[#706480]">
              <span>{t.rotatingNow}</span>
              {currentCode.is_priority && !currentCode.last_used_at && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-bold text-[#1F8A70]">{t.priorityCode}</span>
                </>
              )}
            </div>

            <div className="mt-2.5 font-mono text-4xl sm:text-5xl font-bold tracking-[0.22em] text-[#352B42] select-all pl-[0.22em]">
              {currentCode.code}
            </div>

            {/* 剩餘名額資訊與馬卡龍進度條 */}
            <div className="mt-4 max-w-xs mx-auto">
              <div className="flex items-center justify-between text-xs font-semibold text-[#6E627D] tabular-nums">
                <span>
                  {t.remainingPrefix ? `${t.remainingPrefix} ` : ""}
                  <strong className="text-[#352B42] font-mono">
                    {currentCode.remaining}
                  </strong>{" "}
                  / {currentCode.max_quota} {t.remainingSuffix}
                </span>
                <span className="text-[#E0527B] font-mono">{quotaPercent}%</span>
              </div>
              <div className="mt-2 h-2.5 w-full rounded-full bg-white border border-[#F5D8E6] overflow-hidden p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#FF85A1] via-[#FFA4B8] to-[#68B5FF] transition-all duration-300"
                  style={{ width: `${quotaPercent}%` }}
                />
              </div>
            </div>
          </>
        ) : (
          <div className="py-4">
            <p className="text-base font-bold text-[#352B42]">{t.emptyTitle}</p>
            <p className="mt-1.5 text-sm text-[#706480]">{t.emptyDesc}</p>
          </div>
        )}
      </div>

      {/* 主操作按鈕：可愛黏土風 */}
      <div className="mt-5">
        <button
          type="button"
          onClick={() => currentCode && onClaim(currentCode.code)}
          disabled={!currentCode || actionLoading || loading}
          className="clay-btn clay-btn-primary w-full min-h-[52px] inline-flex items-center justify-center gap-2 px-6 py-3.5 text-base whitespace-nowrap"
        >
          <Copy className="w-4 h-4 shrink-0" />
          <span>{actionLoading ? t.processing : t.claimBtn}</span>
        </button>

        {/* 異常回報按鈕 */}
        {currentCode && (
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => onReport(currentCode.code, "FULL")}
              disabled={actionLoading}
              className="clay-btn clay-btn-butter min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm whitespace-nowrap"
            >
              <Flag className="w-3.5 h-3.5 shrink-0" />
              <span>{t.reportFull}</span>
            </button>
            <button
              type="button"
              onClick={() => onReport(currentCode.code, "INVALID")}
              disabled={actionLoading}
              className="clay-btn clay-btn-blush min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm whitespace-nowrap"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{t.reportInvalid}</span>
            </button>
          </div>
        )}
      </div>

      {/* 操作回饋訊息 */}
      {feedback && (
        <div
          role="status"
          className={`mt-4 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold ${
            feedback.type === "error"
              ? "bg-[#FFE8F0] text-[#A62B51] border border-[#FFC4D8]"
              : feedback.type === "success"
                ? "bg-[#E7FAF3] text-[#17725C] border border-[#BCECD9]"
                : "bg-[#EAF4FF] text-[#225EA8] border border-[#C7E0FF]"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <Check className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 領取後展開：48 小時兌換倒數計時器 + 前往 muse.ai/join + 方案 C 回填提醒 */}
      {claimedRecord && (
        <div className="mt-5 pt-5 border-t border-[#F2E4EE]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#352B42]">
              <Clock className="w-4 h-4 text-[#E0527B] shrink-0" />
              <span>{t.countdownTitle}</span>
            </div>
            <button
              type="button"
              onClick={onClearClaimed}
              className="p-1.5 rounded-xl text-[#9B8EA8] hover:text-[#352B42] hover:bg-[#F7EEF5] transition-colors cursor-pointer"
              aria-label={t.clearTimerAria}
              title={t.clearTimerTitle}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-[#F3F9FF] border-[1.5px] border-[#D3E8FF] p-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium text-[#5A6F8C]">
                  {t.claimedLabel}
                </span>
                <span className="font-mono text-base font-bold tracking-widest text-[#352B42]">
                  {claimedRecord.code}
                </span>
                <button
                  type="button"
                  onClick={handleCopyClaimedAgain}
                  className="clay-btn clay-btn-lavender inline-flex items-center gap-1 px-2.5 py-1 text-xs whitespace-nowrap"
                >
                  {copiedClaimed ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>{t.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>{t.copyAgain}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="mt-2 flex items-baseline gap-2">
                {isExpired ? (
                  <span className="text-sm font-bold text-[#B83259]">
                    {t.expiredMsg}
                  </span>
                ) : (
                  <>
                    <span className="text-xs font-medium text-[#5A6F8C]">
                      {t.timeLeftLabel}
                    </span>
                    <span className="font-mono text-2xl font-bold text-[#2574D9] tabular-nums">
                      {formatCountdown(remainingMs)}
                    </span>
                  </>
                )}
              </div>
            </div>

            <a
              href={MUSE_JOIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="clay-btn clay-btn-cocoa min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm whitespace-nowrap shrink-0"
            >
              <span>{t.goMuseBtn}</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
          </div>

          <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-[#FFF6FA] border-[1.5px] border-[#F8DCE9] px-4 py-3">
            <p className="text-xs sm:text-sm font-semibold text-[#5E4B6B] leading-relaxed">
              {t.relayReminder}
            </p>
            <a
              href="#submit"
              className="clay-btn clay-btn-sky min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>{t.goRelayBtn}</span>
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
