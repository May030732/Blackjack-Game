import { apiRequest } from "../api/api-client.js";
import { showToast } from "../common/ui.js";

/* ========================================
   DEMO 測試牌局（隱藏功能）
   開啟方式：在牌桌上輸入 demo，
   或連點籌碼餘額 5 下。
   ======================================== */

let dialog = null;
let opening = false;

async function openPanel() {

    if (opening || dialog?.open) {
        return;
    }

    opening = true;

    try {

        // 後端沒啟用時會回 404，面板就不出現。
        const scenarios = await apiRequest("/api/debug/scenarios");

        dialog?.remove();
        dialog = buildDialog(scenarios);
        document.body.append(dialog);
        dialog.showModal();

    } catch (error) {

        console.warn("測試牌局未啟用：", error);

    } finally {

        opening = false;

    }

}

function buildDialog(scenarios) {

    const panel = document.createElement("dialog");

    panel.style.cssText =
        "margin:auto;padding:16px;width:min(320px,90vw);max-height:85vh;" +
        "background:#10261a;color:#f5e6bd;border:1px solid #c9a24b;border-radius:12px";

    const addButton = (label, onClick) => {

        const button = document.createElement("button");

        button.type = "button";
        button.textContent = label;
        button.style.cssText =
            "display:block;width:100%;margin-top:8px;padding:8px;text-align:left;" +
            "border:1px solid #6b5a2e;border-radius:8px";
        button.addEventListener("click", onClick);
        panel.append(button);

    };

    panel.append("選擇下一局的結果");

    for (const { id, label } of scenarios) {

        addButton(label, async () => {

            panel.close();

            try {

                await apiRequest("/api/debug/scenario", {
                    method: "POST",
                    body: JSON.stringify({ id })
                });

                showToast(`下一局：${label}`, "bug_report");

            } catch (error) {

                showToast(error.message, "error");

            }

        });

    }

    addButton("關閉", () => panel.close());

    return panel;

}

// 用實體按鍵判斷，開著中文輸入法也能觸發。
const secret = "KeyD,KeyE,KeyM,KeyO";
let typed = [];

document.addEventListener("keydown", (event) => {

    typed = [...typed, event.code].slice(-4);

    if (typed.join() === secret) {
        typed = [];
        openPanel();
    }

});

let taps = [];

document.querySelector("[data-current-chips]")
    ?.addEventListener("click", () => {

        const now = Date.now();

        taps = [...taps.filter(time => now - time < 2000), now];

        if (taps.length >= 5) {
            taps = [];
            openPanel();
        }

    });
