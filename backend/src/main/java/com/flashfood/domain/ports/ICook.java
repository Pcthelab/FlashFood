package com.flashfood.domain.ports;

import com.flashfood.domain.model.Meal;
import com.flashfood.domain.model.OrderTicket;

import java.util.concurrent.CompletableFuture;

public interface ICook {
    String getId();
    String getName();
    String getAvatar();
    boolean isBusy();
    OrderTicket getCurrentTicket();

    CompletableFuture<Meal> cookOrder(OrderTicket ticket, long cookTimeMs);
    void reset();
}
