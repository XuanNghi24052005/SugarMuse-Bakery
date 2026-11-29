# 🍰 Sugar Muse Bakery - Artisan Bakery E-Commerce Platform

Sugar Muse Bakery is a full-featured, luxury artisanal bakery e-commerce web application built with the **MERN Stack** (MongoDB, Express.js, React.js, Node.js + Vite). It features online ordering, Stripe card payment processing, Cash on Delivery (COD), order tracking, customer reviews, dynamic coupons, wishlist, and a comprehensive Admin management portal.

---

## ✨ Features Overview

### 🛍️ Customer Storefront
* **Artisanal Catalog**: Browse handcrafted cakes, pastries, cupcakes, breads, and seasonal boxes.
* **Instant Search & Filters**: Live search by product name, category filtering, price range slider, and sorting.
* **Product Details & Customer Reviews**: High-resolution image galleries, stock availability badges, and interactive customer star ratings with verified comments.
* **Recently Viewed Treats**: Smart local tracking of recently explored products without duplicates.
* **Custom Cakes Inquiry**: Bespoke cake order builder with occasions, tiers, flavors, custom colors, and reference image uploads.
* **Smart Shopping Cart**: Quantity adjustments, dynamic promotional coupons (`/api/v1/coupon/apply`), and automatic free shipping thresholds ($60+).
* **Flexible Checkout & Payments**:
  * **Card Payment (Stripe)**: Secure Stripe Hosted Checkout with automatic stock deduction, order notifications, and verified payment status.
  * **Cash on Delivery (COD)**: Seamless local order placement stored directly in MongoDB.
  * **Luxury Official Receipt**: Detailed payment receipt card displaying order number, itemized lines, subtotal breakdown, delivery destination, and payment badges.
* **User Profile & Order History**: Saved delivery address book (default selection), order history, and account password management.
* **Notification Center**: Real-time notifications for order placements, delivery status updates, and promotions.

### 🛡️ Admin Management Portal (`/admin`)
* **KPI Dashboard**: Real-time business metrics including Total Revenue, Orders, Products, Customers, and visual charts.
* **Product Management**: Full CRUD operations with multi-image uploads directly to Cloudinary.
* **Order Processing**: Track customer orders through standard fulfillment states (`Processing` ➔ `Delivering` ➔ `Delivered`).
* **Customer & Role Management**: Manage user accounts and toggle administrative privileges (`user` ⇄ `admin`).
* **Review Moderation**: Filter, inspect, and moderate product reviews.
* **Voucher Management**: Create discount codes (% or fixed amount) with validity dates and usage tracking.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, React Router v6, Context API, CSS3 / Modern Flexbox & Grid, React Toastify |
| **Backend** | Node.js, Express.js (RESTful API), JWT (JSON Web Tokens), Cookie-Parser |
| **Database** | MongoDB Atlas, Mongoose ODM |
| **Third-Party Services** | Stripe API, Cloudinary Storage, Nodemailer (SMTP) |

---

## 🚀 Getting Started

### Prerequisites
* [Node.js](https://nodejs.org/) (v18 or higher)
* [MongoDB](https://www.mongodb.com/) (Local or MongoDB Atlas)

### 1. Installation
Clone the repository and install all dependencies:
```bash
# Install root backend dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### 2. Environment Configuration
Create a `config.env` file located in `backend/config/config.env` with the following variables:
```env
PORT=8000
DB_URL=your_mongodb_connection_string
JWT_SECRET_KEY=your_jwt_secret
JWT_EXPIRE=3d
EXPIRE_COOKIE=3
SESSION_SECRET=your_session_secret
CLIENT_URL=http://localhost:5173

# Stripe Configuration
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

# Cloudinary Configuration
CLOUDINARY_NAME=your_cloudinary_name
API_KEY=your_cloudinary_api_key
API_SECRET=your_cloudinary_api_secret

# Nodemailer Configuration
NODEMAILER_EMAIL=your_email
NODEMAILER_PASSWORD=your_email_app_password
```

### 3. Running the Application
```bash
# Terminal 1: Run Backend Server (port 8000)
npm run dev

# Terminal 2: Run Frontend Client (port 5173)
cd frontend
npm run dev
```

Visit `http://localhost:5173` in your browser.

---

## 📄 License
This project is developed for educational and portfolio demonstration purposes for Sugar Muse Bakery.
