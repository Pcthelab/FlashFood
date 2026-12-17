package com.flashfood.domain.ports;

import java.util.concurrent.CompletableFuture;

/**
 * Single Responsibility & Dependency Inversion:
 * Abstracts asynchronous time delays using native Java CompletableFuture.
 */
public interface ITimerService {
    CompletableFuture<Void> delay(long ms);
    double getSpeedMultiplier();
    void setSpeedMultiplier(double speed);
    void shutdown();
}
