package com.flashfood.dto.product;

import java.math.BigDecimal;
import java.util.UUID;

public record ProductResponse(
        UUID id,
        String name,
        String category,
        String description,
        BigDecimal price
) {}
