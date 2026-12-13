import { useState, type FormEvent } from "react";
import { AlertCircle, Check, Copy, Send, Share2 } from "lucide-react";
import { TRANSLATIONS } from "../i18n";
import type { Lang } from "../types";
import { buildShareText, copyTextToClipboard } from "../utils/format";
import { MascotFaceIcon, MascotImage, MuseMLogo } from "./BrandMark";

interface StepTwoSubmitProps {
  lang: Lang;
  onSubmitCode: (params: {
    code: string;
    remaining: number;
    isPriority: boolean;
  }) => Promise<{ ok: boolean; message?: string; error?: string }>;
}

export function StepTwoSubmit({ lang, onSubmitCode }: StepTwoSubmitProps) {
  const t = TRANSLATIONS[lang].step2;
  const [code, setCode] = useState("");
  const [remainingInput, setRemainingInput] = useState("");
  const [isPriority, setIsPriority] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const isRemainingRequired = code.trim().length > 0;

  const handleCodeChange = (raw: string) => {
    const cleaned = raw
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);
    setCode(cleaned);
    if (formError) setFormError(null);
  };

  const handleRemainingChange = (raw: string) => {
    const digitsOnly = raw.replace(/[^0-9]/g, "").slice(0, 2);
    setRemainingInput(digitsOnly);
    if (formError) setFormError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!/^[A-Z0-9]{6}$/.test(code)) {
      setFormError(t.errorInvalidCode);
      return;
    }

    if (remainingInput.trim() === "") {
      setFormError(t.errorEmptyRemaining);
      return;
    }

    const parsedRemaining = Number(remainingInput);
    if (
      !Number.isInteger(parsedRemaining) ||
      parsedRemaining < 1 ||
      parsedRemaining > 30
    ) {
      setFormError(t.errorInvalidRemaining);
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSubmitCode({
        code,
        remaining: parsedRemaining,
        isPriority,
      });

      if (!result.ok) {
        setFormError(result.error || t.errorGeneric);
        return;
      }

      setSubmittedCode(code);
      setFormSuccess(result.message || t.successDefault);
      setCode("");
      setRemainingInput("");
      setIsPriority(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.errorNetwork);
    } finally {
      setSubmitting(false);
    }
  };

  const shareText = submittedCode ? buildShareText(submittedCode, lang) : "";

  const handleCopyShare = async () => {
    if (!shareText) return;
    const ok = await copyTextToClipboard(shareText);
    if (ok) {
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2500);
    }
  };

  return (
    <section id="submit" className="clay-card p-5 sm:p-7 scroll-mt-20">
      <div>
        <p className="text-xs font-bold tracking-wider text-[#2B7DE0]">
          {t.kicker}
        </p>
        <h2 className="mt-1 text-lg sm:text-xl font-extrabold text-[#352B42]">
          {t.title}
        </h2>
        <p className="mt-1 text-sm text-[#706480]">{t.subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* 輸入框 1：6 碼兌換碼 */}
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="invite-code-input"
                className="text-sm font-bold text-[#352B42]"
              >
                {t.codeLabel}
              </label>
              <span className="text-xs font-mono font-semibold text-[#706480] tabular-nums">
                {code.length} / 6
              </span>
            </div>
            <input
              id="invite-code-input"
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={6}
              value={code}
              onChange={(e) => handleCodeChange(e.target.value)}
              placeholder={t.codePlaceholder}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#F6FAFF] border-[1.5px] border-[#D6E7FF] focus:bg-white focus:border-[#5AA9FF] focus:outline-none focus:ring-4 focus:ring-[#5AA9FF]/20 font-mono text-lg font-bold tracking-[0.18em] text-[#352B42] placeholder:font-sans placeholder:tracking-normal placeholder:font-normal placeholder:text-sm placeholder:text-[#9A90A8] transition-all"
            />
          </div>

          {/* 輸入框 2：剩餘可用次數（預設空白，兌換碼有內容時為必填） */}
          <div>
            <div className="flex items-center justify-between mb-1.5 gap-1">
              <label
                htmlFor="remaining-quota-input"
                className="text-sm font-bold text-[#352B42] truncate"
              >
                {t.remainingLabel}
              </label>
              {isRemainingRequired && (
                <span className="text-xs font-bold text-[#E0527B] whitespace-nowrap shrink-0">
                  * {t.requiredHint}
                </span>
              )}
            </div>
            <input
              id="remaining-quota-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={30}
              required={isRemainingRequired}
              value={remainingInput}
              onChange={(e) => handleRemainingChange(e.target.value)}
              placeholder={t.remainingPlaceholder}
              className={`w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#F6FAFF] border-[1.5px] focus:bg-white focus:outline-none focus:ring-4 font-mono text-lg font-bold text-[#352B42] tabular-nums placeholder:font-sans placeholder:font-normal placeholder:text-sm placeholder:text-[#9A90A8] transition-all ${
                isRemainingRequired && remainingInput.trim() === ""
                  ? "border-[#FF9AB3] focus:border-[#FF7E9D] focus:ring-[#FF7E9D]/20"
                  : "border-[#D6E7FF] focus:border-[#5AA9FF] focus:ring-[#5AA9FF]/20"
              }`}
            />
          </div>
        </div>

        {/* 勾選框：優先發放 */}
        <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#F1FBF7] border-[1.5px] border-[#C9EFE1] hover:border-[#9BE2C9] cursor-pointer transition-colors select-none">
          <input
            type="checkbox"
            checked={isPriority}
            onChange={(e) => setIsPriority(e.target.checked)}
            className="mt-0.5 h-5 w-5 rounded-md border-[#8CD9BE] text-[#3FC4A6] focus:ring-[#3FC4A6] cursor-pointer shrink-0 accent-[#3FC4A6]"
          />
          <span className="text-sm font-medium leading-relaxed text-[#2A594B]">
            {t.priorityLabel}
          </span>
        </label>

        {formError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold bg-[#FFE8F0] text-[#A62B51] border border-[#FFC4D8]"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {formSuccess && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold bg-[#E7FAF3] text-[#17725C] border border-[#BCECD9]"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{formSuccess}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="clay-btn clay-btn-sky w-full min-h-[52px] inline-flex items-center justify-center gap-2 px-6 py-3.5 text-base whitespace-nowrap"
        >
          <Send className="w-4 h-4 shrink-0" />
          <span>{submitting ? t.submitting : t.submitBtn}</span>
        </button>
      </form>

      {/* 送出成功後展開：專屬分享文案卡 */}
      {submittedCode && (
        <div className="mt-6 pt-6 border-t border-[#F2E4EE]">
          <div className="rounded-3xl bg-[#FFF6FA] border-[1.5px] border-[#F8DCE9] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MuseMLogo className="w-6 h-6 shrink-0" />
                <MascotFaceIcon className="w-6 h-6 shrink-0" />
                <span className="text-sm font-extrabold text-[#352B42]">
                  {t.shareCardTitle}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E0527B]">
                <Share2 className="w-3.5 h-3.5" />
                <span>{t.shareCardHint}</span>
              </span>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row items-center sm:items-start gap-5">
              <div className="p-2 rounded-3xl bg-white border-[1.5px] border-[#F6D7E5] shadow-[0_8px_20px_-6px_rgba(235,120,160,0.22)] shrink-0">
                <MascotImage
                  src="/assets/aistudio/Gemini_Generated_Image__5__711c56eb.jpeg"
                  alt={t.shareMascotAlt}
                  className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl"
                />
              </div>
              <div className="flex-1 w-full">
                <div className="rounded-2xl bg-white border border-[#F3DCE7] p-4 text-sm leading-relaxed text-[#463B54] whitespace-pre-line break-all">
                  {shareText}
                </div>
                <button
                  type="button"
                  onClick={handleCopyShare}
                  className="clay-btn clay-btn-cocoa mt-3.5 w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm whitespace-nowrap"
                >
                  {copiedShare ? (
                    <>
                      <Check className="w-4 h-4 text-[#6FF2C9]" />
                      <span>{t.copiedShareBtn}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>{t.copyShareBtn}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
