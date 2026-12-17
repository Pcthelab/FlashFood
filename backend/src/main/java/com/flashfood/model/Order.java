package com.flashfood.model;

import com.flashfood.model.enums.OrderStatus;
import com.flashfood.model.enums.PromiseStatus;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "orders", indexes = {
    @Index(name = "idx_orders_session", columnList = "session_id")
})
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    private SimulationSession session;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @Column(name = "order_number", nullable = false)
    private int orderNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private OrderStatus status = OrderStatus.WAITING_COOK;

    // Dual Promise State tracking in PostgreSQL
    @Enumerated(EnumType.STRING)
    @Column(name = "cook_promise_status", nullable = false, length = 30)
    private PromiseStatus cookPromiseStatus = PromiseStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(name = "customer_promise_status", nullable = false, length = 30)
    private PromiseStatus customerPromiseStatus = PromiseStatus.PENDING;

    @Column(name = "total_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalPrice = BigDecimal.ZERO;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "cook_started_at")
    private Instant cookStartedAt;

    @Column(name = "cook_finished_at")
    private Instant cookFinishedAt;

    @Column(name = "delivered_at")
    private Instant deliveredAt;

    @Column(name = "picked_up_at")
    private Instant pickedUpAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<OrderItem> items = new ArrayList<>();

    public Order() {}

    public Order(SimulationSession session, Customer customer, int orderNumber, BigDecimal totalPrice) {
        this.session = session;
        this.customer = customer;
        this.orderNumber = orderNumber;
        this.totalPrice = totalPrice;
        this.status = OrderStatus.WAITING_COOK;
        this.cookPromiseStatus = PromiseStatus.PENDING;
        this.customerPromiseStatus = PromiseStatus.PENDING;
        this.createdAt = Instant.now();
    }

    public void addItem(OrderItem item) {
        items.add(item);
        item.setOrder(this);
    }

    // Getters and Setters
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

    public Customer getCustomer() {
        return customer;
    }

    public void setCustomer(Customer customer) {
        this.customer = customer;
    }

    public int getOrderNumber() {
        return orderNumber;
    }

    public void setOrderNumber(int orderNumber) {
        this.orderNumber = orderNumber;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public void setStatus(OrderStatus status) {
        this.status = status;
    }

    public PromiseStatus getCookPromiseStatus() {
        return cookPromiseStatus;
    }

    public void setCookPromiseStatus(PromiseStatus cookPromiseStatus) {
        this.cookPromiseStatus = cookPromiseStatus;
    }

    public PromiseStatus getCustomerPromiseStatus() {
        return customerPromiseStatus;
    }

    public void setCustomerPromiseStatus(PromiseStatus customerPromiseStatus) {
        this.customerPromiseStatus = customerPromiseStatus;
    }

    public BigDecimal getTotalPrice() {
        return totalPrice;
    }

    public void setTotalPrice(BigDecimal totalPrice) {
        this.totalPrice = totalPrice;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getCookStartedAt() {
        return cookStartedAt;
    }

    public void setCookStartedAt(Instant cookStartedAt) {
        this.cookStartedAt = cookStartedAt;
    }

    public Instant getCookFinishedAt() {
        return cookFinishedAt;
    }

    public void setCookFinishedAt(Instant cookFinishedAt) {
        this.cookFinishedAt = cookFinishedAt;
    }

    public Instant getDeliveredAt() {
        return deliveredAt;
    }

    public void setDeliveredAt(Instant deliveredAt) {
        this.deliveredAt = deliveredAt;
    }

    public Instant getPickedUpAt() {
        return pickedUpAt;
    }

    public void setPickedUpAt(Instant pickedUpAt) {
        this.pickedUpAt = pickedUpAt;
    }

    public List<OrderItem> getItems() {
        return items;
    }

    public void setItems(List<OrderItem> items) {
        this.items = items;
    }
}
