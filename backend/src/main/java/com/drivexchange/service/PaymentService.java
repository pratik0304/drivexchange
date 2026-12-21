package com.drivexchange.service;

import com.drivexchange.dto.PaymentDtos.CheckoutRequest;
import com.drivexchange.dto.PaymentDtos.PayInstallmentRequest;
import com.drivexchange.model.*;
import com.drivexchange.model.enums.ListingStatus;
import com.drivexchange.model.enums.NotificationType;
import com.drivexchange.model.enums.PaymentGateway;
import com.drivexchange.model.enums.TransactionStatus;
import com.drivexchange.repository.CarListingRepository;
import com.drivexchange.repository.InvoiceRepository;
import com.drivexchange.repository.TransactionRepository;
import com.razorpay.RazorpayClient;
import com.stripe.Stripe;
import com.stripe.model.PaymentIntent;
import com.stripe.param.PaymentIntentCreateParams;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final TransactionRepository transactionRepository;
    private final InvoiceRepository invoiceRepository;
    private final CarListingRepository carListingRepository;
    private final NotificationService notificationService;

    private final boolean sandboxMode;
    private final String stripeSecretKey;
    private final String razorpayKeyId;
    private final String razorpayKeySecret;
    private final String paypalClientId;
    private final String paypalClientSecret;
    private final String paypalBaseUrl;
    private final HttpClient httpClient = HttpClient.newHttpClient();

    public static class PaymentDeclinedException extends IllegalStateException {
        public PaymentDeclinedException(String message) {
            super(message);
        }
    }

    public PaymentService(
            TransactionRepository transactionRepository,
            InvoiceRepository invoiceRepository,
            CarListingRepository carListingRepository,
            NotificationService notificationService,
            @Value("${drivexchange.payment.sandbox-mode:true}") boolean sandboxMode,
            @Value("${drivexchange.payment.stripe.secret-key:}") String stripeSecretKey,
            @Value("${drivexchange.payment.razorpay.key-id:}") String razorpayKeyId,
            @Value("${drivexchange.payment.razorpay.key-secret:}") String razorpayKeySecret,
            @Value("${drivexchange.payment.paypal.client-id:}") String paypalClientId,
            @Value("${drivexchange.payment.paypal.client-secret:}") String paypalClientSecret,
            @Value("${drivexchange.payment.paypal.base-url:https://api-m.sandbox.paypal.com}") String paypalBaseUrl) {
        this.transactionRepository = transactionRepository;
        this.invoiceRepository = invoiceRepository;
        this.carListingRepository = carListingRepository;
        this.notificationService = notificationService;
        this.sandboxMode = sandboxMode;
        this.stripeSecretKey = stripeSecretKey;
        this.razorpayKeyId = razorpayKeyId;
        this.razorpayKeySecret = razorpayKeySecret;
        this.paypalClientId = paypalClientId;
        this.paypalClientSecret = paypalClientSecret;
        this.paypalBaseUrl = paypalBaseUrl;
    }

    @Transactional
    public Transaction initiateCheckout(User buyer, CheckoutRequest request) {
        CarListing car = carListingRepository.findById(request.carId())
                .orElseThrow(() -> new IllegalArgumentException("Car listing not found"));

        if (car.getStatus() != ListingStatus.APPROVED) {
            throw new IllegalStateException("This vehicle is not available for purchase");
        }
        if (car.getSeller().getId().equals(buyer.getId())) {
            throw new IllegalArgumentException("Sellers cannot purchase their own listing");
        }

        int months = request.installmentMonths() == null ? 1 : request.installmentMonths();
        Transaction tx = new Transaction();
        tx.setTransactionRef("DX-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        tx.setCarListing(car);
        tx.setBuyer(buyer);
        tx.setSeller(car.getSeller());
        tx.setGateway(request.gateway());
        tx.setTotalAmount(car.getPrice());
        tx.setInstallmentPlanMonths(months);

        if (request.simulateFailure()) {
            tx.setStatus(TransactionStatus.FAILED);
            tx.setFailureReason("Gateway (" + request.gateway() + ") declined the payment in test mode.");
            Transaction failedTx = transactionRepository.save(tx);
            notifyPaymentUpdate(failedTx, false);
            return failedTx;
        }

        List<InstallmentPayment> schedule = buildInstallments(tx, car.getPrice(), months);
        InstallmentPayment first = schedule.get(0);

        executeGatewayCharge(request.gateway(), first.getAmount(), tx.getTransactionRef());

        first.setStatus(TransactionStatus.COMPLETED);
        first.setPaidAt(Instant.now());

        tx.setInstallments(schedule);
        tx.setPaidAmount(first.getAmount());
        tx.setInstallmentsPaid(1);
        tx.setStatus(months == 1 ? TransactionStatus.COMPLETED : TransactionStatus.PARTIAL);
        tx.setUpdatedAt(Instant.now());

        Transaction savedTx = transactionRepository.save(tx);

        car.setStatus(ListingStatus.SOLD);
        car.setUpdatedAt(Instant.now());
        carListingRepository.save(car);

        Invoice invoice = createOrUpdateInvoice(savedTx);
        notifyPaymentUpdate(savedTx, true);
        notifyInvoiceUpdate(savedTx, invoice, true);

        return savedTx;
    }

    @Transactional(noRollbackFor = PaymentDeclinedException.class)
    public Transaction payNextInstallment(User buyer, Long transactionId, PayInstallmentRequest request) {
        Transaction tx = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new IllegalArgumentException("Transaction not found"));

        if (!tx.getBuyer().getId().equals(buyer.getId())) {
            throw new IllegalStateException("Only the transaction buyer can pay installments");
        }
        if (tx.getStatus() == TransactionStatus.COMPLETED) {
            throw new IllegalStateException("Transaction is already fully paid");
        }

        PaymentGateway gateway = (request != null && request.gateway() != null)
                ? request.gateway()
                : tx.getGateway();

        if (request != null && request.simulateFailure()) {
            notificationService.notifyUser(
                    buyer,
                    NotificationType.PAYMENT_UPDATE,
                    "Installment Payment Failed",
                    "Installment payment via " + gateway + " failed for " + tx.getCarListing().getDisplayTitle(),
                    tx.getId()
            );
            throw new PaymentDeclinedException("Payment declined by " + gateway + " (simulated failure)");
        }

        InstallmentPayment nextDue = tx.getInstallments().stream()
                .filter(i -> i.getStatus() == TransactionStatus.PENDING)
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("No pending installments found"));

        executeGatewayCharge(gateway, nextDue.getAmount(), tx.getTransactionRef() + "-I" + nextDue.getInstallmentNumber());

        nextDue.setStatus(TransactionStatus.COMPLETED);
        nextDue.setPaidAt(Instant.now());

        tx.setPaidAmount(tx.getPaidAmount().add(nextDue.getAmount()));
        tx.setInstallmentsPaid(tx.getInstallmentsPaid() + 1);
        tx.setGateway(gateway);
        if (tx.getInstallmentsPaid() >= tx.getInstallmentPlanMonths()) {
            tx.setStatus(TransactionStatus.COMPLETED);
            tx.setPaidAmount(tx.getTotalAmount());
        } else {
            tx.setStatus(TransactionStatus.PARTIAL);
        }
        tx.setUpdatedAt(Instant.now());

        Transaction savedTx = transactionRepository.save(tx);
        Invoice invoice = createOrUpdateInvoice(savedTx);
        notifyPaymentUpdate(savedTx, true);
        notifyInvoiceUpdate(savedTx, invoice, false);

        return savedTx;
    }

    private void executeGatewayCharge(PaymentGateway gateway, BigDecimal amount, String reference) {
        long minorUnits = amount.multiply(BigDecimal.valueOf(100)).longValue();

        switch (gateway) {
            case STRIPE -> {
                if (!stripeSecretKey.isBlank()) {
                    try {
                        Stripe.apiKey = stripeSecretKey;
                        PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
                                .setAmount(minorUnits)
                                .setCurrency("inr")
                                .setDescription("DriveXchange " + reference)
                                .build();
                        PaymentIntent intent = PaymentIntent.create(params);
                        log.info("[Stripe] Created PaymentIntent {} for {}", intent.getId(), reference);
                    } catch (Exception ex) {
                        throw new IllegalStateException("Stripe payment error: " + ex.getMessage(), ex);
                    }
                } else if (sandboxMode) {
                    log.info("[Stripe Sandbox] Processed INR {} for {}", amount, reference);
                }
            }
            case RAZORPAY -> {
                if (!razorpayKeyId.isBlank() && !razorpayKeySecret.isBlank()) {
                    try {
                        RazorpayClient client = new RazorpayClient(razorpayKeyId, razorpayKeySecret);
                        JSONObject orderReq = new JSONObject();
                        orderReq.put("amount", minorUnits);
                        orderReq.put("currency", "INR");
                        orderReq.put("receipt", reference);
                        client.orders.create(orderReq);
                        log.info("[Razorpay] Created Order for {}", reference);
                    } catch (Exception ex) {
                        throw new IllegalStateException("Razorpay payment error: " + ex.getMessage(), ex);
                    }
                } else if (sandboxMode) {
                    log.info("[Razorpay Sandbox] Processed INR {} for {}", amount, reference);
                }
            }
            case PAYPAL -> {
                if (!paypalClientId.isBlank() && !paypalClientSecret.isBlank()) {
                    createPayPalOrder(amount, reference);
                } else if (sandboxMode) {
                    log.info("[PayPal Sandbox] Processed INR {} for {}", amount, reference);
                }
            }
        }
    }

    private void createPayPalOrder(BigDecimal amount, String reference) {
        try {
            String basicAuth = Base64.getEncoder().encodeToString(
                    (paypalClientId + ":" + paypalClientSecret).getBytes(StandardCharsets.UTF_8));
            HttpRequest tokenReq = HttpRequest.newBuilder()
                    .uri(URI.create(paypalBaseUrl + "/v1/oauth2/token"))
                    .header("Authorization", "Basic " + basicAuth)
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString("grant_type=client_credentials"))
                    .build();
            HttpResponse<String> tokenRes = httpClient.send(tokenReq, HttpResponse.BodyHandlers.ofString());
            if (tokenRes.statusCode() >= 300) {
                throw new IllegalStateException("PayPal auth failed (" + tokenRes.statusCode() + ")");
            }
            String accessToken = new JSONObject(tokenRes.body()).getString("access_token");

            JSONObject orderPayload = new JSONObject()
                    .put("intent", "CAPTURE")
                    .put("purchase_units", List.of(new JSONObject()
                            .put("reference_id", reference)
                            .put("amount", new JSONObject()
                                    .put("currency_code", "INR")
                                    .put("value", amount.setScale(2, RoundingMode.HALF_UP).toPlainString()))));

            HttpRequest orderReq = HttpRequest.newBuilder()
                    .uri(URI.create(paypalBaseUrl + "/v2/checkout/orders"))
                    .header("Authorization", "Bearer " + accessToken)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(orderPayload.toString()))
                    .build();
            HttpResponse<String> orderRes = httpClient.send(orderReq, HttpResponse.BodyHandlers.ofString());
            if (orderRes.statusCode() >= 300) {
                throw new IllegalStateException("PayPal order creation failed (" + orderRes.statusCode() + ")");
            }
            String orderId = new JSONObject(orderRes.body()).optString("id", reference);
            log.info("[PayPal] Created Order {} for {}", orderId, reference);
        } catch (IllegalStateException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException("PayPal payment error: " + ex.getMessage(), ex);
        }
    }

    private List<InstallmentPayment> buildInstallments(Transaction tx, BigDecimal total, int months) {
        List<InstallmentPayment> list = new ArrayList<>();
        BigDecimal baseAmount = total.divide(BigDecimal.valueOf(months), 2, RoundingMode.DOWN);
        BigDecimal remainder = total.subtract(baseAmount.multiply(BigDecimal.valueOf(months)));

        LocalDate today = LocalDate.now();
        for (int i = 1; i <= months; i++) {
            InstallmentPayment inst = new InstallmentPayment();
            inst.setTransaction(tx);
            inst.setInstallmentNumber(i);
            BigDecimal amt = (i == months) ? baseAmount.add(remainder) : baseAmount;
            inst.setAmount(amt);
            inst.setDueDate(today.plusMonths(i - 1L));
            inst.setStatus(TransactionStatus.PENDING);
            list.add(inst);
        }
        return list;
    }

    private Invoice createOrUpdateInvoice(Transaction tx) {
        Invoice invoice = invoiceRepository.findByTransactionId(tx.getId()).orElseGet(() -> {
            Invoice inv = new Invoice();
            inv.setInvoiceNumber("INV-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
            inv.setTransaction(tx);
            inv.setBuyerName(tx.getBuyer().getFullName());
            inv.setBuyerEmail(tx.getBuyer().getEmail());
            inv.setSellerName(tx.getSeller().getFullName());
            inv.setSellerEmail(tx.getSeller().getEmail());
            inv.setCarTitle(tx.getCarListing().getDisplayTitle());
            inv.setTotalAmount(tx.getTotalAmount());
            return inv;
        });
        invoice.setPaidAmount(tx.getPaidAmount());
        invoice.setPaymentGateway(tx.getGateway());
        invoice.setStatus(tx.getStatus());
        invoice.setUpdatedAt(Instant.now());
        return invoiceRepository.save(invoice);
    }

    private void notifyPaymentUpdate(Transaction tx, boolean success) {
        String carTitle = tx.getCarListing().getDisplayTitle();
        if (success) {
            String msg = String.format("Payment of ₹%s via %s succeeded for %s (%s).",
                    tx.getPaidAmount().toPlainString(), tx.getGateway(), carTitle, tx.getStatus());
            notificationService.notifyUser(tx.getBuyer(), NotificationType.PAYMENT_UPDATE, "Payment Confirmed", msg, tx.getId());
            notificationService.notifyUser(tx.getSeller(), NotificationType.PAYMENT_UPDATE, "Sale Payment Received", msg, tx.getId());
        } else {
            notificationService.notifyUser(
                    tx.getBuyer(),
                    NotificationType.PAYMENT_UPDATE,
                    "Payment Failed",
                    "Payment failed for " + carTitle + ": " + tx.getFailureReason(),
                    tx.getId()
            );
        }
    }

    private void notifyInvoiceUpdate(Transaction tx, Invoice invoice, boolean created) {
        String title = created ? "Invoice Generated" : "Invoice Updated";
        String msg = String.format("Invoice %s for %s is now %s (Paid: ₹%s / ₹%s).",
                invoice.getInvoiceNumber(), invoice.getCarTitle(), invoice.getStatus(),
                invoice.getPaidAmount().toPlainString(), invoice.getTotalAmount().toPlainString());
        notificationService.notifyUser(tx.getBuyer(), NotificationType.INVOICE_UPDATE, title, msg, invoice.getId());
        notificationService.notifyUser(tx.getSeller(), NotificationType.INVOICE_UPDATE, title, msg, invoice.getId());
    }
}
