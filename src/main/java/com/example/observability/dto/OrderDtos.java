package com.example.observability.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;

public class OrderDtos {
    public record OrderRequest(@NotBlank String customerName, @DecimalMin("0.01") BigDecimal totalAmount, @NotBlank String status) {}
    public record OrderResponse(Long id, String customerName, BigDecimal totalAmount, String status) {}
}
