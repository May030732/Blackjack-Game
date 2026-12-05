import {
    getAccountState,
    clearAccountState
} from "../common/auth-state.js";

import {
    closeModal
} from "../common/ui.js";

import {
    getHistory
} from "../api/history-api.js";


/* ========================================
   DOM HELPERS
   ======================================== */

const $ = (selector) =>
    document.querySelector(selector);


/* ========================================
   ACCOUNT DOM
   ======================================== */

const accountAvatar = $("[data-account-avatar]");

const accountName = $("[data-account-name]");

const accountBadge = $("[data-account-badge]");

const accountDescription = $(
    "[data-account-description]"
);

const accountUid = $("[data-account-uid]");

const accountChips = $("[data-account-chips]");

const accountWinRate = $(
    "[data-account-win-rate]"
);

const accountRounds = $("[data-account-rounds]");

const historyDescription = $(
    "[data-account-history-description]"
);

const historyButton = $("[data-account-history]");

const guestOption = $("[data-guest-option]");

const memberOption = $("[data-member-option]");

const accountNotice = $("[data-account-notice]");

const expiredModal = $("#session-expired-modal");

const gameTable = $("[data-game-table]");


/* ========================================
   ACCOUNT STATE
   ======================================== */

let sessionExpired = false;

// 防止舊的歷史查詢結果覆蓋新資料。
let historyRequest = 0;


/* ========================================
   ACCOUNT VALIDATION
   ======================================== */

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


/* ========================================
   HISTORY BUTTON
   ======================================== */

function updateHistoryButton(enabled) {

    historyButton.disabled = !enabled;

    historyButton.textContent = enabled
        ? "查詢"
        : "無法查詢";

}


/* ========================================
   MEMBER INFORMATION
   ======================================== */

function renderMember(account) {

    accountAvatar.textContent =
        account.username.charAt(0).toUpperCase() || "?";

    accountName.textContent =
        account.username;

    accountBadge.textContent =
        "MEMBER";

    accountDescription.textContent =
        "會員登入時取得的帳戶資料";

    accountUid.textContent =
        `UID：${account.uid}`;

    accountUid.hidden = false;

    guestOption.hidden = true;

    memberOption.hidden = false;

    historyDescription.textContent =
        "查看個人歷史對局紀錄";

    updateHistoryButton(true);

    accountNotice.textContent =
        "會員資料來自登入回應，目前尚無法重新驗證 Session。";

}


/* ========================================
   GUEST INFORMATION
   ======================================== */

function renderGuest() {

    accountAvatar.textContent = "G";

    accountName.textContent = "Guest";

    accountBadge.textContent = "訪客";

    accountDescription.textContent =
        "目前選擇訪客遊玩入口";

    accountUid.textContent = "";

    accountUid.hidden = true;

    guestOption.hidden = false;

    memberOption.hidden = true;

    historyDescription.textContent =
        "訪客介面不提供個人戰績查詢";

    updateHistoryButton(false);

    accountNotice.textContent =
        "目前無法確認伺服器是否仍保留會員 Session。";

}


/* ========================================
   UNKNOWN ACCOUNT
   ======================================== */

function renderUnknown() {

    accountAvatar.textContent = "?";

    accountName.textContent = "身分未確認";

    accountBadge.textContent = "UNKNOWN";

    accountDescription.textContent =
        "尚未取得會員顯示資料";

    accountUid.textContent = "";

    accountUid.hidden = true;

    guestOption.hidden = false;

    memberOption.hidden = true;

    historyDescription.textContent =
        "請登入會員以查詢歷史紀錄";

    updateHistoryButton(false);

    accountNotice.textContent =
        "請登入會員以取得帳戶顯示資料。";

}


/* ========================================
   RENDER ACCOUNT
   ======================================== */

export function renderAccountInformation() {

    // 使先前尚未完成的查詢失效。
    historyRequest++;

    const account = getAccountState();

    accountWinRate.textContent = "—";

    accountRounds.textContent = "—";

    if (sessionExpired) {

        renderUnknown();

        return;

    }

    if (isMember(account)) {

        renderMember(account);

    } else if (account.mode === "guest") {

        renderGuest();

    } else {

        renderUnknown();

    }

}


/* ========================================
   PERSONAL HISTORY STATISTICS
   ======================================== */

async function loadAccountStatistics() {

    const account = getAccountState();

    if (
        sessionExpired ||
        !isMember(account)
    ) {

        return;

    }

    const request = ++historyRequest;

    accountWinRate.textContent = "…";

    accountRounds.textContent = "…";

    try {

        // 使用目前會員名稱查詢後端紀錄。
        const records = await getHistory(
            account.username
        );

        if (
            request !== historyRequest ||
            sessionExpired ||
            !isSameMember(account)
        ) {

            return;

        }

        if (!Array.isArray(records)) {

            throw new Error(
                "歷史紀錄格式錯誤"
            );

        }

        // 使用 UID 精確比對目前會員。
        // 此處僅限制前端顯示，不是後端權限驗證。
        const personalRecords = records.filter(
            record => record?.uid === account.uid
        );

        const totalRounds =
            personalRecords.length;

        const wins = personalRecords.filter(
            record => record.result === "PLAYER_WIN"
        ).length;

        accountRounds.textContent =
            totalRounds.toLocaleString("zh-TW");

        accountWinRate.textContent =
            totalRounds > 0

                ? (wins / totalRounds * 100)
                    .toFixed(1) + "%"

                : "—";

        historyDescription.textContent =
            "查看個人歷史對局紀錄";

    } catch (error) {

        if (
            request !== historyRequest ||
            sessionExpired ||
            !isSameMember(account)
        ) {

            return;

        }

        // 若後端明確拒絕會員驗證，
        // 沿用原本登入失效處理。
        if (handleAccountError(error)) {

            return;

        }

        console.error(
            "會員歷史統計載入失敗：",
            error
        );

        accountWinRate.textContent = "—";

        accountRounds.textContent = "—";

        historyDescription.textContent =
            "統計暫時無法載入，可進入歷史頁面重新查詢";

    }

}


/* ========================================
   OPEN PERSONAL HISTORY
   ======================================== */

function openAccountHistory() {

    const account = getAccountState();

    if (
        sessionExpired ||
        !isMember(account)
    ) {

        return;

    }

    // 不在網址中傳遞會員名稱或 UID。
    // 歷史頁面自行取得目前會員顯示資料。
    window.location.assign("./history.html");

}


/* ========================================
   UPDATE CHIPS
   ======================================== */

// 只顯示 Game API 回傳的籌碼。
// 不使用歷史紀錄推算目前籌碼。

export function updateAccountChips(chips) {

    accountChips.textContent =
        Number.isSafeInteger(chips) &&
        chips >= 0

            ? chips.toLocaleString("zh-TW")

            : "—";

}


/* ========================================
   SESSION EXPIRED
   ======================================== */

export function isSessionExpired() {

    return sessionExpired;

}


export function showSessionExpired() {

    sessionExpired = true;

    clearAccountState();

    renderAccountInformation();

    // 關閉一般帳戶、設定及離開遊戲視窗。

    const modals = document.querySelectorAll(
        "[data-modal]:not([hidden])"
    );

    for (const modal of modals) {

        closeModal(modal);

    }

    // 登入失效時停止遊戲操作。

    gameTable.inert = true;

    expiredModal.hidden = false;

    expiredModal.setAttribute(
        "aria-hidden",
        "false"
    );

    expiredModal.querySelector("a")?.focus();

}


/* ========================================
   AUTHORIZATION ERROR
   ======================================== */

// 只有原先具有會員顯示資料，
// 且 API 明確回傳 HTTP 401 時，
// 才顯示重新登入視窗。

export function handleAccountError(error) {

    const account = getAccountState();

    if (
        account.mode === "member" &&
        error?.status === 401
    ) {

        showSessionExpired();

        return true;

    }

    return false;

}


/* ========================================
   INITIALIZATION
   ======================================== */

export function initializeGameAccount() {

    renderAccountInformation();

    updateAccountChips(null);

    // 歷史紀錄查詢按鈕。
    historyButton.addEventListener(
        "click",
        openAccountHistory
    );

    const accountButtons =
        document.querySelectorAll(
            '[data-modal-open="account-modal"]'
        );

    for (const button of accountButtons) {

        button.addEventListener(
            "click",
            () => {

                renderAccountInformation();

                loadAccountStatistics();

            }
        );

    }

}
