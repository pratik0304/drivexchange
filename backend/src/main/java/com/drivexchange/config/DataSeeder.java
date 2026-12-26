package com.drivexchange.config;

import com.drivexchange.model.*;
import com.drivexchange.model.enums.*;
import com.drivexchange.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seedDatabase(
            UserRepository userRepo,
            CarListingRepository carRepo,
            SavedSearchAlertRepository alertRepo,
            PasswordEncoder passwordEncoder) {
        return args -> {
            if (userRepo.count() > 0) {
                return;
            }

            User admin = new User();
            admin.setFullName("Pratik Admin");
            admin.setEmail("admin@drivexchange.com");
            admin.setPasswordHash(passwordEncoder.encode("admin123"));
            admin.setPhone("+91-98765-01000");
            admin.setLocation("Bengaluru, KA");
            admin.setRole(Role.ADMIN);
            admin = userRepo.save(admin);

            User seller1 = new User();
            seller1.setFullName("Rohan Kulkarni");
            seller1.setEmail("seller@drivexchange.com");
            seller1.setPasswordHash(passwordEncoder.encode("seller123"));
            seller1.setPhone("+91-98765-01420");
            seller1.setLocation("Mumbai, MH");
            seller1.setPreferredPaymentGateway(PaymentGateway.RAZORPAY);
            seller1.setRole(Role.SELLER);
            seller1 = userRepo.save(seller1);

            User buyer1 = new User();
            buyer1.setFullName("Sneha Patil");
            buyer1.setEmail("buyer@drivexchange.com");
            buyer1.setPasswordHash(passwordEncoder.encode("buyer123"));
            buyer1.setPhone("+91-98765-01990");
            buyer1.setLocation("Pune, MH");
            buyer1.setPreferredPaymentGateway(PaymentGateway.RAZORPAY);
            buyer1.setVehiclePreferences("Electric or Hybrid SUVs under ₹45,00,000");
            buyer1.setRole(Role.BUYER);
            buyer1 = userRepo.save(buyer1);

            CarListing c1 = buildCar(seller1, "Tata", "Nexon EV Empowered+", 2024, "1650000", 12400,
                    "Electric", "Automatic", "Daytona Grey", "Mumbai, MH",
                    "Single-owner electric SUV with fast-charging support, sunroof, and full service history.",
                    List.of("Sunroof", "360 Camera", "Connected Car Tech", "Ventilated Seats", "Fast Charging"),
                    List.of("https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1000&q=80"),
                    ListingStatus.APPROVED);

            CarListing c2 = buildCar(seller1, "Mahindra", "XUV700 AX7L", 2023, "2250000", 18400,
                    "Diesel", "Automatic", "Midnight Black", "Delhi, NCR",
                    "Well-maintained 7-seater SUV with panoramic sunroof, ADAS, and dealer service records.",
                    List.of("ADAS", "Panoramic Sunroof", "Sony 3D Audio", "Dual-Zone AC", "Alloy Wheels"),
                    List.of("https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=80"),
                    ListingStatus.APPROVED);

            CarListing c3 = buildCar(seller1, "BMW", "M340i xDrive", 2022, "4800000", 21500,
                    "Petrol", "8-Speed Automatic", "Alpine White", "Bengaluru, KA",
                    "M Sport variant with inline-6 turbo engine, heads-up display, and adaptive suspension.",
                    List.of("M Sport Package", "Heads-Up Display", "Sunroof", "Harman Kardon", "Adaptive Cruise"),
                    List.of("https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1000&q=80"),
                    ListingStatus.APPROVED);

            CarListing c4 = buildCar(seller1, "Toyota", "Fortuner Legender", 2023, "3650000", 15200,
                    "Diesel", "Automatic", "Pearl White", "Pune, MH",
                    "Clean condition SUV, single owner, timely authorized service center maintenance.",
                    List.of("4x2 Automatic", "Leather Seats", "Wireless Charger", "Rear Camera", "Cruise Control"),
                    List.of("https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1000&q=80"),
                    ListingStatus.APPROVED);

            CarListing c5 = buildCar(seller1, "Hyundai", "Creta SX(O)", 2023, "1580000", 11800,
                    "Petrol", "CVT", "Titan Grey", "Hyderabad, TS",
                    "Top-end Creta with panoramic sunroof, Bose speakers, and insurance valid till next year.",
                    List.of("Panoramic Sunroof", "Bose Audio", "Ventilated Seats", "Air Purifier", "Rear AC Vents"),
                    List.of("https://images.unsplash.com/photo-1614200187524-dc4b892acf16?auto=format&fit=crop&w=1000&q=80"),
                    ListingStatus.APPROVED);

            CarListing c6 = buildCar(seller1, "Honda", "City ZX CVT", 2022, "1320000", 19000,
                    "Petrol", "CVT", "Radiant Red", "Chennai, TN",
                    "Top variant sedan with lane-watch camera, sunroof, and full Honda service history.",
                    List.of("Sunroof", "Lane Watch Camera", "Apple CarPlay", "Cruise Control", "LED Headlamps"),
                    List.of("https://images.unsplash.com/photo-1584345604476-8ec5e12e42dd?auto=format&fit=crop&w=1000&q=80"),
                    ListingStatus.PENDING_APPROVAL);

            carRepo.saveAll(List.of(c1, c2, c3, c4, c5, c6));

            SavedSearchAlert alert = new SavedSearchAlert();
            alert.setBuyer(buyer1);
            alert.setMake("Tata");
            alert.setMaxPrice(new BigDecimal("2000000"));
            alert.setMinYear(2021);
            alertRepo.save(alert);
        };
    }

    private CarListing buildCar(
            User seller, String make, String model, int year, String price, int mileage,
            String fuel, String transmission, String color, String location, String desc,
            List<String> features, List<String> photos, ListingStatus status) {
        CarListing c = new CarListing();
        c.setSeller(seller);
        c.setMake(make);
        c.setModel(model);
        c.setManufactureYear(year);
        c.setPrice(new BigDecimal(price));
        c.setMileage(mileage);
        c.setFuelType(fuel);
        c.setTransmission(transmission);
        c.setColor(color);
        c.setLocation(location);
        c.setDescription(desc);
        c.setFeatures(features);
        c.setPhotoUrls(photos);
        c.setStatus(status);
        return c;
    }
}
