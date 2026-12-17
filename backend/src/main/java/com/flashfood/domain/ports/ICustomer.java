package com.flashfood.domain.ports;

import com.flashfood.domain.model.CustomerState;
import com.flashfood.domain.model.OrderTicket;

import java.util.concurrent.CompletableFuture;

public interface ICustomer {
    String getId();
    String getName();
    default String getPaymentMethod() { return "Pix"; }
    String getAvatar();
    CustomerState getState();
    OrderTicket getOrderTicket();
    void setOrderTicket(OrderTicket ticket);
    long getArrivedAt();
    Long getPickedUpAt();

    CompletableFuture<OrderTicket> waitForOrder(CompletableFuture<OrderTicket> customerFuture);
    CompletableFuture<Void> proceedToDining(long diningDurationMs);
    void cancel(String reason);
    void leaveDiningNow();
}
