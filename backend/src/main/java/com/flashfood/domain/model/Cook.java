package com.flashfood.domain.model;

import com.flashfood.domain.ports.ICook;
import com.flashfood.domain.ports.ITimerService;

import java.util.concurrent.CompletableFuture;

/**
 * Cook actor (Single Responsibility Principle).
 * Fulfills the cookFuture when meal preparation completes.
 */
public class Cook implements ICook {
    private final String id;
    private final String name;
    private final String avatar;
    private volatile boolean busy = false;
    private volatile OrderTicket currentTicket;

    private final ITimerService timerService;

    public Cook(String id, String name, String avatar, ITimerService timerService) {
        this.id = id != null ? id : "cook-1";
        this.name = name != null ? name : "Chef Gordon";
        this.avatar = avatar != null ? avatar : "👨‍🍳";
        this.timerService = timerService;
    }

    @Override
    public CompletableFuture<Meal> cookOrder(OrderTicket ticket, long cookTimeMs) {
        this.busy = true;
        this.currentTicket = ticket;
        ticket.setStatus(OrderStatus.COOKING);
        ticket.setStartedCookingAt(System.currentTimeMillis());
        ticket.setResponsibleCook(this.name);

        return timerService.delay(cookTimeMs)
                .thenApply(v -> {
                    Meal meal = new Meal(
                            ticket.getOrderNumber(),
                            ticket.getItems(),
                            this.name,
                            System.currentTimeMillis()
                    );

                    // Fulfill the cookFuture! Server is waiting on this.
                    ticket.completeCook(meal);

                    this.busy = false;
                    this.currentTicket = null;
                    return meal;
                })
                .exceptionally(throwable -> {
                    ticket.failCook(throwable);
                    this.busy = false;
                    this.currentTicket = null;
                    return null;
                });
    }

    @Override
    public void reset() {
        this.busy = false;
        this.currentTicket = null;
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
    public String getAvatar() {
        return avatar;
    }

    @Override
    public boolean isBusy() {
        return busy;
    }

    @Override
    public OrderTicket getCurrentTicket() {
        return currentTicket;
    }
}
