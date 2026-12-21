package com.drivexchange.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record ReviewRequest(
        @NotNull Long transactionId,
        @NotNull @Min(1) @Max(5) Integer rating,
        @NotNull @Min(1) @Max(5) Integer carConditionRating,
        @NotNull @Min(1) @Max(5) Integer communicationRating,
        String comment
) {}
