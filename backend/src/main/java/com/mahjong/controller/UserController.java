package com.mahjong.controller;

import com.mahjong.dto.ApiResponse;
import com.mahjong.dto.UserRegistrationRequest;
import com.mahjong.dto.UserStats;
import com.mahjong.entity.User;
import com.mahjong.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

/**
 * 用户管理控制器
 */
@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
public class UserController {
    
    private final UserService userService;
    
    /**
     * 用户注册
     */
    @PostMapping("/register")
    public ApiResponse<User> registerUser(@Valid @RequestBody UserRegistrationRequest request) {
        try {
            User user = userService.registerUser(request);
            return ApiResponse.success("用户注册成功", user);
        } catch (Exception e) {
            return ApiResponse.error("用户注册失败: " + e.getMessage());
        }
    }
    
    /**
     * 创建匿名用户
     */
    @PostMapping("/anonymous")
    public ApiResponse<User> createAnonymousUser() {
        try {
            User user = userService.createAnonymousUser();
            return ApiResponse.success("匿名用户创建成功", user);
        } catch (Exception e) {
            return ApiResponse.error("匿名用户创建失败: " + e.getMessage());
        }
    }
    
    /**
     * 获取用户信息
     */
    @GetMapping("/{userId}")
    public ApiResponse<User> getUserById(@PathVariable Long userId) {
        try {
            User user = userService.getUserById(userId);
            if (user == null) {
                return ApiResponse.error(404, "用户不存在");
            }
            return ApiResponse.success(user);
        } catch (Exception e) {
            return ApiResponse.error("获取用户信息失败: " + e.getMessage());
        }
    }
    
    /**
     * 获取用户统计信息
     */
    @GetMapping("/{userId}/stats")
    public ApiResponse<UserStats> getUserStats(@PathVariable Long userId) {
        try {
            UserStats stats = userService.getUserStats(userId);
            if (stats == null) {
                return ApiResponse.error(404, "用户统计信息不存在");
            }
            return ApiResponse.success(stats);
        } catch (Exception e) {
            return ApiResponse.error("获取用户统计失败: " + e.getMessage());
        }
    }
    
    /**
     * 检查用户名是否可用
     */
    @GetMapping("/check-username")
    public ApiResponse<Boolean> checkUsernameAvailable(@RequestParam String username) {
        try {
            boolean available = userService.isUsernameAvailable(username);
            return ApiResponse.success(available);
        } catch (Exception e) {
            return ApiResponse.error("检查用户名失败: " + e.getMessage());
        }
    }
    
    /**
     * 根据用户名获取用户
     */
    @GetMapping("/by-username/{username}")
    public ApiResponse<User> getUserByUsername(@PathVariable String username) {
        try {
            User user = userService.getUserByUsername(username);
            if (user == null) {
                return ApiResponse.error(404, "用户不存在");
            }
            return ApiResponse.success(user);
        } catch (Exception e) {
            return ApiResponse.error("获取用户信息失败: " + e.getMessage());
        }
    }
}