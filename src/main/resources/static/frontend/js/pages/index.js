import { showToast } from "../common/ui.js";
import {
    setGuestMode,
    saveMember,
    clearAccountState
} from "../common/auth-state.js";


/* ========================================
   BLACKJACK 21 - Home Page
   ======================================== */


// 首頁的會員登入入口
const loginLink = document.querySelector(
    '[data-home-action="login"]'
);

// 目前登入中的會員；null 代表未登入
let currentMember = null;
let memberCheck = Promise.resolve();


// 向後端確認登入狀態，並同步首頁顯示
async function syncMember() {

    try {

        const response = await fetch("/api/members/whoami", {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (response.ok) {

            currentMember = await response.json();
            saveMember(currentMember);

        } else if (response.status === 401) {

            currentMember = null;
            clearAccountState();

        }

    } catch {
        // 無法連線時維持原本畫面
    }

    renderLoginEntry();

}


// 已登入時，把「會員登入」換成「繼續遊戲」
function renderLoginEntry() {

    if (!loginLink) {
        return;
    }

    const label = loginLink.querySelector(
        ".action-main span:last-child"
    );

    const english = loginLink.querySelector(
        ".action-english"
    );

    loginLink.href = currentMember
        ? "./game.html"
        : "./login.html";

    label.textContent = currentMember
        ? `繼續遊戲（${currentMember.username}）`
        : "會員登入";

    english.textContent = currentMember
        ? "CONTINUE"
        : "MEMBER LOGIN";

}


// 會員改用訪客身分前先確認，同意後才登出
async function enterAsGuest() {

    if (currentMember) {

        const agreed = window.confirm(
            `目前以「${currentMember.username}」登入中，改用訪客遊玩會登出。要繼續嗎？`
        );

        if (!agreed) {
            return false;
        }

        try {

            const response = await fetch("/api/game/guest", {
                method: "POST",
                credentials: "same-origin"
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

        } catch {

            showToast("無法切換訪客模式，請稍後再試。", "error");
            return false;

        }

        currentMember = null;

    }

    setGuestMode();
    return true;

}


// 各入口的操作提示
const actionFeedback = {

    login: {
        message: "前往會員登入授權介面...",
        icon: "lock_open"
    },

    guest: {
        message: "正以訪客身份載入虛擬賭桌...",
        icon: "casino"
    },

    register: {
        message: "開啟新玩家會員註冊表單...",
        icon: "badge"
    }

};


// 取得首頁所有操作入口
const actionLinks = document.querySelectorAll(
    "[data-home-action]"
);


// 防止重複點擊造成多次跳轉
let isNavigating = false;


// 註冊操作事件
actionLinks.forEach((link) => {

    link.addEventListener("click", async (event) => {

        // 保留瀏覽器原生的新分頁操作
        if (
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey ||
            event.button !== 0
        ) {
            return;
        }

        const action = link.dataset.homeAction;
        let feedback = actionFeedback[action];

        // 未定義的操作維持原本連結功能
        if (!feedback) {
            return;
        }

        event.preventDefault();

        if (isNavigating) {
            return;
        }

        isNavigating = true;

        // 等登入狀態確認完畢再決定去向
        await memberCheck;

        if (action === "guest" && !(await enterAsGuest())) {
            isNavigating = false;
            return;
        }

        if (action === "login" && currentMember) {
            feedback = {
                message: "返回虛擬賭桌...",
                icon: "casino"
            };
        }

        // 使用共用 UI 模組顯示提示
        showToast(
            feedback.message,
            feedback.icon
        );

        // 取得 HTML 中原本的跳轉位置
        const destination = link.href;

        // 短暫顯示提示後進入目標頁面
        window.setTimeout(() => {

            window.location.assign(destination);

        }, 350);

    });

});


// 使用瀏覽器返回首頁時，重設跳轉狀態
window.addEventListener("pageshow", () => {

    isNavigating = false;

    document.querySelector("[data-toast]")
        ?.classList.remove("is-visible");

    memberCheck = syncMember();

});