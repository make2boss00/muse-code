import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Globe } from "lucide-react";
import { AnimatedHeroMascot } from "./components/AnimatedHeroMascot";
import { MascotFaceIcon, MuseMLogo } from "./components/BrandMark";
import { CountriesCard } from "./components/CountriesCard";
import { GuideAndFaq } from "./components/GuideAndFaq";
import { QueueSection } from "./components/QueueSection";
import { StatsGrid } from "./components/StatsGrid";
import { StepOneClaim } from "./components/StepOneClaim";
import { StepTwoSubmit } from "./components/StepTwoSubmit";
import { APP_VERSION, MUSE_JOIN_URL } from "./config";
import { getInitialLang, saveLangPreference, TRANSLATIONS } from "./i18n";
import {
  claimInviteCode,
  DEFAULT_FAQS,
  fetchRelayStatus,
  recordCountryVisit,
  reportInviteCode,
  submitInviteCode,
} from "./services/relayApi";
import type {
  ClaimedRecord,
  CountryVisitItem,
  FaqItem,
  InviteCodeItem,
  Lang,
  RelayStats,
  ReportReason,
} from "./types";
import {
  countryCodeToFlag,
  detectVisitorCountry,
  getCountryDisplayName,
  hasRecordedVisitInSession,
  markVisitRecordedInSession,
} from "./utils/country";
import { copyTextToClipboard } from "./utils/format";
import {
  clearClaimedRecord,
  loadClaimedRecord,
  saveClaimedRecord,
} from "./utils/storage";

const INITIAL_STATS: RelayStats = {
  totalClaimed: 0,
  todaySubmitted: 0,
  activeCount: 0,
  totalRemaining: 0,
};

type NavId = "claim" | "submit" | "queue" | "faq";

const NAV_STYLES: Array<{
  id: NavId;
  href: string;
  idleClass: string;
  activeClass: string;
}> = [
  {
    id: "claim",
    href: "#claim",
    idleClass:
      "bg-[#FFF2F6] text-[#9E3559] border border-[#FAD6E3] hover:bg-[#FF7E9D] hover:text-white hover:border-[#FF7E9D]",
    activeClass: "bg-[#FF7E9D] text-white border border-[#FF7E9D]",
  },
  {
    id: "submit",
    href: "#submit",
    idleClass:
      "bg-[#EEF7FF] text-[#2562A8] border border-[#CFE6FF] hover:bg-[#5AA9FF] hover:text-white hover:border-[#5AA9FF]",
    activeClass: "bg-[#5AA9FF] text-white border border-[#5AA9FF]",
  },
  {
    id: "queue",
    href: "#queue",
    idleClass:
      "bg-[#F3EEFF] text-[#5B3FB3] border border-[#DFD2FF] hover:bg-[#9B87F5] hover:text-white hover:border-[#9B87F5]",
    activeClass: "bg-[#9B87F5] text-white border border-[#9B87F5]",
  },
  {
    id: "faq",
    href: "#faq",
    idleClass:
      "bg-[#EBFAF4] text-[#1D7A64] border border-[#C4EEE0] hover:bg-[#3FC4A6] hover:text-white hover:border-[#3FC4A6]",
    activeClass: "bg-[#3FC4A6] text-white border border-[#3FC4A6]",
  },
];

export default function App() {
  const [lang, setLang] = useState<Lang>(() => getInitialLang());
  const [currentCode, setCurrentCode] = useState<InviteCodeItem | null>(null);
  const [queue, setQueue] = useState<InviteCodeItem[]>([]);
  const [stats, setStats] = useState<RelayStats>(INITIAL_STATS);
  const [faqs, setFaqs] = useState<FaqItem[]>(DEFAULT_FAQS);
  const [countries, setCountries] = useState<CountryVisitItem[]>([]);
  const [visitorCountry, setVisitorCountry] = useState<string | null>(null);
  const [mascotCelebrate, setMascotCelebrate] = useState(0);
  const [activeNav, setActiveNav] = useState<NavId>("claim");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [claimedRecord, setClaimedRecord] = useState<ClaimedRecord | null>(() =>
    loadClaimedRecord()
  );
  const [claimFeedback, setClaimFeedback] = useState<{
    type: "success" | "info" | "error";
    text: string;
  } | null>(null);

  const t = TRANSLATIONS[lang];

  // 同步網頁語系屬性與瀏覽器分頁標題
  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en" : "zh-Hant";
    document.title = t.pageTitle;
    saveLangPreference(lang);
  }, [lang, t.pageTitle]);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchRelayStatus(lang);
      if (data.ok) {
        setCurrentCode(data.currentCode);
        setQueue(data.queue);
        setStats(data.stats);
        if (Array.isArray(data.faqs) && data.faqs.length > 0) {
          setFaqs(data.faqs);
        }
        if (Array.isArray(data.countries)) {
          setCountries(data.countries);
        }
      } else {
        setClaimFeedback({
          type: "error",
          text: data.error || TRANSLATIONS[lang].feedback.loadError,
        });
      }
    } catch (err) {
      setClaimFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : TRANSLATIONS[lang].feedback.networkError,
      });
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  // 混合式偵測訪客所在國家（IP API + 時區備援），每個瀏覽工作階段記錄 1 次全球足跡
  useEffect(() => {
    let cancelled = false;

    const runCountryDetection = async () => {
      const code = await detectVisitorCountry();
      if (cancelled || !code) return;
      setVisitorCountry(code);

      if (!hasRecordedVisitInSession()) {
        try {
          const res = await recordCountryVisit(code);
          if (!cancelled && res.ok) {
            markVisitRecordedInSession();
            if (Array.isArray(res.countries)) {
              setCountries(res.countries);
            }
          }
        } catch {
          // 國家足跡統計失敗不影響主要兌換碼領取功能
        }
      }
    };

    void runCountryDetection();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleLang = () => {
    setClaimFeedback(null);
    setLang((prev) => (prev === "zh" ? "en" : "zh"));
  };

  const handleClaim = async (code: string) => {
    setActionLoading(true);
    setClaimFeedback(null);

    const copied = await copyTextToClipboard(code);

    try {
      const data = await claimInviteCode(code, lang);
      if (Array.isArray(data.queue) && data.stats) {
        setCurrentCode(data.currentCode ?? null);
        setQueue(data.queue);
        setStats(data.stats);
      }
      if (Array.isArray(data.faqs) && data.faqs.length > 0) {
        setFaqs(data.faqs);
      }
      if (Array.isArray(data.countries)) {
        setCountries(data.countries);
      }

      if (!data.ok) {
        setClaimFeedback({
          type: "error",
          text: data.error || t.feedback.claimFail,
        });
        return;
      }

      const record: ClaimedRecord = {
        code,
        claimedAt: Date.now(),
      };
      saveClaimedRecord(record);
      setClaimedRecord(record);
      setMascotCelebrate((count) => count + 1);

      setClaimFeedback({
        type: "success",
        text: copied
          ? t.feedback.claimCopied(code)
          : t.feedback.claimNotCopied(code),
      });
    } catch (err) {
      setClaimFeedback({
        type: "error",
        text: err instanceof Error ? err.message : t.feedback.claimError,
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReport = async (code: string, reason: ReportReason) => {
    setActionLoading(true);
    setClaimFeedback(null);

    try {
      const data = await reportInviteCode({ code, reason, lang });
      if (Array.isArray(data.queue) && data.stats) {
        setCurrentCode(data.currentCode ?? null);
        setQueue(data.queue);
        setStats(data.stats);
      }
      if (Array.isArray(data.countries)) {
        setCountries(data.countries);
      }

      if (!data.ok) {
        setClaimFeedback({
          type: "error",
          text: data.error || t.feedback.reportFail,
        });
        return;
      }

      setClaimFeedback({
        type: "info",
        text: data.message || t.feedback.reportSuccess(code, reason),
      });
    } catch (err) {
      setClaimFeedback({
        type: "error",
        text: err instanceof Error ? err.message : t.feedback.reportError,
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitCode = async (params: {
    code: string;
    remaining: number;
    isPriority: boolean;
  }) => {
    const data = await submitInviteCode({ ...params, lang });
    if (data.ok && Array.isArray(data.queue) && data.stats) {
      setCurrentCode(data.currentCode ?? null);
      setQueue(data.queue);
      setStats(data.stats);
    }
    if (Array.isArray(data.faqs) && data.faqs.length > 0) {
      setFaqs(data.faqs);
    }
    if (Array.isArray(data.countries)) {
      setCountries(data.countries);
    }
    if (data.ok) {
      setMascotCelebrate((count) => count + 1);
    }
    return {
      ok: data.ok,
      message: data.message,
      error: data.error,
    };
  };

  const handleClearClaimed = () => {
    clearClaimedRecord();
    setClaimedRecord(null);
  };

  return (
    <div className="min-h-screen flex flex-col text-[#352B42]">
      {/* 頂部導覽列：馬卡龍黏土風按鈕 + 中英文一鍵切換 */}
      <header className="sticky top-0 z-30 bg-white/88 backdrop-blur-md border-b border-[#F2E4EE]">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
          <a
            href="#top"
            onClick={() => setActiveNav("claim")}
            className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7E9D] rounded-xl"
          >
            <MuseMLogo className="w-7 h-7 shrink-0" />
            <MascotFaceIcon className="w-7 h-7 hidden sm:block shrink-0" />
            <span className="text-sm sm:text-base font-extrabold tracking-tight text-[#352B42] truncate">
              {t.siteName}
            </span>
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-1.5 lg:gap-2 shrink-0"
          >
            {NAV_STYLES.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => setActiveNav(item.id)}
                  className={`clay-nav-btn px-3 py-1.5 text-xs lg:text-sm whitespace-nowrap shrink-0 ${
                    isActive ? item.activeClass : item.idleClass
                  }`}
                >
                  {t.nav[item.id]}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleLang}
              title={t.nav.switchLangTitle}
              className="clay-btn clay-btn-lavender inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 text-xs whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>{t.nav.switchLangLabel}</span>
            </button>

            <a
              href={MUSE_JOIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="clay-btn clay-btn-mint inline-flex items-center gap-1 px-3 sm:px-3.5 py-2 text-xs sm:text-sm whitespace-nowrap shrink-0"
            >
              <span>{t.nav.joinMuse}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>
        </div>
      </header>

      {/* 手機版專屬快速導覽黏土按鈕列 */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden max-w-2xl w-full mx-auto px-4 pt-3.5"
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {NAV_STYLES.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setActiveNav(item.id)}
                className={`clay-nav-btn min-h-[40px] flex items-center justify-center px-3 py-2 text-xs whitespace-nowrap ${
                  isActive ? item.activeClass : item.idleClass
                }`}
              >
                {t.nav[item.id]}
              </a>
            );
          })}
        </div>
      </nav>

      {/* 主要單欄式響應式內容區（max-w-2xl 置中） */}
      <main
        id="top"
        className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-6 sm:pt-9 pb-16 space-y-6"
      >
        {/* 1. 頂部 Hero 區（大人物可愛版型 + Q 彈愛心互動動畫） */}
        <section className="clay-card px-5 py-7 sm:px-8 sm:py-9 text-center">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-5 sm:gap-7">
            <AnimatedHeroMascot
              src="/assets/aistudio/muse___e35f70d1.png"
              alt={t.hero.mascotAlt}
              interactLabel={t.hero.mascotInteractLabel}
              celebrateTrigger={mascotCelebrate}
            />

            <div className="sm:text-left">
              <p className="text-xs font-bold tracking-wider text-[#E0527B]">
                {t.siteName}
              </p>
              <h1
                className="mt-2 text-2xl sm:text-[2rem] font-extrabold tracking-tight text-[#352B42] leading-snug"
                style={{ textWrap: "balance" }}
              >
                {t.hero.headline}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#665A75] leading-relaxed">
                {t.hero.subtitlePrefix}
                <strong className="font-extrabold text-[#E0527B]">
                  {t.hero.subtitleHighlight}
                </strong>
                {t.hero.subtitleSuffix}
              </p>
            </div>
          </div>
        </section>

        {/* 2. 即時數據儀表板 */}
        <StatsGrid stats={stats} loading={loading} lang={lang} />

        {/* 3. STEP 1：領取兌換碼區塊 */}
        <StepOneClaim
          lang={lang}
          currentCode={currentCode}
          loading={loading}
          actionLoading={actionLoading}
          claimedRecord={claimedRecord}
          feedback={claimFeedback}
          onClaim={handleClaim}
          onReport={handleReport}
          onRefresh={loadStatus}
          onClearClaimed={handleClearClaimed}
        />

        {/* 3.5 全球接力足跡（國家分布 + 目前訪客所在國家） */}
        <CountriesCard
          lang={lang}
          countries={countries}
          visitorCountry={visitorCountry}
          loading={loading}
        />

        {/* 4. STEP 2：回填你的兌換碼 */}
        <StepTwoSubmit lang={lang} onSubmitCode={handleSubmitCode} />

        {/* 5. 兌換碼佇列區 */}
        <QueueSection
          lang={lang}
          queue={queue}
          totalRemaining={stats.totalRemaining}
          loading={loading}
        />

        {/* 6. 三步驟教學與常見問題（雙語同步 Google 試算表 FAQ） */}
        <GuideAndFaq lang={lang} faqs={faqs} />
      </main>

      {/* 簡約頁尾 */}
      <footer className="border-t border-[#F2E4EE] bg-white/85 backdrop-blur-sm">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-2 text-xs text-[#706480]">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <MuseMLogo className="w-5 h-5" />
              <span className="font-bold text-[#352B42]">{t.siteName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-semibold text-[#E0527B]">
                {APP_VERSION}
              </span>
              {visitorCountry && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#56486B]">
                    <span>{t.countries.connectedFrom}:</span>
                    <span aria-hidden="true" className="text-sm leading-none">
                      {countryCodeToFlag(visitorCountry)}
                    </span>
                    <span>{getCountryDisplayName(visitorCountry, lang)}</span>
                  </span>
                </>
              )}
            </div>
            <p className="text-center sm:text-right">{t.footer.note}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
