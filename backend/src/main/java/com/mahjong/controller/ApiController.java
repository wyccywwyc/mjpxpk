package com.mahjong.controller;

import com.mahjong.dto.ApiResponse;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

/**
 * API 控制器 - 提供通用 API 接口
 */
@RestController
@RequestMapping("/")

public class ApiController {
    
    /**
     * 健康检查接口
     */
    @GetMapping("/health")
    @RequestMapping(value = "/health", method = {RequestMethod.GET, RequestMethod.HEAD})
    public ApiResponse<Map<String, Object>> health() {
        Map<String, Object> data = new HashMap<>();
        data.put("status", "UP");
        data.put("timestamp", LocalDateTime.now());
        data.put("service", "mahjong-game-backend");
        data.put("version", "1.0.0");
        return ApiResponse.success("服务健康检查通过", data);
    }
}