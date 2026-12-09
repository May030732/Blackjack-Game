package blackjack.model;

import static blackjack.model.Rank.*;

import java.util.ArrayList;
import java.util.List;

// Demo 用的固定牌局。
// 發牌順序：玩家、莊家、玩家、莊家，之後依序是補牌。
// actions 是玩家唯一能按的操作順序，確保結果不會跑掉。
public enum DebugScenario {

    PLAYER_BLACKJACK("玩家 Blackjack（賠 3:2）", List.of(),
            ACE, NINE, KING, SEVEN),
    DEALER_BLACKJACK("莊家 Blackjack", List.of(),
            TEN, ACE, NINE, KING),
    BLACKJACK_PUSH("雙方 Blackjack 平手", List.of(),
            ACE, ACE, KING, QUEEN),
    PLAYER_WIN("玩家點數勝（20 對 18）", List.of("stand"),
            TEN, TEN, QUEEN, EIGHT),
    DEALER_WIN("莊家點數勝（17 對 19）", List.of("stand"),
            TEN, TEN, SEVEN, NINE),
    PUSH("平手（18 對 18）", List.of("stand"),
            TEN, TEN, EIGHT, EIGHT),
    PLAYER_BUST("玩家爆牌", List.of("hit"),
            TEN, NINE, SIX, EIGHT, KING),
    DEALER_BUST("莊家爆牌", List.of("stand"),
            TEN, TEN, EIGHT, SIX, KING),
    HIT_TO_21("要牌到 21 點獲勝", List.of("hit", "stand"),
            FIVE, TEN, SIX, SEVEN, QUEEN),
    SOFT_ACE("A 從 11 變 1，最後 21 點獲勝", List.of("hit", "hit", "stand"),
            ACE, TEN, SIX, EIGHT, KING, FOUR);

    private final String label;
    private final List<String> actions;
    private final List<Rank> ranks;

    DebugScenario(String label, List<String> actions, Rank... ranks) {
        this.label = label;
        this.actions = actions;
        this.ranks = List.of(ranks);
    }

    public String getLabel() {
        return label;
    }

    public List<String> getActions() {
        return actions;
    }

    public Deck createDeck() {
        List<Card> cards = new ArrayList<>();

        // 花色輪流分配，同一局不會出現重複的牌。
        for (int i = 0; i < ranks.size(); i++) {
            cards.add(new Card(Suit.values()[i % Suit.values().length], ranks.get(i)));
        }

        return new Deck(cards);
    }
}
