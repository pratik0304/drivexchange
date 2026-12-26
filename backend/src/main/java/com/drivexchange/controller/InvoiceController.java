package com.drivexchange.controller;

import com.drivexchange.model.Invoice;
import com.drivexchange.model.User;
import com.drivexchange.model.enums.Role;
import com.drivexchange.repository.InvoiceRepository;
import com.drivexchange.repository.UserRepository;
import com.drivexchange.service.PdfInvoiceService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/invoices")
public class InvoiceController {

    private final InvoiceRepository invoiceRepository;
    private final UserRepository userRepository;
    private final PdfInvoiceService pdfInvoiceService;

    public InvoiceController(
            InvoiceRepository invoiceRepository,
            UserRepository userRepository,
            PdfInvoiceService pdfInvoiceService) {
        this.invoiceRepository = invoiceRepository;
        this.userRepository = userRepository;
        this.pdfInvoiceService = pdfInvoiceService;
    }

    @GetMapping("/mine")
    public List<Invoice> getMyInvoices(Authentication auth) {
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();
        return invoiceRepository.findByParticipant(user.getId());
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long id, Authentication auth) {
        User user = userRepository.findByEmail(auth.getName()).orElseThrow();
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Invoice not found"));

        boolean isBuyer = invoice.getTransaction().getBuyer().getId().equals(user.getId());
        boolean isSeller = invoice.getTransaction().getSeller().getId().equals(user.getId());
        if (!isBuyer && !isSeller && user.getRole() != Role.ADMIN) {
            throw new IllegalStateException("Not authorized to access this invoice");
        }

        byte[] pdfBytes = pdfInvoiceService.generateInvoicePdf(invoice);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + invoice.getInvoiceNumber() + ".pdf\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdfBytes);
    }
}
