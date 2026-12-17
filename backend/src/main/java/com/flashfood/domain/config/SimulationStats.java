package com.flashfood.domain.config;

/**
 * Java 21 Record holding aggregate simulation performance metrics.
 */
public record SimulationStats(
        int totalCustomersArrived,
        int totalOrdersPlaced,
        int totalOrdersPrepared,
        int totalOrdersDelivered,
        double totalRevenue,
        long averageWaitTimeMs,
        long elapsedTimeMs,
        int activeOrdersCount
) {}
