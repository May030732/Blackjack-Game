package blackjack.controller;

import blackjack.model.BlackJackGame;
import blackjack.model.DebugScenario;
import blackjack.model.GameState;

import jakarta.servlet.http.HttpSession;

import java.util.Arrays;
import java.util.List;
import java.util.Map;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Demo 作弊功能。blackjack.debug.enabled 不是 true 時，這些 API 不存在。
@RestController
@RequestMapping("/api/debug")
@ConditionalOnProperty(name = "blackjack.debug.enabled", havingValue = "true")
public class DebugController {

    @GetMapping("/scenarios")
    public List<Map<String, String>> scenarios() {
        return Arrays.stream(DebugScenario.values())
                .map(s -> Map.of("id", s.name(), "label", s.getLabel()))
                .toList();
    }

    // 指定下一次下注要使用的劇本。
    @PostMapping("/scenario")
    public ResponseEntity<?> arm(
            @RequestBody Map<String, String> request, HttpSession session) {

        synchronized (session) {
            DebugScenario scenario = Arrays.stream(DebugScenario.values())
                    .filter(s -> s.name().equals(request.get("id")))
                    .findFirst()
                    .orElse(null);

            if (scenario == null) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "沒有這個測試牌局。"));
            }

            if (session.getAttribute("blackjackGame") instanceof BlackJackGame game
                    && game.getState() == GameState.PLAYER_TURN) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "請先完成目前這一局。"));
            }

            session.setAttribute("debugNext", scenario);
            return ResponseEntity.ok(Map.of("id", scenario.name()));
        }
    }
}
