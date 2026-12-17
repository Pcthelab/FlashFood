package com.flashfood.domain.ports;

import com.flashfood.domain.model.OrderTicket;

import java.util.concurrent.CompletableFuture;

public interface IOrderTaker {
    String getId();
    String getName();
    String getAvatar();
    boolean isBusy();
    ICustomer getCurrentCustomer();
    Integer getCurrentOrderNumber();

    CompletableFuture<OrderTicket> takeOrder(ICustomer customer, int orderNumber, long durationMs);
    void reset();
}
