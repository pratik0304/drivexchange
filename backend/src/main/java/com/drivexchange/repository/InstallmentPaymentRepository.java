package com.drivexchange.repository;

import com.drivexchange.model.InstallmentPayment;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InstallmentPaymentRepository extends JpaRepository<InstallmentPayment, Long> {
}
