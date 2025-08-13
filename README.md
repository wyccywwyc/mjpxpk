# 麻将排序对战游戏

## 项目架构
- 前端：Vue.js 3 + Element Plus
- 后端：Spring Boot + MyBatis
- 数据库：MySQL

## 项目结构
```
mahjong-game/
├── frontend/           # Vue.js前端
│   ├── src/
│   │   ├── components/
│   │   ├── views/
│   │   ├── api/
│   │   └── utils/
│   ├── package.json
│   └── vite.config.js
├── backend/            # Spring Boot后端
│   ├── src/main/java/
│   │   └── com/mahjong/
│   │       ├── controller/
│   │       ├── service/
│   │       ├── entity/
│   │       └── mapper/
│   ├── src/main/resources/
│   │   ├── mapper/
│   │   └── application.yml
│   └── pom.xml
└── database/           # 数据库脚本
    └── init.sql
```

## 功能特性
- A玩家创建游戏并设定牌序
- 生成邀请链接分享给B玩家
- B玩家通过链接进入挑战
- 实时反馈正确位置数量
- 牌序锁定机制
- 游戏记录统计