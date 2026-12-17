package com.flashfood.domain.config;

/**
 * Java 21 Record holding simulation timing and speed settings.
 */
public record SimulationConfig(
        long customerArrivalIntervalMs,
        long cookFulfillmentIntervalMs,
        long orderTakerTimeMs,
        long serverDeliveryTimeMs,
        long diningTimeMs,
        Long maxRunTimeSeconds,
        double speedMultiplier
) {
    public static SimulationConfig defaultConfig() {
        return new SimulationConfig(
                3000L,
                3500L,
                1500L,
                1200L,
                5000L,
                null,
                1.0
        );
    }
}
