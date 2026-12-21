package com.drivexchange;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:mysql://localhost:3306/drivexchange_test?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
class DriveXchangeApiTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullMarketplaceFlow_searchCheckoutInstallmentPdfReview() throws Exception {
        // 1. Public car search returns seeded approved cars
        MvcResult carsRes = mockMvc.perform(get("/api/cars?make=Tesla"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode cars = objectMapper.readTree(carsRes.getResponse().getContentAsString());
        assertThat(cars.isArray()).isTrue();
        assertThat(cars.size()).isGreaterThanOrEqualTo(1);
        long teslaId = cars.get(0).get("id").asLong();

        // 2. Login as seeded buyer
        MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"buyer@drivexchange.com\",\"password\":\"buyer123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String buyerToken = objectMapper.readTree(loginRes.getResponse().getContentAsString()).get("token").asText();

        // 3. Checkout with 3-month installment plan via STRIPE
        MvcResult checkoutRes = mockMvc.perform(post("/api/transactions/checkout")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"carId\":" + teslaId + ",\"gateway\":\"STRIPE\",\"installmentMonths\":3,\"simulateFailure\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PARTIAL"))
                .andExpect(jsonPath("$.installmentsPaid").value(1))
                .andReturn();
        long txId = objectMapper.readTree(checkoutRes.getResponse().getContentAsString()).get("id").asLong();

        // 4. Fetch invoices and download iText PDF
        MvcResult invRes = mockMvc.perform(get("/api/invoices/mine")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode invoices = objectMapper.readTree(invRes.getResponse().getContentAsString());
        assertThat(invoices.size()).isGreaterThanOrEqualTo(1);
        long invoiceId = invoices.get(0).get("id").asLong();

        MvcResult pdfRes = mockMvc.perform(get("/api/invoices/" + invoiceId + "/pdf")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andReturn();
        byte[] pdfBytes = pdfRes.getResponse().getContentAsByteArray();
        assertThat(pdfBytes.length).isGreaterThan(500);
        assertThat(new String(pdfBytes, 0, 4)).isEqualTo("%PDF");

        // 5. Submit seller review
        mockMvc.perform(post("/api/reviews")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"transactionId\":" + txId + ",\"rating\":5,\"carConditionRating\":5,\"communicationRating\":5,\"comment\":\"Smooth purchase!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rating").value(5));

        // 6. Unauthenticated /api/cars/mine should return 401 Unauthorized
        mockMvc.perform(get("/api/cars/mine"))
                .andExpect(status().isUnauthorized());

        // 7. Simulated installment failure should return 409 AND persist the failure notification
        mockMvc.perform(post("/api/transactions/" + txId + "/installments")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"gateway\":\"STRIPE\",\"simulateFailure\":true}"))
                .andExpect(status().isConflict());

        MvcResult notifRes = mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode notifs = objectMapper.readTree(notifRes.getResponse().getContentAsString()).get("notifications");
        assertThat(notifs.toString()).contains("Installment Payment Failed");

        // 8. Register a brand-new user and login with the new credentials
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Aarav Sharma\",\"email\":\"aarav@example.com\",\"password\":\"secret123\",\"phone\":\"+91-98765-11111\",\"location\":\"Mumbai, MH\",\"role\":\"BUYER\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.role").value("BUYER"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"aarav@example.com\",\"password\":\"secret123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Aarav Sharma"));
    }
}
