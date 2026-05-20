package com.example.observability.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public class CustomerDtos {
    public record CustomerRequest(@NotBlank String name, @Email @NotBlank String email) {}
    public record CustomerResponse(Long id, String name, String email) {}
}
