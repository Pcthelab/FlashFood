package com.flashfood.dto.simulation;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record StartSimulationRequest(
        @NotNull(message = "O intervalo de chegada de clientes é obrigatório.")
        @Min(value = 300, message = "O intervalo de chegada deve ser de no mínimo 0.3s (300ms).")
        @Max(value = 60000, message = "O intervalo de chegada não pode exceder 60s (60000ms).")
        Long customerArrivalIntervalMs,

        @NotNull(message = "O tempo de preparo do cozinheiro é obrigatório.")
        @Min(value = 300, message = "O tempo de preparo deve ser de no mínimo 0.3s (300ms).")
        @Max(value = 60000, message = "O tempo de preparo não pode exceder 60s (60000ms).")
        Long cookFulfillmentIntervalMs,

        @Min(value = 200, message = "O tempo do atendente deve ser de no mínimo 0.2s (200ms).")
        @Max(value = 30000, message = "O tempo do atendente não pode exceder 30s (30000ms).")
        Long orderTakerTimeMs,

        @Min(value = 200, message = "O tempo do garçom deve ser de no mínimo 0.2s (200ms).")
        @Max(value = 30000, message = "O tempo do garçom não pode exceder 30s (30000ms).")
        Long serverDeliveryTimeMs,

        Long diningTimeMs,
        Long maxRunTimeSeconds,
        Double speedMultiplier,
        Boolean automaticArrivals
) {
    public StartSimulationRequest(
            Long customerArrivalIntervalMs,
            Long cookFulfillmentIntervalMs,
            Long orderTakerTimeMs,
            Long serverDeliveryTimeMs,
            Long diningTimeMs,
            Long maxRunTimeSeconds,
            Double speedMultiplier
    ) {
        this(customerArrivalIntervalMs, cookFulfillmentIntervalMs, orderTakerTimeMs,
                serverDeliveryTimeMs, diningTimeMs, maxRunTimeSeconds, speedMultiplier, false);
    }
}
