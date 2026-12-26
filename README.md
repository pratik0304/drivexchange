# DriveXchange

DriveXchange is an online car buying and selling web application built with **Spring Boot**, **React**, **MySQL**, and **Razorpay**.

Sellers can post vehicles with photos and specs, buyers can filter listings, contact sellers, pay in full or in monthly installments, and download PDF invoices. Admins manage listings, users, transactions, and reviews from a dedicated dashboard.

## Tech Stack
- **Backend:** Java 17, Spring Boot 3.2.5, Spring Security (JWT), Spring Data JPA / Hibernate, WebSocket (STOMP)
- **Database:** MySQL 8
- **Frontend:** React 18, React Router, Tailwind CSS, Vite
- **Payments:** Razorpay (INR)
- **Invoices:** iText 8 PDF
- **Notifications:** WebSocket (real-time), Twilio (optional SMS), SendGrid (optional email)

## Project Structure
- `backend/` - Spring Boot REST API and WebSocket server
- `frontend/` - React + Tailwind CSS web app

## Setup & Run

### 1. MySQL
Make sure MySQL is running on `localhost:3306`. The `drivexchange` database is created automatically on startup.

Set your credentials via environment variables (or in your local `application.properties`):
- `DB_USERNAME` (default: `root`)
- `DB_PASSWORD`

### 2. Backend
```powershell
cd backend
mvn spring-boot:run
```
Or import `backend/` into Eclipse as an **Existing Maven Project** and run `DriveXchangeApplication.java`.  
Runs on `http://localhost:8080`.

### 3. Frontend
```powershell
cd frontend
npm install
npm run dev
```
Runs on `http://localhost:5173`.

## User Roles
- **Buyer:** Browse & filter cars, message sellers, purchase (full or installments), download PDF invoices, save search alerts, rate sellers.
- **Seller:** Add, edit, and delete listings, upload car photos, reply to buyer messages, view sales & invoices.
- **Admin:** Approve, reject, or delete listings, add listings directly, view/suspend users, monitor transactions, moderate reviews.

## Default Accounts (seeded on first run)
- Admin: `admin@drivexchange.com` / `admin123`
- Seller: `seller@drivexchange.com` / `seller123`
- Buyer: `buyer@drivexchange.com` / `buyer123`
