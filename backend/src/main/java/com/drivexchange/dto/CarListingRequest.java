package com.drivexchange.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.List;

public record CarListingRequest(
        @NotBlank String make,
        @NotBlank String model,
        @NotNull @Min(1980) Integer manufactureYear,
        @NotNull @Min(100) BigDecimal price,
        @NotNull @Min(0) Integer mileage,
        String fuelType,
        String transmission,
        String color,
        String location,
        String description,
        List<String> features,
        List<String> photoUrls
) {}
