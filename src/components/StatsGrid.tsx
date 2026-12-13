import { TRANSLATIONS } from "../i18n";
import type { Lang, RelayStats } from "../types";

interface StatsGridProps {
  stats: RelayStats;
  loading: boolean;
  lang: Lang;
}

const STAT_STYLES: Array<{
  key: keyof RelayStats;
  cardClass: string;
  labelClass: string;
  valueClass: string;
}> = [
  {
    key: "totalClaimed",
    cardClass: "bg-[#FFF0F5] border-[#FAD5E3]",
    labelClass: "text-[#A24064]",
    valueClass: "text-[#422232]",
  },
  {
    key: "todaySubmitted",
    cardClass: "bg-[#EEF7FF] border-[#CFE6FF]",
    labelClass: "text-[#2A66AD]",
    valueClass: "text-[#1E334D]",
  },
  {
    key: "activeCount",
    cardClass: "bg-[#EBFAF5] border-[#C5EFE2]",
    labelClass: "text-[#1D7863]",
    valueClass: "text-[#173A32]",
  },
  {
    key: "totalRemaining",
    cardClass: "bg-[#FFF8E4] border-[#F8E4AF]",
    labelClass: "text-[#8A5F08]",
    valueClass: "text-[#423210]",
  },
];

export function StatsGrid({ stats, loading, lang }: StatsGridProps) {
  const t = TRANSLATIONS[lang].stats;

  return (
    <section aria-label={t.sectionAria} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {STAT_STYLES.map((item) => {
        const meta = t[item.key];
        return (
          <div
            key={item.key}
            className={`border-[1.5px] rounded-[1.35rem] px-4 py-3.5 shadow-[0_6px_16px_-6px_rgba(133,98,138,0.12),inset_0_2px_4px_rgba(255,255,255,0.85)] ${item.cardClass}`}
          >
            <p className={`text-xs font-semibold truncate ${item.labelClass}`}>
              {meta.label}
            </p>
            <div className="mt-1.5 flex items-baseline gap-1">
              {loading ? (
                <div className="h-7 w-14 rounded-lg bg-white/70 animate-pulse" />
              ) : (
                <>
                  <span
                    className={`text-2xl font-bold tracking-tight font-mono tabular-nums ${item.valueClass}`}
                  >
                    {stats[item.key].toLocaleString(lang === "en" ? "en-US" : "zh-TW")}
                  </span>
                  {meta.unit && (
                    <span className="text-xs font-medium text-[#706480]">
                      {meta.unit}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
