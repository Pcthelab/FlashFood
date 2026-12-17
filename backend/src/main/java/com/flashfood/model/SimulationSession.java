package com.flashfood.model;

import com.flashfood.model.enums.SessionStatus;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "simulation_sessions", indexes = {
    @Index(name = "idx_sessions_user_id", columnList = "user_id")
})
public class SimulationSession {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    // Direct User scoping to prevent IDOR attacks
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private SessionStatus status = SessionStatus.RUNNING;

    @Column(name = "customer_arrival_interval_ms", nullable = false)
    private long customerArrivalIntervalMs;

    @Column(name = "cook_fulfillment_interval_ms", nullable = false)
    private long cookFulfillmentIntervalMs;

    @Column(name = "order_taker_time_ms", nullable = false)
    private long orderTakerTimeMs;

    @Column(name = "server_delivery_time_ms", nullable = false)
    private long serverDeliveryTimeMs;

    @Column(name = "dining_time_ms", nullable = false)
    private long diningTimeMs;

    @Column(name = "speed_multiplier", precision = 4, scale = 2)
    private BigDecimal speedMultiplier = BigDecimal.ONE;

    @Column(name = "max_run_time_seconds")
    private Long maxRunTimeSeconds;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt = Instant.now();

    @Column(name = "ended_at")
    private Instant endedAt;

    @Column(name = "total_orders", nullable = false)
    private int totalOrders = 0;

    @Column(name = "total_revenue", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalRevenue = BigDecimal.ZERO;

    @Column(name = "avg_wait_time_ms", nullable = false)
    private long avgWaitTimeMs = 0;

    public SimulationSession() {}

    public SimulationSession(
            User user,
            long customerArrivalIntervalMs,
            long cookFulfillmentIntervalMs,
            long orderTakerTimeMs,
            long serverDeliveryTimeMs,
            long diningTimeMs,
            BigDecimal speedMultiplier,
            Long maxRunTimeSeconds
    ) {
        this.user = user;
        this.customerArrivalIntervalMs = customerArrivalIntervalMs;
        this.cookFulfillmentIntervalMs = cookFulfillmentIntervalMs;
        this.orderTakerTimeMs = orderTakerTimeMs;
        this.serverDeliveryTimeMs = serverDeliveryTimeMs;
        this.diningTimeMs = diningTimeMs;
        this.speedMultiplier = speedMultiplier != null ? speedMultiplier : BigDecimal.ONE;
        this.maxRunTimeSeconds = maxRunTimeSeconds;
        this.startedAt = Instant.now();
        this.status = SessionStatus.RUNNING;
    }

    // Getters and Setters
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public SessionStatus getStatus() {
        return status;
    }

    public void setStatus(SessionStatus status) {
        this.status = status;
    }

    public long getCustomerArrivalIntervalMs() {
        return customerArrivalIntervalMs;
    }

    public void setCustomerArrivalIntervalMs(long customerArrivalIntervalMs) {
        this.customerArrivalIntervalMs = customerArrivalIntervalMs;
    }

    public long getCookFulfillmentIntervalMs() {
        return cookFulfillmentIntervalMs;
    }

    public void setCookFulfillmentIntervalMs(long cookFulfillmentIntervalMs) {
        this.cookFulfillmentIntervalMs = cookFulfillmentIntervalMs;
    }

    public long getOrderTakerTimeMs() {
        return orderTakerTimeMs;
    }

    public void setOrderTakerTimeMs(long orderTakerTimeMs) {
        this.orderTakerTimeMs = orderTakerTimeMs;
    }

    public long getServerDeliveryTimeMs() {
        return serverDeliveryTimeMs;
    }

    public void setServerDeliveryTimeMs(long serverDeliveryTimeMs) {
        this.serverDeliveryTimeMs = serverDeliveryTimeMs;
    }

    public long getDiningTimeMs() {
        return diningTimeMs;
    }

    public void setDiningTimeMs(long diningTimeMs) {
        this.diningTimeMs = diningTimeMs;
    }

    public BigDecimal getSpeedMultiplier() {
        return speedMultiplier;
    }

    public void setSpeedMultiplier(BigDecimal speedMultiplier) {
        this.speedMultiplier = speedMultiplier;
    }

    public Long getMaxRunTimeSeconds() {
        return maxRunTimeSeconds;
    }

    public void setMaxRunTimeSeconds(Long maxRunTimeSeconds) {
        this.maxRunTimeSeconds = maxRunTimeSeconds;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public void setStartedAt(Instant startedAt) {
        this.startedAt = startedAt;
    }

    public Instant getEndedAt() {
        return endedAt;
    }

    public void setEndedAt(Instant endedAt) {
        this.endedAt = endedAt;
    }

    public int getTotalOrders() {
        return totalOrders;
    }

    public void setTotalOrders(int totalOrders) {
        this.totalOrders = totalOrders;
    }

    public BigDecimal getTotalRevenue() {
        return totalRevenue;
    }

    public void setTotalRevenue(BigDecimal totalRevenue) {
        this.totalRevenue = totalRevenue;
    }

    public long getAvgWaitTimeMs() {
        return avgWaitTimeMs;
    }

    public void setAvgWaitTimeMs(long avgWaitTimeMs) {
        this.avgWaitTimeMs = avgWaitTimeMs;
    }
}
