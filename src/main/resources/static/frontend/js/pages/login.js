
import { attachPasswordVisibility } from "../common/forms.js";
import { showToast } from "../common/ui.js";
import { login } from "../api/auth-api.js";
import { saveMember } from "../common/auth-state.js";

/* ========================================
   BLACKJACK 21 - Login Page
   ======================================== */


/* ---------- 取得表單元素 ---------- */

const form = document.querySelector("#login-form");

const username = document.querySelector("#username");
const password = document.querySelector("#password");

const togglePassword = document.querySelector(
    "#toggle-password"
);


/* ---------- 取得欄位錯誤提示 ---------- */

const usernameError = document.querySelector(
    "#username-error"
);

const passwordError = document.querySelector(
    "#password-error"
);


/* ---------- 取得登入錯誤提示區 ---------- */

const errorBanner = document.querySelector(
    "#error-banner"
);

const errorMessage = document.querySelector(
    "#error-message"
);


/* ---------- 取得登入按鈕元素 ---------- */

const submitButton = document.querySelector(
    "#login-submit"
);

const buttonContent = document.querySelector(
    "#login-button-content"
);

const loadingContent = document.querySelector(
    "#login-loading"
);


/* ---------- 取得 Toast 元素 ---------- */

const toast = document.querySelector("[data-toast]");


/* ---------- 頁面狀態 ---------- */

let isSubmitting = false;


/* ========================================
   共用密碼顯示／隱藏功能
   ======================================== */

attachPasswordVisibility(
    togglePassword,
    password
);


/* ========================================
   欄位驗證
   ======================================== */


/* ---------- 設定欄位錯誤 ---------- */

function setFieldError(input, hint, message) {

    const hasError = Boolean(message);

    input.classList.toggle(
        "is-invalid",
        hasError
    );

    hint.hidden = !hasError;

    if (hasError) {

        hint.textContent = message;

        input.setAttribute(
            "aria-invalid",
            "true"
        );

    } else {

        input.removeAttribute("aria-invalid");

    }

}


/* ---------- 會員名稱驗證 ---------- */

function validateUsername() {

    const value = username.value.trim();

    // 尚未輸入會員名稱
    if (value.length === 0) {

        setFieldError(
            username,
            usernameError,
            "請輸入會員名稱"
        );

        return false;

    }

    // 保留正式版長度規則
    if (value.length < 4 || value.length > 16) {

        setFieldError(
            username,
            usernameError,
            "會員名稱須介於 4 至 16 個字元"
        );

        return false;

    }

    // 驗證通過
    setFieldError(
        username,
        usernameError,
        ""
    );

    return true;

}


/* ---------- 密碼驗證 ---------- */

function validatePassword() {

    const value = password.value;

    // 尚未輸入密碼
    if (value.length === 0) {

        setFieldError(
            password,
            passwordError,
            "請輸入密碼"
        );

        return false;

    }

    // 保留正式版長度規則
    if (value.length < 6) {

        setFieldError(
            password,
            passwordError,
            "密碼至少需要 6 個字元"
        );

        return false;

    }

    // 驗證通過
    setFieldError(
        password,
        passwordError,
        ""
    );

    return true;

}


/* ========================================
   登入錯誤提示管理
   ======================================== */


/* ---------- 顯示登入錯誤 ---------- */

function showLoginError(message) {

    errorMessage.textContent = message;

    errorBanner.hidden = false;

}


/* ---------- 隱藏登入錯誤 ---------- */

function clearLoginError() {

    errorBanner.hidden = true;

    errorMessage.textContent = "";

}


/* ========================================
   欄位事件
   ======================================== */


/* ---------- 會員名稱輸入 ---------- */

username.addEventListener("input", () => {

    // 使用者重新輸入時清除上一次登入錯誤
    clearLoginError();

    // 如果已經顯示欄位錯誤，立即重新驗證
    if (username.classList.contains("is-invalid")) {

        validateUsername();

    }

});


/* ---------- 密碼輸入 ---------- */

password.addEventListener("input", () => {

    clearLoginError();

    if (password.classList.contains("is-invalid")) {

        validatePassword();

    }

});


/* ---------- 離開輸入欄位時驗證 ---------- */

username.addEventListener("blur", () => {

    if (!isSubmitting && username.value.length > 0) {

        validateUsername();

    }

});

password.addEventListener("blur", () => {

    if (!isSubmitting && password.value.length > 0) {

        validatePassword();

    }

});


/* ---------- 瀏覽器原生驗證失敗 ---------- */

username.addEventListener("invalid", () => {

    validateUsername();

});

password.addEventListener("invalid", () => {

    validatePassword();

});


/* ========================================
   Loading 狀態管理
   ======================================== */

function setLoading(loading) {

    isSubmitting = loading;

    // 防止重複提交
    submitButton.disabled = loading;

    // 避免登入請求期間修改資料
    username.disabled = loading;
    password.disabled = loading;
    togglePassword.disabled = loading;

    // 切換正常按鈕與 Loading Spinner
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

function showLoginNotification(
    message,
    kind = "info",
    icon = "info"
) {

    if (toast) {

        toast.dataset.kind = kind;

    }

    // 使用正式版共用 UI 模組
    showToast(message, icon);

}


/* ========================================
   API 錯誤訊息處理
   ======================================== */

function getLoginErrorMessage(error) {

    const message = error?.message || "";

    // HTTP 401：登入驗證失敗
    if (message === "伺服器回應 401") {

        return "會員名稱或密碼錯誤，請重新確認。";

    }

    // HTTP 400：資料格式錯誤
    if (message === "伺服器回應 400") {

        return "登入資料不符合要求，請重新確認。";

    }

    // HTTP 403：請求遭拒絕
    if (message === "伺服器回應 403") {

        return "登入請求遭到拒絕，請稍後再試。";

    }

    // HTTP 404：登入服務不存在
    if (message === "伺服器回應 404") {

        return "目前無法取得會員登入服務。";

    }

    // HTTP 429：請求過於頻繁
    if (message === "伺服器回應 429") {

        return "登入請求過於頻繁，請稍後再試。";

    }

    // HTTP 5xx：伺服器錯誤
    if (/^伺服器回應 5\d{2}$/.test(message)) {

        return "伺服器暫時無法處理登入，請稍後再試。";

    }

    // 網路連線失敗
    if (error instanceof TypeError) {

        return "無法連線至遊戲服務，請確認後端是否正常啟動。";

    }

    // 其他 API 錯誤
    return message || "登入失敗，請稍後再試。";

}


/* ========================================
   會員登入表單提交
   ======================================== */

form.addEventListener("submit", async (event) => {

    event.preventDefault();

    // 防止重複提交
    if (isSubmitting) {

        return;

    }

    // 清除上一次登入錯誤
    clearLoginError();

    // 執行欄位驗證
    const usernameValid = validateUsername();
    const passwordValid = validatePassword();

    // 瀏覽器原生表單驗證
    const formValid = form.reportValidity();

    if (
        !usernameValid ||
        !passwordValid ||
        !formValid
    ) {

        return;

    }

    // 必須在停用輸入欄位之前取得資料
    const data = new FormData(form);

    const credentials = {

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
           呼叫正式版會員登入 API

           POST /api/members/login

           Session 由後端負責管理
           -------------------------------- */

        const member = await login(credentials);
        saveMember(member);

    } catch (error) {

        // 取得實際 API 錯誤訊息
        const member = await login({
            username,
            password
        });

        saveMember(member);

        // 顯示原版紅色錯誤提示區
        showLoginError(message);

        // 恢復表單操作
        setLoading(false);

        return;

    }

    /* ------------------------------------
       只有 API 請求成功才進入遊戲
       ------------------------------------ */

    // 結束 Loading 動畫
    loadingContent.hidden = true;
    buttonContent.hidden = false;

    // 更新登入按鈕文字
    submitButton.querySelector(
        ".login-button-title"
    ).textContent = "登入成功";

    // 清除畫面上的密碼
    password.value = "";

    form.setAttribute(
        "aria-busy",
        "false"
    );

    // 顯示登入成功通知
    showLoginNotification(
        "會員登入成功，即將進入遊戲。",
        "success",
        "verified"
    );

    // 保持登入按鈕停用，避免再次提交
    window.setTimeout(() => {

        window.location.assign("./game.html");

    }, 800);

});


/* ========================================
   頁面初始化
   ======================================== */

// 登入頁面預設不顯示任何錯誤
clearLoginError();

setFieldError(
    username,
    usernameError,
    ""
);

setFieldError(
    password,
    passwordError,
    ""
);


/* ========================================
   瀏覽器返回頁面時重設狀態
   ======================================== */

window.addEventListener("pageshow", (event) => {

    if (!event.persisted) {

        return;

    }

    // 恢復表單操作
    setLoading(false);

    // 恢復登入按鈕文字
    submitButton.querySelector(
        ".login-button-title"
    ).textContent = "登入遊戲";

    // 清除密碼
    password.value = "";

    // 恢復密碼隱藏狀態
    password.type = "password";

    togglePassword.setAttribute(
        "aria-pressed",
        "false"
    );

    const passwordIcon = togglePassword.querySelector(
        "[data-password-icon]"
    );

    if (passwordIcon) {

        passwordIcon.textContent = "visibility";

    }

    // 清除錯誤提示
    clearLoginError();

    setFieldError(
        username,
        usernameError,
        ""
    );

    setFieldError(
        password,
        passwordError,
        ""
    );

    // 隱藏 Toast
    toast?.classList.remove("is-visible");

});
