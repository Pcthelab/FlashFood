package com.flashfood.domain.model;

import com.flashfood.domain.ports.IServer;
import com.flashfood.domain.ports.ITimerService;

import java.util.concurrent.CompletableFuture;

/**
 * Server actor (Single Responsibility Principle).
 * Listens on cookFuture and fulfills customerFuture when meal arrives at pickup counter.
 */
public class Server implements IServer {
    private final String id;
    private final String name;
    private final String avatar;
    private volatile boolean busy = false;
    private volatile OrderTicket currentTicket;
    private volatile OrderTicket readyTicketForPickup;

    private final ITimerService timerService;

    public Server(String id, String name, String avatar, ITimerService timerService) {
        this.id = id != null ? id : "server-1";
        this.name = name != null ? name : "Sam (Server)";
        this.avatar = avatar != null ? avatar : "🧑‍🍳";
        this.timerService = timerService;
    }

    @Override
    public CompletableFuture<Void> listenAndServe(OrderTicket ticket, long deliveryTimeMs) {
        // Server explicitly listens on ticket.getCookFuture()
        return ticket.getCookFuture()
                .thenCompose(meal -> serveOrder(ticket, meal, deliveryTimeMs));
    }

    @Override
    public CompletableFuture<Void> serveOrder(OrderTicket ticket, Meal meal, long deliveryTimeMs) {
        this.busy = true;
        this.currentTicket = ticket;
        ticket.setStatus(OrderStatus.DELIVERING);

        return timerService.delay(deliveryTimeMs)
                .thenAccept(v -> {
                    this.readyTicketForPickup = ticket;
                    this.busy = false;
                    this.currentTicket = null;

                    // Fulfill the customerFuture! The customer in the serving line will be notified.
                    ticket.completeCustomer();
                })
                .exceptionally(throwable -> {
                    this.busy = false;
                    this.currentTicket = null;
                    ticket.failCustomer(throwable);
                    return null;
                });
    }

    @Override
    public void reset() {
        this.busy = false;
        this.currentTicket = null;
        this.readyTicketForPickup = null;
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

    @Override
    public OrderTicket getReadyTicketForPickup() {
        return readyTicketForPickup;
    }
}
