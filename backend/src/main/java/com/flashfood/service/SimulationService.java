package com.flashfood.service;

import com.flashfood.domain.config.SimulationConfig;
import com.flashfood.domain.config.SimulationStats;
import com.flashfood.domain.model.OrderItem;
import com.flashfood.domain.model.OrderTicket;
import com.flashfood.domain.ports.ISimulationEventPublisher;
import com.flashfood.domain.service.SimulationEngine;
import com.flashfood.dto.simulation.SimulationSessionResponse;
import com.flashfood.dto.simulation.SimulationSnapshotResponse;
import com.flashfood.dto.simulation.StartSimulationRequest;
import com.flashfood.exception.AccessDeniedException;
import com.flashfood.exception.ResourceNotFoundException;
import com.flashfood.model.SimulationSession;
import com.flashfood.model.User;
import com.flashfood.model.enums.SessionStatus;
import com.flashfood.repository.SimulationSessionRepository;
import com.flashfood.repository.UserRepository;
import com.flashfood.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
@ConditionalOnProperty(name = "flashfood.simulation.enabled", havingValue = "true")
public class SimulationService {

    private final SimulationSessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final ISimulationEventPublisher publisher;

    // Active simulation engines mapped per authenticated user ID
    private final Map<UUID, SimulationEngine> userEngines = new ConcurrentHashMap<>();
    private final Map<UUID, UUID> userActiveSessionIds = new ConcurrentHashMap<>();

    public SimulationService(
            SimulationSessionRepository sessionRepository,
            UserRepository userRepository,
            ISimulationEventPublisher publisher
    ) {
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
        this.publisher = publisher;
    }

    @Transactional
    public SimulationSessionResponse startSimulation(StartSimulationRequest request, UserPrincipal principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado."));

        // If there is already an active engine for this user, stop it cleanly
        stopUserEngineIfExists(user.getId(), "Iniciando nova sessão");

        // 1. Create and persist SimulationSession in PostgreSQL
        SimulationSession session = new SimulationSession(
                user,
                request.customerArrivalIntervalMs(),
                request.cookFulfillmentIntervalMs(),
                request.orderTakerTimeMs() != null ? request.orderTakerTimeMs() : 1500L,
                request.serverDeliveryTimeMs() != null ? request.serverDeliveryTimeMs() : 1200L,
                request.diningTimeMs() != null ? request.diningTimeMs() : 5000L,
                request.speedMultiplier() != null ? BigDecimal.valueOf(request.speedMultiplier()) : BigDecimal.ONE,
                request.maxRunTimeSeconds()
        );
        session = sessionRepository.save(session);

        // 2. Instantiate and configure domain SimulationEngine
        SimulationConfig config = new SimulationConfig(
                request.customerArrivalIntervalMs(),
                request.cookFulfillmentIntervalMs(),
                session.getOrderTakerTimeMs(),
                session.getServerDeliveryTimeMs(),
                session.getDiningTimeMs(),
                request.maxRunTimeSeconds(),
                session.getSpeedMultiplier().doubleValue()
        );

        SimulationEngine engine = new SimulationEngine(
                config,
                publisher,
                null,
                null,
                null,
                null,
                null,
                null
        );

        userEngines.put(user.getId(), engine);
        userActiveSessionIds.put(user.getId(), session.getId());

        // 3. Start engine
        engine.start(Boolean.TRUE.equals(request.automaticArrivals()));

        return mapToSessionResponse(session);
    }

    @Transactional
    public void stopSimulation(UserPrincipal principal, String reason) {
        UUID userId = principal.getId();
        SimulationEngine engine = userEngines.get(userId);
        if (engine != null) {
            engine.stop(reason != null ? reason : "Interrompido pelo usuário");
        }

        UUID sessionId = userActiveSessionIds.get(userId);
        if (sessionId != null) {
            sessionRepository.findByIdAndUserId(sessionId, userId).ifPresent(session -> {
                session.setStatus(SessionStatus.STOPPED);
                session.setEndedAt(Instant.now());
                if (engine != null) {
                    SimulationStats stats = engine.getStats();
                    session.setTotalOrders(stats.totalOrdersDelivered());
                    session.setTotalRevenue(BigDecimal.valueOf(stats.totalRevenue()));
                    session.setAvgWaitTimeMs(stats.averageWaitTimeMs());
                }
                sessionRepository.save(session);
            });
        }
    }

    @Transactional
    public void resetSimulation(UserPrincipal principal) {
        UUID userId = principal.getId();
        stopSimulation(principal, "Resetting");

        SimulationEngine engine = userEngines.get(userId);
        if (engine != null) {
            engine.reset();
            userEngines.remove(userId);
            userActiveSessionIds.remove(userId);
        }
    }

    @Transactional
    public void spawnCustomer(UserPrincipal principal, String customerName, String paymentMethod) {
        SimulationEngine engine = userEngines.get(principal.getId());
        if (engine == null || engine.getStatus() != com.flashfood.domain.config.SimulationStatus.RUNNING) {
            StartSimulationRequest defaultReq = new StartSimulationRequest(6000L, 8000L, 3000L, 4000L, 25000L, null, 1.0, false);
            startSimulation(defaultReq, principal);
            engine = userEngines.get(principal.getId());
        }
        if (engine != null) {
            engine.spawnCustomer(customerName, paymentMethod);
        }
    }

    public boolean releaseTable(UserPrincipal principal, int tableNumber) {
        SimulationEngine engine = userEngines.get(principal.getId());
        return engine != null && engine.releaseTable(tableNumber);
    }

    public void updateSpeed(UserPrincipal principal, double speed) {
        SimulationEngine engine = userEngines.get(principal.getId());
        if (engine != null) {
            SimulationConfig cur = engine.getConfig();
            SimulationConfig updated = new SimulationConfig(
                    cur.customerArrivalIntervalMs(),
                    cur.cookFulfillmentIntervalMs(),
                    cur.orderTakerTimeMs(),
                    cur.serverDeliveryTimeMs(),
                    cur.diningTimeMs(),
                    cur.maxRunTimeSeconds(),
                    speed
            );
            engine.updateConfig(updated);
        }
    }

    public SimulationSnapshotResponse getSnapshot(UserPrincipal principal) {
        UUID userId = principal.getId();
        SimulationEngine engine = userEngines.get(userId);
        UUID sessionId = userActiveSessionIds.get(userId);

        if (engine == null) {
            return emptySnapshot(sessionId);
        }

        SimulationStats stats = engine.getStats();

        List<SimulationSnapshotResponse.OrderTicketDto> waitingOrders = engine.getWaitingKitchenOrders().stream()
                .map(this::mapTicketDto)
                .toList();

        List<SimulationSnapshotResponse.OrderTicketDto> activeTickets = engine.getActiveTickets().stream()
                .map(this::mapTicketDto)
                .toList();

        List<SimulationSnapshotResponse.CustomerDto> arrivalQueue = engine.getArrivalQueue().stream()
                .map(c -> new SimulationSnapshotResponse.CustomerDto(
                        c.getId(),
                        c.getName(),
                        c.getState().name(),
                        c.getOrderTicket() != null ? c.getOrderTicket().getOrderNumber() : null
                ))
                .toList();

        List<SimulationSnapshotResponse.CustomerDto> servingLine = engine.getServingLineCustomers().stream()
                .map(c -> new SimulationSnapshotResponse.CustomerDto(
                        c.getId(),
                        c.getName(),
                        c.getState().name(),
                        c.getOrderTicket() != null ? c.getOrderTicket().getOrderNumber() : null
                ))
                .toList();

        List<SimulationSnapshotResponse.CustomerDto> dining = engine.getDiningCustomers().stream()
                .map(c -> new SimulationSnapshotResponse.CustomerDto(
                        c.getId(),
                        c.getName(),
                        c.getState().name(),
                        c.getOrderTicket() != null ? c.getOrderTicket().getOrderNumber() : null
                ))
                .toList();

        return new SimulationSnapshotResponse(
                sessionId,
                engine.getStatus().name(),
                engine.getOrderLineCount(),
                engine.getCurrentOrderNumberBeingTaken(),
                engine.getCookingOrderNumber(),
                waitingOrders,
                engine.getPickupOrderNumber(),
                engine.getServingLineCount(),
                arrivalQueue,
                servingLine,
                dining,
                activeTickets,
                new SimulationSnapshotResponse.ActorDto(engine.getOrderTaker().getId(), engine.getOrderTaker().getName(), engine.getOrderTaker().isBusy()),
                new SimulationSnapshotResponse.ActorDto(engine.getCook().getId(), engine.getCook().getName(), engine.getCook().isBusy()),
                new SimulationSnapshotResponse.ActorDto(engine.getServer().getId(), engine.getServer().getName(), engine.getServer().isBusy()),
                new SimulationSnapshotResponse.StatsDto(
                        stats.totalCustomersArrived(),
                        stats.totalOrdersPlaced(),
                        stats.totalOrdersPrepared(),
                        stats.totalOrdersDelivered(),
                        BigDecimal.valueOf(stats.totalRevenue()),
                        stats.averageWaitTimeMs(),
                        stats.elapsedTimeMs(),
                        stats.activeOrdersCount()
                )
        );
    }

    // IDOR Protected: User can only see their own sessions history
    @Transactional(readOnly = true)
    public List<SimulationSessionResponse> getSessionHistory(UserPrincipal principal) {
        UUID userId = principal.getId();
        UUID activeSessionId = userActiveSessionIds.get(userId);
        SimulationEngine activeEngine = userEngines.get(userId);

        return sessionRepository.findByUserIdOrderByStartedAtDesc(userId).stream()
                .map(session -> {
                    if (activeEngine != null && session.getId().equals(activeSessionId)) {
                        SimulationStats stats = activeEngine.getStats();
                        return new SimulationSessionResponse(
                                session.getId(),
                                activeEngine.getStatus().name(),
                                session.getCustomerArrivalIntervalMs(),
                                session.getCookFulfillmentIntervalMs(),
                                session.getOrderTakerTimeMs(),
                                session.getServerDeliveryTimeMs(),
                                session.getSpeedMultiplier(),
                                session.getStartedAt(),
                                session.getEndedAt(),
                                stats.totalOrdersDelivered(),
                                BigDecimal.valueOf(stats.totalRevenue()),
                                stats.averageWaitTimeMs()
                        );
                    }
                    return mapToSessionResponse(session);
                })
                .toList();
    }

    // IDOR Protected: Query by session ID and authenticated user ID
    @Transactional(readOnly = true)
    public SimulationSessionResponse getSessionById(UUID sessionId, UserPrincipal principal) {
        SimulationSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão não encontrada com o ID: " + sessionId));

        // Strict IDOR Check
        if (!session.getUser().getId().equals(principal.getId())) {
            throw new AccessDeniedException("Acesso negado: Você não tem permissão para visualizar esta sessão.");
        }

        return mapToSessionResponse(session);
    }

    private void stopUserEngineIfExists(UUID userId, String reason) {
        SimulationEngine existing = userEngines.get(userId);
        if (existing != null) {
            existing.stop(reason);
            UUID prevSessionId = userActiveSessionIds.remove(userId);
            if (prevSessionId != null) {
                sessionRepository.findByIdAndUserId(prevSessionId, userId).ifPresent(session -> {
                    session.setStatus(SessionStatus.STOPPED);
                    session.setEndedAt(Instant.now());
                    SimulationStats stats = existing.getStats();
                    session.setTotalOrders(stats.totalOrdersDelivered());
                    session.setTotalRevenue(BigDecimal.valueOf(stats.totalRevenue()));
                    session.setAvgWaitTimeMs(stats.averageWaitTimeMs());
                    sessionRepository.save(session);
                });
            }
            userEngines.remove(userId);
        }
    }

    private SimulationSnapshotResponse emptySnapshot(UUID sessionId) {
        return new SimulationSnapshotResponse(
                sessionId,
                "IDLE",
                0,
                null,
                null,
                List.of(),
                null,
                0,
                List.of(),
                List.of(),
                List.of(),
                List.of(),
                new SimulationSnapshotResponse.ActorDto("taker-1", "Alex (Order Taker)", false),
                new SimulationSnapshotResponse.ActorDto("cook-1", "Chef Gordon", false),
                new SimulationSnapshotResponse.ActorDto("server-1", "Sam (Server)", false),
                new SimulationSnapshotResponse.StatsDto(0, 0, 0, 0, BigDecimal.ZERO, 0, 0, 0)
        );
    }

    private SimulationSnapshotResponse.OrderTicketDto mapTicketDto(OrderTicket t) {
        return new SimulationSnapshotResponse.OrderTicketDto(
                t.getOrderNumber(),
                t.getCustomerName(),
                t.getItems().stream().map(item -> new SimulationSnapshotResponse.OrderItemDto(item.name(), item.price())).toList(),
                BigDecimal.valueOf(t.getTotalPrice()),
                t.getStatus().name(),
                t.getCookPromiseStatus().name(),
                t.getCustomerPromiseStatus().name(),
                t.getCreatedAt(),
                t.getStartedCookingAt(),
                t.getCompletedCookingAt(),
                t.getPickedUpAt(),
                t.getPaidAt(),
                t.getTableReleasedAt(),
                t.getResponsibleCook(),
                t.getPaymentMethod()
        );
    }

    private SimulationSessionResponse mapToSessionResponse(SimulationSession s) {
        return new SimulationSessionResponse(
                s.getId(),
                s.getStatus().name(),
                s.getCustomerArrivalIntervalMs(),
                s.getCookFulfillmentIntervalMs(),
                s.getOrderTakerTimeMs(),
                s.getServerDeliveryTimeMs(),
                s.getSpeedMultiplier(),
                s.getStartedAt(),
                s.getEndedAt(),
                s.getTotalOrders(),
                s.getTotalRevenue(),
                s.getAvgWaitTimeMs()
        );
    }
}
