package com.flashfood;

import com.flashfood.domain.config.SimulationConfig;
import com.flashfood.domain.config.SimulationStats;
import com.flashfood.domain.config.SimulationStatus;
import com.flashfood.domain.service.CompletableFutureTimerService;
import com.flashfood.domain.service.SimulationEngine;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

public class SimulationEngineTest {

    @Test
    @DisplayName("Should initialize engine in IDLE state with empty queues")
    void shouldInitializeInIdleState() {
        SimulationEngine engine = new SimulationEngine(
                SimulationConfig.defaultConfig(),
                null,
                new CompletableFutureTimerService(1.0),
                null,
                null,
                null,
                null,
                null
        );

        assertThat(engine.getStatus()).isEqualTo(SimulationStatus.IDLE);
        assertThat(engine.getOrderLineCount()).isEqualTo(0);
        assertThat(engine.getCookingOrderNumber()).isNull();
        assertThat(engine.getCurrentOrderNumberBeingTaken()).isNull();
        assertThat(engine.getWaitingKitchenOrders()).isEmpty();
        assertThat(engine.getPickupOrderNumber()).isNull();
        assertThat(engine.getServingLineCount()).isEqualTo(0);
    }

    @Test
    @DisplayName("Should run complete simulation lifecycle using CompletableFuture flows")
    void shouldRunSimulationWorkflow() throws InterruptedException {
        CompletableFutureTimerService timer = new CompletableFutureTimerService(50.0); // 50x speed
        SimulationConfig config = new SimulationConfig(
                30L,
                30L,
                15L,
                15L,
                20L,
                null,
                50.0
        );

        SimulationEngine engine = new SimulationEngine(
                config,
                null,
                timer,
                null,
                null,
                null,
                null,
                null
        );

        engine.start();
        assertThat(engine.getStatus()).isEqualTo(SimulationStatus.RUNNING);

        // Spawn customers
        engine.spawnCustomer();
        engine.spawnCustomer();

        // Let Virtual Threads and CompletableFutures resolve
        Thread.sleep(400);

        SimulationStats stats = engine.getStats();
        assertThat(stats.totalOrdersPlaced()).isGreaterThanOrEqualTo(1);
        assertThat(stats.totalOrdersPrepared()).isGreaterThanOrEqualTo(1);

        engine.stop("Test finished");
        assertThat(engine.getStatus()).isEqualTo(SimulationStatus.STOPPED);
    }

    @Test
    @DisplayName("Should reset simulation state cleanly")
    void shouldResetState() {
        SimulationEngine engine = new SimulationEngine(
                SimulationConfig.defaultConfig(),
                null,
                new CompletableFutureTimerService(1.0),
                null,
                null,
                null,
                null,
                null
        );

        engine.spawnCustomer();
        assertThat(engine.getOrderLineCount()).isEqualTo(1);

        engine.reset();
        assertThat(engine.getOrderLineCount()).isEqualTo(0);
        assertThat(engine.getStatus()).isEqualTo(SimulationStatus.IDLE);
        assertThat(engine.getStats().totalOrdersPlaced()).isEqualTo(0);
    }
}
