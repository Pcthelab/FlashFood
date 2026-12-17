package com.flashfood.domain.model;

import com.flashfood.domain.ports.ICookableTicket;
import com.flashfood.domain.ports.IServableTicket;

import java.util.List;
import java.util.concurrent.CancellationException;
import java.util.concurrent.CompletableFuture;
import java.util.function.Consumer;

/**
 * OrderTicket represents the order contract in the restaurant.
 * Holds two distinct native Java CompletableFuture instances:
 * 1. cookFuture: The Server waits on while the Cook prepares the order.
 * 2. customerFuture: The Customer waits on while in the serving line.
 *
 * Implements ICookableTicket and IServableTicket (Interface Segregation Principle).
 */
public class OrderTicket implements ICookableTicket, IServableTicket {
    private final int orderNumber;
    private final String customerId;
    private final String customerName;
    private final String customerAvatar;
    private final List<OrderItem> items;
    private final double totalPrice;
    private final long createdAt;

    private OrderStatus status = OrderStatus.WAITING_COOK;
    private Long startedCookingAt;
    private Long completedCookingAt;
    private Long deliveredAt;
    private Long pickedUpAt;
    private Long paidAt;
    private Long tableReleasedAt;
    private String responsibleCook;
    private String paymentMethod;

    // The two distinct native CompletableFutures (Promise equivalents)
    private final CompletableFuture<Meal> cookFuture;
    private final CompletableFuture<OrderTicket> customerFuture;

    private volatile PromiseStatus cookPromiseStatus = PromiseStatus.PENDING;
    private volatile PromiseStatus customerPromiseStatus = PromiseStatus.PENDING;

    private final Consumer<OrderTicket> onPromiseStateChanged;

    public OrderTicket(
            int orderNumber,
            String customerId,
            String customerName,
            String customerAvatar,
            List<OrderItem> items,
            Consumer<OrderTicket> onPromiseStateChanged
    ) {
        this.orderNumber = orderNumber;
        this.customerId = customerId;
        this.customerName = customerName;
        this.customerAvatar = customerAvatar;
        this.items = List.copyOf(items);
        this.totalPrice = items.stream().mapToDouble(OrderItem::price).sum();
        this.createdAt = System.currentTimeMillis();
        this.onPromiseStateChanged = onPromiseStateChanged;

        // 1. Cook Future: Native CompletableFuture. Cook resolves it, Server waits on it.
        this.cookFuture = new CompletableFuture<>();

        // 2. Customer Future: Native CompletableFuture. Server resolves it, Customer waits on it.
        this.customerFuture = new CompletableFuture<>();
    }

    public CompletableFuture<Meal> getCookFuture() {
        return cookFuture;
    }

    public CompletableFuture<OrderTicket> getCustomerFuture() {
        return customerFuture;
    }

    @Override
    public void completeCook(Meal meal) {
        if (cookPromiseStatus == PromiseStatus.PENDING) {
            this.cookPromiseStatus = PromiseStatus.FULFILLED;
            this.completedCookingAt = System.currentTimeMillis();
            this.status = OrderStatus.WAITING_SERVER;
            if (onPromiseStateChanged != null) {
                onPromiseStateChanged.accept(this);
            }
            cookFuture.complete(meal);
        }
    }

    @Override
    public void failCook(Throwable throwable) {
        if (cookPromiseStatus == PromiseStatus.PENDING) {
            this.cookPromiseStatus = PromiseStatus.REJECTED;
            this.status = OrderStatus.CANCELLED;
            if (onPromiseStateChanged != null) {
                onPromiseStateChanged.accept(this);
            }
            cookFuture.completeExceptionally(throwable);
        }
    }

    @Override
    public void completeCustomer() {
        if (customerPromiseStatus == PromiseStatus.PENDING) {
            this.customerPromiseStatus = PromiseStatus.FULFILLED;
            this.deliveredAt = System.currentTimeMillis();
            this.status = OrderStatus.READY_FOR_PICKUP;
            if (onPromiseStateChanged != null) {
                onPromiseStateChanged.accept(this);
            }
            customerFuture.complete(this);
        }
    }

    @Override
    public void failCustomer(Throwable throwable) {
        if (customerPromiseStatus == PromiseStatus.PENDING) {
            this.customerPromiseStatus = PromiseStatus.REJECTED;
            this.status = OrderStatus.CANCELLED;
            if (onPromiseStateChanged != null) {
                onPromiseStateChanged.accept(this);
            }
            customerFuture.completeExceptionally(throwable);
        }
    }

    public void cancel(String reason) {
        CancellationException ex = new CancellationException(reason);
        failCook(ex);
        failCustomer(ex);
        this.status = OrderStatus.CANCELLED;
    }

    // Getters and status
    @Override
    public int getOrderNumber() {
        return orderNumber;
    }

    public String getCustomerId() {
        return customerId;
    }

    @Override
    public String getCustomerName() {
        return customerName;
    }

    public String getCustomerAvatar() {
        return customerAvatar;
    }

    @Override
    public List<OrderItem> getItems() {
        return items;
    }

    public double getTotalPrice() {
        return totalPrice;
    }

    public long getCreatedAt() {
        return createdAt;
    }

    @Override
    public OrderStatus getStatus() {
        return status;
    }

    public void setStatus(OrderStatus status) {
        this.status = status;
    }

    public Long getStartedCookingAt() {
        return startedCookingAt;
    }

    public void setStartedCookingAt(Long startedCookingAt) {
        this.startedCookingAt = startedCookingAt;
    }

    public Long getCompletedCookingAt() {
        return completedCookingAt;
    }

    public Long getDeliveredAt() {
        return deliveredAt;
    }

    public Long getPickedUpAt() {
        return pickedUpAt;
    }

    public String getResponsibleCook() {
        return responsibleCook;
    }

    public void setResponsibleCook(String responsibleCook) {
        this.responsibleCook = responsibleCook;
    }

    public String getPaymentMethod() { return paymentMethod; }

    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public void setPickedUpAt(Long pickedUpAt) {
        this.pickedUpAt = pickedUpAt;
    }

    public Long getPaidAt() { return paidAt; }

    public void setPaidAt(Long paidAt) { this.paidAt = paidAt; }

    public Long getTableReleasedAt() { return tableReleasedAt; }

    public void setTableReleasedAt(Long tableReleasedAt) { this.tableReleasedAt = tableReleasedAt; }

    public PromiseStatus getCookPromiseStatus() {
        return cookPromiseStatus;
    }

    public PromiseStatus getCustomerPromiseStatus() {
        return customerPromiseStatus;
    }
}
