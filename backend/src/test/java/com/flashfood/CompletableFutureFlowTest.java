package com.flashfood;

import com.flashfood.domain.config.DefaultPresets;
import com.flashfood.domain.model.*;
import com.flashfood.domain.service.CompletableFutureTimerService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;

public class CompletableFutureFlowTest {

    @Test
    @DisplayName("Should initialize OrderTicket with two independent CompletableFutures in PENDING state")
    void shouldInitializeWithTwoPendingCompletableFutures() {
        OrderTicket ticket = new OrderTicket(
                1,
                "c-1",
                "Alice",
                "👩",
                DefaultPresets.MENU_ITEMS.subList(0, 2),
                null
        );

        assertThat(ticket.getCookFuture()).isNotNull();
        assertThat(ticket.getCustomerFuture()).isNotNull();
        assertThat(ticket.getCookPromiseStatus()).isEqualTo(PromiseStatus.PENDING);
        assertThat(ticket.getCustomerPromiseStatus()).isEqualTo(PromiseStatus.PENDING);
        assertThat(ticket.getCookFuture().isDone()).isFalse();
        assertThat(ticket.getCustomerFuture().isDone()).isFalse();
    }

    @Test
    @DisplayName("Should coordinate Cook and Server solely through CompletableFuture chains (.thenAccept/.thenCompose)")
    void shouldCoordinateCookAndServerThroughCompletableFutures() throws ExecutionException, InterruptedException, java.util.concurrent.TimeoutException {
        CompletableFutureTimerService timer = new CompletableFutureTimerService(100.0); // 100x speed
        Cook cook = new Cook("cook-1", "Gordon", "👨‍🍳", timer);
        Server server = new Server("server-1", "Sam", "🧑‍🍳", timer);

        OrderTicket ticket = new OrderTicket(
                42,
                "c-42",
                "Bob",
                "👨",
                DefaultPresets.MENU_ITEMS.subList(0, 1),
                null
        );

        Customer customer = new Customer("c-42", "Bob", "👨", timer, null);

        AtomicBoolean customerPickedUp = new AtomicBoolean(false);

        // 1. Customer waits on their customerFuture
        customer.waitForOrder(ticket.getCustomerFuture())
                .thenAccept(t -> customerPickedUp.set(true));

        // 2. Server binds to the ticket's cookFuture
        CompletableFuture<Void> serverDeliveryFuture = server.listenAndServe(ticket, 5L);

        // 3. Cook prepares the order and fulfills cookFuture
        CompletableFuture<Meal> cookFuture = cook.cookOrder(ticket, 5L);

        // Wait for both to complete asynchronously
        CompletableFuture.allOf(cookFuture, serverDeliveryFuture).get(2, TimeUnit.SECONDS);

        assertThat(ticket.getCookPromiseStatus()).isEqualTo(PromiseStatus.FULFILLED);
        assertThat(ticket.getCustomerPromiseStatus()).isEqualTo(PromiseStatus.FULFILLED);
        assertThat(customerPickedUp.get()).isTrue();
        assertThat(customer.getState()).isEqualTo(CustomerState.PICKING_UP);
    }

    @Test
    @DisplayName("Should cleanly cancel pending CompletableFutures when simulation stops")
    void shouldCleanlyCancelPendingFutures() {
        OrderTicket ticket = new OrderTicket(
                99,
                "c-99",
                "Charlie",
                "🧔",
                DefaultPresets.MENU_ITEMS.subList(0, 1),
                null
        );

        ticket.cancel("User stopped simulation");

        assertThat(ticket.getCookPromiseStatus()).isEqualTo(PromiseStatus.REJECTED);
        assertThat(ticket.getCustomerPromiseStatus()).isEqualTo(PromiseStatus.REJECTED);
        assertThat(ticket.getStatus()).isEqualTo(OrderStatus.CANCELLED);
        assertThat(ticket.getCookFuture().isCompletedExceptionally()).isTrue();
        assertThat(ticket.getCustomerFuture().isCompletedExceptionally()).isTrue();
    }
}
