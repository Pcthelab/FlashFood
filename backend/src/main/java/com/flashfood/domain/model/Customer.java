package com.flashfood.domain.model;

import com.flashfood.domain.ports.ICustomer;
import com.flashfood.domain.ports.ITimerService;

import java.util.concurrent.CompletableFuture;
import java.util.function.BiConsumer;

/**
 * Customer actor (Single Responsibility Principle).
 * Waits on customerFuture using native CompletableFuture chaining (.thenApply / .exceptionally).
 */
public class Customer implements ICustomer {
    private final String id;
    private final String name;
    private final String paymentMethod;
    private final String avatar;
    private CustomerState state = CustomerState.IN_ARRIVAL_LINE;
    private OrderTicket orderTicket;
    private final long arrivedAt;
    private Long pickedUpAt;
    private CompletableFuture<Void> diningFuture;
    private boolean leavingManually;

    private final ITimerService timerService;
    private final BiConsumer<Customer, CustomerState> onStateChange;

    public Customer(
            String id,
            String name,
            String avatar,
            ITimerService timerService,
            BiConsumer<Customer, CustomerState> onStateChange
    ) {
        this(id, name, avatar, "Pix", timerService, onStateChange);
    }

    public Customer(
            String id,
            String name,
            String avatar,
            String paymentMethod,
            ITimerService timerService,
            BiConsumer<Customer, CustomerState> onStateChange
    ) {
        this.id = id;
        this.name = name;
        this.avatar = avatar;
        this.paymentMethod = paymentMethod != null && !paymentMethod.isBlank() ? paymentMethod : "Pix";
        this.timerService = timerService;
        this.onStateChange = onStateChange;
        this.arrivedAt = System.currentTimeMillis();
    }

    private void transitionTo(CustomerState newState) {
        this.state = newState;
        if (onStateChange != null) {
            onStateChange.accept(this, newState);
        }
    }

    @Override
    public CompletableFuture<OrderTicket> waitForOrder(CompletableFuture<OrderTicket> customerFuture) {
        transitionTo(CustomerState.IN_SERVING_LINE);

        return customerFuture
                .thenApply(ticket -> {
                    this.pickedUpAt = System.currentTimeMillis();
                    transitionTo(CustomerState.PICKING_UP);
                    return ticket;
                })
                .exceptionally(throwable -> {
                    if (this.state != CustomerState.CANCELLED) {
                        transitionTo(CustomerState.CANCELLED);
                    }
                    return null;
                });
    }

    @Override
    public CompletableFuture<Void> proceedToDining(long diningDurationMs) {
        transitionTo(CustomerState.DINING);

        diningFuture = timerService.delay(diningDurationMs)
                .thenAccept(v -> {
                    if (state == CustomerState.DINING) transitionTo(CustomerState.LEFT);
                })
                .exceptionally(throwable -> {
                    if (!leavingManually && this.state != CustomerState.CANCELLED) {
                        transitionTo(CustomerState.CANCELLED);
                    }
                    return null;
                });
        return diningFuture;
    }

    @Override
    public void cancel(String reason) {
        transitionTo(CustomerState.CANCELLED);
    }

    @Override
    public void leaveDiningNow() {
        if (state != CustomerState.DINING) return;
        leavingManually = true;
        if (diningFuture != null) diningFuture.cancel(false);
        transitionTo(CustomerState.LEFT);
    }

    @Override
    public String getId() {
        return id;
    }

    @Override
    public String getName() {
        return name;
    }

    @Override
    public String getPaymentMethod() { return paymentMethod; }

    @Override
    public String getAvatar() {
        return avatar;
    }

    @Override
    public CustomerState getState() {
        return state;
    }

    @Override
    public OrderTicket getOrderTicket() {
        return orderTicket;
    }

    @Override
    public void setOrderTicket(OrderTicket ticket) {
        this.orderTicket = ticket;
    }

    @Override
    public long getArrivedAt() {
        return arrivedAt;
    }

    @Override
    public Long getPickedUpAt() {
        return pickedUpAt;
    }
}
