# Bus Booking System

A full-stack **Bus Booking System** built with **React (Vite + JavaScript)**, **Tailwind CSS**, **Node.js**, **Express.js**, and **MongoDB (Mongoose)**.

---

## Project Structure

```text
BusBooking/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
│
└── README.md
```

---

## Key Features & Roles

1. **Passenger** (`/login/passenger` or `/register`)
   - Register and log in securely (bcrypt + JWT)
   - Search buses by source, destination, journey date, and coach type
   - Interactive bus seat map (`Window`, `Aisle`, `Sleeper`, Lower/Upper decks)
   - Atomic seat reservation preventing double-booking of the same seat
   - **SandboxPay** test payment gateway (Card, UPI, NetBanking, Wallet + decline testing)
   - Instant unique Booking ID (`BB-...`), Transaction ID (`TXN-...`), and Digital Ticket (`TKT-...`)
   - Booking history, ticket download/print, and booking cancellation with seat release & refund

2. **Bus Driver** (`/login/driver`)
   - View assigned buses and update bus status, amenities, and notes
   - View assigned schedules and passenger manifests per trip
   - Update live trip status (`Scheduled`, `Boarding`, `In Transit`, `Completed`, `Delayed`, `Cancelled`)

3. **Admin** (`/login/admin`)
   - Dashboard with live KPIs and revenue statistics
   - Full CRUD management for **Passengers**, **Drivers**, **Buses**, **Routes**, **Schedules**, **Bookings**, **Tickets**, and **Payments** (including sandbox refunds)

---

## MongoDB Collections (9 Models)
- `users` (`models/User.js`)
- `drivers` (`models/Driver.js`)
- `buses` (`models/Bus.js`)
- `routes` (`models/Route.js`)
- `schedules` (`models/Schedule.js`)
- `seats` (`models/Seat.js`) — Compound unique index on `{ schedule, seatNumber }`
- `bookings` (`models/Booking.js`)
- `tickets` (`models/Ticket.js`)
- `payments` (`models/Payment.js`)

---

## Prerequisites
- **Node.js** (v18+ recommended)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

---

## Running Backend Independently

1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables in `backend/.env` (pre-configured for local MongoDB):
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/bus_booking_db
   JWT_SECRET=bus_booking_super_secret_key_2026
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   PAYMENT_GATEWAY_MODE=sandbox
   ```
4. Seed initial sample data (users, drivers, buses, routes, schedules, seats, booking, ticket, payment):
   ```bash
   npm run seed
   ```
5. Start the backend API server:
   ```bash
   npm run dev
   # or
   npm start
   ```
   The API runs on `http://localhost:5000` (health check: `GET /api/health`).

---

## Running Frontend Independently

1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   The frontend runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

---

## Demo Accounts (Seeded)
Password for all demo accounts: `password123`

- **Admin:** `admin@busbooking.com`
- **Bus Driver 1:** `driver1@busbooking.com`
- **Bus Driver 2:** `driver2@busbooking.com`
- **Passenger:** `passenger@busbooking.com`
- **Passenger 2:** `priya@busbooking.com`

### SandboxPay Test Cards
- **Success Card:** `4242 4242 4242 4242` (any future `MM/YY`, any 3-digit CVV)
- **Decline Test Card:** `4000 0000 0000 0000` (or any card ending in `0000`)

