package com.example.observability.service;

import com.example.observability.exception.ApiException;
import com.example.observability.repository.ProductRepository;
import jakarta.persistence.EntityManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;

import static net.logstash.logback.argument.StructuredArguments.keyValue;

@Service
public class AnomalyService {
    private static final Logger log = LoggerFactory.getLogger(AnomalyService.class);
    private final TraceSupport trace;
    private final ProductRepository products;
    private final EntityManager entityManager;

    public AnomalyService(TraceSupport trace, ProductRepository products, EntityManager entityManager) {
        this.trace = trace;
        this.products = products;
        this.entityManager = entityManager;
    }

    public String inject(int delayMs, int errorPercent) {
        trace.span("anomaly.business.inject-delay", () -> {
            try {
                Thread.sleep(Math.max(0, delayMs));
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Delay interrupted");
            }
        });
        boolean fail = ThreadLocalRandom.current().nextInt(100) < Math.max(0, Math.min(100, errorPercent));
        if (fail) {
            log.error("anomaly_random_error delayMs={} errorPercent={}", delayMs, errorPercent);
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Injected random 500 error");
        }
        log.warn("anomaly_delay_completed delayMs={} errorPercent={}", delayMs, errorPercent);
        return "Injected delay=" + delayMs + "ms errorPercent=" + errorPercent;
    }

    public Map<String, Object> slowQuery(int iterations) {
        int loops = Math.max(1, Math.min(iterations, 200));
        long start = System.currentTimeMillis();
        long rowCount = trace.span("anomaly.database.slow-scan", () -> {
            try {
                Thread.sleep(200);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Slow query interrupted");
            }
            long total = 0;
            for (int i = 0; i < loops; i++) {
                total += products.count();
                entityManager.createNativeQuery("SELECT pg_sleep(0.01)").getSingleResult();
            }
            return total;
        });
        long durationMs = System.currentTimeMillis() - start;
        log.warn("slow_query_anomaly",
                keyValue("iterations", loops),
                keyValue("rowCount", rowCount),
                keyValue("durationMs", durationMs));
        return Map.of(
                "result", "slow-query completed",
                "iterations", loops,
                "rowCount", rowCount,
                "durationMs", durationMs
        );
    }
}
