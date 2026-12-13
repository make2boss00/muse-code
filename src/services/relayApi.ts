import { APP_VERSION, GAS_API_URL, isGasConfigured } from "../config";
import type {
  CountryVisitItem,
  FaqItem,
  InviteCodeItem,
  Lang,
  RelayStatusResponse,
  ReportReason,
  VisitResponse,
} from "../types";
import { formatVisitorLocalTime, getVisitorTimeZone } from "../utils/format";

export const DEFAULT_FAQS: FaqItem[] = [
  {
    order: 1,
    question: "48 小時兌換規則是什麼？",
    answer:
      "根據 Muse 活動機制，新帳號加入 Muse 後需在 48 小時內完成兌換碼兌換，只要還有額度，兌換碼的所有人與兌換人雙方都可獲得 10 億Token(符元)獎勵。我們會在你領碼後啟動 48 小時倒數計時器提醒你把握時間。",
    question_en: "How does the 48-hour redemption rule work?",
    answer_en:
      "Under Muse's campaign rules, new accounts must redeem a code within 48 hours of joining Muse. As long as the code still has remaining slots, both the code owner and the redeemer will receive 1 Billion Tokens. We start a 48-hour countdown timer right after you claim a code so you won't miss the window.",
  },
  {
    order: 2,
    question: "你的輪流發送機制，公平嗎?",
    answer:
      "站內所有狀態為輪替中且尚有名額的兌換碼，每被領取 1 個名額後，系統就會更新其最後領取時間並自動移至排隊兌換碼的尾端，實現「每組發 1 個就換下一組」，確保每位回填者的兌換碼都能平均曝光。",
    question_en: "Is your rotation system fair?",
    answer_en:
      "Yes! Every active code with remaining slots has its last-used timestamp updated each time 1 slot is claimed and automatically moves to the back of the queue. By giving out 1 slot per turn before rotating to the next code, every contributor gets fair, equal exposure.",
  },
  {
    order: 3,
    question: "勾選「我已從本站領碼並兌換成功」會有什麼優先權？",
    answer:
      "鼓勵大隊接力循環，點擊的新回填兌換碼在尚未被領取過之前（首次曝光），會優先排在隊伍的最前方發放；完成第一次發放後則會回歸正常輪替排序。",
    question_en:
      'What priority do I get by checking "I claimed and redeemed a code from this site"?',
    answer_en:
      "To encourage everyone to pass the baton, newly submitted codes with this box checked are placed at the very front of the queue for their first claim (initial exposure). Once claimed the first time, they enter the normal rotation order.",
  },
  {
    order: 4,
    question: "要在 Muse 的哪個位置輸入並兌換兌換碼？",
    answer:
      "點擊領碼後展開的「前往 muse.ai/join」按鈕，登入你的 Muse 帳號後，在邀請碼／兌換碼欄位貼上剛複製的 6 碼大寫英數字並送出即可完成兌換。",
    question_en: "Where do I enter and redeem the code on Muse?",
    answer_en:
      'Click the "Go to muse.ai/join" button that appears after claiming a code, sign in to your Muse account, paste the 6-character uppercase code you copied into the invite/redeem code field, and submit.',
  },
  {
    order: 5,
    question: "如果領到的兌換碼顯示「已額滿」或「無效」怎麼辦？",
    answer:
      "請直接點擊上面的「這組額滿了」或「這組失效了」按鈕，系統會立即幫你切換顯示下一組可用兌換碼。當同一組兌換碼累計被回報達 2 次時，後端會自動將其標記為失效並移出輪替佇列。",
    question_en:
      'What should I do if a claimed code shows as "Full" or "Invalid"?',
    answer_en:
      'Simply click the "Code is Full" or "Code is Invalid" button above, and the site will immediately switch to the next available code. Once a code is reported 2 times, our backend automatically marks it as invalid and removes it from rotation.',
  },
  {
    order: 6,
    question: "這網站需要註冊嗎?",
    answer:
      "完全不需要註冊或登入，本站也不使用瀏覽器追蹤或任何次數限制。你的瀏覽器僅用於保存你最近領到的兌換碼與領取時間，以便顯示 48 小時倒數計時器。",
    question_en: "Do I need to register on this website?",
    answer_en:
      "Not at all—no registration or login is required, and we don't use browser tracking or any usage limits. Your browser only saves your most recently claimed code and timestamp locally to display the 48-hour countdown timer.",
  },
  {
    order: 7,
    question: "如果領超過30個人，我還可以在兌換嗎?",
    answer:
      "你的兌換碼，已經超過30個好友，則你的好友以及你本人都不會在取得任何Token，請來本站內更換兌換碼，記得要回報喔!",
    question_en:
      "If more than 30 people have already claimed a code, can I still redeem it?",
    answer_en:
      "Once a code has reached its 30-friend limit, neither your friends nor you will receive any more Tokens. Please come back to this site to switch to a fresh code—and remember to report the full code!",
  },
];

interface DemoStore {
  rows: InviteCodeItem[];
  totalClaimed: number;
  countries: CountryVisitItem[];
}

const nowMs = Date.now();

const demoStore: DemoStore = {
  totalClaimed: 128,
  rows: [
    {
      code: "R8K260",
      max_quota: 30,
      remaining: 24,
      status: "ACTIVE",
      is_priority: true,
      report_count: 0,
      created_at: formatVisitorLocalTime(new Date(nowMs - 45 * 60 * 1000)),
      last_used_at: "",
    },
  ],
  countries: [
    { code: "TW", visits: 68, last_visit_at: formatVisitorLocalTime(new Date(nowMs)) },
    { code: "HK", visits: 19, last_visit_at: formatVisitorLocalTime(new Date(nowMs)) },
    { code: "JP", visits: 14, last_visit_at: formatVisitorLocalTime(new Date(nowMs)) },
    { code: "US", visits: 12, last_visit_at: formatVisitorLocalTime(new Date(nowMs)) },
  ],
};

function parseTs(timeStr: string): number {
  if (!timeStr) return 0;
  const readableMatch =
    /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) \(UTC([+-])(\d{1,2})(?::(\d{2}))?\)$/.exec(
      timeStr.trim()
    );
  if (readableMatch) {
    const [, d, t, sign, h, m] = readableMatch;
    const hh = h.length === 1 ? `0${h}` : h;
    const ms = Date.parse(`${d}T${t}${sign}${hh}:${m || "00"}`);
    return Number.isNaN(ms) ? 0 : ms;
  }
  const ms = Date.parse(timeStr);
  return Number.isNaN(ms) ? 0 : ms;
}

function buildDemoResponse(message?: string, error?: string, ok = true): RelayStatusResponse {
  const todayKey = new Date().toLocaleDateString();
  let todaySubmitted = 0;
  let totalRemaining = 0;

  const activeList: InviteCodeItem[] = [];
  for (const row of demoStore.rows) {
    const ms = parseTs(row.created_at);
    if (ms > 0 && new Date(ms).toLocaleDateString() === todayKey) {
      todaySubmitted++;
    }
    if (row.status === "ACTIVE" && row.remaining > 0) {
      activeList.push({ ...row });
      totalRemaining += row.remaining;
    }
  }

  activeList.sort((a, b) => {
    const aPriFresh = a.is_priority && !a.last_used_at ? 1 : 0;
    const bPriFresh = b.is_priority && !b.last_used_at ? 1 : 0;
    if (aPriFresh !== bPriFresh) return bPriFresh - aPriFresh;

    const aLast = parseTs(a.last_used_at);
    const bLast = parseTs(b.last_used_at);
    if (aLast !== bLast) return aLast - bLast;

    return parseTs(a.created_at) - parseTs(b.created_at);
  });

  const queue = activeList.map((item, idx) => ({
    ...item,
    position: idx + 1,
    estimated_minutes: idx === 0 ? 0 : idx * 3,
  }));

  return {
    ok,
    version: APP_VERSION,
    message,
    error,
    currentCode: queue[0] ?? null,
    queue,
    stats: {
      totalClaimed: demoStore.totalClaimed,
      todaySubmitted,
      activeCount: queue.length,
      totalRemaining,
    },
    faqs: DEFAULT_FAQS,
    countries: [...demoStore.countries].sort((a, b) => b.visits - a.visits),
  };
}

function waitBrief(ms = 120): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function callGasPost(
  payload: Record<string, unknown>,
  lang: Lang
): Promise<RelayStatusResponse> {
  const response = await fetch(GAS_API_URL, {
    method: "POST",
    redirect: "follow",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify({
      ...payload,
      lang,
      clientTime: formatVisitorLocalTime(),
      clientTimeZone: getVisitorTimeZone(),
    }),
  });

  if (!response.ok) {
    throw new Error(
      lang === "en"
        ? `Server error (HTTP ${response.status})`
        : `伺服器回應異常（HTTP ${response.status}）`
    );
  }

  return (await response.json()) as RelayStatusResponse;
}

export async function fetchRelayStatus(lang: Lang = "zh"): Promise<RelayStatusResponse> {
  if (!isGasConfigured()) {
    await waitBrief(100);
    return buildDemoResponse();
  }

  const tz = encodeURIComponent(getVisitorTimeZone());
  const separator = GAS_API_URL.includes("?") ? "&" : "?";
  const url = `${GAS_API_URL}${separator}action=getStatus&tz=${tz}&lang=${lang}&_t=${Date.now()}`;
  const response = await fetch(url, {
    method: "GET",
    redirect: "follow",
  });

  if (!response.ok) {
    throw new Error(
      lang === "en"
        ? `Failed to fetch status (HTTP ${response.status})`
        : `無法取得接力站資料（HTTP ${response.status}）`
    );
  }

  return (await response.json()) as RelayStatusResponse;
}

export async function claimInviteCode(
  code: string,
  lang: Lang = "zh"
): Promise<RelayStatusResponse> {
  const normalized = code.trim().toUpperCase();

  if (!isGasConfigured()) {
    await waitBrief();
    const target = demoStore.rows.find((item) => item.code === normalized);
    if (!target || target.status !== "ACTIVE" || target.remaining <= 0) {
      return buildDemoResponse(
        undefined,
        lang === "en"
          ? "Code is full or invalid. Switched to the next available code."
          : "該兌換碼已額滿或失效，已為你切換下一組可用兌換碼",
        false
      );
    }
    target.remaining = Math.max(0, target.remaining - 1);
    if (target.remaining === 0) target.status = "FULL";
    target.last_used_at = formatVisitorLocalTime();
    demoStore.totalClaimed += 1;
    return buildDemoResponse(
      lang === "en"
        ? `Successfully claimed code ${normalized}`
        : `已成功領取兌換碼 ${normalized}`
    );
  }

  return callGasPost(
    {
      action: "claim",
      code: normalized,
    },
    lang
  );
}

export async function submitInviteCode(params: {
  code: string;
  remaining: number;
  isPriority: boolean;
  lang?: Lang;
}): Promise<RelayStatusResponse> {
  const lang = params.lang ?? "zh";
  const normalized = params.code.trim().toUpperCase();
  const remaining = Math.min(30, Math.max(1, Math.floor(params.remaining)));

  if (!/^[A-Z0-9]{6}$/.test(normalized)) {
    throw new Error(
      lang === "en"
        ? "Code must be 6 letters or numbers (e.g. R8K260)."
        : "兌換碼必須為 6 碼英數字（例如 R8K260）"
    );
  }

  if (!isGasConfigured()) {
    await waitBrief();
    const exists = demoStore.rows.some((item) => item.code === normalized);
    if (exists) {
      return buildDemoResponse(
        undefined,
        lang === "en"
          ? "This code is already in our relay records."
          : "這組兌換碼已經在接力站紀錄中，請勿重複提交",
        false
      );
    }
    demoStore.rows.push({
      code: normalized,
      max_quota: 30,
      remaining,
      status: "ACTIVE",
      is_priority: params.isPriority,
      report_count: 0,
      created_at: formatVisitorLocalTime(),
      last_used_at: "",
    });
    return buildDemoResponse(
      lang === "en"
        ? params.isPriority
          ? "Added to the priority rotation! Thanks for passing the baton."
          : "Added to the relay queue! Thanks for contributing."
        : params.isPriority
          ? "兌換碼已加入優先輪替佇列，感謝你的接力！"
          : "兌換碼已成功加入接力佇列，感謝你的接力！"
    );
  }

  return callGasPost(
    {
      action: "submit",
      code: normalized,
      remaining,
      isPriority: params.isPriority,
    },
    lang
  );
}

export async function reportInviteCode(params: {
  code: string;
  reason: ReportReason;
  lang?: Lang;
}): Promise<RelayStatusResponse> {
  const lang = params.lang ?? "zh";
  const normalized = params.code.trim().toUpperCase();

  if (!isGasConfigured()) {
    await waitBrief();
    const target = demoStore.rows.find((item) => item.code === normalized);
    if (target) {
      target.report_count += 1;
      if (target.report_count >= 2) {
        target.status = "INVALID";
      }
      target.last_used_at = formatVisitorLocalTime();
      const msg =
        lang === "en"
          ? target.report_count >= 2
            ? "Reported and marked INVALID. Switched to the next available code."
            : "Report received. Switched you to the next available code."
          : target.report_count >= 2
            ? "已回報並將異常兌換碼標記為失效，已自動切換下一組"
            : "已收到你的異常回報，已立即為你切換下一組可用兌換碼";
      return buildDemoResponse(msg);
    }
    return buildDemoResponse(
      lang === "en" ? "Switched to the next available code." : "已為你切換下一組可用兌換碼"
    );
  }

  return callGasPost(
    {
      action: "report",
      code: normalized,
      reason: params.reason,
    },
    lang
  );
}

export async function recordCountryVisit(
  countryCode: string,
  lang: Lang = "zh"
): Promise<VisitResponse> {
  const normalized = countryCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) {
    return { ok: false };
  }

  if (!isGasConfigured()) {
    await waitBrief(60);
    const existing = demoStore.countries.find((item) => item.code === normalized);
    if (existing) {
      existing.visits += 1;
      existing.last_visit_at = formatVisitorLocalTime();
    } else {
      demoStore.countries.push({
        code: normalized,
        visits: 1,
        last_visit_at: formatVisitorLocalTime(),
      });
    }
    return {
      ok: true,
      version: APP_VERSION,
      countries: [...demoStore.countries].sort((a, b) => b.visits - a.visits),
    };
  }

  const response = await fetch(GAS_API_URL, {
    method: "POST",
    redirect: "follow",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify({
      action: "visit",
      countryCode: normalized,
      lang,
      clientTime: formatVisitorLocalTime(),
      clientTimeZone: getVisitorTimeZone(),
    }),
  });

  if (!response.ok) {
    return { ok: false };
  }

  return (await response.json()) as VisitResponse;
}
