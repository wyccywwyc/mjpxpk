# 用户注册与排名系统设计文档

## 概述

本设计文档描述了为麻将排序对战游戏添加用户注册和排名功能的技术实现方案。系统将在现有架构基础上扩展，添加用户管理、游戏记录追踪和排名统计功能。

## 架构设计

### 整体架构
```
前端 (Vue.js)
├── 用户注册组件
├── 排行榜组件
├── 个人统计组件
└── 游戏记录组件

后端 (Spring Boot)
├── 用户管理服务
├── 游戏记录服务
├── 排名统计服务
└── 数据同步服务

数据库 (MySQL)
├── 用户表 (users)
├── 游戏记录表 (game_records) - 扩展
├── 用户统计表 (user_statistics)
└── 排名缓存表 (ranking_cache)
```

### 数据流设计
1. **用户注册流程**: 邀请链接 → 用户名输入 → 验证保存 → 进入游戏
2. **游戏记录流程**: 开始游戏 → 实时记录 → 完成统计 → 更新排名
3. **排名查询流程**: 请求排行榜 → 缓存查询 → 实时计算 → 返回结果

## 组件和接口设计

### 前端组件

#### 1. UserRegistrationDialog 组件
```vue
<template>
  <el-dialog v-model="visible" title="欢迎来到麻将排序挑战">
    <el-form :model="form" :rules="rules">
      <el-form-item label="请输入您的用户名" prop="username">
        <el-input v-model="form.username" placeholder="2-20个字符，支持中英文数字" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="skipRegistration">跳过</el-button>
      <el-button type="primary" @click="submitRegistration">开始游戏</el-button>
    </template>
  </el-dialog>
</template>
```

#### 2. RankingBoard 组件
```vue
<template>
  <div class="ranking-board">
    <el-table :data="rankings" stripe>
      <el-table-column prop="rank" label="排名" width="80" />
      <el-table-column prop="username" label="用户名" />
      <el-table-column prop="bestScore" label="最佳成绩" />
      <el-table-column prop="avgAttempts" label="平均尝试" />
      <el-table-column prop="gameCount" label="游戏次数" />
    </el-table>
    <el-pagination :total="total" @current-change="handlePageChange" />
  </div>
</template>
```

#### 3. UserStats 组件
```vue
<template>
  <div class="user-stats">
    <el-card>
      <h3>个人统计</h3>
      <el-descriptions :column="2">
        <el-descriptions-item label="总游戏次数">{{ stats.totalGames }}</el-descriptions-item>
        <el-descriptions-item label="最佳成绩">{{ stats.bestScore }}</el-descriptions-item>
        <el-descriptions-item label="平均尝试">{{ stats.avgAttempts }}</el-descriptions-item>
        <el-descriptions-item label="当前排名">{{ stats.currentRank }}</el-descriptions-item>
      </el-descriptions>
    </el-card>
  </div>
</template>
```

### 后端API接口

#### 1. 用户管理接口
```java
@RestController
@RequestMapping("/api/users")
public class UserController {
    
    @PostMapping("/register")
    public ApiResponse<User> registerUser(@RequestBody UserRegistrationRequest request);
    
    @GetMapping("/{userId}/stats")
    public ApiResponse<UserStats> getUserStats(@PathVariable Long userId);
    
    @GetMapping("/check-username")
    public ApiResponse<Boolean> checkUsernameAvailable(@RequestParam String username);
}
```

#### 2. 排名统计接口
```java
@RestController
@RequestMapping("/api/rankings")
public class RankingController {
    
    @GetMapping("/leaderboard")
    public ApiResponse<PageResult<RankingEntry>> getLeaderboard(
        @RequestParam(defaultValue = "1") int page,
        @RequestParam(defaultValue = "20") int size);
    
    @GetMapping("/user/{userId}")
    public ApiResponse<UserRanking> getUserRanking(@PathVariable Long userId);
    
    @PostMapping("/refresh")
    public ApiResponse<Void> refreshRankings();
}
```

#### 3. 游戏记录接口扩展
```java
@RestController
@RequestMapping("/api/game")
public class GameController {
    
    @PostMapping("/start")
    public ApiResponse<GameSession> startGame(@RequestBody StartGameRequest request);
    
    @PostMapping("/record-attempt")
    public ApiResponse<AttemptResult> recordAttempt(@RequestBody AttemptRequest request);
    
    @PostMapping("/complete")
    public ApiResponse<GameResult> completeGame(@RequestBody CompleteGameRequest request);
}
```

## 数据模型设计

### 1. 用户表 (users)
```sql
CREATE TABLE users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL,
    display_name VARCHAR(100),
    avatar_url VARCHAR(255),
    total_games INT DEFAULT 0,
    best_score INT DEFAULT NULL,
    avg_attempts DECIMAL(5,2) DEFAULT 0,
    current_rank INT DEFAULT NULL,
    is_anonymous BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_username (username),
    INDEX idx_rank (current_rank),
    INDEX idx_best_score (best_score)
);
```

### 2. 扩展游戏记录表 (game_records)
```sql
ALTER TABLE game_records 
ADD COLUMN user_id BIGINT,
ADD COLUMN session_id VARCHAR(64),
ADD COLUMN start_time TIMESTAMP,
ADD COLUMN end_time TIMESTAMP,
ADD COLUMN total_duration INT,
ADD COLUMN ip_address VARCHAR(45),
ADD COLUMN user_agent TEXT,
ADD FOREIGN KEY (user_id) REFERENCES users(id);

CREATE INDEX idx_user_game ON game_records(user_id, created_at);
CREATE INDEX idx_session ON game_records(session_id);
```

### 3. 用户统计表 (user_statistics)
```sql
CREATE TABLE user_statistics (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    date DATE NOT NULL,
    games_played INT DEFAULT 0,
    games_completed INT DEFAULT 0,
    total_attempts INT DEFAULT 0,
    best_score_today INT DEFAULT NULL,
    avg_attempts_today DECIMAL(5,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id),
    UNIQUE KEY uk_user_date (user_id, date),
    INDEX idx_date (date)
);
```

### 4. 排名缓存表 (ranking_cache)
```sql
CREATE TABLE ranking_cache (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    username VARCHAR(50) NOT NULL,
    rank_position INT NOT NULL,
    best_score INT NOT NULL,
    avg_attempts DECIMAL(5,2) NOT NULL,
    total_games INT NOT NULL,
    last_game_time TIMESTAMP,
    cache_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id),
    UNIQUE KEY uk_user (user_id),
    INDEX idx_rank (rank_position),
    INDEX idx_score (best_score)
);
```

## 错误处理策略

### 1. 用户注册错误
- **用户名格式错误**: 返回具体的格式要求提示
- **网络连接失败**: 允许离线模式，稍后同步
- **服务器错误**: 使用默认游客身份继续游戏

### 2. 游戏记录错误
- **数据库连接失败**: 本地缓存记录，定期重试同步
- **数据格式错误**: 记录错误日志，使用默认值
- **并发冲突**: 使用乐观锁和重试机制

### 3. 排名查询错误
- **缓存失效**: 实时计算并更新缓存
- **查询超时**: 返回缓存数据并异步更新
- **数据不一致**: 触发数据校验和修复流程

## 测试策略

### 1. 单元测试
- 用户注册验证逻辑
- 游戏记录计算逻辑
- 排名统计算法
- 数据库操作方法

### 2. 集成测试
- 用户注册到游戏完整流程
- 多用户并发游戏场景
- 排名实时更新验证
- 数据一致性检查

### 3. 性能测试
- 大量用户注册压力测试
- 排行榜查询性能测试
- 数据库查询优化验证
- 缓存命中率测试

### 4. 用户体验测试
- 注册流程易用性测试
- 排行榜加载速度测试
- 移动端适配测试
- 网络异常恢复测试

## 部署和监控

### 1. 数据库迁移
```sql
-- 迁移脚本示例
-- 1. 创建新表
-- 2. 迁移现有数据
-- 3. 添加索引
-- 4. 验证数据完整性
```

### 2. 缓存策略
- **Redis缓存**: 排行榜数据缓存30分钟
- **本地缓存**: 用户统计数据缓存5分钟
- **CDN缓存**: 静态排名页面缓存1小时

### 3. 监控指标
- 用户注册成功率
- 游戏记录保存成功率
- 排行榜查询响应时间
- 数据库连接池状态
- 缓存命中率

### 4. 告警设置
- 用户注册失败率 > 5%
- 数据库响应时间 > 2秒
- 排名计算错误 > 10次/小时
- 内存使用率 > 80%