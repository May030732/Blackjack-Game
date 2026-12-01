
import {
    attachPasswordMatch,
    attachPasswordVisibility
} from "../common/forms.js";

import { showToast } from "../common/ui.js";

import { register } from "../api/auth-api.js";


/* ========================================
   BLACKJACK 21 - Register Page
   ======================================== */


/* ---------- 取得表單元素 ---------- */

const form = document.querySelector("#register-form");

const username = document.querySelector("#username");
const password = document.querySelector("#password");
const confirmation = document.querySelector("#confirm-password");

const togglePassword = document.querySelector("#toggle-password");

const toggleConfirmation = document.querySelector(
    "#toggle-confirm-password"
);


/* ---------- 取得驗證提示元素 ---------- */

const usernameHint = document.querySelector("#username-hint");
const passwordHint = document.querySelector("#password-hint");
const matchHint = document.querySelector("#match-hint");

const usernameCheckIcon = document.querySelector(
    "#username-check-icon"
);

const passwordCheckIcon = document.querySelector(
    "#password-check-icon"
);

const matchCheckIcon = document.querySelector(
    "#match-check-icon"
);


/* ---------- 取得提交按鈕元素 ---------- */

const submitButton = document.querySelector("#register-submit");

const buttonContent = document.querySelector(
    "#register-button-content"
);

const loadingContent = document.querySelector(
    "#register-loading"
);


/* ---------- 取得 Toast 元素 ---------- */

const toast = document.querySelector("[data-toast]");

const toastTitle = document.querySelector(
    "#register-toast-title"
);


/* ---------- 頁面狀態 ---------- */

let isSubmitting = false;


/* ---------- 共用表單功能 ---------- */

// 使用既有的密碼一致性驗證
attachPasswordMatch(password, confirmation);

// 使用既有的密碼顯示／隱藏功能
attachPasswordVisibility(togglePassword, password);

attachPasswordVisibility(
    toggleConfirmation,
    confirmation
);


/* ========================================
   表單視覺驗證
   ======================================== */


/* ---------- 共用驗證狀態 ---------- */

function setValidationState(
    input,
    hint,
    icon,
    state,
    message
) {

    // 清除原本的驗證樣式
    input.classList.remove(
        "is-valid",
        "is-invalid"
    );

    hint.classList.remove(
        "is-valid",
        "is-invalid"
    );

    // 更新提示文字
    hint.textContent = message;

    // 預設隱藏成功圖示
    icon.hidden = true;

    input.removeAttribute("aria-invalid");

    // 驗證成功
    if (state === "valid") {

        input.classList.add("is-valid");
        hint.classList.add("is-valid");

        input.setAttribute("aria-invalid", "false");

        icon.hidden = false;

    }

    // 驗證失敗
    if (state === "invalid") {

        input.classList.add("is-invalid");
        hint.classList.add("is-invalid");

        input.setAttribute("aria-invalid", "true");

    }

}


/* ---------- 會員名稱驗證 ---------- */

function validateUsername() {

    const value = username.value;

    // 尚未輸入
    if (value.length === 0) {

        setValidationState(
            username,
            usernameHint,
            usernameCheckIcon,
            "neutral",
            "名稱需為 4–16 個英數字元"
        );

        return false;

    }

    // 驗證英數格式
    if (!/^[A-Za-z0-9]+$/.test(value)) {

        setValidationState(
            username,
            usernameHint,
            usernameCheckIcon,
            "invalid",
            "會員名稱只能包含英文字母與數字"
        );

        return false;

    }

    // 驗證長度
    if (value.length < 4 || value.length > 16) {

        setValidationState(
            username,
            usernameHint,
            usernameCheckIcon,
            "invalid",
            "名稱長度須介於 4 至 16 個字元"
        );

        return false;

    }

    // 格式正確
    setValidationState(
        username,
        usernameHint,
        usernameCheckIcon,
        "valid",
        "會員名稱格式正確"
    );

    return true;

}


/* ---------- 密碼長度驗證 ---------- */

function validatePassword() {

    const value = password.value;

    // 尚未輸入
    if (value.length === 0) {

        setValidationState(
            password,
            passwordHint,
            passwordCheckIcon,
            "neutral",
            "密碼至少需要 6 個字元"
        );

        return false;

    }

    // 密碼長度不足
    if (value.length < 6) {

        setValidationState(
            password,
            passwordHint,
            passwordCheckIcon,
            "invalid",
            "密碼長度不足，至少需要 6 個字元"
        );

        return false;

    }

    // 密碼符合長度規則
    setValidationState(
        password,
        passwordHint,
        passwordCheckIcon,
        "valid",
        "密碼長度符合要求"
    );

    return true;

}


/* ---------- 密碼一致性視覺提示 ---------- */

function validateConfirmation() {

    const firstPassword = password.value;
    const secondPassword = confirmation.value;

    // 尚未輸入確認密碼
    if (secondPassword.length === 0) {

        setValidationState(
            confirmation,
            matchHint,
            matchCheckIcon,
            "neutral",
            "重複輸入以確認無誤"
        );

        return false;

    }

    // 密碼不一致
    if (firstPassword !== secondPassword) {

        setValidationState(
            confirmation,
            matchHint,
            matchCheckIcon,
            "invalid",
            "兩次輸入的密碼不一致"
        );

        return false;

    }

    // 確認密碼長度不足
    if (secondPassword.length < 6) {

        setValidationState(
            confirmation,
            matchHint,
            matchCheckIcon,
            "invalid",
            "密碼至少需要 6 個字元"
        );

        return false;

    }

    // 密碼一致
    setValidationState(
        confirmation,
        matchHint,
        matchCheckIcon,
        "valid",
        "密碼設定相符"
    );

    return true;

}


/* ---------- 即時驗證事件 ---------- */

username.addEventListener("input", validateUsername);

password.addEventListener("input", () => {

    validatePassword();
    validateConfirmation();

});

confirmation.addEventListener(
    "input",
    validateConfirmation
);


/* ========================================
   Loading 狀態管理
   ======================================== */

function setLoading(loading) {

    isSubmitting = loading;

    // 防止重複提交
    submitButton.disabled = loading;

    // 避免請求期間修改資料
    username.disabled = loading;
    password.disabled = loading;
    confirmation.disabled = loading;

    togglePassword.disabled = loading;
    toggleConfirmation.disabled = loading;

    // 切換正常內容與 Loading Spinner
    buttonContent.hidden = loading;
    loadingContent.hidden = !loading;

    // 無障礙狀態
    form.setAttribute(
        "aria-busy",
        String(loading)
    );

}


/* ========================================
   Toast 通知管理
   ======================================== */

function showRegisterNotification(
    title,
    message,
    kind = "info",
    icon = "info"
) {

    toastTitle.textContent = title;

    toast.dataset.kind = kind;

    // 使用共用 UI 模組
    showToast(message, icon);

}


/* ========================================
   API 錯誤訊息處理
   ======================================== */

function getRegisterErrorMessage(error) {

    const message = error?.message || "";

    // 既有 API Client 的 HTTP 409 訊息
    if (message === "伺服器回應 409") {

        return "會員名稱可能已被使用，請更換名稱後再試。";

    }

    // HTTP 400
    if (message === "伺服器回應 400") {

        return "註冊資料不符合要求，請重新確認。";

    }

    // HTTP 5xx
    if (/^伺服器回應 5\d{2}$/.test(message)) {

        return "伺服器暫時無法處理註冊，請稍後再試。";

    }

    // 網路連線失敗
    if (error instanceof TypeError) {

        return "無法連線至遊戲服務，請確認後端是否正常啟動。";

    }

    // 其他 API 錯誤
    return message || "註冊失敗，請稍後再試。";

}


/* ========================================
   會員註冊表單提交
   ======================================== */

form.addEventListener("submit", async (event) => {

    event.preventDefault();

    // 防止重複提交
    if (isSubmitting) {

        return;

    }

    // 執行完整視覺驗證
    const usernameValid = validateUsername();

    const passwordValid = validatePassword();

    const confirmationValid = validateConfirmation();

    // 執行瀏覽器原生驗證
    const formValid = form.reportValidity();

    if (
        !usernameValid ||
        !passwordValid ||
        !confirmationValid ||
        !formValid
    ) {

        return;

    }

    // 必須在停用欄位前取得表單資料
    const data = new FormData(form);

    const account = {

        username: String(
            data.get("username") || ""
        ).trim(),

        password: String(
            data.get("password") || ""
        )

    };

    // 啟動 Loading
    setLoading(true);

    try {

        /* --------------------------------
           呼叫既有會員註冊 API

           POST /api/members/register
           -------------------------------- */

        await register(account);

    } catch (error) {

        // 真實 API 請求失敗
        showRegisterNotification(
            "建立帳號失敗",
            getRegisterErrorMessage(error),
            "error",
            "error"
        );

        // 恢復表單操作
        setLoading(false);

        return;

    }

    /* ------------------------------------
       只有 API 成功後才顯示註冊成功
       ------------------------------------ */

    loadingContent.hidden = true;
    buttonContent.hidden = false;

    submitButton.querySelector(
        ".register-button-title"
    ).textContent = "建立帳號成功";

    // 清除畫面上的密碼資料
    password.value = "";
    confirmation.value = "";

    form.setAttribute("aria-busy", "false");

    showRegisterNotification(
        "建立帳號成功",
        "會員帳號已建立，即將前往登入頁面。",
        "success",
        "verified"
    );

    // 保持提交按鈕停用，避免重複註冊
    window.setTimeout(() => {

        window.location.assign("./login.html");

    }, 1500);

});


/* ========================================
   頁面初始化
   ======================================== */

validateUsername();
validatePassword();
validateConfirmation();


/* ========================================
   瀏覽器返回頁面時重設狀態
   ======================================== */

window.addEventListener("pageshow", (event) => {

    if (!event.persisted) {

        return;

    }

    setLoading(false);

    submitButton.querySelector(
        ".register-button-title"
    ).textContent = "建立會員帳號";

    toast.classList.remove("is-visible");

    validateUsername();
    validatePassword();
    validateConfirmation();

});
