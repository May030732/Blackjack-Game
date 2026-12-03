
// ==========================================
// 1. API 與基礎設定
// ==========================================

const API_URL = "/api/history";

const $ = id => document.getElementById(id);

const number = new Intl.NumberFormat("zh-TW");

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

// 防止較早的請求覆蓋最新搜尋結果
let activeRequest = 0;

// 記錄上一次搜尋條件
let lastQuery = "";


// ==========================================
// 2. 資料格式化
// ==========================================

function numeric(value) {
    return (
        value !== null &&
        value !== undefined &&
        value !== "" &&
        Number.isFinite(Number(value))
    );
}

function format(value) {
    return numeric(value)
        ? number.format(Number(value))
        : "—";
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

    return String(value)
        .replace("T", " ")
        .replace(/-/g, "/")
        .slice(0, 19);
}


// ==========================================
// 3. 建立表格欄位
// ==========================================

function cell(row, value, className = "") {

    const td = document.createElement("td");

    td.textContent = value ?? "—";

    if (className) {
        td.className = className;
    }

    row.append(td);

    return td;
}


// ==========================================
// 4. 顯示點數與爆牌
// ==========================================

function score(row, value) {

    const td = cell(row, "");

    const badge = document.createElement("span");

    badge.className = "score";
    badge.textContent = format(value);

    if (numeric(value) && Number(value) > 21) {

        badge.classList.add("bust");

        const label = document.createElement("small");

        label.className = "bust-label";
        label.textContent = "爆牌 Bust";

        td.append(badge, label);

    } else {

        if (numeric(value) && Number(value) === 21) {
            badge.classList.add("twenty-one");
        }

        td.append(badge);
    }
}


// ==========================================
// 5. 動態產生歷史紀錄
// ==========================================

function renderRows(records) {

    const fragment = document.createDocumentFragment();

    for (const record of records) {

        const row = document.createElement("tr");

        // 紀錄 ID
        cell(
            row,
            record.id == null ? "—" : `#${record.id}`
        );

        // 玩家 UID
        cell(
            row,
            record.uid == null ? "—" : `UID-${record.uid}`
        );

        // 玩家姓名
        cell(row, record.playerName);

        // 下注金額
        cell(
            row,
            numeric(record.betAmount)
                ? `₮ ${format(record.betAmount)}`
                : "—"
        );

        // 玩家點數
        score(row, record.playerScore);

        // 莊家點數
        score(row, record.dealerScore);

        // 遊戲結果
        const result = cell(row, "");

        const badge = document.createElement("span");

        badge.className =
            `result ${classes[record.result] ?? ""}`;

        badge.textContent =
            labels[record.result] ??
            record.result ??
            "—";

        result.append(badge);

        // 籌碼變化
        const change = Number(record.chipChange);

        let chipClass = "";

        if (numeric(record.chipChange)) {

            if (change > 0) {
                chipClass = "chip-positive";

            } else if (change < 0) {
                chipClass = "chip-negative";

            } else {
                chipClass = "chip-zero";
            }
        }

        cell(
            row,
            signed(record.chipChange),
            chipClass
        );

        // 遊戲時間
        cell(row, dateTime(record.playedAt));

        fragment.append(row);
    }

    $("historyTableBody").replaceChildren(fragment);
}


// ==========================================
// 6. 統計資訊
// ==========================================

function renderSummary(records) {

    const netProfit = $("netProfit");

    netProfit.classList.remove(
        "chip-positive",
        "chip-negative",
        "chip-zero"
    );

    // 尚未取得資料
    if (!Array.isArray(records)) {

        $("roundCount").textContent = "—";
        $("winRate").textContent = "—";
        netProfit.textContent = "—";

        return;
    }

    // 總對戰局數
    const totalRounds = records.length;

    $("roundCount").textContent = format(totalRounds);

    // 勝率
    const wins = records.filter(
        record => record.result === "PLAYER_WIN"
    ).length;

    $("winRate").textContent = totalRounds > 0
        ? (wins / totalRounds * 100).toFixed(1) + "%"
        : "—";

    // 累計籌碼淨變動
    const complete = records.every(
        record => numeric(record.chipChange)
    );

    if (!complete) {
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


// ==========================================
// 7. 例外狀態設定
// ==========================================

const states = {

    loading: [
        "hourglass_top",
        "正在載入歷史對局資料",
        "請稍候。",
        ""
    ],

    empty: [
        "folder_off",
        "目前沒有歷史對局紀錄",
        "加入牌桌並完成對局後，即可查看已儲存的紀錄。",
        ""
    ],

    no_result: [
        "search_off",
        "查無符合條件的紀錄",
        "請確認玩家姓名，或恢復全部紀錄。",
        "恢復所有名單"
    ],

    error: [
        "cloud_off",
        "無法載入歷史對局資料",
        "請確認後端服務與登入狀態，再重新查詢。",
        "重新查詢 (RETRY)"
    ]
};


// ==========================================
// 8. 切換例外畫面
// ==========================================

function showState(state) {

    const panel = $("statePanel");

    panel.hidden = state === "normal";
    panel.dataset.state = state;

    if (state === "normal") {
        return;
    }

    const [icon, title, message, action] = states[state];

    $("stateIcon").textContent = icon;
    $("stateTitle").textContent = title;
    $("stateMessage").textContent = message;

    const button = $("stateAction");

    button.textContent = action;
    button.hidden = !action;

    button.onclick = state === "no_result"
        ? clearSearch
        : () => loadHistory(lastQuery);
}


// ==========================================
// 9. 呼叫後端歷史紀錄 API
// ==========================================

async function loadHistory(name = "") {

    const request = ++activeRequest;

    lastQuery = name;

    $("filterLabel").textContent = name
        ? `玩家：${name}`
        : "全部紀錄";

    $("recordCountLabel").textContent = "正在載入紀錄…";

    $("syncTime").textContent = "—";

    $("historyTableBody").replaceChildren();

    renderSummary(null);

    showState("loading");

    try {

        const url = name
            ? `${API_URL}/search?name=${encodeURIComponent(name)}`
            : API_URL;

        const response = await fetch(url, {
            credentials: "include"
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const records = await response.json();

        if (!Array.isArray(records)) {
            throw new Error("歷史紀錄格式錯誤");
        }

        // 忽略過期請求
        if (request !== activeRequest) {
            return;
        }

        // 更新表格
        renderRows(records);

        // 更新統計資訊
        renderSummary(records);

        // 更新紀錄筆數
        $("recordCountLabel").textContent =
            `目前顯示查詢結果：${format(records.length)} 筆紀錄`;

        // 更新同步時間
        $("syncTime").textContent =
            new Date().toLocaleString("zh-TW", {
                hour12: false
            });

        // 判斷畫面狀態
        if (records.length > 0) {

            showState("normal");

        } else if (name) {

            showState("no_result");

        } else {

            showState("empty");
        }

    } catch (error) {

        if (request !== activeRequest) {
            return;
        }

        console.error(error);

        $("recordCountLabel").textContent = "載入失敗";

        showState("error");
    }
}


// ==========================================
// 10. 清除搜尋
// ==========================================

function clearSearch() {

    $("playerName").value = "";

    loadHistory();
}


// ==========================================
// 11. 事件監聽
// ==========================================

$("searchForm").addEventListener("submit", event => {

    event.preventDefault();

    const name = $("playerName").value.trim();

    loadHistory(name);
});

$("allButton").addEventListener(
    "click",
    clearSearch
);


// ==========================================
// 12. 頁面初始化
// ==========================================

loadHistory();
