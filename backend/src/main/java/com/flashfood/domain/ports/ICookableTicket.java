package com.flashfood.domain.ports;

import com.flashfood.domain.model.Meal;
import com.flashfood.domain.model.OrderItem;
import com.flashfood.domain.model.OrderStatus;

import java.util.List;

/**
 * Interface Segregation Principle (ISP): Cook only needs what is necessary to cook.
 */
public interface ICookableTicket {
    int getOrderNumber();
    List<OrderItem> getItems();
    OrderStatus getStatus();
    void completeCook(Meal meal);
    void failCook(Throwable throwable);
}
