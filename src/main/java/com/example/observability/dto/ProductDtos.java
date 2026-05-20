package com.example.observability.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;

public class ProductDtos {
    public record ProductRequest(@NotBlank String name, @DecimalMin("0.01") BigDecimal price, @Min(0) Integer quantity) {}
    public record ProductResponse(Long id, String name, BigDecimal price, Integer quantity) {}
}
