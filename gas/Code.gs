/**
 * Muse 兌換碼大隊接力站 / Muse Code Relay Station - Google Apps Script 後端 API
 * Version: v1.3.3
 *
 * 雲端試算表會自動建立並維護四個工作表（同一個試算表內四個分頁）：
 * 1. Codes    ：存放所有 6 碼兌換碼、剩餘次數、狀態、優先權、回報次數與訪客當地時區時間
 * 2. Stats    ：存放全站累計已領取次數（total_claimed）與更新時間
 * 3. FAQ      ：存放中英文雙語常見問題（order, question, answer, enabled, question_en, answer_en）
 * 4. Countries：存放全球來訪國家／地區統計（country_code, visits, last_visit_at）
 *
 * 更新部署步驟（保留原本網址不變）：
 * 1. 將此檔案完整貼入 Apps Script 的 Code.gs 並儲存。
 * 2. （選用）執行一次 setupSheets 函式，系統會自動建立或補齊四個分頁（不會覆蓋原有資料）。
 * 3. 點右上角「部署」>「管理部署作業」> 點編輯圖示 > 版本選「建立新版本」> 點「部署」。
 */

const APP_VERSION = 'v1.3.3';
const CODES_SHEET_NAME = 'Codes';
const STATS_SHEET_NAME = 'Stats';
const FAQ_SHEET_NAME = 'FAQ';
const COUNTRIES_SHEET_NAME = 'Countries';
const DEFAULT_MAX_QUOTA = 30;
const INVALID_REPORT_THRESHOLD = 2;
const DEFAULT_TIMEZONE = 'Asia/Taipei';

const CODES_HEADERS = [
  'code',         // A: String, 6 碼大寫英數字（主鍵不可重複）
  'max_quota',    // B: Number, 預設 30
  'remaining',    // C: Number, 剩餘名額 1–30
  'status',       // D: String, ACTIVE / FULL / INVALID
  'is_priority',  // E: Boolean, TRUE / FALSE
  'report_count', // F: Number, 預設 0（達 2 次改為 INVALID）
  'created_at',   // G: 人類可讀時間字串（依訪客所在時區，如 2026-12-13 15:30:00 (UTC+8)）
  'last_used_at', // H: 人類可讀時間字串（新碼為空字串）
];

const STATS_HEADERS = [
  'key',          // A: 統計項目鍵值（例如 total_claimed）
  'value',        // B: 數值
  'updated_at',   // C: 最後更新時間（人類可讀當地時區字串）
];

const FAQ_HEADERS = [
  'order',        // A: 排序編號（1, 2, 3...）
  'question',     // B: 中文問題標題
  'answer',       // C: 中文詳細回答
  'enabled',      // D: 是否顯示（TRUE / FALSE）
  'question_en',  // E: 英文問題標題
  'answer_en',    // F: 英文詳細回答
];

const COUNTRIES_HEADERS = [
  'country_code',  // A: ISO 3166-1 二碼國家代碼（例如 TW, US, JP）
  'visits',        // B: 累計造訪次數
  'last_visit_at', // C: 最後造訪時間（人類可讀當地時區字串）
];

const DEFAULT_FAQS = [
  [
    1,
    '48 小時兌換規則是什麼？',
    '根據 Muse 活動機制，新帳號加入 Muse 後需在 48 小時內完成兌換碼兌換，只要還有額度，兌換碼的所有人與兌換人雙方都可獲得 10 億Token(符元)獎勵。我們會在你領碼後啟動 48 小時倒數計時器提醒你把握時間。',
    true,
    'How does the 48-hour redemption rule work?',
    'Under Muse\'s campaign rules, new accounts must redeem a code within 48 hours of joining Muse. As long as the code still has remaining slots, both the code owner and the redeemer will receive 1 Billion Tokens. We start a 48-hour countdown timer right after you claim a code so you won\'t miss the window.',
  ],
  [
    2,
    '你的輪流發送機制，公平嗎?',
    '站內所有狀態為輪替中且尚有名額的兌換碼，每被領取 1 個名額後，系統就會更新其最後領取時間並自動移至排隊兌換碼的尾端，實現「每組發 1 個就換下一組」，確保每位回填者的兌換碼都能平均曝光。',
    true,
    'Is your rotation system fair?',
    'Yes! Every active code with remaining slots has its last-used timestamp updated each time 1 slot is claimed and automatically moves to the back of the queue. By giving out 1 slot per turn before rotating to the next code, every contributor gets fair, equal exposure.',
  ],
  [
    3,
    '勾選「我已從本站領碼並兌換成功」會有什麼優先權？',
    '鼓勵大隊接力循環，點擊的新回填兌換碼在尚未被領取過之前（首次曝光），會優先排在隊伍的最前方發放；完成第一次發放後則會回歸正常輪替排序。',
    true,
    'What priority do I get by checking "I claimed and redeemed a code from this site"?',
    'To encourage everyone to pass the baton, newly submitted codes with this box checked are placed at the very front of the queue for their first claim (initial exposure). Once claimed the first time, they enter the normal rotation order.',
  ],
  [
    4,
    '要在 Muse 的哪個位置輸入並兌換兌換碼？',
    '點擊領碼後展開的「前往 muse.ai/join」按鈕，登入你的 Muse 帳號後，在邀請碼／兌換碼欄位貼上剛複製的 6 碼大寫英數字並送出即可完成兌換。',
    true,
    'Where do I enter and redeem the code on Muse?',
    'Click the "Go to muse.ai/join" button that appears after claiming a code, sign in to your Muse account, paste the 6-character uppercase code you copied into the invite/redeem code field, and submit.',
  ],
  [
    5,
    '如果領到的兌換碼顯示「已額滿」或「無效」怎麼辦？',
    '請直接點擊上面的「這組額滿了」或「這組失效了」按鈕，系統會立即幫你切換顯示下一組可用兌換碼。當同一組兌換碼累計被回報達 2 次時，後端會自動將其標記為失效並移出輪替佇列。',
    true,
    'What should I do if a claimed code shows as "Full" or "Invalid"?',
    'Simply click the "Code is Full" or "Code is Invalid" button above, and the site will immediately switch to the next available code. Once a code is reported 2 times, our backend automatically marks it as invalid and removes it from rotation.',
  ],
  [
    6,
    '這網站需要註冊嗎?',
    '完全不需要註冊或登入，本站也不使用瀏覽器追蹤或任何次數限制。你的瀏覽器僅用於保存你最近領到的兌換碼與領取時間，以便顯示 48 小時倒數計時器。',
    true,
    'Do I need to register on this website?',
    'Not at all—no registration or login is required, and we don\'t use browser tracking or any usage limits. Your browser only saves your most recently claimed code and timestamp locally to display the 48-hour countdown timer.',
  ],
  [
    7,
    '如果領超過30個人，我還可以在兌換嗎?',
    '你的兌換碼，已經超過30個好友，則你的好友以及你本人都不會在取得任何Token，請來本站內更換兌換碼，記得要回報喔!',
    true,
    'If more than 30 people have already claimed a code, can I still redeem it?',
    'Once a code has reached its 30-friend limit, neither your friends nor you will receive any more Tokens. Please come back to this site to switch to a fresh code—and remember to report the full code!',
  ],
];

/**
 * 手動或初次初始化所有工作表（Codes、Stats、FAQ、Countries）
 */
function setupSheets() {
  ensureCodesSheet_();
  ensureStatsSheet_();
  ensureFaqSheet_();
  ensureCountriesSheet_();
}

/**
 * 處理 GET 請求
 * 支援：GET ?action=getStatus&tz=Asia/Taipei&lang=zh
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const action = params.action ? String(params.action) : 'getStatus';
    const tz = sanitizeTimeZone_(params.tz);
    const lang = normalizeLang_(params.lang);

    if (action === 'getStatus') {
      const codesSheet = ensureCodesSheet_();
      const statsSheet = ensureStatsSheet_();
      const faqSheet = ensureFaqSheet_();
      const countriesSheet = ensureCountriesSheet_();
      const statusData = buildStatusResponse_(codesSheet, statsSheet, faqSheet, countriesSheet, tz);
      return jsonResponse_(statusData);
    }

    return jsonResponse_({
      ok: false,
      version: APP_VERSION,
      error: lang === 'en' ? 'Unsupported GET action: ' + action : '不支援的 GET action：' + action,
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      version: APP_VERSION,
      error: err && err.message ? err.message : '伺服器發生未知錯誤',
    });
  }
}

/**
 * 處理 POST 請求（前端以 Content-Type: text/plain;charset=utf-8 傳送 JSON 字串避免 CORS Preflight）
 * 支援動作：claim / submit / report / visit
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    let payload;
    try {
      payload = JSON.parse(rawBody);
    } catch (parseErr) {
      return jsonResponse_({
        ok: false,
        version: APP_VERSION,
        error: '無效的 JSON 請求格式',
      });
    }

    const action = String(payload.action || '').trim();
    const lang = normalizeLang_(payload.lang);
    const tz = sanitizeTimeZone_(payload.clientTimeZone);
    const codesSheet = ensureCodesSheet_();
    const statsSheet = ensureStatsSheet_();
    const faqSheet = ensureFaqSheet_();
    const countriesSheet = ensureCountriesSheet_();

    if (action === 'claim') {
      return jsonResponse_(handleClaim_(codesSheet, statsSheet, faqSheet, countriesSheet, payload, tz, lang));
    }
    if (action === 'submit') {
      return jsonResponse_(handleSubmit_(codesSheet, statsSheet, faqSheet, countriesSheet, payload, tz, lang));
    }
    if (action === 'report') {
      return jsonResponse_(handleReport_(codesSheet, statsSheet, faqSheet, countriesSheet, payload, tz, lang));
    }
    if (action === 'visit') {
      return jsonResponse_(handleVisit_(countriesSheet, payload, tz));
    }

    return jsonResponse_({
      ok: false,
      version: APP_VERSION,
      error: lang === 'en' ? 'Unsupported POST action: ' + action : '不支援的 POST action：' + action,
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      version: APP_VERSION,
      error: err && err.message ? err.message : '系統忙碌中，請稍後再試',
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {
      // ignore release errors
    }
  }
}

function ensureCodesSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CODES_SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(CODES_SHEET_NAME);
    sheet.getRange(1, 1, 1, CODES_HEADERS.length).setValues([CODES_HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange('A:A').setNumberFormat('@');
    sheet.getRange('G:H').setNumberFormat('@');
    SpreadsheetApp.flush();
    return sheet;
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, CODES_HEADERS.length).setValues([CODES_HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange('A:A').setNumberFormat('@');
    sheet.getRange('G:H').setNumberFormat('@');
    SpreadsheetApp.flush();
  }

  return sheet;
}

function ensureStatsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(STATS_SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(STATS_SHEET_NAME);
    sheet.getRange(1, 1, 1, STATS_HEADERS.length).setValues([STATS_HEADERS]);
    sheet.getRange(2, 1, 1, STATS_HEADERS.length).setValues([
      ['total_claimed', 0, formatServerReadableTime_(new Date(), DEFAULT_TIMEZONE)],
    ]);
    sheet.setFrozenRows(1);
    sheet.getRange('C:C').setNumberFormat('@');
    SpreadsheetApp.flush();
    return sheet;
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, STATS_HEADERS.length).setValues([STATS_HEADERS]);
    sheet.getRange(2, 1, 1, STATS_HEADERS.length).setValues([
      ['total_claimed', 0, formatServerReadableTime_(new Date(), DEFAULT_TIMEZONE)],
    ]);
    sheet.setFrozenRows(1);
    sheet.getRange('C:C').setNumberFormat('@');
    SpreadsheetApp.flush();
  }

  return sheet;
}

function ensureFaqSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(FAQ_SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(FAQ_SHEET_NAME);
    sheet.getRange(1, 1, 1, FAQ_HEADERS.length).setValues([FAQ_HEADERS]);
    sheet.getRange(2, 1, DEFAULT_FAQS.length, FAQ_HEADERS.length).setValues(DEFAULT_FAQS);
    sheet.setFrozenRows(1);
    SpreadsheetApp.flush();
    return sheet;
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, FAQ_HEADERS.length).setValues([FAQ_HEADERS]);
    sheet.getRange(2, 1, DEFAULT_FAQS.length, FAQ_HEADERS.length).setValues(DEFAULT_FAQS);
    sheet.setFrozenRows(1);
    SpreadsheetApp.flush();
    return sheet;
  }

  const lastCol = sheet.getLastColumn();
  if (lastCol < 6) {
    sheet.getRange(1, 5, 1, 2).setValues([['question_en', 'answer_en']]);
    const lastRow = sheet.getLastRow();
    if (lastRow >= 2) {
      const existingOrders = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      const enFill = [];
      for (var i = 0; i < existingOrders.length; i++) {
        var orderNum = Number(existingOrders[i][0]);
        var matched = null;
        for (var j = 0; j < DEFAULT_FAQS.length; j++) {
          if (DEFAULT_FAQS[j][0] === orderNum) {
            matched = DEFAULT_FAQS[j];
            break;
          }
        }
        enFill.push(matched ? [matched[4], matched[5]] : ['', '']);
      }
      sheet.getRange(2, 5, enFill.length, 2).setValues(enFill);
    }
    SpreadsheetApp.flush();
  }

  return sheet;
}

/**
 * 自動初始化 Countries 工作表（統計全站來訪國家／地區次數）
 */
function ensureCountriesSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(COUNTRIES_SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(COUNTRIES_SHEET_NAME);
    sheet.getRange(1, 1, 1, COUNTRIES_HEADERS.length).setValues([COUNTRIES_HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange('A:A').setNumberFormat('@');
    sheet.getRange('C:C').setNumberFormat('@');
    SpreadsheetApp.flush();
    return sheet;
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, COUNTRIES_HEADERS.length).setValues([COUNTRIES_HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange('A:A').setNumberFormat('@');
    sheet.getRange('C:C').setNumberFormat('@');
    SpreadsheetApp.flush();
  }

  return sheet;
}

/**
 * 記錄訪客國家造訪次數（每次新連線記錄 +1，並回傳最新各國排行榜）
 */
function handleVisit_(countriesSheet, payload, tz) {
  const code = String(payload.countryCode || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) {
    return {
      ok: true,
      version: APP_VERSION,
      countries: readAllCountries_(countriesSheet),
    };
  }

  const readableTime = resolveClientReadableTime_(payload.clientTime, tz);
  const lastRow = countriesSheet.getLastRow();
  var foundRow = -1;
  var currentVisits = 0;

  if (lastRow >= 2) {
    const values = countriesSheet.getRange(2, 1, lastRow - 1, 2).getValues();
    for (var i = 0; i < values.length; i++) {
      if (String(values[i][0] || '').trim().toUpperCase() === code) {
        foundRow = i + 2;
        currentVisits = Number(values[i][1]) || 0;
        break;
      }
    }
  }

  if (foundRow > 0) {
    countriesSheet.getRange(foundRow, 2).setValue(currentVisits + 1);
    countriesSheet.getRange(foundRow, 3).setNumberFormat('@').setValue(readableTime);
  } else {
    const nextRow = Math.max(2, lastRow + 1);
    countriesSheet.getRange(nextRow, 1).setNumberFormat('@');
    countriesSheet.getRange(nextRow, 3).setNumberFormat('@');
    countriesSheet.getRange(nextRow, 1, 1, 3).setValues([[code, 1, readableTime]]);
  }

  SpreadsheetApp.flush();

  return {
    ok: true,
    version: APP_VERSION,
    countries: readAllCountries_(countriesSheet),
  };
}

function handleClaim_(codesSheet, statsSheet, faqSheet, countriesSheet, payload, tz, lang) {
  const targetCode = normalizeCode_(payload.code);
  if (!isValidCodeFormat_(targetCode)) {
    return {
      ok: false,
      version: APP_VERSION,
      error: lang === 'en'
        ? 'Invalid code format. Must be 6 letters or numbers.'
        : '兌換碼格式錯誤，必須為 6 碼英數字',
    };
  }

  const rows = readAllCodes_(codesSheet);
  const target = rows.find(function (item) {
    return item.code === targetCode;
  });

  if (!target) {
    const fallback = buildStatusResponse_(codesSheet, statsSheet, faqSheet, countriesSheet, tz);
    fallback.ok = false;
    fallback.error = lang === 'en'
      ? 'Code not found. Refreshed to the latest queue.'
      : '找不到該兌換碼，已為你更新最新佇列';
    return fallback;
  }

  if (target.status !== 'ACTIVE' || target.remaining <= 0) {
    const fallback = buildStatusResponse_(codesSheet, statsSheet, faqSheet, countriesSheet, tz);
    fallback.ok = false;
    fallback.error = lang === 'en'
      ? 'That code is already full or invalid. Switched to the next available code.'
      : '該兌換碼已額滿或失效，已為你切換下一組可用兌換碼';
    return fallback;
  }

  const nextRemaining = Math.max(0, target.remaining - 1);
  const nextStatus = nextRemaining <= 0 ? 'FULL' : 'ACTIVE';
  const readableTime = resolveClientReadableTime_(payload.clientTime, tz);

  codesSheet.getRange(target.rowNumber, 3).setValue(nextRemaining);
  codesSheet.getRange(target.rowNumber, 4).setValue(nextStatus);
  codesSheet.getRange(target.rowNumber, 8).setNumberFormat('@').setValue(readableTime);

  incrementTotalClaimedInSheet_(statsSheet, rows, readableTime);
  SpreadsheetApp.flush();

  const result = buildStatusResponse_(codesSheet, statsSheet, faqSheet, countriesSheet, tz);
  result.message = lang === 'en'
    ? 'Successfully claimed code ' + targetCode
    : '已成功領取兌換碼 ' + targetCode;
  return result;
}

function handleSubmit_(codesSheet, statsSheet, faqSheet, countriesSheet, payload, tz, lang) {
  const code = normalizeCode_(payload.code);
  if (!isValidCodeFormat_(code)) {
    return {
      ok: false,
      version: APP_VERSION,
      error: lang === 'en'
        ? 'Code must be 6 uppercase letters or digits (e.g. R8K260).'
        : '兌換碼必須為 6 碼大寫英文字母或數字（例如 R8K260）',
    };
  }

  if (payload.remaining === undefined || payload.remaining === null || String(payload.remaining).trim() === '') {
    return {
      ok: false,
      version: APP_VERSION,
      error: lang === 'en'
        ? 'Please enter the remaining uses (1 to 30).'
        : '請填寫剩餘可用次數（1 到 30 之間的整數）',
    };
  }

  var remaining = Number(payload.remaining);
  if (!Number.isFinite(remaining) || Math.floor(remaining) !== remaining || remaining < 1 || remaining > DEFAULT_MAX_QUOTA) {
    return {
      ok: false,
      version: APP_VERSION,
      error: lang === 'en'
        ? 'Remaining slots must be between 1 and 30.'
        : '剩餘可用次數必須介於 1 到 30 之間',
    };
  }

  const isPriority = Boolean(payload.isPriority);
  const rows = readAllCodes_(codesSheet);

  const duplicate = rows.find(function (item) {
    return item.code === code;
  });
  if (duplicate) {
    return {
      ok: false,
      version: APP_VERSION,
      error: lang === 'en'
        ? 'This code is already in our relay records.'
        : '這組兌換碼已經在接力站紀錄中，請勿重複提交',
    };
  }

  const readableTime = resolveClientReadableTime_(payload.clientTime, tz);
  const nextRow = codesSheet.getLastRow() + 1;

  codesSheet.getRange(nextRow, 1).setNumberFormat('@');
  codesSheet.getRange(nextRow, 7, 1, 2).setNumberFormat('@');
  codesSheet.getRange(nextRow, 1, 1, CODES_HEADERS.length).setValues([[
    code,
    DEFAULT_MAX_QUOTA,
    remaining,
    'ACTIVE',
    isPriority,
    0,
    readableTime,
    '',
  ]]);

  SpreadsheetApp.flush();

  const result = buildStatusResponse_(codesSheet, statsSheet, faqSheet, countriesSheet, tz);
  result.message = lang === 'en'
    ? (isPriority
        ? 'Your code joined the priority rotation! Thanks for passing the baton.'
        : 'Your code has been added to the relay queue! Thanks for contributing.')
    : (isPriority
        ? '兌換碼已加入優先輪替佇列，感謝你的接力！'
        : '兌換碼已成功加入接力佇列，感謝你的接力！');
  return result;
}

function handleReport_(codesSheet, statsSheet, faqSheet, countriesSheet, payload, tz, lang) {
  const targetCode = normalizeCode_(payload.code);
  const reason = String(payload.reason || 'INVALID').toUpperCase();

  if (!isValidCodeFormat_(targetCode)) {
    return {
      ok: false,
      version: APP_VERSION,
      error: lang === 'en' ? 'Invalid code format.' : '兌換碼格式錯誤',
    };
  }

  if (reason !== 'FULL' && reason !== 'INVALID') {
    return {
      ok: false,
      version: APP_VERSION,
      error: lang === 'en' ? 'Invalid report reason.' : '無效的回報原因',
    };
  }

  const rows = readAllCodes_(codesSheet);
  const target = rows.find(function (item) {
    return item.code === targetCode;
  });

  if (!target) {
    const fallback = buildStatusResponse_(codesSheet, statsSheet, faqSheet, countriesSheet, tz);
    fallback.message = lang === 'en'
      ? 'Switched to the next available code.'
      : '已為你切換下一組可用兌換碼';
    return fallback;
  }

  const nextReportCount = target.report_count + 1;
  const nextStatus = nextReportCount >= INVALID_REPORT_THRESHOLD ? 'INVALID' : target.status;
  const readableTime = resolveClientReadableTime_(payload.clientTime, tz);

  codesSheet.getRange(target.rowNumber, 4).setValue(nextStatus);
  codesSheet.getRange(target.rowNumber, 6).setValue(nextReportCount);
  codesSheet.getRange(target.rowNumber, 8).setNumberFormat('@').setValue(readableTime);

  SpreadsheetApp.flush();

  const result = buildStatusResponse_(codesSheet, statsSheet, faqSheet, countriesSheet, tz);
  result.message = lang === 'en'
    ? (nextReportCount >= INVALID_REPORT_THRESHOLD
        ? 'Reported and marked code as INVALID. Switched to the next available code.'
        : 'Report received. Switched you to the next available code right away.')
    : (nextReportCount >= INVALID_REPORT_THRESHOLD
        ? '已回報並將異常兌換碼標記為失效，已自動切換下一組'
        : '已收到你的異常回報，已立即為你切換下一組可用兌換碼');
  return result;
}

function readAllCodes_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return [];
  }

  const values = sheet.getRange(2, 1, lastRow - 1, CODES_HEADERS.length).getValues();
  const rows = [];

  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    var code = normalizeCode_(row[0]);
    if (!code) {
      continue;
    }

    var maxQuota = Number(row[1]) || DEFAULT_MAX_QUOTA;
    var remaining = Number(row[2]);
    if (!Number.isFinite(remaining)) {
      remaining = 0;
    }

    var status = String(row[3] || 'ACTIVE').trim().toUpperCase();
    var isPriority = row[4] === true || String(row[4]).trim().toUpperCase() === 'TRUE';
    var reportCount = Number(row[5]) || 0;
    var createdAt = toTimeString_(row[6]);
    var lastUsedAt = toTimeString_(row[7]);

    rows.push({
      rowNumber: i + 2,
      code: code,
      max_quota: maxQuota,
      remaining: remaining,
      status: status,
      is_priority: isPriority,
      report_count: reportCount,
      created_at: createdAt,
      last_used_at: lastUsedAt,
    });
  }

  return rows;
}

function readAllFaqs_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return [];
  }

  const numCols = Math.min(Math.max(sheet.getLastColumn(), 4), 6);
  const values = sheet.getRange(2, 1, lastRow - 1, numCols).getValues();
  const list = [];

  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    var order = Number(row[0]);
    if (!Number.isFinite(order)) {
      order = i + 1;
    }
    var question = String(row[1] || '').trim();
    var answer = String(row[2] || '').trim();
    var enabledCell = row[3];
    var enabled =
      enabledCell === '' ||
      enabledCell === null ||
      enabledCell === undefined ||
      enabledCell === true ||
      String(enabledCell).trim().toUpperCase() === 'TRUE';

    var questionEn = numCols >= 5 ? String(row[4] || '').trim() : '';
    var answerEn = numCols >= 6 ? String(row[5] || '').trim() : '';

    if ((!question && !questionEn) || (!answer && !answerEn) || !enabled) {
      continue;
    }

    list.push({
      order: order,
      question: question || questionEn,
      answer: answer || answerEn,
      question_en: questionEn || question,
      answer_en: answerEn || answer,
    });
  }

  list.sort(function (a, b) {
    return a.order - b.order;
  });

  return list;
}

function readAllCountries_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return [];
  }

  const values = sheet.getRange(2, 1, lastRow - 1, COUNTRIES_HEADERS.length).getValues();
  const list = [];

  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    var code = String(row[0] || '').trim().toUpperCase();
    var visits = Number(row[1]) || 0;
    if (!/^[A-Z]{2}$/.test(code) || visits <= 0) {
      continue;
    }
    list.push({
      code: code,
      visits: visits,
      last_visit_at: toTimeString_(row[2]),
    });
  }

  list.sort(function (a, b) {
    if (b.visits !== a.visits) {
      return b.visits - a.visits;
    }
    return a.code.localeCompare(b.code);
  });

  return list;
}

function getTotalClaimedFromSheet_(statsSheet, codeRows) {
  const lastRow = statsSheet.getLastRow();
  if (lastRow >= 2) {
    const values = statsSheet.getRange(2, 1, lastRow - 1, STATS_HEADERS.length).getValues();
    for (var i = 0; i < values.length; i++) {
      if (String(values[i][0] || '').trim() === 'total_claimed') {
        var val = Number(values[i][1]);
        if (Number.isFinite(val) && val >= 0) {
          return val;
        }
      }
    }
  }

  var inferred = 0;
  for (var j = 0; j < codeRows.length; j++) {
    inferred += Math.max(0, codeRows[j].max_quota - codeRows[j].remaining);
  }
  return inferred;
}

function incrementTotalClaimedInSheet_(statsSheet, codeRows, readableTime) {
  const current = getTotalClaimedFromSheet_(statsSheet, codeRows);
  const nextVal = current + 1;
  const lastRow = statsSheet.getLastRow();

  if (lastRow >= 2) {
    const keys = statsSheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < keys.length; i++) {
      if (String(keys[i][0] || '').trim() === 'total_claimed') {
        statsSheet.getRange(i + 2, 2).setValue(nextVal);
        statsSheet.getRange(i + 2, 3).setNumberFormat('@').setValue(readableTime);
        return;
      }
    }
  }

  const appendRow = Math.max(2, lastRow + 1);
  statsSheet.getRange(appendRow, 1, 1, 3).setValues([['total_claimed', nextVal, readableTime]]);
  statsSheet.getRange(appendRow, 3).setNumberFormat('@');
}

function buildStatusResponse_(codesSheet, statsSheet, faqSheet, countriesSheet, tz) {
  const rows = readAllCodes_(codesSheet);
  const faqs = readAllFaqs_(faqSheet);
  const countries = readAllCountries_(countriesSheet);
  const todayStr = safeFormatDate_(new Date(), tz, 'yyyy-MM-dd');

  var todaySubmitted = 0;
  var activeList = [];
  var totalRemaining = 0;

  for (var i = 0; i < rows.length; i++) {
    var item = rows[i];

    var createdMs = parseTimestamp_(item.created_at);
    if (createdMs > 0) {
      var itemDay = safeFormatDate_(new Date(createdMs), tz, 'yyyy-MM-dd');
      if (itemDay === todayStr) {
        todaySubmitted++;
      }
    }

    if (item.status === 'ACTIVE' && item.remaining > 0) {
      activeList.push(item);
      totalRemaining += item.remaining;
    }
  }

  activeList.sort(function (a, b) {
    var aPriorityFresh = a.is_priority && !a.last_used_at ? 1 : 0;
    var bPriorityFresh = b.is_priority && !b.last_used_at ? 1 : 0;
    if (aPriorityFresh !== bPriorityFresh) {
      return bPriorityFresh - aPriorityFresh;
    }

    var aLastUsed = parseTimestamp_(a.last_used_at);
    var bLastUsed = parseTimestamp_(b.last_used_at);
    if (aLastUsed !== bLastUsed) {
      return aLastUsed - bLastUsed;
    }

    var aCreated = parseTimestamp_(a.created_at);
    var bCreated = parseTimestamp_(b.created_at);
    return aCreated - bCreated;
  });

  const queue = activeList.map(function (item, idx) {
    return {
      code: item.code,
      max_quota: item.max_quota,
      remaining: item.remaining,
      status: item.status,
      is_priority: item.is_priority,
      report_count: item.report_count,
      created_at: item.created_at,
      last_used_at: item.last_used_at,
      position: idx + 1,
      estimated_minutes: idx === 0 ? 0 : idx * 3,
    };
  });

  const totalClaimed = getTotalClaimedFromSheet_(statsSheet, rows);

  return {
    ok: true,
    version: APP_VERSION,
    currentCode: queue.length > 0 ? queue[0] : null,
    queue: queue,
    stats: {
      totalClaimed: totalClaimed,
      todaySubmitted: todaySubmitted,
      activeCount: queue.length,
      totalRemaining: totalRemaining,
    },
    faqs: faqs,
    countries: countries,
  };
}

function resolveClientReadableTime_(clientTime, tz) {
  var raw = String(clientTime || '').trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} \(UTC[+-]\d{1,2}(?::\d{2})?\)$/.test(raw)) {
    return raw;
  }
  return formatServerReadableTime_(new Date(), tz);
}

function formatServerReadableTime_(date, tz) {
  var safeTz = sanitizeTimeZone_(tz);
  var datePart = safeFormatDate_(date, safeTz, 'yyyy-MM-dd HH:mm:ss');
  var rawOffset = safeFormatDate_(date, safeTz, 'XXX');
  var utcLabel = 'UTC+0';
  if (rawOffset && rawOffset !== 'Z') {
    var match = /^([+-])(\d{2}):(\d{2})$/.exec(rawOffset);
    if (match) {
      var sign = match[1];
      var hrs = String(Number(match[2]));
      var mins = match[3];
      utcLabel = mins === '00' ? 'UTC' + sign + hrs : 'UTC' + sign + hrs + ':' + mins;
    }
  }
  return datePart + ' (' + utcLabel + ')';
}

function sanitizeTimeZone_(tz) {
  var candidate = String(tz || '').trim();
  if (!candidate || candidate.length > 60) {
    return DEFAULT_TIMEZONE;
  }
  try {
    Utilities.formatDate(new Date(), candidate, 'yyyy-MM-dd');
    return candidate;
  } catch (_) {
    return DEFAULT_TIMEZONE;
  }
}

function safeFormatDate_(date, tz, pattern) {
  try {
    return Utilities.formatDate(date, tz, pattern);
  } catch (_) {
    return Utilities.formatDate(date, DEFAULT_TIMEZONE, pattern);
  }
}

function normalizeLang_(lang) {
  return String(lang || '').trim().toLowerCase() === 'en' ? 'en' : 'zh';
}

function normalizeCode_(value) {
  return String(value === null || value === undefined ? '' : value)
    .trim()
    .toUpperCase();
}

function isValidCodeFormat_(code) {
  return /^[A-Z0-9]{6}$/.test(code);
}

function toTimeString_(val) {
  if (!val) {
    return '';
  }
  if (val instanceof Date) {
    return isNaN(val.getTime()) ? '' : formatServerReadableTime_(val, DEFAULT_TIMEZONE);
  }
  return String(val).trim();
}

function parseTimestamp_(timeStr) {
  if (!timeStr) {
    return 0;
  }
  var s = String(timeStr).trim();
  var readableMatch = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) \(UTC([+-])(\d{1,2})(?::(\d{2}))?\)$/.exec(s);
  if (readableMatch) {
    var datePart = readableMatch[1];
    var clockPart = readableMatch[2];
    var sign = readableMatch[3];
    var hrs = readableMatch[4].length === 1 ? '0' + readableMatch[4] : readableMatch[4];
    var mins = readableMatch[5] || '00';
    var isoConverted = datePart + 'T' + clockPart + sign + hrs + ':' + mins;
    var parsed = Date.parse(isoConverted);
    return isNaN(parsed) ? 0 : parsed;
  }

  var fallbackMs = Date.parse(s);
  return isNaN(fallbackMs) ? 0 : fallbackMs;
}

function jsonResponse_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
