import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { TRANSLATIONS } from "../i18n";
import type { FaqItem, Lang } from "../types";
import { MascotImage } from "./BrandMark";

interface GuideAndFaqProps {
  lang: Lang;
  faqs: FaqItem[];
}

const STEP_VISUALS = [
  {
    image: "/assets/aistudio/Gemini_Generated_Image__7__47f98626.jpeg",
    boxClass: "bg-[#FFF3F7] border-[#FAD8E6]",
    numClass: "text-[#E0527B]",
  },
  {
    image: "/assets/aistudio/Gemini_Generated_Image__5__711c56eb.jpeg",
    boxClass: "bg-[#EFF8FF] border-[#D1E8FF]",
    numClass: "text-[#2B7DE0]",
  },
  {
    image: "/assets/aistudio/Gemini_Generated_Image__4__df5e54ec.jpeg",
    boxClass: "bg-[#EDFAF5] border-[#C8EFE1]",
    numClass: "text-[#1E8A70]",
  },
];

export function GuideAndFaq({ lang, faqs }: GuideAndFaqProps) {
  const t = TRANSLATIONS[lang].guide;
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="guide" className="space-y-6">
      {/* 三步驟教學（大人物可愛版型，RWD 手機單欄置中 / 桌機三欄均衡） */}
      <div className="clay-card p-5 sm:p-7">
        <p className="text-xs font-bold tracking-wider text-[#1F8A70]">
          {t.kicker}
        </p>
        <h2 className="mt-1 text-lg sm:text-xl font-extrabold text-[#352B42]">
          {t.title}
        </h2>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {t.steps.map((step, idx) => {
            const visual = STEP_VISUALS[idx] ?? STEP_VISUALS[0];
            return (
              <div
                key={step.number}
                className={`rounded-3xl border-[1.5px] p-4 flex flex-col items-center text-center shadow-[inset_0_2px_5px_rgba(255,255,255,0.85)] ${visual.boxClass}`}
              >
                <div className="p-1.5 rounded-3xl bg-white border border-white shadow-[0_8px_18px_-6px_rgba(120,90,130,0.16)]">
                  <MascotImage
                    src={visual.image}
                    alt={step.alt}
                    className="w-32 h-32 sm:w-36 sm:h-36 rounded-2xl"
                  />
                </div>

                <div className="mt-3.5">
                  <p className={`text-xs font-mono font-extrabold ${visual.numClass}`}>
                    STEP {step.number}
                  </p>
                  <h3 className="mt-1 text-base font-extrabold text-[#352B42]">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#645973]">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 常見問題（規則與兌換 FAQ：從 Google 試算表 FAQ 工作表同步中英文欄位） */}
      <div id="faq" className="clay-card p-5 sm:p-7 scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#E0527B]">
              {t.faqKicker}
            </p>
            <h2 className="mt-1 text-lg sm:text-xl font-extrabold text-[#352B42]">
              {t.faqTitle}
            </h2>
          </div>
          <span className="text-xs font-medium text-[#706480]">
            {t.faqCount(faqs.length)}
          </span>
        </div>

        <div className="mt-4 divide-y divide-[#F2E4EE]">
          {faqs.map((item, idx) => {
            const expanded = openIndex === idx;
            const questionText =
              lang === "en" && item.question_en ? item.question_en : item.question;
            const answerText =
              lang === "en" && item.answer_en ? item.answer_en : item.answer;

            return (
              <div key={`${item.order}-${item.question}`} className="py-1.5">
                <button
                  type="button"
                  onClick={() => setOpenIndex(expanded ? null : idx)}
                  aria-expanded={expanded}
                  className="w-full min-h-[48px] py-3 flex items-center justify-between gap-4 text-left cursor-pointer group"
                >
                  <span className="text-sm sm:text-base font-bold text-[#352B42] group-hover:text-[#E0527B] transition-colors">
                    {questionText}
                  </span>
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-all duration-200 ${
                      expanded
                        ? "bg-[#FFE4EE] text-[#E0527B] rotate-180"
                        : "bg-[#F5EFF9] text-[#706480] group-hover:bg-[#FFEBF2] group-hover:text-[#E0527B]"
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </span>
                </button>
                {expanded && (
                  <div className="pb-4 pr-2 sm:pr-6 text-sm leading-relaxed text-[#574C66] whitespace-pre-line">
                    {answerText}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
