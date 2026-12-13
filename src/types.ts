export type Lang = "zh" | "en";

export type CodeStatus = "ACTIVE" | "FULL" | "INVALID";

export type ReportReason = "FULL" | "INVALID";

export interface InviteCodeItem {
  code: string;
  max_quota: number;
  remaining: number;
  status: CodeStatus;
  is_priority: boolean;
  report_count: number;
  created_at: string;
  last_used_at: string;
  /** 佇列中的順序（1 代表目前正在發放） */
  position?: number;
  /** 預估輪到時間（分鐘，0 代表立即發放） */
  estimated_minutes?: number;
}

export interface RelayStats {
  totalClaimed: number;
  todaySubmitted: number;
  activeCount: number;
  totalRemaining: number;
}

export interface FaqItem {
  order: number;
  question: string;
  answer: string;
  question_en?: string;
  answer_en?: string;
}

export interface CountryVisitItem {
  code: string;
  visits: number;
  last_visit_at?: string;
}

export interface RelayStatusResponse {
  ok: boolean;
  version?: string;
  message?: string;
  error?: string;
  currentCode: InviteCodeItem | null;
  queue: InviteCodeItem[];
  stats: RelayStats;
  faqs?: FaqItem[];
  countries?: CountryVisitItem[];
}

export interface VisitResponse {
  ok: boolean;
  version?: string;
  error?: string;
  countries?: CountryVisitItem[];
}

export interface ClaimedRecord {
  code: string;
  claimedAt: number; // Unix timestamp in ms
}
