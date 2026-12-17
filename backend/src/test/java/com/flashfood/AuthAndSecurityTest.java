package com.flashfood;

import com.flashfood.dto.auth.AuthResponse;
import com.flashfood.dto.auth.LoginRequest;
import com.flashfood.dto.auth.RegisterRequest;
import com.flashfood.dto.simulation.StartSimulationRequest;
import com.flashfood.exception.AccessDeniedException;
import com.flashfood.model.User;
import com.flashfood.repository.UserRepository;
import com.flashfood.security.UserPrincipal;
import com.flashfood.service.AuthService;
import com.flashfood.service.SimulationService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
public class AuthAndSecurityTest {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SimulationService simulationService;

    @Test
    @DisplayName("Should register new user with BCrypt hashed password and valid JWT token")
    void shouldRegisterUserWithBCrypt() {
        RegisterRequest request = new RegisterRequest("chef.alex@flashfood.com", "SecretPass123!", "Alex Master Chef");
        AuthResponse response = authService.register(request);

        assertThat(response.token()).isNotBlank();
        assertThat(response.email()).isEqualTo("chef.alex@flashfood.com");
        assertThat(response.fullName()).isEqualTo("Alex Master Chef");

        User user = userRepository.findByEmail("chef.alex@flashfood.com").orElseThrow();
        assertThat(user.getPasswordHash()).startsWith("$2a$12$"); // BCrypt strength 12 prefix
        assertThat(user.getPasswordHash()).isNotEqualTo("SecretPass123!");
    }

    @Test
    @DisplayName("Should authenticate registered user and return JWT")
    void shouldLoginUserSuccessfully() {
        authService.register(new RegisterRequest("maria@flashfood.com", "Password123!", "Maria Silva"));

        AuthResponse auth = authService.login(new LoginRequest("maria@flashfood.com", "Password123!"));
        assertThat(auth.token()).isNotBlank();
        assertThat(auth.email()).isEqualTo("maria@flashfood.com");
    }

    @Test
    @DisplayName("IDOR Protection: User B cannot access or view User A's simulation session")
    void shouldPreventIdorAccessAcrossUsers() {
        // Register User A and User B
        AuthResponse userA = authService.register(new RegisterRequest("user.a@flashfood.com", "Pass123!", "User Alpha"));
        AuthResponse userB = authService.register(new RegisterRequest("user.b@flashfood.com", "Pass123!", "User Beta"));

        UserPrincipal principalA = UserPrincipal.create(userRepository.findById(userA.userId()).orElseThrow());
        UserPrincipal principalB = UserPrincipal.create(userRepository.findById(userB.userId()).orElseThrow());

        // User A starts a simulation session
        StartSimulationRequest startReq = new StartSimulationRequest(3000L, 3500L, 1500L, 1200L, 5000L, null, 1.0);
        var sessionA = simulationService.startSimulation(startReq, principalA);

        // User B attempts to access User A's session using its UUID (IDOR Attack)
        assertThatThrownBy(() -> simulationService.getSessionById(sessionA.id(), principalB))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("Acesso negado");
    }
}
