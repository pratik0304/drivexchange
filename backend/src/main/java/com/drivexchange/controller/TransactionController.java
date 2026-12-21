package com.drivexchange.controller;

import com.drivexchange.dto.PaymentDtos.CheckoutRequest;
import com.drivexchange.dto.PaymentDtos.PayInstallmentRequest;
import com.drivexchange.model.Transaction;
import com.drivexchange.model.User;
import com.drivexchange.repository.TransactionRepository;
import com.drivexchange.service.CurrentUserService;
import com.drivexchange.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final PaymentService paymentService;
    private final TransactionRepository transactionRepository;
    private final CurrentUserService currentUserService;

    public TransactionController(
            PaymentService paymentService,
            TransactionRepository transactionRepository,
            CurrentUserService currentUserService) {
        this.paymentService = paymentService;
        this.transactionRepository = transactionRepository;
        this.currentUserService = currentUserService;
    }

    @PostMapping("/checkout")
    public Transaction checkout(@Valid @RequestBody CheckoutRequest request) {
        User buyer = currentUserService.requireCurrentUser();
        return paymentService.initiateCheckout(buyer, request);
    }

    @PostMapping("/{id}/installments")
    public Transaction payNextInstallment(
            @PathVariable Long id,
            @RequestBody(required = false) PayInstallmentRequest request) {
        User buyer = currentUserService.requireCurrentUser();
        return paymentService.payNextInstallment(buyer, id, request);
    }

    @GetMapping("/mine")
    public List<Transaction> myTransactions() {
        User user = currentUserService.requireCurrentUser();
        return transactionRepository.findByBuyerIdOrSellerIdOrderByCreatedAtDesc(user.getId(), user.getId());
    }
}
