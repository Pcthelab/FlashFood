package com.flashfood.repository;

import com.flashfood.model.SimulationSession;
import com.flashfood.model.enums.SessionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SimulationSessionRepository extends JpaRepository<SimulationSession, UUID> {
    
    // IDOR Protection: Always scope queries by the authenticated user's ID
    Optional<SimulationSession> findByIdAndUserId(UUID id, UUID userId);
    
    List<SimulationSession> findByUserIdOrderByStartedAtDesc(UUID userId);
    
    Optional<SimulationSession> findFirstByUserIdAndStatusOrderByStartedAtDesc(UUID userId, SessionStatus status);
}
