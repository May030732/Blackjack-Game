package blackjack.controller;

import blackjack.model.GameRecord;
import blackjack.repository.HistoryRepository;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/history")
public class HistoryController {

    private final HistoryRepository historyRepository;

    public HistoryController(HistoryRepository historyRepository) {
        this.historyRepository = historyRepository;
    }

    // 登入會員可以查看所有對局紀錄。
    @GetMapping
    public ResponseEntity<List<GameRecord>> getAllHistory(
            @SessionAttribute(name = "memberUid", required = false) Integer memberUid) {
        if (memberUid == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        return ResponseEntity.ok(historyRepository.findAll());
    }

    // 依紀錄 ID 查詢單筆對局。
    @GetMapping("/{id}")
    public ResponseEntity<GameRecord> getHistoryById(
            @PathVariable("id") int id,
            @SessionAttribute(name = "memberUid", required = false) Integer memberUid) {
        if (memberUid == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        GameRecord record = historyRepository.findById(id);

        if (record == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(record);
    }

    // 依完整玩家名稱查詢。
    @GetMapping("/search")
    public ResponseEntity<List<GameRecord>> searchHistoryByName(
            @RequestParam("name") String name,
            @SessionAttribute(name = "memberUid", required = false) Integer memberUid) {
        if (memberUid == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        if (name.isBlank()) {
            return ResponseEntity.badRequest().build();
        }

        return ResponseEntity.ok(historyRepository.findByPlayerName(name.trim()));
    }

    // 依玩家 UID 查詢。
    @GetMapping("/player/{uid}")
    public ResponseEntity<List<GameRecord>> searchHistoryByUid(
            @PathVariable("uid") int uid,
            @SessionAttribute(name = "memberUid", required = false) Integer memberUid) {
        if (memberUid == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        return ResponseEntity.ok(historyRepository.findByUid(uid));
    }

    // 新增遊戲歷史紀錄。
    @PostMapping
    public ResponseEntity<String> createHistory(@RequestBody GameRecord record) {
        int rows = historyRepository.save(record);

        if (rows == 1) {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body("History saved successfully!");
        }

        return ResponseEntity.internalServerError()
                .body("History save failed!");
    }
}