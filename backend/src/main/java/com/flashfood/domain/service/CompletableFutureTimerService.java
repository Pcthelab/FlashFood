package com.flashfood.domain.service;

import com.flashfood.domain.ports.ITimerService;

import java.util.concurrent.*;

/**
 * Single Responsibility: Native CompletableFuture timer service.
 * Simulates asynchronous delay without blocking threads.
 */
public class CompletableFutureTimerService implements ITimerService {
    private final ScheduledExecutorService scheduler;
    private volatile double speedMultiplier;

    public CompletableFutureTimerService(double speedMultiplier) {
        this.scheduler = Executors.newScheduledThreadPool(4, Thread.ofVirtual().name("timer-virtual-", 0).factory());
        this.speedMultiplier = Math.max(0.1, speedMultiplier);
    }

    public CompletableFutureTimerService() {
        this(1.0);
    }

    @Override
    public CompletableFuture<Void> delay(long ms) {
        CompletableFuture<Void> future = new CompletableFuture<>();
        long effectiveMs = Math.max(0, (long) (ms / speedMultiplier));

        ScheduledFuture<?> scheduledFuture = scheduler.schedule(() -> {
            future.complete(null);
        }, effectiveMs, TimeUnit.MILLISECONDS);

        // If future is cancelled externally, cancel the scheduled task
        future.whenComplete((v, ex) -> {
            if (future.isCancelled()) {
                scheduledFuture.cancel(true);
            }
        });

        return future;
    }

    @Override
    public double getSpeedMultiplier() {
        return speedMultiplier;
    }

    @Override
    public void setSpeedMultiplier(double speed) {
        this.speedMultiplier = Math.max(0.1, speed);
    }

    @Override
    public void shutdown() {
        scheduler.shutdownNow();
    }
}
