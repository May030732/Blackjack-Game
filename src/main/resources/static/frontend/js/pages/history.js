import {
    getAccountState,
    clearAccountState
} from "../common/auth-state.js";

const $ = id => document.getElementById(id);
const number = new Intl.NumberFormat("zh-TW");
const playerNameInput = $("playerName");

const labels = {
    PLAYER_WIN: "勝利",
    DEALER_WIN: "失敗",
    PUSH: "平手 (Push)"
};

const classes = {
    PLAYER_WIN: "result-win",
    DEALER_WIN: "result-lose",
    PUSH: "result-push"
};

const taipeiDateTimeFormatter = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
});

// 防止較早的請求覆蓋最新的查詢結果。
let activeRequest = 0;

// 會員資料顯示。
function isMember(account) {
    return (
        account?.mode === "member" &&
        typeof account.username === "string" &&
        account.username.trim() !== "" &&
        Number.isSafeInteger(account.uid)
    );
}

function isSameMember(account) {
    const current = getAccountState();

    return (
        isMember(current) &&
        current.uid === account.uid &&
        current.username === account.username
    );
}

function renderAccount(account) {
    const member = isMember(account);

    $("historyMemberName").textContent = member
        ? account.username
        : "會員貴賓專區";

    $("historyMemberUid").textContent = member
        ? `UID：${account.uid}`
        : "尚未取得會員資料";

    $("sidebarMemberName").textContent = member ? account.username : "—";
    $("sidebarMemberUid").textContent = member ? String(account.uid) : "—";

    playerNameInput.disabled = !member;
    $("searchButton").disabled = !member;
}

// 金額、籌碼和時間格式。
function numeric(value) {
    return (
        value !== null &&
        value !== undefined &&
        value !== "" &&
        Number.isFinite(Number(value))
    );
}

function format(value) {
    return numeric(value) ? number.format(Number(value)) : "—";
}

function signed(value) {
    if (!numeric(value)) {
        return "—";
    }

    return (Number(value) > 0 ? "+" : "") + format(value);
}

function dateTime(value) {
    if (!value) {
        return "—";
    }

    // SQLite 的 CURRENT_TIMESTAMP 使用 UTC，缺少時區標記時補上 Z。
    const timestamp = String(value).trim().replace(" ", "T");
    const hasTimeZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp);
    const date = new Date(hasTimeZone ? timestamp : `${timestamp}Z`);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return taipeiDateTimeFormatter.format(date).replace(/-/g, "/");
}

// 建立表格欄位，使用 textContent 顯示資料。
function cell(row, value, className = "") {
    const td = document.createElement("td");
    td.textContent = value ?? "—";

    if (className) {
        td.className = className;
    }

    row.append(td);
    return td;
}

function score(row, value) {
    const td = cell(row, "");
    const badge = document.createElement("span");

    badge.className = "score";
    badge.textContent = format(value);
    td.append(badge);

    if (numeric(value) && Number(value) > 21) {
        badge.classList.add("bust");

        const label = document.createElement("small");
        label.className = "bust-label";
        label.textContent = "爆牌 Bust";
        td.append(label);
    } else if (numeric(value) && Number(value) === 21) {
        badge.classList.add("twenty-one");
    }
}

function renderRows(records) {
    const fragment = document.createDocumentFragment();

    for (const record of records) {
        const row = document.createElement("tr");

        cell(row, record.id == null ? "—" : `#${record.id}`);
        cell(row, record.uid == null ? "—" : `UID-${record.uid}`);
        cell(row, record.playerName);

        cell(
            row,
            numeric(record.betAmount) ? `₮ ${format(record.betAmount)}` : "—"
        );

        score(row, record.playerScore);
        score(row, record.dealerScore);

        const result = cell(row, "");
        const badge = document.createElement("span");
        badge.className = `result ${classes[record.result] ?? ""}`;
        badge.textContent = labels[record.result] ?? record.result ?? "—";
        result.append(badge);

        let chipClass = "";

        if (numeric(record.chipChange)) {
            const change = Number(record.chipChange);

            if (change > 0) {
                chipClass = "chip-positive";
            } else if (change < 0) {
                chipClass = "chip-negative";
            } else {
                chipClass = "chip-zero";
            }
        }

        cell(row, signed(record.chipChange), chipClass);
        cell(row, dateTime(record.playedAt));
        fragment.append(row);
    }

    $("historyTableBody").replaceChildren(fragment);
}

// 統計目前顯示的紀錄，平手也計入總局數。
function renderSummary(records) {
    const netProfit = $("netProfit");
    netProfit.classList.remove("chip-positive", "chip-negative", "chip-zero");

    if (!Array.isArray(records)) {
        $("roundCount").textContent = "—";
        $("winRate").textContent = "—";
        netProfit.textContent = "—";
        return;
    }

    const totalRounds = records.length;
    $("roundCount").textContent = format(totalRounds);

    const wins = records.filter(record => record.result === "PLAYER_WIN").length;
    $("winRate").textContent = totalRounds > 0
        ? `${(wins / totalRounds * 100).toFixed(1)}%`
        : "—";

    if (!records.every(record => numeric(record.chipChange))) {
        netProfit.textContent = "—";
        return;
    }

    const totalChange = records.reduce(
        (sum, record) => sum + Number(record.chipChange),
        0
    );

    netProfit.textContent = signed(totalChange);

    if (totalChange > 0) {
        netProfit.classList.add("chip-positive");
    } else if (totalChange < 0) {
        netProfit.classList.add("chip-negative");
    } else {
        netProfit.classList.add("chip-zero");
    }
}

const states = {
    loading: [
        "hourglass_top",
        "正在載入歷史紀錄",
        "請稍候。",
        ""
    ],
    empty: [
        "folder_off",
        "目前沒有歷史對局紀錄",
        "完成會員對局後，即可查看已儲存的遊戲紀錄。",
        ""
    ],
    noResults: [
        "search_off",
        "找不到符合的對局紀錄",
        "請確認輸入的是完整的玩家名稱。",
        ""
    ],
    unauthorized: [
        "lock",
        "請先登入會員",
        "登入後即可查看歷史對局紀錄。",
        "前往登入"
    ],
    expired: [
        "lock_clock",
        "登入狀態已失效",
        "請重新登入後再查看歷史紀錄。",
        "重新登入"
    ],
    forbidden: [
        "lock",
        "無法存取歷史紀錄",
        "伺服器拒絕本次查詢，請確認會員權限。",
        ""
    ],
    error: [
        "cloud_off",
        "無法載入歷史紀錄",
        "請確認後端服務與登入狀態，再重新查詢。",
        "重新查詢"
    ]
};

function showState(state, playerName = "") {
    const panel = $("statePanel");
    const button = $("stateAction");

    panel.hidden = state === "normal";
    panel.dataset.state = state;
    button.onclick = null;

    if (state === "normal") {
        button.hidden = true;
        return;
    }

    const [icon, title, message, action] = states[state];

    $("stateIcon").textContent = icon;
    $("stateTitle").textContent = title;
    $("stateMessage").textContent = message;
    button.textContent = action;
    button.hidden = !action;

    if (state === "unauthorized" || state === "expired") {
        button.onclick = () => window.location.assign("./login.html");
    } else if (state === "error") {
        button.onclick = () => loadHistory(playerName);
    }
}

function resetHistoryView() {
    $("historyTableBody").replaceChildren();
    $("syncTime").textContent = "—";
    renderSummary(null);
}

// 未指定玩家名稱時載入全部紀錄，有名稱時呼叫查詢 API。
async function loadHistory(playerName = "") {
    const request = ++activeRequest;
    const account = getAccountState();

    renderAccount(account);
    resetHistoryView();

    if (!isMember(account)) {
        $("filterLabel").textContent = "請先登入會員";
        $("recordCountLabel").textContent = "請先登入會員";
        showState("unauthorized");
        return;
    }

    $("filterLabel").textContent = playerName || "全部會員";
    $("recordCountLabel").textContent = "正在載入歷史紀錄…";
    $("searchButton").disabled = true;
    showState("loading");

    try {
        const url = playerName
            ? `/api/history/search?${new URLSearchParams({ name: playerName })}`
            : "/api/history";

        const response = await fetch(url, {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (request !== activeRequest) {
            return;
        }

        if (!isSameMember(account)) {
            playerNameInput.value = "";
            loadHistory();
            return;
        }

        if (response.status === 401) {
            clearAccountState();
            playerNameInput.value = "";
            renderAccount(getAccountState());
            $("filterLabel").textContent = "請重新登入";
            $("recordCountLabel").textContent = "登入狀態已失效";
            showState("expired");
            return;
        }

        if (response.status === 403) {
            $("recordCountLabel").textContent = "沒有歷史紀錄查詢權限";
            showState("forbidden");
            return;
        }

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const records = await response.json();

        if (request !== activeRequest) {
            return;
        }

        if (!isSameMember(account)) {
            playerNameInput.value = "";
            loadHistory();
            return;
        }

        if (!Array.isArray(records)) {
            throw new Error("歷史紀錄格式錯誤");
        }

        renderRows(records);
        renderSummary(records);

        $("recordCountLabel").textContent =
            `目前顯示 ${format(records.length)} 筆對局紀錄`;

        $("syncTime").textContent = new Date().toLocaleString("zh-TW", {
            timeZone: "Asia/Taipei",
            hour12: false
        });

        if (records.length > 0) {
            showState("normal");
        } else {
            showState(playerName ? "noResults" : "empty");
        }
    } catch (error) {
        if (request !== activeRequest) {
            return;
        }

        if (!isSameMember(account)) {
            playerNameInput.value = "";
            loadHistory();
            return;
        }

        console.error("歷史紀錄載入失敗", error);
        $("recordCountLabel").textContent = "載入失敗";
        showState("error", playerName);
    } finally {
        if (request === activeRequest) {
            $("searchButton").disabled = !isMember(getAccountState());
        }
    }
}

playerNameInput.addEventListener("input", () => {
    playerNameInput.setCustomValidity("");
});

$("searchForm").addEventListener("submit", event => {
    event.preventDefault();

    const playerName = playerNameInput.value.trim();

    if (!playerName) {
        playerNameInput.setCustomValidity("請輸入完整玩家名稱。");
        playerNameInput.reportValidity();
        return;
    }

    loadHistory(playerName);
});

window.addEventListener("pageshow", event => {
    if (event.persisted) {
        playerNameInput.value = "";
        playerNameInput.setCustomValidity("");
        loadHistory();
    }
});

loadHistory();