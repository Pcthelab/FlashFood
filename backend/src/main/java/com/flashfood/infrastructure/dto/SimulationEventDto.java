package com.flashfood.infrastructure.dto;

public record SimulationEventDto(
        String type,
        long timestamp,
        Object payload
) {}
