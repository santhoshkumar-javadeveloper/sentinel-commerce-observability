package com.example.observability.exception;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

import static net.logstash.logback.argument.StructuredArguments.keyValue;

@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    public record ErrorResponse(Instant timestamp, int status, String error, String message, String path) {}

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ErrorResponse> handleApi(ApiException ex, HttpServletRequest request) {
        logForStatus(ex.getStatus(), "api_exception", ex, request);
        return error(ex.getStatus(), ex.getMessage(), request.getRequestURI());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex, HttpServletRequest request) {
        Map<String, String> fields = new HashMap<>();
        for (FieldError fieldError : ex.getBindingResult().getFieldErrors()) {
            fields.put(fieldError.getField(), fieldError.getDefaultMessage());
        }
        Map<String, Object> body = new HashMap<>();
        body.put("timestamp", Instant.now());
        body.put("status", 400);
        body.put("error", "Bad Request");
        body.put("message", "Validation failed");
        body.put("path", request.getRequestURI());
        body.put("fields", fields);
        log.warn("validation_exception",
                keyValue("method", request.getMethod()),
                keyValue("path", request.getRequestURI()),
                keyValue("status", 400),
                keyValue("fields", fields));
        return ResponseEntity.badRequest().body(body);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleAny(Exception ex, HttpServletRequest request) {
        logForStatus(HttpStatus.INTERNAL_SERVER_ERROR, "unhandled_exception", ex, request);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, ex.getMessage(), request.getRequestURI());
    }

    private ResponseEntity<ErrorResponse> error(HttpStatus status, String message, String path) {
        return ResponseEntity.status(status)
                .body(new ErrorResponse(Instant.now(), status.value(), status.getReasonPhrase(), message, path));
    }

    private void logForStatus(HttpStatus status, String event, Exception ex, HttpServletRequest request) {
        Object[] fields = {
                keyValue("method", request.getMethod()),
                keyValue("path", request.getRequestURI()),
                keyValue("status", status.value()),
                keyValue("exception", ex.getClass().getSimpleName()),
                keyValue("errorMessage", ex.getMessage())
        };
        if (status.is5xxServerError()) {
            Object[] args = Arrays.copyOf(fields, fields.length + 1);
            args[args.length - 1] = ex;
            log.error(event, args);
        } else {
            log.warn(event, fields);
        }
    }
}
