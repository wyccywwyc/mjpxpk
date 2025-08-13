package com.mahjong.service;

import com.mahjong.dto.CheckOrderRequest;
import com.mahjong.dto.CreateGameRequest;
import com.mahjong.entity.Card;
import com.mahjong.entity.GameRecord;
import com.mahjong.entity.GameRoom;
import com.mahjong.mapper.CardMapper;
import com.mahjong.mapper.GameRecordMapper;
import com.mahjong.mapper.GameRoomMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

/**
 * 游戏服务类
 */
@Service
@RequiredArgsConstructor
public class GameService {
    
    private final GameRoomMapper gameRoomMapper;
    private final GameRecordMapper gameRecordMapper;
    private final CardMapper cardMapper;
    private final UserService userService;
    
    /**
     * 获取所有牌
     */
    public List<Card> getAllCards() {
        return cardMapper.selectAll();
    }
    
    /**
     * 生成打乱的牌序
     */
    public List<Card> generateShuffledCards() {
        List<Card> cards = getAllCards();
        Collections.shuffle(cards);
        return cards;
    }
    
    /**
     * 创建游戏房间
     */
    @Transactional
    public GameRoom createGame(CreateGameRequest request) {
        GameRoom gameRoom = new GameRoom();
        gameRoom.setRoomCode(generateRoomCode());
        gameRoom.setPlayerAName(request.getPlayerAName());
        gameRoom.setTargetSequence(request.getTargetSequence());
        gameRoom.setIsLocked(false);
        gameRoom.setStatus("WAITING");
        
        gameRoomMapper.insert(gameRoom);
        return gameRoom;
    }
    
    /**
     * 根据房间码获取游戏房间
     */
    public GameRoom getGameByRoomCode(String roomCode) {
        return gameRoomMapper.selectByRoomCode(roomCode);
    }
    
    /**
     * 锁定房间牌序
     */
    public void lockRoom(Long roomId) {
        gameRoomMapper.lockRoom(roomId);
    }
    
    /**
     * 解锁房间牌序
     */
    public void unlockRoom(Long roomId) {
        gameRoomMapper.unlockRoom(roomId);
    }
    
    /**
     * 根据ID获取游戏房间
     */
    public GameRoom getGameRoomById(Long roomId) {
        return gameRoomMapper.selectById(roomId);
    }
    
    /**
     * 检查排序
     */
    @Transactional
    public GameRecord checkOrder(CheckOrderRequest request) {
        GameRoom gameRoom = gameRoomMapper.selectById(request.getRoomId());
        if (gameRoom == null) {
            throw new RuntimeException("游戏房间不存在");
        }
        
        // 获取或创建游戏记录
        GameRecord gameRecord = gameRecordMapper.selectLatestByRoomId(request.getRoomId());
        if (gameRecord == null || gameRecord.getIsCompleted()) {
            gameRecord = new GameRecord();
            gameRecord.setRoomId(request.getRoomId());
            gameRecord.setPlayerBName(request.getPlayerBName());
            gameRecord.setAttemptCount(0);
            gameRecord.setIsCompleted(false);
            
            // 设置用户信息
            if (request.getUserId() != null) {
                gameRecord.setUserId(request.getUserId());
            }
            if (request.getSessionId() != null) {
                gameRecord.setSessionId(request.getSessionId());
            }
            
            gameRecordMapper.insert(gameRecord);
        }
        
        // 增加尝试次数
        gameRecord.setAttemptCount(gameRecord.getAttemptCount() + 1);
        gameRecord.setCurrentSequence(request.getCurrentSequence());
        
        // 计算正确位置数量
        int correctCount = calculateCorrectCount(gameRoom.getTargetSequence(), request.getCurrentSequence());
        gameRecord.setCorrectCount(correctCount);
        
        // 检查是否完成
        boolean isCompleted = correctCount == 10;
        if (isCompleted) {
            gameRecord.setIsCompleted(true);
            gameRecord.setCompletedAt(LocalDateTime.now());
            gameRoom.setStatus("COMPLETED");
            gameRoomMapper.updateById(gameRoom);
            
            // 更新用户统计
            if (gameRecord.getUserId() != null) {
                userService.updateUserGameStats(gameRecord.getUserId(), gameRecord.getAttemptCount(), true);
            }
        } else if (gameRecord.getUserId() != null) {
            // 即使未完成，也更新用户的游戏次数
            userService.updateUserGameStats(gameRecord.getUserId(), gameRecord.getAttemptCount(), false);
        }
        
        gameRecordMapper.updateById(gameRecord);
        return gameRecord;
    }
    
    /**
     * 计算正确位置数量
     */
    private int calculateCorrectCount(List<Card> targetSequence, List<Card> currentSequence) {
        if (targetSequence == null || currentSequence == null) {
            return 0;
        }
        
        int correctCount = 0;
        int minSize = Math.min(targetSequence.size(), currentSequence.size());
        
        for (int i = 0; i < minSize; i++) {
            Card targetCard = targetSequence.get(i);
            Card currentCard = currentSequence.get(i);
            
            if (targetCard != null && currentCard != null && 
                targetCard.getId() != null && currentCard.getId() != null &&
                targetCard.getId().equals(currentCard.getId())) {
                correctCount++;
            }
        }
        return correctCount;
    }
    
    /**
     * 生成房间码
     */
    private String generateRoomCode() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
    }
}