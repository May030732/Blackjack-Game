import {
    getAccountState,
    clearAccountState
} from "../common/auth-state.js";

import { closeModal } from "../common/ui.js";
import { getHistory } from "../api/history-api.js";

const $ = selector => document.querySelector(selector);

const accountAvatar = $("[data-account-avatar]");
const accountName = $("[data-account-name]");
const accountBadge = $("[data-account-badge]");
const accountDescription = $("[data-account-description]");
const accountUid = $("[data-account-uid]");
const accountChips = $("[data-account-chips]");
const accountWinRate = $("[data-account-win-rate]");
const accountRounds = $("[data-account-rounds]");
const historyDescription = $("[data-account-history-description]");
const historyButton = $("[data-account-history]");
const logoutButton = $("[data-account-logout]");
const guestOption = $("[data-guest-option]");
const memberOption = $("[data-member-option]");
const accountNotice = $("[data-account-notice]");
const expiredModal = $("#session-expired-modal");
const gameTable = $("[data-game-table]");

let sessionExpired = false;
let logoutPending = false;

// 防止舊的歷史查詢結果覆蓋新資料。
let historyRequest = 0;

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

function updateHistoryButton(enabled) {
    historyButton.disabled = !enabled;
    historyButton.textContent = enabled ? "查詢" : "無法查詢";
}

function renderMember(account) {
    accountAvatar.textContent =
        account.username.charAt(0).toUpperCase() || "?";

    accountName.textContent = account.username;
    accountBadge.textContent = "MEMBER";
    accountDescription.textContent = "會員登入時取得的帳戶資料";
    accountUid.textContent = `UID：${account.uid}`;
    accountUid.hidden = false;

    guestOption.hidden = true;
    memberOption.hidden = false;

    historyDescription.textContent = "查看個人歷史對局紀錄";
    updateHistoryButton(!logoutPending);

    accountNotice.textContent = logoutPending
        ? "正在登出會員…"
        : "你可以在這裡查詢個人戰績或登出帳戶。";
}

function renderGuest() {
    accountAvatar.textContent = "G";
    accountName.textContent = "Guest";
    accountBadge.textContent = "訪客";
    accountDescription.textContent = "目前選擇訪客遊玩入口";
    accountUid.textContent = "";
    accountUid.hidden = true;

    guestOption.hidden = false;
    memberOption.hidden = true;

    historyDescription.textContent = "訪客介面不提供個人戰績查詢";
    updateHistoryButton(false);

    accountNotice.textContent =
        "目前無法確認伺服器是否仍保留會員 Session。";
}

function renderUnknown() {
    accountAvatar.textContent = "?";
    accountName.textContent = "身分未確認";
    accountBadge.textContent = "UNKNOWN";
    accountDescription.textContent = "尚未取得會員顯示資料";
    accountUid.textContent = "";
    accountUid.hidden = true;

    guestOption.hidden = false;
    memberOption.hidden = true;

    historyDescription.textContent = "請登入會員以查詢歷史紀錄";
    updateHistoryButton(false);

    accountNotice.textContent = "請登入會員以取得帳戶顯示資料。";
}

export function renderAccountInformation() {
    // 使先前尚未完成的查詢失效。
    historyRequest++;

    const account = getAccountState();

    accountWinRate.textContent = "—";
    accountRounds.textContent = "—";

    if (logoutButton) {
        logoutButton.disabled =
            sessionExpired || logoutPending || !isMember(account);
    }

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

async function loadAccountStatistics() {
    const account = getAccountState();

    if (sessionExpired || logoutPending || !isMember(account)) {
        return;
    }

    const request = ++historyRequest;

    accountWinRate.textContent = "…";
    accountRounds.textContent = "…";

    try {
        const records = await getHistory(account.username);

        if (
            request !== historyRequest ||
            sessionExpired ||
            !isSameMember(account)
        ) {
            return;
        }

        if (!Array.isArray(records)) {
            throw new Error("歷史紀錄格式錯誤");
        }

        // 使用 UID 精確比對目前會員的顯示資料。
        const personalRecords = records.filter(
            record => record?.uid === account.uid
        );

        const totalRounds = personalRecords.length;
        const wins = personalRecords.filter(
            record => record.result === "PLAYER_WIN"
        ).length;

        accountRounds.textContent = totalRounds.toLocaleString("zh-TW");

        accountWinRate.textContent = totalRounds > 0
            ? (wins / totalRounds * 100).toFixed(1) + "%"
            : "—";

        historyDescription.textContent = "查看個人歷史對局紀錄";
    } catch (error) {
        if (
            request !== historyRequest ||
            sessionExpired ||
            !isSameMember(account)
        ) {
            return;
        }

        if (handleAccountError(error)) {
            return;
        }

        console.error("會員歷史統計載入失敗：", error);

        accountWinRate.textContent = "—";
        accountRounds.textContent = "—";
        historyDescription.textContent =
            "統計暫時無法載入，可進入歷史頁面重新查詢";
    }
}

function openAccountHistory() {
    const account = getAccountState();

    if (sessionExpired || logoutPending || !isMember(account)) {
        return;
    }

    window.location.assign("./history.html");
}

async function logoutAccount() {
    const account = getAccountState();

    if (sessionExpired || logoutPending || !isMember(account)) {
        return;
    }

    logoutPending = true;

    // 忽略登出前尚未完成的統計查詢。
    historyRequest++;

    logoutButton.disabled = true;
    logoutButton.textContent = "登出中…";
    updateHistoryButton(false);
    accountNotice.textContent = "正在登出會員…";

    try {
        const response = await fetch("/api/members/logout", {
            method: "POST",
            credentials: "same-origin"
        });

        if (!response.ok) {
            throw new Error(`登出 API 回傳 HTTP ${response.status}`);
        }
    } catch (error) {
        console.error("會員登出失敗：", error);

        logoutPending = false;
        logoutButton.textContent = "登出";
        renderAccountInformation();
        accountNotice.textContent = "登出失敗，請稍後再試。";
        return;
    }

    // 後端登出成功後，清除瀏覽器保存的會員資料。
    clearAccountState();

    // 取代目前的遊戲頁紀錄，避免按上一頁回到這個帳戶視窗。
    window.location.replace("./index.html");
}

export function updateAccountChips(chips) {
    accountChips.textContent =
        Number.isSafeInteger(chips) && chips >= 0
            ? chips.toLocaleString("zh-TW")
            : "—";
}

export function isSessionExpired() {
    return sessionExpired;
}

export function showSessionExpired() {
    sessionExpired = true;
    clearAccountState();
    renderAccountInformation();

    const modals = document.querySelectorAll(
        "[data-modal]:not([hidden])"
    );

    for (const modal of modals) {
        closeModal(modal);
    }

    gameTable.inert = true;
    expiredModal.hidden = false;
    expiredModal.setAttribute("aria-hidden", "false");
    expiredModal.querySelector("a")?.focus();
}

export function handleAccountError(error) {
    const account = getAccountState();

    if (account.mode === "member" && error?.status === 401) {
        showSessionExpired();
        return true;
    }

    return false;
}

export function initializeGameAccount() {
    renderAccountInformation();
    updateAccountChips(null);

    historyButton.addEventListener("click", openAccountHistory);
    logoutButton?.addEventListener("click", logoutAccount);

    const accountButtons = document.querySelectorAll(
        '[data-modal-open="account-modal"]'
    );

    for (const button of accountButtons) {
        button.addEventListener("click", () => {
            renderAccountInformation();
            loadAccountStatistics();
        });
    }
}