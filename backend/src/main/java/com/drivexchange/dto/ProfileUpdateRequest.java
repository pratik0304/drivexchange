package com.drivexchange.dto;

import com.drivexchange.model.enums.PaymentGateway;

public record ProfileUpdateRequest(
        String fullName,
        String phone,
        String location,
        PaymentGateway preferredPaymentGateway,
        String vehiclePreferences
) {}
