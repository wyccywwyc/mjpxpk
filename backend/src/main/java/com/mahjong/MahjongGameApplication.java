package com.mahjong;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * 麻将排序对战游戏启动类
 */
@SpringBootApplication
@MapperScan("com.mahjong.mapper")
public class MahjongGameApplication {
    public static void main(String[] args) {
        SpringApplication.run(MahjongGameApplication.class, args);
    }
}