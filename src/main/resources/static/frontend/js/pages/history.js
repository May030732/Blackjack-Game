import { setStatus } from "../common/ui.js";
import { getHistory } from "../api/history-api.js";

const form = document.querySelector("#history-search");
const results = document.querySelector("table.history-table tbody");
const retryButton = document.querySelector("[data-history-retry]");

const totalLabel = document.querySelector("[data-history-total]");
const winRateLabel = document.querySelector("[data-history-win-rate]");
const chipChangeLabel = document.querySelector("[data-history-chip-change]");

const resultLabels = {
  PLAYER_WIN: "玩家勝",
  DEALER_WIN: "莊家勝",
  PUSH: "平手",
};

const playedAtFormatter = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Taipei",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

let lastQuery = "";
let latestRequest = 0;

function formatPlayedAt(value) {
  if (typeof value !== "string" || !value.trim()) return "—";

  // 將 SQLite 的日期與時間分隔符轉成 ISO 格式。
  const timestamp = value.trim().replace(" ", "T");
  const hasTimeZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp);

  // 沒有時區的舊紀錄按 UTC 解析，再顯示為台灣時間。
  const date = new Date(hasTimeZone ? timestamp : `${timestamp}Z`);

  return Number.isNaN(date.getTime())
    ? value
    : playedAtFormatter.format(date);
}

function showTableMessage(message) {
  const row = document.createElement("tr");
  const cell = row.insertCell();

  cell.colSpan = 7;
  cell.className = "p-5 text-center text-on-surface-variant";
  cell.textContent = message;

  results.replaceChildren(row);
}

function renderRecords(records) {
  const rows = document.createDocumentFragment();

  for (const record of records) {
    const row = document.createElement("tr");

    // 順序和 history.html 的七個表頭相同。
    const values = [
      record.id,
      record.playerName,
      record.betAmount,
      record.playerScore,
      record.dealerScore,
      resultLabels[record.result] ?? record.result,
      formatPlayedAt(record.playedAt),
    ];

    for (const value of values) {
      const cell = row.insertCell();
      cell.className = "p-4";
      cell.textContent = value ?? "—";
    }

    rows.append(row);
  }

  results.replaceChildren(rows);
}

function renderHistoryStats(records = null) {
  if (!totalLabel || !winRateLabel || !chipChangeLabel) return;

  if (records === null) {
    totalLabel.textContent = "—";
    winRateLabel.textContent = "—";
    chipChangeLabel.textContent = "—";
    return;
  }

  const total = records.length;
  const wins = records.filter((record) => record.result === "PLAYER_WIN").length;

  totalLabel.textContent = String(total);
  // 分母是查詢結果的全部局數，包含平手。
  winRateLabel.textContent = total === 0
    ? "—"
    : `${((wins / total) * 100).toFixed(1)}%`;

  // 如果有紀錄缺少籌碼變化，就顯示 —，避免把缺值當作 0。
  if (records.some((record) => !Number.isFinite(record.chipChange))) {
    chipChangeLabel.textContent = "—";
    return;
  }

  const chipChange = records.reduce((sum, record) => sum + record.chipChange, 0);
  chipChangeLabel.textContent = chipChange > 0 ? `+${chipChange}` : String(chipChange);
}

async function loadHistory(query = "") {
  if (!results) return;

  lastQuery = query;
  const requestId = ++latestRequest;
  renderHistoryStats();
  showTableMessage("正在載入歷史紀錄…");

  try {
    const records = await getHistory(query);
    if (requestId !== latestRequest) return;

    if (!Array.isArray(records)) {
      throw new Error("歷史紀錄 API 回傳格式不正確。");
    }

    if (records.length === 0) {
      showTableMessage("目前沒有符合的對局紀錄。");
    } else {
      renderRecords(records);
    }

    renderHistoryStats(records);
    setStatus(`查詢完成，共 ${records.length} 筆紀錄。`, "info");
  } catch (error) {
    if (requestId !== latestRequest) return;

    renderHistoryStats();
    showTableMessage("無法載入歷史紀錄。");
    setStatus(error.message || "請稍後再試。", "error");
  }
}

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = String(new FormData(form).get("query") ?? "").trim();
  loadHistory(query);
});

retryButton?.addEventListener("click", () => {
  loadHistory(lastQuery);
});

loadHistory();