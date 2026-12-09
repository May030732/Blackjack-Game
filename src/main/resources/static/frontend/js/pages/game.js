
import {
    setStatus,
    showToast,
    closeModal
} from "../common/ui.js";

import "./game-debug.js";

import {
    getGameState,
    restartGame,
    sendGameAction
} from "../api/game-api.js";

import {
    initializeGameAccount,
    updateAccountChips,
    handleAccountError,
    isSessionExpired
} from "./game-account.js";


/* ========================================
   PHASE LABELS
   ======================================== */

const phaseLabels = {
    ready: "等待牌局資料",
    betting: "等待下注",
    dealing: "發牌中",
    "player-turn": "輪到玩家操作",
    "dealer-turn": "莊家回合",
    settled: "本局已結算",
    "game-over": "本次遊戲結束"
};


/* ========================================
   SETTLEMENT CONFIGURATION
   ======================================== */

const settlementTypes = {

    playerWin: {
        className: "is-player-win",
        title: "玩家獲勝",
        subtitle: "YOU WIN",
        icon: "emoji_events"
    },

    playerLose: {
        className: "is-player-lose",
        title: "莊家獲勝",
        subtitle: "YOU LOSE",
        icon: "cancel"
    },

    playerBust: {
        className: "is-player-bust",
        title: "玩家爆牌",
        subtitle: "BUST",
        icon: "warning"
    },

    dealerBust: {
        className: "is-dealer-bust",
        title: "莊家爆牌・玩家獲勝",
        subtitle: "DEALER BUST",
        icon: "emoji_events"
    },

    push: {
        className: "is-push",
        title: "平手",
        subtitle: "PUSH",
        icon: "drag_handle"
    },

    blackjack: {
        className: "is-blackjack",
        title: "BLACKJACK!",
        subtitle: "NATURAL 21",
        icon: "crown"
    },

    unknown: {
        className: "",
        title: "本局已結算",
        subtitle: "ROUND COMPLETE",
        icon: "info"
    }

};

const settlementClasses = Object.values(
    settlementTypes
).map(
    (type) => type.className
).filter(Boolean);


/* ========================================
   CARD DISPLAY DATA
   ======================================== */

const ranks = {
    ACE: "A",
    TWO: "2",
    THREE: "3",
    FOUR: "4",
    FIVE: "5",
    SIX: "6",
    SEVEN: "7",
    EIGHT: "8",
    NINE: "9",
    TEN: "10",
    JACK: "J",
    QUEEN: "Q",
    KING: "K"
};

const cardValues = {
    ACE: 11,
    TWO: 2,
    THREE: 3,
    FOUR: 4,
    FIVE: 5,
    SIX: 6,
    SEVEN: 7,
    EIGHT: 8,
    NINE: 9,
    TEN: 10,
    JACK: 10,
    QUEEN: 10,
    KING: 10
};

const suits = {
    SPADES: "♠",
    HEARTS: "♥",
    CLUBS: "♣",
    DIAMONDS: "♦"
};


/* ========================================
   DOM HELPERS
   ======================================== */

const $ = (selector) =>
    document.querySelector(selector);

const $$ = (selector) =>
    document.querySelectorAll(selector);


/* ========================================
   GAME TABLE DOM
   ======================================== */

const gameTable = $("[data-game-table]");

const phaseLabel = $("[data-current-phase]");

const stages = $$("[data-game-stage]");

const controlZone = $(".control-zone");

const transitionStatus = $(
    "[data-transition-status]"
);

const transitionMessage = $(
    "[data-transition-message]"
);

const actionButtons = $$(
    "[data-game-action]"
);

const refreshButton = $("[data-next-round]");


/* ========================================
   BETTING DOM
   ======================================== */

const bettingPanel = $("[data-betting-panel]");

const playerActions = $("[data-player-actions]");

const betInput = $("#bet-amount");

const selectedBet = $("[data-selected-bet]");

const chipButtons = $$("[data-chip-value]");

const clearBetButton = $("[data-clear-bet]");

const allInButton = $("[data-all-in]");

const confirmBetButton = $(
    '[data-game-action="bet"]'
);


/* ========================================
   CARD AND SCORE DOM
   ======================================== */

const dealerCards = $("[data-dealer-cards]");

const playerCards = $("[data-player-cards]");

const playerScore = $("[data-player-score]");

const playerScorePill = $(
    "[data-player-score-pill]"
);

const dealerScorePill = $(
    "[data-dealer-score-pill]"
);

const dealerScoreElement = $("[data-dealer-score]");

const dealerBustBadge = $("[data-dealer-bust]");

const playerBustBadge = $("[data-player-bust]");

const playerWinnerBadge = $("[data-player-winner]");

const winnerLabel = $("[data-winner-label]");

const playerVictory = $("[data-player-victory]");

const victoryLabel = $("[data-victory-label]");

const currentBet = $("[data-current-bet]");

const currentChips = $("[data-current-chips]");


/* ========================================
   SETTLEMENT DOM
   ======================================== */

const settlementPanel = $(
    "[data-settlement-panel]"
);

const settlementIcon = $(
    "[data-settlement-icon]"
);

const settlementTitle = $(
    "[data-settlement-title]"
);

const settlementSubtitle = $(
    "[data-settlement-subtitle]"
);

const settlementDealerScore = $(
    "[data-settlement-dealer-score]"
);

const settlementPlayerScore = $(
    "[data-settlement-player-score]"
);

const settlementDealerBust = $(
    "[data-settlement-dealer-bust]"
);

const settlementPlayerBust = $(
    "[data-settlement-player-bust]"
);

const settlementDetail = $(
    "[data-settlement-detail]"
);

const settlementChipChange = $(
    "[data-settlement-chip-change]"
);

const settlementNextButton = $(
    "[data-settlement-next]"
);


/* ========================================
   CONNECTION DOM
   ======================================== */

const connectionOverlay = $("#connection-error");

const connectionErrorMessage = $(
    "[data-connection-error-message]"
);

const connectionLoading = $(
    "[data-connection-loading]"
);

const reconnectButton = $("[data-reconnect]");

const reconnectLabel = $("[data-reconnect-label]");

const reconnectIcon = $("[data-reconnect-icon]");


/* ========================================
   GAME OVER DOM
   ======================================== */

const gameOverModal = $("#game-over-modal");

const gameOverTitle = $("[data-game-over-title]");

const gameOverDescription = $(
    "[data-game-over-description]"
);

const finalChips = $("[data-final-chips]");


/* ========================================
   SETTINGS DOM
   ======================================== */

const themeButtons = $$("[data-theme-choice]");

const validThemes = new Set([
    "red",
    "blue",
    "black"
]);

const themeStorageKey =
    "blackjack21.card-theme";


/* ========================================
   GAME STATE
   ======================================== */

let availableActions = new Set();

let currentGameState = null;

let busy = false;

let connectionFailed = false;

let gameOverVisible = false;

// 下注前由後端回傳的籌碼餘額。
let chipsBeforeRound = null;

// 玩家是否已按下開始下一局。
let nextRoundRequested = false;


/* ========================================
   DISPLAY HELPERS
   ======================================== */

function formatNumber(value) {

    return Number.isSafeInteger(value)
        ? value.toLocaleString("zh-TW")
        : "—";

}

function isFinalPhase(state) {

    return (
        state?.phase === "settled" ||
        state?.phase === "game-over"
    );

}

function hasSettlement(state) {

    return (
        isFinalPhase(state) &&
        Boolean(state?.result)
    );

}

function getAvailableChips() {

    const chips = currentGameState?.chips;

    return Number.isSafeInteger(chips) &&
        chips >= 0
        ? chips
        : null;

}

function isGameBlocked() {

    return (
        busy ||
        connectionFailed ||
        gameOverVisible ||
        isSessionExpired()
    );

}


/* ========================================
   VALIDATE BACKEND STATE
   ======================================== */

function validateGameState(state) {

    if (
        !state ||
        !Object.hasOwn(
            phaseLabels,
            state.phase
        ) ||
        !Array.isArray(state.playerCards) ||
        !Array.isArray(state.dealerCards) ||
        !Array.isArray(state.availableActions)
    ) {

        throw new Error(
            "收到無法識別的遊戲狀態。"
        );

    }

    const cards = [
        ...state.playerCards,
        ...state.dealerCards
    ];

    for (const card of cards) {

        if (!card || typeof card !== "object") {

            throw new Error(
                "收到無法識別的手牌資料。"
            );

        }

    }

}


/* ========================================
   BETTING HELPERS
   ======================================== */

function canBet() {

    if (
        isGameBlocked() ||
        !currentGameState ||
        !availableActions.has("bet")
    ) {

        return false;

    }

    if (
        hasSettlement(currentGameState) &&
        !nextRoundRequested
    ) {

        return false;

    }

    const chips = getAvailableChips();

    return chips !== null && chips > 0;

}

function getSelectedBet() {

    const value = betInput.valueAsNumber;

    return Number.isSafeInteger(value) &&
        value >= 0
        ? value
        : null;

}

function isValidBet() {

    const bet = getSelectedBet();

    const chips = getAvailableChips();

    return (
        bet !== null &&
        chips !== null &&
        bet >= 1 &&
        bet <= chips
    );

}

function updateBetDisplay() {

    const bet = getSelectedBet();

    selectedBet.textContent =
        formatNumber(bet);

}

function setSelectedBet(value) {

    const chips = getAvailableChips();

    if (
        chips === null ||
        !Number.isSafeInteger(value)
    ) {

        return;

    }

    const nextValue = Math.max(
        0,
        Math.min(value, chips)
    );

    betInput.value = String(nextValue);

    updateControls();

}


/* ========================================
   UPDATE CONTROLS
   ======================================== */

function updateControls() {

    const bettingAllowed = canBet();

    const chips = getAvailableChips();

    const selected = getSelectedBet();

    const selectedAmount = selected ?? 0;

    if (chips !== null) {

        betInput.max = String(chips);

    }

    for (const button of actionButtons) {

        const action = button.dataset.gameAction;

        if (action === "bet") {

            button.disabled =
                !bettingAllowed ||
                !isValidBet();

        } else {

            button.disabled =
                isGameBlocked() ||
                !availableActions.has(action);

        }

    }

    betInput.disabled = !bettingAllowed;

    for (const button of chipButtons) {

        const value = Number(
            button.dataset.chipValue
        );

        button.disabled =
            !bettingAllowed ||
            chips === null ||
            selectedAmount + value > chips;

    }

    clearBetButton.disabled = !bettingAllowed;

    allInButton.disabled = !bettingAllowed;

    confirmBetButton.disabled =
        !bettingAllowed ||
        !isValidBet();

    refreshButton.disabled =
        isGameBlocked();

    reconnectButton.disabled =
        busy || isSessionExpired();

    settlementNextButton.disabled =
        isGameBlocked() ||
        !availableActions.has("bet") ||
        chips === null ||
        chips <= 0;

    updateBetDisplay();

}


/* ========================================
   UPDATE BETTING VISIBILITY
   ======================================== */

function updateBettingVisibility(state) {

    const hasResult = hasSettlement(state);

    const showBetting =
        availableActions.has("bet") &&
        (
            !hasResult ||
            nextRoundRequested
        );

    const showPlayerActions =
        state.phase === "player-turn";

    bettingPanel.hidden = !showBetting;

    playerActions.hidden = !showPlayerActions;

    controlZone.classList.toggle(
        "is-settlement-hidden",
        hasResult && !nextRoundRequested
    );

}


/* ========================================
   CREATE CARD CORNER
   ======================================== */

function createCardCorner(
    position,
    rank,
    suit
) {

    const corner = document.createElement("span");

    corner.className =
        `card-corner card-corner-${position}`;

    const rankElement =
        document.createElement("span");

    rankElement.className = "card-rank";

    rankElement.textContent = rank;

    const suitElement =
        document.createElement("span");

    suitElement.className = "card-suit-small";

    suitElement.textContent = suit;

    corner.append(
        rankElement,
        suitElement
    );

    return corner;

}


/* ========================================
   CREATE CARD
   ======================================== */

function createCardElement(card) {

    const element = document.createElement("div");

    // 暗牌不讀取花色及點數。

    if (card.hidden) {

        element.className =
            "playing-card card-back";

        element.setAttribute(
            "aria-label",
            "莊家暗牌"
        );

        const seal =
            document.createElement("span");

        seal.className = "card-back-seal";

        seal.textContent = "21";

        element.append(seal);

        return element;

    }

    const rank = ranks[card.rank] ?? "?";

    const suit = suits[card.suit] ?? "";

    const isRed =
        card.suit === "HEARTS" ||
        card.suit === "DIAMONDS";

    element.className =
        `playing-card card-face${isRed ? " is-red" : ""}`;

    element.setAttribute(
        "aria-label",
        `${rank}${suit}`
    );

    const topCorner = createCardCorner(
        "top",
        rank,
        suit
    );

    const bottomCorner = createCardCorner(
        "bottom",
        rank,
        suit
    );

    const center =
        document.createElement("span");

    center.className = "card-center-suit";

    center.textContent = suit;

    center.setAttribute(
        "aria-hidden",
        "true"
    );

    element.append(
        topCorner,
        center,
        bottomCorner
    );

    return element;

}


/* ========================================
   EMPTY CARD PLACEHOLDER
   ======================================== */

function createEmptyCard() {

    const element = document.createElement("div");

    element.className = "empty-card";

    element.setAttribute(
        "aria-hidden",
        "true"
    );

    const icon = document.createElement("span");

    icon.className = "material-symbols-outlined";

    icon.textContent = "playing_cards";

    element.append(icon);

    return element;

}


/* ========================================
   RENDER CARDS
   ======================================== */

function renderCards(
    container,
    cards
) {

    if (cards.length === 0) {

        container.replaceChildren(
            createEmptyCard(),
            createEmptyCard()
        );

        return;

    }

    const elements = cards.map(
        createCardElement
    );

    container.replaceChildren(
        ...elements
    );

}


/* ========================================
   CALCULATE DISPLAY SCORE
   ======================================== */

// 此函式僅用於顯示後端已揭露的莊家手牌點數。
// 不執行遊戲勝負判定。

function calculateHandScore(cards) {

    if (
        !Array.isArray(cards) ||
        cards.length === 0 ||
        cards.some((card) => card.hidden)
    ) {

        return null;

    }

    let score = 0;

    let aces = 0;

    for (const card of cards) {

        const value = cardValues[card.rank];

        if (!Number.isInteger(value)) {

            return null;

        }

        score += value;

        if (card.rank === "ACE") {

            aces += 1;

        }

    }

    while (score > 21 && aces > 0) {

        score -= 10;

        aces -= 1;

    }

    return score;

}

function getDealerScore(state) {

    if (
        state.dealerCards.length === 0 ||
        state.dealerCards.some(
            (card) => card.hidden
        )
    ) {

        return null;

    }

    // 若後端有提供莊家點數，優先使用。

    if (Number.isSafeInteger(state.dealerScore)) {

        return state.dealerScore;

    }

    return calculateHandScore(
        state.dealerCards
    );

}
function getDealerDisplayScore(state) {

    const cards = state.dealerCards;

    if (cards.length === 0) {
        return "—";
    }

    const visibleCards = cards.filter(
        (card) => !card.hidden
    );

    const hasHiddenCards = cards.some(
        (card) => card.hidden
    );

    if (hasHiddenCards) {

        const visibleScore =
            calculateHandScore(visibleCards);

        return Number.isInteger(visibleScore)
            ? `${visibleScore} + ?`
            : "?";
    }

    return formatNumber(
        getDealerScore(state)
    );
}

/* ========================================
   SETTLEMENT DISPLAY TYPE
   ======================================== */

// 只根據後端的結算結果選擇 UI 樣式。
// 不使用前端重新決定勝負或賠率。

function getSettlementType(
    state,
    dealerTotal
) {

    if (!hasSettlement(state)) {

        return null;

    }

    if (state.result === "PUSH") {

        return settlementTypes.push;

    }

    if (state.result === "DEALER_WIN") {

        if (
            Number.isInteger(state.playerScore) &&
            state.playerScore > 21
        ) {

            return settlementTypes.playerBust;

        }

        return settlementTypes.playerLose;

    }

    if (state.result === "PLAYER_WIN") {

        // 保留原有 Dealer Bust 判斷方式。

        if (
            Number.isInteger(dealerTotal) &&
            dealerTotal > 21
        ) {

            return settlementTypes.dealerBust;

        }

        // 後端已判定玩家獲勝，
        // 且兩張手牌為 21 點時，
        // 顯示 Natural 21 樣式。

        const isNatural21 =
            state.playerCards.length === 2 &&
            state.playerCards.every(
                (card) => !card.hidden
            ) &&
            state.playerScore === 21;

        if (isNatural21) {

            return settlementTypes.blackjack;

        }

        return settlementTypes.playerWin;

    }

    return settlementTypes.unknown;

}


/* ========================================
   ROUND CHIP CHANGE
   ======================================== */

function getChipChange(state) {

    // 優先使用後端直接提供的籌碼淨變化。

    if (Number.isSafeInteger(state.chipChange)) {

        return state.chipChange;

    }

    // 若後端未提供，使用前後籌碼餘額差。

    if (
        Number.isSafeInteger(chipsBeforeRound) &&
        Number.isSafeInteger(state.chips)
    ) {

        return state.chips - chipsBeforeRound;

    }

    // 資料不足時，不顯示虛構數字。

    return null;

}

function updateSettlementProfit(state) {

    const change = getChipChange(state);

    settlementChipChange.classList.remove(
        "is-negative",
        "is-zero",
        "is-unknown"
    );

    if (!Number.isSafeInteger(change)) {

        settlementChipChange.textContent = "—";

        settlementChipChange.classList.add(
            "is-unknown"
        );

        return;

    }

    if (change > 0) {

        settlementChipChange.textContent =
            `+${formatNumber(change)}`;

    } else if (change === 0) {

        settlementChipChange.textContent = "±0";

        settlementChipChange.classList.add(
            "is-zero"
        );

    } else {

        settlementChipChange.textContent =
            formatNumber(change);

        settlementChipChange.classList.add(
            "is-negative"
        );

    }

}


/* ========================================
   UPDATE HAND STATUS
   ======================================== */

function updateHandStatus(
    state,
    dealerTotal,
    type
) {

    const final = hasSettlement(state);

    const isDealerBust =
        final &&
        Number.isInteger(dealerTotal) &&
        dealerTotal > 21;

    const isPlayerBust =
        final &&
        state.result === "DEALER_WIN" &&
        Number.isInteger(state.playerScore) &&
        state.playerScore > 21;

    const isPlayerWinner =
        final &&
        state.result === "PLAYER_WIN";

    const isBlackjack =
        type === settlementTypes.blackjack;

    dealerScorePill.hidden = false;

    dealerScoreElement.textContent =
    getDealerDisplayScore(state);

    dealerScorePill.classList.toggle(
        "is-bust",
        isDealerBust
    );

    dealerBustBadge.hidden =
        !isDealerBust;

    playerScorePill.classList.toggle(
        "is-bust",
        isPlayerBust
    );

    playerBustBadge.hidden =
        !isPlayerBust;

    playerWinnerBadge.hidden =
        !isPlayerWinner;

    playerVictory.hidden =
        !isPlayerWinner;

    winnerLabel.textContent =
        isBlackjack
            ? "NATURAL 21"
            : "WINNER";

    victoryLabel.textContent =
        isBlackjack
            ? "BLACKJACK"
            : "勝利";

    playerCards.classList.toggle(
        "winner-hand",
        isPlayerWinner
    );

    playerCards.classList.toggle(
        "player-bust-hand",
        isPlayerBust
    );

    settlementDealerBust.hidden =
        !isDealerBust;

    settlementPlayerBust.hidden =
        !isPlayerBust;

}


/* ========================================
   SETTLEMENT DETAILS
   ======================================== */

function updateSettlementDetail(
    state,
    type
) {

    let detail = "";

    if (type === settlementTypes.playerBust) {

        detail = "玩家點數超過 21 點。";

    } else if (type === settlementTypes.dealerBust) {

        detail = "莊家點數超過 21 點。";

    } else if (type === settlementTypes.push) {

        const change = getChipChange(state);

        detail = change === 0
            ? "本局籌碼淨變化為 0。"
            : "本局結果為平手，籌碼依伺服器結算。";

    } else if (type === settlementTypes.blackjack) {

        detail = "初始兩張牌達到 21 點。";

    }

    settlementDetail.textContent = detail;

    settlementDetail.hidden = !detail;

}


/* ========================================
   UPDATE SETTLEMENT
   ======================================== */

function updateSettlement(
    state,
    dealerTotal,
    type
) {

    settlementPanel.classList.remove(
        ...settlementClasses
    );

    const visible =
        hasSettlement(state) &&
        !nextRoundRequested;

    settlementPanel.hidden = !visible;

    if (!type) {

        return;

    }

    if (type.className) {

        settlementPanel.classList.add(
            type.className
        );

    }

    settlementIcon.textContent = type.icon;

    settlementTitle.textContent = type.title;

    settlementSubtitle.textContent =
        type.subtitle;

    settlementDealerScore.textContent =
        formatNumber(dealerTotal);

    settlementPlayerScore.textContent =
        formatNumber(state.playerScore);

    updateSettlementProfit(state);

    updateSettlementDetail(
        state,
        type
    );

}


/* ========================================
   OVERLAY MANAGEMENT
   ======================================== */

function closeNormalModals() {

    const openModals = $$(
        "[data-modal]:not([hidden])"
    );

    for (const modal of openModals) {

        closeModal(modal);

    }

}

function syncOverlayState() {

    const expired = isSessionExpired();

    connectionOverlay.hidden =
        !connectionFailed || expired;

    connectionOverlay.setAttribute(
        "aria-hidden",
        String(!connectionFailed || expired)
    );

    gameOverModal.hidden =
        !gameOverVisible || expired;

    gameOverModal.setAttribute(
        "aria-hidden",
        String(
            !gameOverVisible ||
            connectionFailed ||
            expired
        )
    );

    gameOverModal.inert =
        connectionFailed || expired;

    gameTable.inert =
        connectionFailed ||
        gameOverVisible ||
        expired;

    if (
        connectionFailed ||
        gameOverVisible ||
        expired
    ) {

        closeNormalModals();

    }

}


/* ========================================
   GAME OVER
   ======================================== */

function updateGameOver(state) {

    const previousVisible =
        gameOverVisible;

    gameOverVisible =
        state.phase === "game-over";

    if (gameOverVisible) {

        const outOfChips =
            state.chips === 0;

        gameOverTitle.textContent =
            outOfChips
                ? "籌碼已用盡"
                : "本次遊戲已結束";

        gameOverDescription.textContent =
            outOfChips
                ? "目前剩餘籌碼為 0，本次遊戲已結束。"
                : "目前牌局已結束，請返回首頁。";

        finalChips.textContent =
            formatNumber(state.chips);

    }

    syncOverlayState();

    if (
        gameOverVisible &&
        !previousVisible &&
        !connectionFailed &&
        !isSessionExpired()
    ) {

        gameOverModal.querySelector("a")?.focus();

    }

}


/* ========================================
   RENDER GAME STATE
   ======================================== */

function renderGameState(state) {

    validateGameState(state);

    currentGameState = state;

    availableActions = new Set(
        state.availableActions
    );

    if (!isFinalPhase(state)) {

        nextRoundRequested = false;

    }

    transitionStatus.hidden = true;

    for (const stage of stages) {

        stage.hidden =
            stage.dataset.gameStage !== state.phase;

    }

    const dealerTotal =
        getDealerScore(state);

    const type = getSettlementType(
        state,
        dealerTotal
    );

    if (nextRoundRequested) {

        phaseLabel.textContent =
            "請設定下一局下注金額";

    } else {

        phaseLabel.textContent =
            phaseLabels[state.phase];

    }

    renderCards(
        dealerCards,
        state.dealerCards
    );

    renderCards(
        playerCards,
        state.playerCards
    );

    playerScore.textContent =
        formatNumber(state.playerScore);

    currentBet.textContent =
        formatNumber(state.currentBet);

    currentChips.textContent =
        formatNumber(state.chips);

    // 同步更新會員或訪客資訊視窗的籌碼。

    updateAccountChips(state.chips);

    updateHandStatus(
        state,
        dealerTotal,
        type
    );

    updateSettlement(
        state,
        dealerTotal,
        type
    );

    updateBettingVisibility(state);

    updateGameOver(state);

    const chips = getAvailableChips();

    const bet = getSelectedBet();

    // 當籌碼餘額低於目前輸入值時，
    // 將預計下注調整到可用範圍。

    if (
        chips !== null &&
        bet !== null &&
        bet > chips
    ) {

        betInput.value = String(chips);

    }

    updateControls();

}


/* ========================================
   RESET TEMPORARY VISUAL STATUS
   ======================================== */

function resetHandVisuals() {

    playerWinnerBadge.hidden = true;

    playerVictory.hidden = true;

    playerBustBadge.hidden = true;

    dealerBustBadge.hidden = true;

    dealerScorePill.hidden = false;

    dealerScoreElement.textContent = "—";

    playerScorePill.classList.remove(
        "is-bust"
    );

    dealerScorePill.classList.remove(
        "is-bust"
    );

    playerCards.classList.remove(
        "winner-hand",
        "player-bust-hand"
    );

    settlementPanel.classList.remove(
        ...settlementClasses
    );

}


/* ========================================
   BASIC PENDING STATE
   ======================================== */

// 僅顯示等待後端回應的狀態。
// 不播放飛牌、逐張發牌或模擬莊家抽牌動畫。

function showPendingPhase(phase) {

    controlZone.classList.remove(
        "is-settlement-hidden"
    );

    settlementPanel.hidden = true;

    bettingPanel.hidden = true;

    playerActions.hidden = true;

    transitionStatus.hidden = false;

    phaseLabel.textContent =
        phaseLabels[phase] ??
        "處理遊戲操作中";

    for (const stage of stages) {

        stage.hidden =
            stage.dataset.gameStage !== phase;

    }

    if (phase === "dealing") {

        transitionMessage.textContent =
            "正在等待伺服器發牌結果…";

        resetHandVisuals();

        renderCards(dealerCards, []);

        renderCards(playerCards, []);

        playerScore.textContent = "—";

        dealerScoreElement.textContent = "—";

    } else if (phase === "dealer-turn") {

        transitionMessage.textContent =
            "正在等待莊家回合與伺服器結算…";

    } else {

        transitionMessage.textContent =
            "正在處理遊戲操作…";

    }

}


/* ========================================
   CONNECTION FAILURE
   ======================================== */

function showConnectionFailure(message) {

    connectionFailed = true;

    connectionErrorMessage.textContent =
        message;

    connectionErrorMessage.hidden = false;

    syncOverlayState();

}

function hideConnectionFailure() {

    connectionFailed = false;

    connectionErrorMessage.textContent = "";

    connectionErrorMessage.hidden = true;

    syncOverlayState();

}

function setReconnectLoading(loading) {

    reconnectLabel.textContent = loading
        ? "重新連線中…"
        : "重新連線";

    connectionLoading.hidden = !loading;

    reconnectIcon.classList.toggle(
        "is-spinning",
        loading
    );

}


/* ========================================
   UPDATE GAME - BACKEND REQUEST
   ======================================== */

async function updateGame(
    request,
    pendingPhase = null
) {

    if (busy || isSessionExpired()) {

        return;

    }

    const previousState =
        currentGameState;

    const startingNewRound =
        pendingPhase === "dealing";

    const previousChips =
        startingNewRound
            ? getAvailableChips()
            : null;

    busy = true;

    try {

        if (pendingPhase) {

            showPendingPhase(
                pendingPhase
            );

        }

        updateControls();

        // 所有實際遊戲操作由後端處理。

        const state = await request();

        validateGameState(state);

        // 成功取得新局後，
        // 保留下注前的籌碼基準。

        if (startingNewRound) {

            chipsBeforeRound = previousChips;

            nextRoundRequested = false;

        } else if (
            state.phase === "ready" ||
            state.phase === "betting"
        ) {

            chipsBeforeRound = null;

            nextRoundRequested = false;

        }

        // 成功取得資料，只更新一次遊戲畫面。

        hideConnectionFailure();

        renderGameState(state);

        setStatus(
            "牌局狀態已更新。",
            "info"
        );

    } catch (error) {

        // 保留完整錯誤資訊，方便開發時排查。

        console.error(
            "牌局更新失敗：",
            error
        );

        // 會員 Session 失效處理。
        // error 只能在 catch 區塊中使用。

        if (handleAccountError(error)) {

            chipsBeforeRound = null;

            nextRoundRequested = false;

            transitionStatus.hidden = true;

            syncOverlayState();

            setStatus(
                "登入狀態已失效，請重新登入。",
                "error"
            );

            return;

        }

        // 不確定後端是否完成操作，
        // 因此清除可能失準的籌碼基準。

        chipsBeforeRound = null;

        nextRoundRequested = false;

        transitionStatus.hidden = true;

        const message =
            error instanceof Error &&
            error.message
                ? error.message
                : "無法更新牌局，請稍後再試。";

        showConnectionFailure(message);

        // 恢復先前畫面，但不允許繼續操作，
        // 直到成功重新取得後端狀態。

        if (previousState) {

            try {

                renderGameState(
                    previousState
                );

            } catch (renderError) {

                console.error(
                    "無法恢復先前牌局畫面：",
                    renderError
                );

            }

        }

        setStatus(
            message,
            "error"
        );

        showToast(
            message,
            "error"
        );

    } finally {

        busy = false;

        updateControls();

        if (isSessionExpired()) {

            document.querySelector(
                "#session-expired-modal a"
            )?.focus();

        } else if (connectionFailed) {

            reconnectButton.focus();

        } else if (gameOverVisible) {

            gameOverModal.querySelector("a")?.focus();

        }

    }

}


/* ========================================
   CHIP SELECTION EVENTS
   ======================================== */

for (const button of chipButtons) {

    button.addEventListener(
        "click",
        () => {

            if (!canBet()) {

                return;

            }

            const chipValue = Number(
                button.dataset.chipValue
            );

            const bet = getSelectedBet() ?? 0;

            const chips = getAvailableChips();

            if (
                chips === null ||
                bet + chipValue > chips
            ) {

                showToast(
                    "下注金額不可超過現有籌碼。",
                    "warning"
                );

                return;

            }

            setSelectedBet(
                bet + chipValue
            );

        }
    );

}


/* ========================================
   CLEAR BET
   ======================================== */

clearBetButton.addEventListener(
    "click",
    () => {

        if (!canBet()) {

            return;

        }

        setSelectedBet(0);

    }
);


/* ========================================
   ALL IN
   ======================================== */

allInButton.addEventListener(
    "click",
    () => {

        if (!canBet()) {

            return;

        }

        const chips = getAvailableChips();

        if (chips !== null) {

            setSelectedBet(chips);

        }

    }
);


/* ========================================
   MANUAL BET INPUT
   ======================================== */

betInput.addEventListener(
    "input",
    () => {

        updateControls();

    }
);

betInput.addEventListener(
    "change",
    () => {

        const bet = getSelectedBet();

        const chips = getAvailableChips();

        if (chips === null) {

            return;

        }

        if (bet === null) {

            setSelectedBet(0);

        } else if (bet > chips) {

            setSelectedBet(chips);

            showToast(
                "已調整至可用籌碼上限。",
                "info"
            );

        }

    }
);


/* ========================================
   GAME ACTION EVENTS
   ======================================== */

for (const button of actionButtons) {

    button.addEventListener(
        "click",
        () => {

            const action =
                button.dataset.gameAction;

            if (
                isGameBlocked() ||
                !availableActions.has(action)
            ) {

                return;

            }

            let bet;

            if (action === "bet") {

                if (!canBet() || !isValidBet()) {

                    showToast(
                        "請確認下注金額及現有籌碼。",
                        "error"
                    );

                    return;

                }

                bet = getSelectedBet();

            }

            const pendingPhase =
                action === "bet"
                    ? "dealing"
                    : action === "stand"
                        ? "dealer-turn"
                        : null;

            updateGame(
                () => sendGameAction(
                    action,
                    bet
                ),
                pendingPhase
            );

        }
    );

}


/* ========================================
   REFRESH GAME
   ======================================== */

refreshButton.addEventListener(
    "click",
    () => {

        if (isGameBlocked()) {

            return;

        }

        updateGame(
            getGameState
        );

    }
);


/* ========================================
   RECONNECT
   ======================================== */

reconnectButton.addEventListener(
    "click",
    async () => {

        if (busy || isSessionExpired()) {

            return;

        }

        setReconnectLoading(true);

        try {

            // 只重新讀取狀態。
            // 不重送上一個 POST 操作。

            await updateGame(
                getGameState
            );

        } finally {

            setReconnectLoading(false);

        }

    }
);


/* ========================================
   NEXT ROUND
   ======================================== */

settlementNextButton.addEventListener(
    "click",
    () => {

        if (
            isGameBlocked() ||
            !currentGameState ||
            !availableActions.has("bet")
        ) {

            return;

        }

        const chips = getAvailableChips();

        if (chips === null || chips <= 0) {

            return;

        }

        nextRoundRequested = true;

        settlementPanel.hidden = true;

        resetHandVisuals();

        // 清除上一局的牌組顯示
        renderCards(dealerCards, []);
        renderCards(playerCards, []);

        // 重置雙方顯示點數
        dealerScoreElement.textContent = "—";
        playerScore.textContent = "—";

        controlZone.classList.remove(
            "is-settlement-hidden"
        );

        phaseLabel.textContent =
            "請設定下一局下注金額";

        for (const stage of stages) {

            stage.hidden = true;

        }

        bettingPanel.hidden = false;

        playerActions.hidden = true;

        setSelectedBet(
            Math.min(100, chips)
        );

        betInput.focus();

        betInput.scrollIntoView({

            behavior: window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
                ? "auto"
                : "smooth",

            block: "center"

        });

        showToast(
            "請設定下一局的下注金額。",
            "casino"
        );

        // 此時只開啟下注介面，
        // 不會直接向後端送出下注。

    }
);


/* ========================================
   CARD THEME SETTINGS
   ======================================== */

function applyCardTheme(
    theme,
    save = true
) {

    if (!validThemes.has(theme)) {

        theme = "red";

    }

    document.body.dataset.cardTheme =
        theme;

    for (const button of themeButtons) {

        const selected =
            button.dataset.themeChoice === theme;

        button.classList.toggle(
            "is-selected",
            selected
        );

        button.setAttribute(
            "aria-pressed",
            String(selected)
        );

    }

    if (save) {

        try {

            localStorage.setItem(
                themeStorageKey,
                theme
            );

        } catch (error) {

            console.warn(
                "無法儲存牌背設定：",
                error
            );

        }

    }

}


/* ========================================
   LOAD SETTINGS
   ======================================== */

function initializeSettings() {

    let theme = "red";

    try {

        const savedTheme =
            localStorage.getItem(
                themeStorageKey
            );

        if (validThemes.has(savedTheme)) {

            theme = savedTheme;

        }

    } catch (error) {

        console.warn(
            "無法讀取牌背設定：",
            error
        );

    }

    applyCardTheme(
        theme,
        false
    );

}

for (const button of themeButtons) {

    button.addEventListener(
        "click",
        () => {

            applyCardTheme(
                button.dataset.themeChoice
            );

        }
    );

}


/* ========================================
   INITIALIZE GAME
   ======================================== */

initializeSettings();

initializeGameAccount();

updateControls();

// 重新進入牌桌時，若上次籌碼已用盡，就開一場新遊戲。
await updateGame(
    async () => {

        const state = await getGameState();

        return state.phase === "game-over"
            ? restartGame()
            : state;

    }
);