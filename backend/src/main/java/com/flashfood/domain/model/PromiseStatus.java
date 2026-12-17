package com.flashfood.domain.model;

/**
 * Tracks the state of native CompletableFutures (Promise equivalent in Java).
 */
public enum PromiseStatus {
    PENDING,
    FULFILLED,
    REJECTED
}
