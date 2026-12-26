package com.drivexchange.controller;

import com.drivexchange.dto.PaymentDtos.CheckoutRequest;
import com.drivexchange.dto.PaymentDtos.PayInstallmentRequest;
import com.drivexchange.model.Transaction;
import com.drivexchange.model.User;
import com.drivexchange.repository.TransactionRepository;
import com.drivexchange.repository.UserRepository;
import com.drivexchange.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final PaymentService paymentService;
    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;

    public TransactionController(
            PaymentService paymentService,
            TransactionRepository transactionRepository,
            UserRepository userRepository) {
        this.paymentService = paymentService;
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
    }

    @PostMapping("/checkout")
    public Transaction checkout(@Valid @RequestBody CheckoutRequest request, Authentication auth) {
        User buyer = userRepository.findByEmail(auth.getName()).orElseThrow();
        return paymentService.initiateCheckout(buyer, request);
    }

    @PostMapping("/{id}/installments")
    public Transaction payNextInstallment(
            @PathVariable Long id,
            @RequestBody(required = false) PayInstallmentRequest request,
            Authentication auth) {
        User buyer = userRepository.findByEmail(auth.getName()).orElseThrow();
        return paymentService.payNextInstallment(buyer, id, request);
    }

    @GetMapping("/mine")
    public List<Transaction> myTransactions(Authentication auth) {
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();
        return transactionRepository.findByBuyerIdOrSellerIdOrderByCreatedAtDesc(user.getId(), user.getId());
    }
}
