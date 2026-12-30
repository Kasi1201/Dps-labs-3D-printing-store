# DPS Labs - Premium 3D Printed Products E-commerce Store

DPS Labs is a premium, modern e-commerce platform offering handcrafted 3D printed toys, lamps, custom nameplates, and desk accessories. This repository contains the full source code for the public client storefront, a Node.js Express server backend with MongoDB, and a secure owner admin dashboard.

---

## Features

1. **AI Customer Support Agent**
   - Premium floating chat widget in the bottom-right corner.
   - Smooth slide-up animations, general English chatbot personality, typing indicators, and quick-reply triggers.
   - Access to active store catalog data to recommend relevant products dynamically inside chat logs.
   - Searches database orders via user Order ID (e.g. `DPS-123456`) or 10-digit mobile number to report fulfillment status.
   - Fallback button option to transfer the conversation to WhatsApp.
2. **Razorpay Payment Gateway Integration**
   - Direct Indian online checkouts supporting UPI, Cards, Net Banking, and Wallets.
   - Automatic price calculation. Customer credentials, shipping addresses, and instructions are validated.
   - Payment signatures are verified on the backend using crypto HMAC SHA256 before markups.
3. **Admin/Owner Dashboard**
   - Analytics statistics row: Total Revenue, Total Orders, Paid, Pending, and Custom Requests.
   - Search orders by mobile number or Order ID.
   - Interactive dropdown selectors to update order statuses (`Pending`, `Packed`, `Shipped`, `Delivered`) directly in the database.
   - Reviews custom printing requests with customer details, custom specifications, dimensions, budgets, and base64 design previews.
   - Quick "Follow Up on WhatsApp" buttons to initiate chats with customers.
4. **Custom 3D Printing Order Flow**
   - Specialized order form page.
   - File uploads converting STL or images into base64 to store in the database.
   - WhatsApp quick chat integration.

---

## Directory Structure

```text
/dps-labs-store
  ├── /client              # Frontend Customer Facing Website
  │     ├── /images        # Product images catalog
  │     ├── index.html     # Store home page with dynamic listing
  │     ├── cart.html      # Shopping Cart page
  │     ├── checkout.html  # Billing form and Razorpay triggers
  │     ├── success.html   # Confirmed order receipt & PDF Invoice generator
  │     ├── custom-order.html # Custom print request form
  │     ├── style.css      # Core premium dark styling variables and layouts
  │     └── script.js      # Cart, search, catalog, and AI chatbot frontend
  │
  ├── /server              # Node.js/Express Backend and MongoDB Schema
  │     ├── .env           # API keys, passwords, and configurations
  │     ├── db.js          # Mongoose connections and models
  │     ├── routes.js      # APIs (Chat, Order, Verify, Custom, Admin auth)
  │     ├── server.js      # Server startup and static serving routing
  │     └── package.json   # Package dependencies
  │
  ├── /admin               # Owner Panel Frontends
  │     ├── index.html     # Admin JWT Login page
  │     ├── dashboard.html # Interactive analytics and order tracker dashboard
  │     └── admin-script.js # Table loads, status updating, and filters
  │
  ├── .env.example         # System configurations template
  └── README.md            # Setup and deployment instructions
```

---

## Installation & Setup

### Prerequisites
- **Node.js** (v16.0.0 or higher)
- **MongoDB** (Running locally at `mongodb://localhost:27017` or a remote MongoDB Atlas connection URI string)

### Steps

1. **Database initialization**:
   Ensure your local MongoDB instance is started:
   ```bash
   # Windows command example:
   net start MongoDB
   ```

2. **Server Configuration**:
   Navigate into the `/server` directory and copy the environment template:
   ```bash
   cp .env.example server/.env
   ```
   Open `server/.env` and update the values:
   - `MONGODB_URI`: Connection string (default `mongodb://localhost:27017/dps-labs`).
   - `JWT_SECRET`: Random secure string for signing admin tokens.
   - `RAZORPAY_KEY_ID`: Your Razorpay client key.
   - `RAZORPAY_KEY_SECRET`: Your Razorpay secret key.
   - `AI_API_KEY`: Google Gemini API key.
   - `ADMIN_USERNAME`: Dashboard username (default: `admin`).
   - `ADMIN_PASSWORD`: Dashboard password (default: `admin123`).
   - `OWNER_WHATSAPP_NUMBER`: Owner WhatsApp line (default: `919390673193`).

3. **Install Dependencies**:
   ```bash
   cd server
   npm install
   ```

4. **Launch Server**:
   ```bash
   npm start
   ```
   The application will start, connect to MongoDB, automatically seed the 17 core products into the catalog collection, and host the client storefront at:
   `http://localhost:3000`

---

## Verification & Manual Testing Guidelines

### 1. Mock Sandbox Mode (Offline/Testing fallback)
To make local verification and testing simple without real API keys, the server implements **Sandbox Mock fallbacks**:
- If `RAZORPAY_KEY_ID` in `.env` is left as placeholder `RAZORPAY_KEY_ID`, checking out will trigger a mock confirmation modal. Confirming it simulates a valid signature callback, records a successful payment, generates receipt orders, and forwards details to the database and dashboard.
- If `AI_API_KEY` is left as placeholder `AI_API_KEY`, the chatbot triggers pattern-matching rules on client queries (handling material questions, shipping times, custom designs, budget inquiries, and order lookup tracking) without throwing API errors.

### 2. Admin Dashboard Verification
- Access the dashboard at `http://localhost:3000/admin`.
- You will be redirected to the secure login page. Login using `admin` / `admin123`.
- After successful login, you'll see analytics updates, lists of recent checkouts, and custom print requests.
- Use dropdown lists to transition order fulfillment status from `pending` -> `packed` -> `shipped` -> `delivered`, and search by mobile digits or order IDs.


## Architecture and trust boundaries

The store separates the public client, admin dashboard, and server API:

```text
Customer storefront → Express API → Database
Admin dashboard    → Authenticated API routes
AI assistant       → Server-side provider integration
Payments           → Server-side order/signature verification
```

Secrets such as JWT configuration, admin credentials, payment secrets, database URLs, and AI provider keys belong in environment variables. The repository avoids shipping real credentials and rejects insecure missing authentication configuration.

## Recruiter review

This project demonstrates commerce thinking beyond a landing page: catalog data, cart state, custom orders, checkout, payment boundaries, admin operations, product media, and failure-aware backend behavior.


## Interface direction

The UI direction combines responsive product design with glassmorphism surfaces, layered gradients, soft depth, and purposeful motion. 3D-inspired cards, hover elevation, clear visual hierarchy, and state-aware color help users understand the product without overwhelming the workflow. Any motion should remain responsive, keyboard-friendly, readable on small screens, and respectful of reduced-motion preferences.
