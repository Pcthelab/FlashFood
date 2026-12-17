package com.flashfood.domain.ports;

import com.flashfood.domain.model.OrderStatus;

/**
 * Interface Segregation Principle (ISP): Server only needs what is necessary to serve.
 */
public interface IServableTicket {
    int getOrderNumber();
    String getCustomerName();
    OrderStatus getStatus();
    void completeCustomer();
    void failCustomer(Throwable throwable);
}
