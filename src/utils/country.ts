import type { Lang } from "../types";

const VISITOR_COUNTRY_STORAGE_KEY = "muse_relay_visitor_country_v1";
const VISIT_RECORDED_STORAGE_KEY = "muse_relay_visit_recorded_v1";
const COUNTRY_CODE_REGEX = /^[A-Z]{2}$/;

/**
 * Fallback mapping from IANA timezone identifiers to ISO 3166-1 alpha-2 country codes.
 * Used only when the lightweight IP lookup fails, times out, or is blocked by adblockers.
 */
const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  // East & Southeast Asia
  "Asia/Taipei": "TW",
  "Asia/Tokyo": "JP",
  "Asia/Hong_Kong": "HK",
  "Asia/Macau": "MO",
  "Asia/Singapore": "SG",
  "Asia/Kuala_Lumpur": "MY",
  "Asia/Kuching": "MY",
  "Asia/Seoul": "KR",
  "Asia/Shanghai": "CN",
  "Asia/Chongqing": "CN",
  "Asia/Urumqi": "CN",
  "Asia/Bangkok": "TH",
  "Asia/Ho_Chi_Minh": "VN",
  "Asia/Saigon": "VN",
  "Asia/Manila": "PH",
  "Asia/Jakarta": "ID",
  "Asia/Makassar": "ID",
  "Asia/Jayapura": "ID",
  "Asia/Kolkata": "IN",
  "Asia/Calcutta": "IN",
  "Asia/Dhaka": "BD",
  "Asia/Karachi": "PK",
  "Asia/Colombo": "LK",
  "Asia/Kathmandu": "NP",
  "Asia/Yangon": "MM",
  "Asia/Phnom_Penh": "KH",
  "Asia/Vientiane": "LA",
  "Asia/Brunei": "BN",
  "Asia/Ulaanbaatar": "MN",
  // Middle East
  "Asia/Dubai": "AE",
  "Asia/Riyadh": "SA",
  "Asia/Jerusalem": "IL",
  "Asia/Tel_Aviv": "IL",
  "Asia/Qatar": "QA",
  "Asia/Kuwait": "KW",
  "Asia/Bahrain": "BH",
  "Asia/Muscat": "OM",
  "Asia/Amman": "JO",
  "Asia/Beirut": "LB",
  "Asia/Tehran": "IR",
  // Oceania
  "Australia/Sydney": "AU",
  "Australia/Melbourne": "AU",
  "Australia/Brisbane": "AU",
  "Australia/Perth": "AU",
  "Australia/Adelaide": "AU",
  "Australia/Hobart": "AU",
  "Australia/Darwin": "AU",
  "Australia/Canberra": "AU",
  "Pacific/Auckland": "NZ",
  "Pacific/Chatham": "NZ",
  "Pacific/Honolulu": "US",
  // North America
  "America/New_York": "US",
  "America/Chicago": "US",
  "America/Denver": "US",
  "America/Los_Angeles": "US",
  "America/Phoenix": "US",
  "America/Anchorage": "US",
  "America/Detroit": "US",
  "America/Indianapolis": "US",
  "America/Indiana/Indianapolis": "US",
  "America/Kentucky/Louisville": "US",
  "America/Boise": "US",
  "America/Toronto": "CA",
  "America/Vancouver": "CA",
  "America/Edmonton": "CA",
  "America/Winnipeg": "CA",
  "America/Halifax": "CA",
  "America/St_Johns": "CA",
  "America/Montreal": "CA",
  "America/Mexico_City": "MX",
  "America/Tijuana": "MX",
  "America/Monterrey": "MX",
  "America/Cancun": "MX",
  // South America
  "America/Sao_Paulo": "BR",
  "America/Rio_Branco": "BR",
  "America/Fortaleza": "BR",
  "America/Argentina/Buenos_Aires": "AR",
  "America/Buenos_Aires": "AR",
  "America/Santiago": "CL",
  "America/Bogota": "CO",
  "America/Lima": "PE",
  "America/Caracas": "VE",
  "America/Montevideo": "UY",
  "America/Guayaquil": "EC",
  // Europe
  "Europe/London": "GB",
  "Europe/Dublin": "IE",
  "Europe/Paris": "FR",
  "Europe/Berlin": "DE",
  "Europe/Munich": "DE",
  "Europe/Amsterdam": "NL",
  "Europe/Brussels": "BE",
  "Europe/Luxembourg": "LU",
  "Europe/Zurich": "CH",
  "Europe/Vienna": "AT",
  "Europe/Rome": "IT",
  "Europe/Madrid": "ES",
  "Europe/Lisbon": "PT",
  "Europe/Stockholm": "SE",
  "Europe/Oslo": "NO",
  "Europe/Copenhagen": "DK",
  "Europe/Helsinki": "FI",
  "Europe/Warsaw": "PL",
  "Europe/Prague": "CZ",
  "Europe/Budapest": "HU",
  "Europe/Bucharest": "RO",
  "Europe/Athens": "GR",
  "Europe/Istanbul": "TR",
  "Europe/Moscow": "RU",
  "Europe/Kyiv": "UA",
  "Europe/Kiev": "UA",
  "Europe/Sofia": "BG",
  "Europe/Zagreb": "HR",
  "Europe/Belgrade": "RS",
  "Europe/Bratislava": "SK",
  "Europe/Ljubljana": "SI",
  "Europe/Tallinn": "EE",
  "Europe/Riga": "LV",
  "Europe/Vilnius": "LT",
  "Atlantic/Reykjavik": "IS",
  // Africa
  "Africa/Cairo": "EG",
  "Africa/Johannesburg": "ZA",
  "Africa/Lagos": "NG",
  "Africa/Nairobi": "KE",
  "Africa/Casablanca": "MA",
  "Africa/Algiers": "DZ",
  "Africa/Tunis": "TN",
  "Africa/Accra": "GH",
};

export function normalizeCountryCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const code = raw.trim().toUpperCase();
  return COUNTRY_CODE_REGEX.test(code) ? code : null;
}

export function inferCountryFromTimeZone(): string | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!tz) return null;
    const direct = TIMEZONE_TO_COUNTRY[tz];
    if (direct) return direct;
  } catch {
    // Ignore Intl errors in restricted environments
  }
  return null;
}

function readCachedVisitorCountry(): string | null {
  try {
    return normalizeCountryCode(sessionStorage.getItem(VISITOR_COUNTRY_STORAGE_KEY));
  } catch {
    return null;
  }
}

function writeCachedVisitorCountry(code: string): void {
  try {
    sessionStorage.setItem(VISITOR_COUNTRY_STORAGE_KEY, code);
  } catch {
    // Ignore private-mode storage restrictions
  }
}

export function hasRecordedVisitInSession(): boolean {
  try {
    return sessionStorage.getItem(VISIT_RECORDED_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function markVisitRecordedInSession(): void {
  try {
    sessionStorage.setItem(VISIT_RECORDED_STORAGE_KEY, "1");
  } catch {
    // Ignore private-mode storage restrictions
  }
}

/**
 * Hybrid visitor country detection:
 * 1. Check sessionStorage cache (0 extra requests per session).
 * 2. Call lightweight free IP country lookup (api.country.is) with a 2.5s timeout.
 * 3. Automatically fall back to browser IANA timezone mapping if IP lookup fails/times out.
 */
export async function detectVisitorCountry(): Promise<string | null> {
  const cached = readCachedVisitorCountry();
  if (cached) return cached;

  let detected: string | null = null;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2500);
    try {
      const response = await fetch("https://api.country.is/", {
        method: "GET",
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (response.ok) {
        const data = (await response.json()) as { country?: string };
        detected = normalizeCountryCode(data?.country);
      }
    } finally {
      window.clearTimeout(timer);
    }
  } catch {
    // Silently fall back to timezone detection below
  }

  if (!detected) {
    detected = inferCountryFromTimeZone();
  }

  if (detected) {
    writeCachedVisitorCountry(detected);
  }

  return detected;
}

/**
 * Converts a 2-letter ISO 3166-1 alpha-2 country code (e.g. "TW") to its Unicode flag emoji ("🇹🇼").
 */
export function countryCodeToFlag(code: string): string {
  const normalized = normalizeCountryCode(code);
  if (!normalized) return "🌐";
  const base = 0x1f1e6;
  const first = normalized.charCodeAt(0) - 65 + base;
  const second = normalized.charCodeAt(1) - 65 + base;
  return String.fromCodePoint(first, second);
}

/**
 * Returns the localized country/region display name using the browser's Intl.DisplayNames API.
 */
export function getCountryDisplayName(code: string, lang: Lang): string {
  const normalized = normalizeCountryCode(code);
  if (!normalized) return code;
  try {
    if (typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function") {
      const locale = lang === "en" ? "en" : "zh-Hant";
      const displayNames = new Intl.DisplayNames([locale], { type: "region" });
      const resolved = displayNames.of(normalized);
      if (resolved) return resolved;
    }
  } catch {
    // Fallback to ISO code if Intl.DisplayNames is unavailable
  }
  return normalized;
}
