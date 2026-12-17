package com.flashfood.model;

import com.flashfood.model.enums.CustomerState;
import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "customers", indexes = {
    @Index(name = "idx_customers_session", columnList = "session_id")
})
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    private SimulationSession session;

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private CustomerState state = CustomerState.IN_ARRIVAL_LINE;

    @Column(name = "arrived_at", nullable = false)
    private Instant arrivedAt = Instant.now();

    @Column(name = "picked_up_at")
    private Instant pickedUpAt;

    @Column(name = "dining_finished_at")
    private Instant diningFinishedAt;

    public Customer() {}

    public Customer(SimulationSession session, String name) {
        this.session = session;
        this.name = name;
        this.state = CustomerState.IN_ARRIVAL_LINE;
        this.arrivedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public SimulationSession getSession() {
        return session;
    }

    public void setSession(SimulationSession session) {
        this.session = session;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public CustomerState getState() {
        return state;
    }

    public void setState(CustomerState state) {
        this.state = state;
    }

    public Instant getArrivedAt() {
        return arrivedAt;
    }

    public void setArrivedAt(Instant arrivedAt) {
        this.arrivedAt = arrivedAt;
    }

    public Instant getPickedUpAt() {
        return pickedUpAt;
    }

    public void setPickedUpAt(Instant pickedUpAt) {
        this.pickedUpAt = pickedUpAt;
    }

    public Instant getDiningFinishedAt() {
        return diningFinishedAt;
    }

    public void setDiningFinishedAt(Instant diningFinishedAt) {
        this.diningFinishedAt = diningFinishedAt;
    }
}
