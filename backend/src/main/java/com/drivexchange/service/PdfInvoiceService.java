package com.drivexchange.service;

import com.drivexchange.model.InstallmentPayment;
import com.drivexchange.model.Invoice;
import com.drivexchange.model.Transaction;
import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.properties.UnitValue;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Service
public class PdfInvoiceService {

    private static final Locale INDIA_LOCALE = new Locale("en", "IN");

    private static final DateTimeFormatter DATE_FMT =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm").withZone(ZoneId.systemDefault());
    private static final DeviceRgb DARK_SLATE = new DeviceRgb(15, 23, 42);
    private static final DeviceRgb MUTED_SLATE = new DeviceRgb(100, 116, 139);
    private static final DeviceRgb BORDER_GRAY = new DeviceRgb(226, 232, 240);

    public byte[] generateInvoicePdf(Invoice invoice) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PdfWriter writer = new PdfWriter(out);
            PdfDocument pdfDoc = new PdfDocument(writer);
            Document document = new Document(pdfDoc, PageSize.A4);
            document.setMargins(40, 40, 40, 40);

            document.add(new Paragraph("DriveXchange")
                    .setFontSize(22)
                    .setBold()
                    .setFontColor(DARK_SLATE));
            document.add(new Paragraph("Official Vehicle Transaction Invoice")
                    .setFontSize(10)
                    .setFontColor(MUTED_SLATE)
                    .setMarginBottom(16));

            Transaction tx = invoice.getTransaction();

            // Invoice Meta
            Table metaTable = new Table(UnitValue.createPercentArray(new float[]{50, 50}))
                    .useAllAvailableWidth()
                    .setMarginBottom(16);
            addMetaCell(metaTable, "Invoice Number:", invoice.getInvoiceNumber());
            addMetaCell(metaTable, "Transaction Ref:", tx.getTransactionRef());
            addMetaCell(metaTable, "Issued At:", DATE_FMT.format(invoice.getIssuedAt()));
            addMetaCell(metaTable, "Payment Status:", invoice.getStatus().name());
            addMetaCell(metaTable, "Payment Gateway:", invoice.getPaymentGateway().name());
            addMetaCell(metaTable, "Installment Plan:",
                    tx.getInstallmentPlanMonths() + " month(s) ("
                            + tx.getInstallmentsPaid() + "/" + tx.getInstallmentPlanMonths() + " paid)");
            document.add(metaTable);

            // Buyer & Seller Details
            Table partyTable = new Table(UnitValue.createPercentArray(new float[]{50, 50}))
                    .useAllAvailableWidth()
                    .setMarginBottom(18);
            partyTable.addCell(createPartyCell("Buyer Details", invoice.getBuyerName(), invoice.getBuyerEmail()));
            partyTable.addCell(createPartyCell("Seller Details", invoice.getSellerName(), invoice.getSellerEmail()));
            document.add(partyTable);

            // Vehicle & Financial Summary
            document.add(new Paragraph("Vehicle & Financial Summary")
                    .setFontSize(12)
                    .setBold()
                    .setFontColor(DARK_SLATE)
                    .setMarginBottom(8));

            Table itemTable = new Table(UnitValue.createPercentArray(new float[]{45, 20, 17, 18}))
                    .useAllAvailableWidth()
                    .setMarginBottom(18);
            addHeaderCell(itemTable, "Vehicle");
            addHeaderCell(itemTable, "Total Price");
            addHeaderCell(itemTable, "Paid Amount");
            addHeaderCell(itemTable, "Balance Due");

            BigDecimal balance = invoice.getTotalAmount().subtract(invoice.getPaidAmount());
            itemTable.addCell(createBodyCell(invoice.getCarTitle() + " (ID #" + tx.getCarListing().getId() + ")"));
            itemTable.addCell(createBodyCell(formatInr(invoice.getTotalAmount())));
            itemTable.addCell(createBodyCell(formatInr(invoice.getPaidAmount())));
            itemTable.addCell(createBodyCell(formatInr(balance)));
            document.add(itemTable);

            // Installment Schedule
            if (tx.getInstallments() != null && tx.getInstallments().size() > 1) {
                document.add(new Paragraph("Installment Schedule")
                        .setFontSize(12)
                        .setBold()
                        .setFontColor(DARK_SLATE)
                        .setMarginBottom(8));

                Table instTable = new Table(UnitValue.createPercentArray(new float[]{25, 25, 25, 25}))
                        .useAllAvailableWidth()
                        .setMarginBottom(18);
                addHeaderCell(instTable, "#");
                addHeaderCell(instTable, "Due Date");
                addHeaderCell(instTable, "Amount");
                addHeaderCell(instTable, "Status");

                for (InstallmentPayment inst : tx.getInstallments()) {
                    instTable.addCell(createBodyCell("Installment " + inst.getInstallmentNumber()));
                    instTable.addCell(createBodyCell(inst.getDueDate().toString()));
                    instTable.addCell(createBodyCell(formatInr(inst.getAmount())));
                    instTable.addCell(createBodyCell(inst.getStatus().name()));
                }
                document.add(instTable);
            }

            document.add(new Paragraph("Generated automatically by DriveXchange Platform. Thank you for choosing DriveXchange.")
                    .setFontSize(9)
                    .setFontColor(MUTED_SLATE));

            document.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate PDF invoice: " + ex.getMessage(), ex);
        }
    }

    private void addMetaCell(Table table, String label, String value) {
        Cell cell = new Cell()
                .setBorder(new SolidBorder(BORDER_GRAY, 0.75f))
                .setPadding(6)
                .add(new Paragraph(label + " " + value).setFontSize(10));
        table.addCell(cell);
    }

    private Cell createPartyCell(String heading, String name, String email) {
        return new Cell()
                .setBorder(new SolidBorder(BORDER_GRAY, 0.75f))
                .setPadding(10)
                .add(new Paragraph(heading).setFontSize(11).setBold().setFontColor(DARK_SLATE))
                .add(new Paragraph(name).setFontSize(10))
                .add(new Paragraph(email).setFontSize(10).setFontColor(MUTED_SLATE));
    }

    private void addHeaderCell(Table table, String text) {
        table.addHeaderCell(new Cell()
                .setBackgroundColor(DARK_SLATE)
                .setPadding(8)
                .add(new Paragraph(text).setFontSize(10).setBold().setFontColor(ColorConstants.WHITE)));
    }

    private Cell createBodyCell(String text) {
        return new Cell()
                .setBorder(new SolidBorder(BORDER_GRAY, 0.75f))
                .setPadding(7)
                .add(new Paragraph(text).setFontSize(10));
    }

    private String formatInr(BigDecimal amount) {
        NumberFormat fmt = NumberFormat.getNumberInstance(INDIA_LOCALE);
        fmt.setMinimumFractionDigits(2);
        fmt.setMaximumFractionDigits(2);
        return "Rs. " + fmt.format(amount);
    }
}
