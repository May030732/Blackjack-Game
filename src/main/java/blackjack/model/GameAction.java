package blackjack.model;

public abstract class GameAction implements ActionValidator {

    public abstract void execute(BlackJackGame game);
}