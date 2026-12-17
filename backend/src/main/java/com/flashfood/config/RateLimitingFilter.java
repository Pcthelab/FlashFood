package com.flashfood.config;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * In-memory Token Bucket Rate Limiter to protect endpoints from abuse,
 * credential stuffing and DoS attacks.
 */
@Component
@Order(1)
public class RateLimitingFilter implements Filter {

    private final int maxRequestsPerMinute;
    private final Map<String, ClientRateLimit> clients = new ConcurrentHashMap<>();

    public RateLimitingFilter(@Value("${rate-limit.api-requests-per-minute:120}") int maxRequestsPerMinute) {
        this.maxRequestsPerMinute = maxRequestsPerMinute;
    }

    private static class ClientRateLimit {
        final AtomicInteger count = new AtomicInteger(0);
        volatile long resetTime = System.currentTimeMillis() + 60_000L;
    }

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest httpRequest = (HttpServletRequest) request;
        HttpServletResponse httpResponse = (HttpServletResponse) response;

        // Skip rate limiting for OPTIONS preflight
        if ("OPTIONS".equalsIgnoreCase(httpRequest.getMethod())) {
            chain.doFilter(request, response);
            return;
        }

        String clientIp = getClientIP(httpRequest);
        long now = System.currentTimeMillis();

        ClientRateLimit rateLimit = clients.compute(clientIp, (ip, current) -> {
            if (current == null || now > current.resetTime) {
                ClientRateLimit fresh = new ClientRateLimit();
                fresh.count.set(1);
                fresh.resetTime = now + 60_000L;
                return fresh;
            }
            current.count.incrementAndGet();
            return current;
        });

        if (rateLimit.count.get() > maxRequestsPerMinute) {
            httpResponse.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            httpResponse.setContentType(MediaType.APPLICATION_JSON_VALUE);
            httpResponse.getWriter().write("""
                {
                  "status": 429,
                  "error": "Too Many Requests",
                  "message": "Taxa de requisições excedida. Aguarde 1 minuto para novas chamadas."
                }
            """);
            return;
        }

        chain.doFilter(request, response);
    }

    private String getClientIP(HttpServletRequest request) {
        String xfHeader = request.getHeader("X-Forwarded-For");
        if (xfHeader == null || xfHeader.isEmpty()) {
            return request.getRemoteAddr();
        }
        return xfHeader.split(",")[0].trim();
    }
}
