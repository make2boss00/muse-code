import { useState } from "react";
import { ChevronDown, Eye, EyeOff } from "lucide-react";
import { TRANSLATIONS } from "../i18n";
import type { InviteCodeItem, Lang } from "../types";
import { formatEstimatedWait, maskInviteCode } from "../utils/format";

interface QueueSectionProps {
  lang: Lang;
  queue: InviteCodeItem[];
  totalRemaining: number;
  loading: boolean;
}

export function QueueSection({
  lang,
  queue,
  totalRemaining,
  loading,
}: QueueSectionProps) {
  const t = TRANSLATIONS[lang].queue;
  const [isOpen, setIsOpen] = useState(false);
  const [maskCodes, setMaskCodes] = useState(true);

  return (
    <section id="queue" className="clay-card overflow-hidden scroll-mt-20">
      <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-7 sm:py-5">
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-wider text-[#6D4ED6]">
            {t.kicker}
          </p>
          <h2 className="mt-0.5 text-base sm:text-lg font-extrabold text-[#352B42]">
            {t.title}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm font-medium text-[#706480] tabular-nums">
            <span>{t.summaryActive(queue.length)}</span>
            <span aria-hidden="true">·</span>
            <span>{t.summaryRemaining(totalRemaining)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="clay-btn clay-btn-lavender min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm whitespace-nowrap shrink-0"
        >
          <span>{isOpen ? t.collapse : t.expand}</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {isOpen && (
        <div className="border-t border-[#F2E4EE] px-5 pb-5 pt-4 sm:px-7 sm:pb-6 bg-[#FCFAFF]">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
            <p className="text-xs font-medium text-[#706480]">{t.note}</p>
            <button
              type="button"
              onClick={() => setMaskCodes((prev) => !prev)}
              className="clay-btn clay-btn-lavender inline-flex items-center gap-1.5 px-3 py-1.5 text-xs whitespace-nowrap shrink-0"
            >
              {maskCodes ? (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>{t.showFull}</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>{t.maskCode}</span>
                </>
              )}
            </button>
          </div>

          {loading && queue.length === 0 ? (
            <div className="space-y-2 py-2">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-11 w-full rounded-xl bg-[#F0E9FA] animate-pulse"
                />
              ))}
            </div>
          ) : queue.length === 0 ? (
            <div className="py-8 text-center text-sm font-medium text-[#706480]">
              {t.empty}
            </div>
          ) : (
            <div className="overflow-x-auto -mx-1 px-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E9DDF5] text-xs font-bold text-[#706480]">
                    <th className="py-2.5 pr-3">{t.colOrder}</th>
                    <th className="py-2.5 px-3">{t.colCode}</th>
                    <th className="py-2.5 px-3 text-right">{t.colRemaining}</th>
                    <th className="py-2.5 pl-3 text-right">{t.colWait}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2E9FA] text-sm">
                  {queue.map((item, index) => {
                    const pos = item.position ?? index + 1;
                    const isFirst = pos === 1;
                    const isPriorityFresh = item.is_priority && !item.last_used_at;

                    return (
                      <tr
                        key={item.code}
                        className="hover:bg-[#F5EEFF]/70 transition-colors"
                      >
                        <td className="py-3 pr-3 font-mono text-xs font-bold text-[#7E6E91] tabular-nums whitespace-nowrap">
                          #{pos}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-mono font-bold tracking-wider ${
                                isFirst ? "text-[#E0527B]" : "text-[#352B42]"
                              }`}
                            >
                              {maskCodes ? maskInviteCode(item.code) : item.code}
                            </span>
                            {isFirst && (
                              <span className="text-xs font-bold text-[#E0527B]">
                                {t.tagCurrent}
                              </span>
                            )}
                            {!isFirst && isPriorityFresh && (
                              <span className="text-xs font-bold text-[#1F8A70]">
                                {t.tagPriority}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs sm:text-sm font-semibold text-[#473B59] tabular-nums whitespace-nowrap">
                          {item.remaining} / {item.max_quota}
                        </td>
                        <td className="py-3 pl-3 text-right text-xs sm:text-sm font-medium text-[#706480] tabular-nums whitespace-nowrap">
                          {formatEstimatedWait(item.estimated_minutes, lang)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
