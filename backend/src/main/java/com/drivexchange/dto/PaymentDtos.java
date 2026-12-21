package com.drivexchange.dto;

import com.drivexchange.model.enums.PaymentGateway;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public class PaymentDtos {

    public record CheckoutRequest(
            @NotNull Long carId,
            @NotNull PaymentGateway gateway,
            @Min(1) @Max(24) Integer installmentMonths,
            boolean simulateFailure
    ) {}

    public record PayInstallmentRequest(
            PaymentGateway gateway,
            boolean simulateFailure
    ) {}
}
