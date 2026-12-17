package com.flashfood.controller;

import com.flashfood.dto.auth.AuthResponse;
import com.flashfood.dto.auth.LoginRequest;
import com.flashfood.dto.auth.RegisterRequest;
import com.flashfood.security.UserPrincipal;
import com.flashfood.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final boolean selfRegistrationEnabled;

    public AuthController(
            AuthService authService,
            @Value("${flashfood.auth.self-registration-enabled:false}") boolean selfRegistrationEnabled
    ) {
        this.authService = authService;
        this.selfRegistrationEnabled = selfRegistrationEnabled;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        if (!selfRegistrationEnabled) {
            return ResponseEntity.notFound().build();
        }
        AuthResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Não autenticado"));
        }
        return ResponseEntity.ok(Map.of(
                "id", principal.getId(),
                "email", principal.getUsername(),
                "fullName", principal.getFullName(),
                "roles", principal.getAuthorities()
        ));
    }
}
