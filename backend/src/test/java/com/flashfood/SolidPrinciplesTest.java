package com.flashfood;

import com.flashfood.domain.config.SimulationConfig;
import com.flashfood.domain.config.SimulationStats;
import com.flashfood.domain.model.Meal;
import com.flashfood.domain.model.OrderStatus;
import com.flashfood.domain.model.OrderTicket;
import com.flashfood.domain.ports.ICook;
import com.flashfood.domain.service.CompletableFutureTimerService;
import com.flashfood.domain.service.SimulationEngine;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.concurrent.CompletableFuture;

import static org.assertj.core.api.Assertions.assertThat;

public class SolidPrinciplesTest {

    /**
     * SOLID LSP / OCP: Custom implementation of ICook.
     */
    static class GourmetMasterChef implements ICook {
        private final CompletableFutureTimerService timer;
        private volatile boolean busy = false;
        private volatile OrderTicket currentTicket;

        public GourmetMasterChef(CompletableFutureTimerService timer) {
            this.timer = timer;
        }

        @Override
        public String getId() {
            return "gourmet-1";
        }

        @Override
        public String getName() {
            return "Chef Auguste Escoffier (3 Michelin Stars)";
        }

        @Override
        public String getAvatar() {
            return "👨‍🍳⭐";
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
        public CompletableFuture<Meal> cookOrder(OrderTicket ticket, long cookTimeMs) {
            this.busy = true;
            this.currentTicket = ticket;
            ticket.setStatus(OrderStatus.COOKING);

            return timer.delay(cookTimeMs).thenApply(v -> {
                Meal meal = new Meal(
                        ticket.getOrderNumber(),
                        ticket.getItems(),
                        getName(),
                        System.currentTimeMillis()
                );

                ticket.completeCook(meal);
                this.busy = false;
                this.currentTicket = null;
                return meal;
            });
        }

        @Override
        public void reset() {
            this.busy = false;
            this.currentTicket = null;
        }
    }

    @Test
    @DisplayName("SOLID LSP & DIP: Engine seamlessly accepts custom ICook implementation")
    void shouldAcceptCustomCookImplementation() throws InterruptedException {
        CompletableFutureTimerService timer = new CompletableFutureTimerService(50.0);
        GourmetMasterChef customCook = new GourmetMasterChef(timer);

        SimulationConfig config = new SimulationConfig(
                20L,
                20L,
                10L,
                10L,
                15L,
                null,
                50.0
        );

        SimulationEngine engine = new SimulationEngine(
                config,
                null,
                timer,
                null,
                customCook, // Injected custom cook
                null,
                null,
                null
        );

        assertThat(engine.getCook().getName()).contains("Auguste Escoffier");

        engine.start();
        engine.spawnCustomer();

        Thread.sleep(250);

        SimulationStats stats = engine.getStats();
        assertThat(stats.totalOrdersPrepared()).isGreaterThanOrEqualTo(1);

        engine.stop("Test complete");
    }
}
