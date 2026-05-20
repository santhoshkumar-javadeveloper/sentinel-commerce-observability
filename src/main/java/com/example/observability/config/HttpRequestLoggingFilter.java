package com.example.observability.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Set;

import static net.logstash.logback.argument.StructuredArguments.keyValue;

@Component
public class HttpRequestLoggingFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(HttpRequestLoggingFilter.class);
    private static final Set<String> STATIC_EXTENSIONS = Set.of(".css", ".js", ".ico", ".png", ".svg", ".map");

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        if (path.startsWith("/actuator") || path.startsWith("/swagger-ui") || path.startsWith("/v3/api-docs")) {
            return true;
        }
        return STATIC_EXTENSIONS.stream().anyMatch(path::endsWith);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        long start = System.nanoTime();
        try {
            filterChain.doFilter(request, response);
        } finally {
            long durationMs = (System.nanoTime() - start) / 1_000_000;
            int status = response.getStatus();
            logAtStatus(status,
                    keyValue("method", request.getMethod()),
                    keyValue("path", request.getRequestURI()),
                    keyValue("status", status),
                    keyValue("durationMs", durationMs),
                    keyValue("clientIp", request.getRemoteAddr()));
        }
    }

    private void logAtStatus(int status, Object... fields) {
        if (status >= 500) {
            log.error("http_request", fields);
        } else if (status >= 400) {
            log.warn("http_request", fields);
        } else {
            log.info("http_request", fields);
        }
    }
}
