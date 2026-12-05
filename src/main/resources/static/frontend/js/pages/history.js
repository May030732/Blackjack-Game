import {
    getHistory
} from "../api/history-api.js";

import {
    getAccountState,
    clearAccountState
} from "../common/auth-state.js";


// ==========================================
// 1. 基礎設定
// ==========================================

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

// 防止較早的請求覆蓋最新查詢結果。
let activeRequest = 0;


// ==========================================
// 2. 會員資料驗證
// ==========================================

function isMember(account) {

    return (
        account.mode === "member" &&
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


// ==========================================
// 3. 顯示會員資料
// ==========================================

function renderAccount(account) {

    const member = isMember(account);

    $("historyMemberName").textContent = member

        ? account.username

        : "會員貴賓專區";

    $("historyMemberUid").textContent = member

        ? `UID：${account.uid}`

        : "尚未取得會員資料";

    $("sidebarMemberName").textContent = member

        ? account.username

        : "—";

    $("sidebarMemberUid").textContent = member

        ? String(account.uid)

        : "—";

    $("playerName").value = member

        ? account.username

        : "";

    $("filterLabel").textContent = member

        ? `個人紀錄 · UID-${account.uid}`

        : "尚未取得會員資料";

    $("searchButton").disabled = !member;

}


// ==========================================
// 4. 資料格式化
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

    return (
        Number(value) > 0 ? "+" : ""
    ) + format(value);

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
// 5. 建立表格欄位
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
// 6. 顯示點數與爆牌
// ==========================================

function score(row, value) {

    const td = cell(row, "");

    const badge = document.createElement("span");

    badge.className = "score";

    badge.textContent = format(value);

    if (
        numeric(value) &&
        Number(value) > 21
    ) {

        badge.classList.add("bust");

        const label = document.createElement("small");

        label.className = "bust-label";

        label.textContent = "爆牌 Bust";

        td.append(badge, label);

    } else {

        if (
            numeric(value) &&
            Number(value) === 21
        ) {

            badge.classList.add("twenty-one");

        }

        td.append(badge);

    }

}


// ==========================================
// 7. 動態產生個人歷史紀錄
// ==========================================

function renderRows(records) {

    const fragment =
        document.createDocumentFragment();

    for (const record of records) {

        const row = document.createElement("tr");

        // 紀錄 ID

        cell(

            row,

            record.id == null

                ? "—"

                : `#${record.id}`

        );


        // 玩家 UID

        cell(

            row,

            record.uid == null

                ? "—"

                : `UID-${record.uid}`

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

        const badge =
            document.createElement("span");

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

        cell(

            row,

            dateTime(record.playedAt)

        );

        fragment.append(row);

    }

    $("historyTableBody").replaceChildren(fragment);

}


// ==========================================
// 8. 個人統計資訊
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

    $("roundCount").textContent =
        format(totalRounds);


    // 歷史勝率

    const wins = records.filter(

        record => record.result === "PLAYER_WIN"

    ).length;

    $("winRate").textContent =

        totalRounds > 0

            ? (wins / totalRounds * 100)
                .toFixed(1) + "%"

            : "—";


    // 檢查籌碼變動資料是否完整

    const complete = records.every(

        record => numeric(record.chipChange)

    );

    if (!complete) {

        netProfit.textContent = "—";

        return;

    }


    // 累計籌碼淨變動

    const totalChange = records.reduce(

        (sum, record) =>
            sum + Number(record.chipChange),

        0

    );

    netProfit.textContent = signed(totalChange);


    // 籌碼變動顏色

    if (totalChange > 0) {

        netProfit.classList.add("chip-positive");

    } else if (totalChange < 0) {

        netProfit.classList.add("chip-negative");

    } else {

        netProfit.classList.add("chip-zero");

    }

}


// ==========================================
// 9. 例外狀態設定
// ==========================================

const states = {

    loading: [

        "hourglass_top",

        "正在載入個人歷史紀錄",

        "請稍候。",

        ""

    ],

    empty: [

        "folder_off",

        "目前沒有歷史對局紀錄",

        "完成會員對局後，即可查看已儲存的遊戲紀錄。",

        ""

    ],

    unauthorized: [

        "lock",

        "請先登入會員",

        "目前尚未取得有效的會員顯示資料。",

        "前往登入"

    ],

    expired: [

        "lock_clock",

        "登入狀態已失效",

        "請重新登入會員後，再查詢個人歷史紀錄。",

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

        "無法載入個人歷史紀錄",

        "請確認後端服務與登入狀態，再重新查詢。",

        "重新查詢 (RETRY)"

    ]

};


// ==========================================
// 10. 切換例外畫面
// ==========================================

function showState(state) {

    const panel = $("statePanel");

    const button = $("stateAction");

    panel.hidden = state === "normal";

    panel.dataset.state = state;

    // 清除先前的按鈕事件。
    button.onclick = null;

    if (state === "normal") {

        button.hidden = true;

        return;

    }

    const [
        icon,
        title,
        message,
        action
    ] = states[state];

    $("stateIcon").textContent = icon;

    $("stateTitle").textContent = title;

    $("stateMessage").textContent = message;

    button.textContent = action;

    button.hidden = !action;


    if (
        state === "unauthorized" ||
        state === "expired"
    ) {

        button.onclick = () => {

            window.location.assign("./login.html");

        };

    } else if (state === "error") {

        button.onclick = () => {

            loadHistory();

        };

    }

}


// ==========================================
// 11. 清除目前顯示資料
// ==========================================

function resetHistoryView() {

    $("historyTableBody").replaceChildren();

    $("syncTime").textContent = "—";

    renderSummary(null);

}


// ==========================================
// 12. 呼叫個人歷史紀錄 API
// ==========================================

async function loadHistory() {

    const request = ++activeRequest;

    const account = getAccountState();

    renderAccount(account);

    resetHistoryView();


    // 訪客或未知身分不發送歷史查詢請求。

    if (!isMember(account)) {

        $("recordCountLabel").textContent =
            "請先登入會員";

        $("searchButton").disabled = true;

        showState("unauthorized");

        return;

    }


    // 顯示載入狀態。

    $("recordCountLabel").textContent =
        "正在載入個人歷史紀錄…";

    $("searchButton").disabled = true;

    showState("loading");


    try {

        // 使用既有的 History API 模組。
        // GET /api/history/search?name=會員名稱

        const records = await getHistory(
            account.username
        );


        // 忽略過期請求。

        if (request !== activeRequest) {

            return;

        }


        // 查詢期間若會員顯示資料改變，
        // 重新取得目前會員資料。

        if (!isSameMember(account)) {

            loadHistory();

            return;

        }


        // 確認後端回傳資料格式。

        if (!Array.isArray(records)) {

            throw new Error(
                "歷史紀錄格式錯誤"
            );

        }


        // 只保留目前會員 UID 的資料。
        // 不以玩家名稱的模糊搜尋結果直接顯示。

        const personalRecords = records.filter(

            record => record?.uid === account.uid

        );


        // 更新個人歷史紀錄表格。

        renderRows(personalRecords);


        // 更新個人統計資訊。

        renderSummary(personalRecords);


        // 更新紀錄筆數。

        $("recordCountLabel").textContent =

            `目前顯示個人歷史紀錄：${format(personalRecords.length)} 筆`;


        // 更新同步時間。

        $("syncTime").textContent =

            new Date().toLocaleString("zh-TW", {

                hour12: false

            });


        // 判斷畫面狀態。

        if (personalRecords.length > 0) {

            showState("normal");

        } else {

            showState("empty");

        }


    } catch (error) {

        if (request !== activeRequest) {

            return;

        }

        if (!isSameMember(account)) {

            loadHistory();

            return;

        }

        console.error(
            "個人歷史紀錄載入失敗：",
            error
        );


        // HTTP 401：登入驗證失敗。

        if (error?.status === 401) {

            clearAccountState();

            renderAccount(getAccountState());

            resetHistoryView();

            $("recordCountLabel").textContent =
                "登入狀態已失效";

            showState("expired");

            return;

        }


        // HTTP 403：沒有查詢權限。

        if (error?.status === 403) {

            $("recordCountLabel").textContent =
                "沒有歷史紀錄查詢權限";

            showState("forbidden");

            return;

        }


        // 其他 API 或連線錯誤。

        $("recordCountLabel").textContent =
            "載入失敗";

        showState("error");


    } finally {

        // 僅由最新請求恢復按鈕狀態。

        if (request === activeRequest) {

            $("searchButton").disabled =
                !isMember(getAccountState());

        }

    }

}


// ==========================================
// 13. 事件監聽
// ==========================================

// 重新整理目前會員的歷史紀錄。
// 不從輸入框取得其他玩家名稱。

$("searchForm").addEventListener(

    "submit",

    event => {

        event.preventDefault();

        loadHistory();

    }

);


// 從瀏覽器上一頁或下一頁恢復時，
// 避免顯示先前帳戶的快取資料。

window.addEventListener(

    "pageshow",

    event => {

        if (event.persisted) {

            loadHistory();

        }

    }

);


// ==========================================
// 14. 頁面初始化
// ==========================================

loadHistory();
