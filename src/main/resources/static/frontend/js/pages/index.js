
import { showToast } from "../common/ui.js";
import { setGuestMode } from "../common/auth-state.js";
/* ========================================
   BLACKJACK 21 - Home Page
   ======================================== */


const guestButton = document.querySelector(
    "[data-guest-entry]"
);

guestButton?.addEventListener("click", () => {
    setGuestMode();
});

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

    history: {
        message: "正在前往歷史對局紀錄...",
        icon: "history"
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

    link.addEventListener("click", (event) => {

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
        const feedback = actionFeedback[action];

        // 未定義的操作維持原本連結功能
        if (!feedback) {
            return;
        }

        event.preventDefault();

        if (isNavigating) {
            return;
        }

        isNavigating = true;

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

});
