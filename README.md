# DriveXchange

Full-stack online car buying and selling marketplace built strictly with the specified technology stack (upgraded to modern LTS/current versions):

- **Backend:** Java 17+, Spring Boot 3, Spring Security (JWT), Spring Data JPA / Hibernate, WebSocket (STOMP)
- **Databases:** MySQL (default) & PostgreSQL (`--spring.profiles.active=postgres`)
- **Frontend:** React 18, Tailwind CSS
- **Payments:** Stripe, PayPal, Razorpay
- **Notifications:** WebSocket, Twilio (SMS), SendGrid (Email)
- **PDF Generation:** iText 8 (`kernel` + `layout`)

## Project Structure
- `backend/` — Spring Boot REST API, WebSocket broker, iText 8 PDF invoicing, MySQL/PostgreSQL persistence
- `frontend/` — React + Tailwind CSS SPA

## Quick Start

### 1. Configure Database (MySQL or PostgreSQL)
MySQL is configured by default in `backend/src/main/resources/application.properties` (`DB_USERNAME`, `DB_PASSWORD` env vars supported; defaults to `root` / empty password, auto-creating the `drivexchange` schema).

To use **PostgreSQL**, set credentials in `backend/src/main/resources/application-postgres.properties` and run with `--spring.profiles.active=postgres`.

### 2. Run Backend
```powershell
cd backend
mvn spring-boot:run
```
Runs at `http://localhost:8080`.

### 3. Run Frontend
```powershell
cd frontend
npm install
npm run dev
```
Runs at `http://localhost:5173`.

## Seeded Demo Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| **Buyer** | `buyer@drivexchange.com` | `buyer123` |
| **Seller** | `seller@drivexchange.com` | `seller123` |
| **Admin** | `admin@drivexchange.com` | `admin123` |
