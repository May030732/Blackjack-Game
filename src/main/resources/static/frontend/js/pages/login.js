import { attachPasswordVisibility } from "../common/forms.js";
import { showToast } from "../common/ui.js";
import { login } from "../api/auth-api.js";
import { saveMember } from "../common/auth-state.js";

// 取得登入表單與欄位。
const form = document.querySelector("#login-form");
const username = document.querySelector("#username");
const password = document.querySelector("#password");
const togglePassword = document.querySelector("#toggle-password");

const usernameError = document.querySelector("#username-error");
const passwordError = document.querySelector("#password-error");
const errorBanner = document.querySelector("#error-banner");
const errorMessage = document.querySelector("#error-message");

const submitButton = document.querySelector("#login-submit");
const buttonContent = document.querySelector("#login-button-content");
const loadingContent = document.querySelector("#login-loading");
const toast = document.querySelector("[data-toast]");

let isSubmitting = false;

attachPasswordVisibility(togglePassword, password);

// 顯示或清除輸入欄位旁的錯誤提示。
function setFieldError(input, hint, message) {
    const hasError = Boolean(message);

    input.classList.toggle("is-invalid", hasError);
    hint.hidden = !hasError;
    hint.textContent = message;

    if (hasError) {
        input.setAttribute("aria-invalid", "true");
    } else {
        input.removeAttribute("aria-invalid");
    }
}

function validateUsername() {
    const value = username.value.trim();

    if (value.length === 0) {
        setFieldError(username, usernameError, "請輸入會員名稱");
        return false;
    }

    if (value.length < 4 || value.length > 16) {
        setFieldError(username, usernameError, "會員名稱須介於 4 至 16 個字元");
        return false;
    }

    setFieldError(username, usernameError, "");
    return true;
}

function validatePassword() {
    const value = password.value;

    if (value.length === 0) {
        setFieldError(password, passwordError, "請輸入密碼");
        return false;
    }

    if (value.length < 6) {
        setFieldError(password, passwordError, "密碼至少需要 6 個字元");
        return false;
    }

    setFieldError(password, passwordError, "");
    return true;
}

// 顯示或清除表單上方的登入錯誤。
function showLoginError(message) {
    errorMessage.textContent = message;
    errorBanner.hidden = false;
}

function clearLoginError() {
    errorBanner.hidden = true;
    errorMessage.textContent = "";
}

username.addEventListener("input", () => {
    clearLoginError();

    if (username.classList.contains("is-invalid")) {
        validateUsername();
    }
});

password.addEventListener("input", () => {
    clearLoginError();

    if (password.classList.contains("is-invalid")) {
        validatePassword();
    }
});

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

username.addEventListener("invalid", validateUsername);
password.addEventListener("invalid", validatePassword);

// 控制載入動畫和表單操作。
function setLoading(loading) {
    isSubmitting = loading;

    submitButton.disabled = loading;
    username.disabled = loading;
    password.disabled = loading;
    togglePassword.disabled = loading;

    buttonContent.hidden = loading;
    loadingContent.hidden = !loading;

    form.setAttribute("aria-busy", String(loading));
}

function showLoginNotification(message, kind = "info", icon = "info") {
    if (toast) {
        toast.dataset.kind = kind;
    }

    showToast(message, icon);
}

// 支援 API 提供的狀態碼，以及原本「伺服器回應 401」的格式。
function getLoginErrorMessage(error) {
    const message = error?.message || "";
    const status = Number(
        error?.status ?? message.match(/^伺服器回應\s+(\d{3})$/)?.[1]
    );

    switch (status) {
        case 401:
            return "密碼錯誤，請重新輸入。";
        case 400:
            return "登入資料不符合要求，請重新確認。";
        case 403:
            return "登入請求遭到拒絕，請稍後再試。";
        case 404:
            return "目前無法取得會員登入服務。";
        case 429:
            return "登入請求過於頻繁，請稍後再試。";
    }

    if (status >= 500 && status < 600) {
        return "伺服器暫時無法處理登入，請稍後再試。";
    }

    if (error instanceof TypeError) {
        return "無法連線至遊戲服務，請確認後端是否正常啟動。";
    }

    return message || "登入失敗，請稍後再試。";
}

// 每次送出表單只呼叫一次登入 API。
form.addEventListener("submit", async event => {
    event.preventDefault();

    if (isSubmitting) {
        return;
    }

    clearLoginError();

    const usernameValid = validateUsername();
    const passwordValid = validatePassword();
    const formValid = form.reportValidity();

    if (!usernameValid || !passwordValid || !formValid) {
        return;
    }

    // 停用欄位前先讀取表單資料。
    const data = new FormData(form);
    const credentials = {
        username: String(data.get("username") || "").trim(),
        password: String(data.get("password") || "")
    };

    setLoading(true);

    try {
        const member = await login(credentials);
        saveMember(member);
    } catch (error) {
        setLoading(false);
        showLoginError(getLoginErrorMessage(error));
        return;
    }

    // 登入成功後停止動畫，並保持按鈕停用直到跳轉。
    loadingContent.hidden = true;
    buttonContent.hidden = false;
    submitButton.querySelector(".login-button-title").textContent = "登入成功";
    password.value = "";
    form.setAttribute("aria-busy", "false");

    showLoginNotification(
        "會員登入成功，即將進入遊戲。",
        "success",
        "verified"
    );

    window.setTimeout(() => {
        window.location.assign("./game.html");
    }, 800);
});

// 初始化錯誤提示。
clearLoginError();
setFieldError(username, usernameError, "");
setFieldError(password, passwordError, "");

// 從瀏覽器快取返回登入頁時恢復表單。
window.addEventListener("pageshow", event => {
    if (!event.persisted) {
        return;
    }

    setLoading(false);
    submitButton.querySelector(".login-button-title").textContent = "登入遊戲";

    password.value = "";
    password.type = "password";
    togglePassword.setAttribute("aria-pressed", "false");

    const passwordIcon = togglePassword.querySelector("[data-password-icon]");

    if (passwordIcon) {
        passwordIcon.textContent = "visibility";
    }

    clearLoginError();
    setFieldError(username, usernameError, "");
    setFieldError(password, passwordError, "");
    toast?.classList.remove("is-visible");
});