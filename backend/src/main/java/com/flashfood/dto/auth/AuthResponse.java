package com.flashfood.dto.auth;

import java.util.UUID;

public record AuthResponse(
        String token,
        String type,
        UUID userId,
        String email,
        String fullName,
        String role
) {
    public AuthResponse(String token, UUID userId, String email, String fullName, String role) {
        this(token, "Bearer", userId, email, fullName, role);
    }
}
