
// auth-state.js

const STORAGE_KEY = "blackjack21.account";

export function saveMember(member) {
    if (
        !member ||
        typeof member.username !== "string" ||
        !Number.isSafeInteger(member.uid)
    ) {
        return false;
    }

    try {
        sessionStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
                mode: "member",
                uid: member.uid,
                username: member.username
            })
        );

        return true;
    } catch {
        return false;
    }
}

export function setGuestMode() {
    try {
        sessionStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
                mode: "guest"
            })
        );
    } catch {
        // 瀏覽器不允許儲存時，仍可使用遊戲。
    }
}

export function getAccountState() {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);

        if (!raw) {
            return { mode: "unknown" };
        }

        const account = JSON.parse(raw);

        if (
            account.mode === "member" &&
            typeof account.username === "string" &&
            Number.isSafeInteger(account.uid)
        ) {
            return account;
        }

        if (account.mode === "guest") {
            return { mode: "guest" };
        }
    } catch {
        // 無法讀取時，不假設使用者已登入。
    }

    return { mode: "unknown" };
}

export function clearAccountState() {
    try {
        sessionStorage.removeItem(STORAGE_KEY);
    } catch {
        // 僅清除前端顯示資料。
    }
}
