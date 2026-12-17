package com.flashfood.domain.ports;

import com.flashfood.domain.model.Meal;
import com.flashfood.domain.model.OrderTicket;

import java.util.concurrent.CompletableFuture;

public interface IServer {
    String getId();
    String getName();
    String getAvatar();
    boolean isBusy();
    OrderTicket getCurrentTicket();
    OrderTicket getReadyTicketForPickup();

    CompletableFuture<Void> serveOrder(OrderTicket ticket, Meal meal, long deliveryTimeMs);
    CompletableFuture<Void> listenAndServe(OrderTicket ticket, long deliveryTimeMs);
    void reset();
}
