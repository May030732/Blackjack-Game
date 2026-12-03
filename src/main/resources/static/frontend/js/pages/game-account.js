
import {
    getAccountState,
    clearAccountState
} from "../common/auth-state.js";

import {
    closeModal
} from "../common/ui.js";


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

const guestOption = $("[data-guest-option]");

const memberOption = $("[data-member-option]");

const accountNotice = $("[data-account-notice]");

const expiredModal = $("#session-expired-modal");

const gameTable = $("[data-game-table]");


/* ========================================
   ACCOUNT STATE
   ======================================== */

let sessionExpired = false;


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
        "等待個人歷史紀錄服務";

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
        "目前無法取得個人歷史紀錄";

    accountNotice.textContent =
        "請登入會員以取得帳戶顯示資料。";

}


/* ========================================
   RENDER ACCOUNT
   ======================================== */

export function renderAccountInformation() {

    const account = getAccountState();

    accountWinRate.textContent = "—";

    accountRounds.textContent = "—";

    switch (account.mode) {

        case "member":

            renderMember(account);

            break;

        case "guest":

            renderGuest();

            break;

        default:

            renderUnknown();

    }

}


/* ========================================
   UPDATE CHIPS
   ======================================== */

// 只顯示 Game API 回傳的籌碼。
// 不自行計算或修改會員籌碼。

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
// 且遊戲 API 明確回傳 HTTP 401 時，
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

    const accountButtons =
        document.querySelectorAll(
            '[data-modal-open="account-modal"]'
        );

    for (const button of accountButtons) {

        button.addEventListener(
            "click",
            renderAccountInformation
        );

    }

}
