package blackjack.model;

public class HitAction extends GameAction {

    @Override
    public boolean isValid(BlackJackGame game) {
        return game != null
                && game.getState() == GameState.PLAYER_TURN;
    }

    @Override
    public void execute(BlackJackGame game) {
        game.executeHit();
    }
}