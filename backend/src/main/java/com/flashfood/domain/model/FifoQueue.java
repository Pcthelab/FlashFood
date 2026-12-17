package com.flashfood.domain.model;

import com.flashfood.domain.ports.IQueue;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ConcurrentLinkedQueue;

/**
 * Thread-safe FIFO Queue implementation adhering to IQueue (SOLID LSP & ISP).
 */
public class FifoQueue<T> implements IQueue<T> {
    private final ConcurrentLinkedQueue<T> queue = new ConcurrentLinkedQueue<>();

    @Override
    public void enqueue(T item) {
        queue.add(item);
    }

    @Override
    public T dequeue() {
        return queue.poll();
    }

    @Override
    public T peek() {
        return queue.peek();
    }

    @Override
    public int size() {
        return queue.size();
    }

    @Override
    public boolean isEmpty() {
        return queue.isEmpty();
    }

    @Override
    public List<T> getItems() {
        return new ArrayList<>(queue);
    }

    @Override
    public void clear() {
        queue.clear();
    }
}
