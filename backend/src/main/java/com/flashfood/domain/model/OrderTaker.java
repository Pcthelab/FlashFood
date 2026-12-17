package com.flashfood.domain.model;

import com.flashfood.domain.ports.ICustomer;
import com.flashfood.domain.ports.IOrderTaker;
import com.flashfood.domain.ports.ITimerService;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.concurrent.CompletableFuture;
import java.util.function.Consumer;

/**
 * OrderTaker actor (Single Responsibility Principle).
 * Takes customer, generates ticket with the 2 CompletableFutures.
 */
public class OrderTaker implements IOrderTaker {
    private final String id;
    private final String name;
    private final String avatar;
    private volatile boolean busy = false;
    private volatile ICustomer currentCustomer;
    private volatile Integer currentOrderNumber;

    private final ITimerService timerService;
    private final List<OrderItem> menuItems;
    private final Consumer<OrderTicket> onPromiseStateChanged;
    private final Random random = new Random();

    public OrderTaker(
            String id,
            String name,
            String avatar,
            ITimerService timerService,
            List<OrderItem> menuItems,
            Consumer<OrderTicket> onPromiseStateChanged
    ) {
        this.id = id != null ? id : "taker-1";
        this.name = name != null ? name : "Alex (Order Taker)";
        this.avatar = avatar != null ? avatar : "🧑‍💼";
        this.timerService = timerService;
        this.menuItems = List.copyOf(menuItems);
        this.onPromiseStateChanged = onPromiseStateChanged;
    }

    private List<OrderItem> pickRandomItems() {
        int count = 1 + random.nextInt(3);
        List<OrderItem> selected = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            selected.add(menuItems.get(random.nextInt(menuItems.size())));
        }
        return selected;
    }

    @Override
    public CompletableFuture<OrderTicket> takeOrder(ICustomer customer, int orderNumber, long durationMs) {
        this.busy = true;
        this.currentCustomer = customer;
        this.currentOrderNumber = orderNumber;

        return timerService.delay(durationMs)
                .thenApply(v -> {
                    List<OrderItem> items = pickRandomItems();
                    OrderTicket ticket = new OrderTicket(
                            orderNumber,
                            customer.getId(),
                            customer.getName(),
                            customer.getAvatar(),
                            items,
                            onPromiseStateChanged
                    );
                    ticket.setPaymentMethod(customer.getPaymentMethod());

                    customer.setOrderTicket(ticket);
                    // Pass customerFuture to customer to wait in the serving line
                    customer.waitForOrder(ticket.getCustomerFuture());

                    this.busy = false;
                    this.currentCustomer = null;
                    this.currentOrderNumber = null;
                    return ticket;
                })
                .exceptionally(throwable -> {
                    this.busy = false;
                    this.currentCustomer = null;
                    this.currentOrderNumber = null;
                    return null;
                });
    }

    @Override
    public void reset() {
        this.busy = false;
        this.currentCustomer = null;
        this.currentOrderNumber = null;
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
    public ICustomer getCurrentCustomer() {
        return currentCustomer;
    }

    @Override
    public Integer getCurrentOrderNumber() {
        return currentOrderNumber;
    }
}
