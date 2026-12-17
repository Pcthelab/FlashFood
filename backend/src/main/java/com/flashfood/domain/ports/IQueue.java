package com.flashfood.domain.ports;

import java.util.List;

/**
 * Interface Segregation & Liskov Substitution: Generic FIFO Queue contract.
 */
public interface IQueue<T> {
    void enqueue(T item);
    T dequeue();
    T peek();
    int size();
    boolean isEmpty();
    List<T> getItems();
    void clear();
}
