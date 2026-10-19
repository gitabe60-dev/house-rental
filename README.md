# 🏠 House / Apartment / Office Rental Management System

A full-stack rental management platform built for the Ethiopian market.  
Prices in **Ethiopian Birr (ETB)**. Multi-city, multi-role, fully functional.

---

## 🚀 Tech Stack

| Layer      | Technology                          |
|------------|-------------------------------------|
| Backend    | Go 1.21 + Gin framework             |
| Database   | PostgreSQL 18                       |
| Frontend   | React 19 + Vite + Tailwind CSS      |
| Auth       | JWT (access + refresh tokens)       |
| File Upload| Local storage (multipart + URL)     |

---

## 👥 User Roles

| Role         | Access                                                    |
|--------------|-----------------------------------------------------------|
| Super Admin  | Create cities, create sub-admins, system overview         |
| Sub-Admin    | Full CRUD on properties, owners, rooms per assigned city  |
| Owner        | View bookings and payments for their own properties       |
| User (Tenant)| Browse, book, pay, view booking history                   |

---

## ✨ Features

- **Home Page** — Grouped listings (Houses / Apartments / Offices / Others) with city search popup
- **Apartment Rooms** — Apartments hold multiple rooms; users can book individual rooms
- **Booking Flow** — Date selection (min 1 month) → price calculation → booking form
- **Payment Flow** — 7 Ethiopian payment methods (Telebirr, CBE Birr, Awash, Dashen, Bank Transfer, Chapa, Cash) with screenshot upload
- **Image Management** — Upload from local PC (drag & drop) or add by online URL
- **Sub-Admin Dashboard** — Properties CRUD, owners CRUD, apartment rooms CRUD
- **Owner Dashboard** — Booking list, payment history, property overview
- **User Dashboard** — Booking history, payments, notifications, support tickets, favorites
- **Super Admin** — City management, sub-admin assignment per city

---

## 🗄️ Database

20 tables including: `users`, `cities`, `properties`, `apartment_rooms`, `property_images`,
`bookings`, `payments`, `payment_verifications`, `price_settings`, `notifications`,
`support_tickets`, `reviews`, `audit_logs`, `sessions`, and more.

---

## 🛠️ Quick Start

### Requirements

- Go 1.21+
- Node.js 20+
- PostgreSQL 15+

### 1. Clone the repo

```bash
git clone https://github.com/gitabe60-dev/house-rental.git
cd house-rental
```

### 2. Create the database

```bash
sudo -u postgres psql -c "CREATE DATABASE house_rental;"
sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD '1212';"
```

### 3. Run database migrations

```bash
cd backend
for f in db/migrations/*.up.sql; do
  PGPASSWORD=1212 psql -h 127.0.0.1 -U postgres -d house_rental -f "$f"
done
```

### 4. Start the backend

```bash
cd backend
go run cmd/server/main.go
# Runs on http://localhost:8080
```

### 5. Start the frontend

```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5173
```

### 6. Or use the startup script

```bash
bash start.sh
```

---

## 🔐 Default Login

| Role        | Email                       | Password    |
|-------------|------------------------------|-------------|
| Super Admin | `superadmin@houserent.et`   | `Admin@1212`|

---

## 📡 API Base URL

```
http://localhost:8080/api/v1
```

### Key Endpoints

| Method | Endpoint                        | Access       |
|--------|---------------------------------|--------------|
| POST   | `/auth/login`                   | Public       |
| POST   | `/auth/register`                | Public       |
| GET    | `/properties/grouped`           | Public       |
| GET    | `/properties?city_id=&type=`    | Public       |
| GET    | `/cities`                       | Public       |
| POST   | `/bookings`                     | User         |
| POST   | `/payments` (multipart)         | User         |
| PATCH  | `/payments/:id/verify`          | Admin        |
| POST   | `/admin/sub-admins`             | Super Admin  |
| POST   | `/admin/owners`                 | Sub-Admin    |
| POST   | `/admin/pricing`                | Super Admin  |
| POST   | `/properties/:id/images`        | Sub-Admin    |
| POST   | `/properties/:id/images/url`    | Sub-Admin    |
| GET    | `/properties/:id/rooms`         | Public       |
| POST   | `/properties/:id/rooms`         | Sub-Admin    |

---

## 📁 Project Structure

```
house-rental/
├── backend/
│   ├── cmd/server/main.go          # Entry point
│   ├── config/                     # App config + .env
│   ├── db/
│   │   ├── migrations/             # 11 SQL migration files
│   │   ├── db.go                   # DB connection
│   │   └── migrate.go              # Migration runner
│   ├── internal/
│   │   ├── auth/                   # Login, register, JWT
│   │   ├── users/                  # Sub-admin, owner CRUD
│   │   ├── cities/                 # City CRUD
│   │   ├── properties/             # Property CRUD + images
│   │   ├── rooms/                  # Apartment rooms
│   │   ├── bookings/               # Booking lifecycle
│   │   ├── payments/               # Payments + verification
│   │   ├── pricing/                # Price settings
│   │   ├── notifications/          # Notifications
│   │   ├── support/                # Support tickets
│   │   ├── reviews/                # Reviews + favorites
│   │   └── audit/                  # Dashboard stats
│   ├── middleware/                 # JWT, RBAC, rate limit
│   └── utils/                     # JWT, hash, upload, response
├── frontend/
│   ├── src/
│   │   ├── api/                    # Axios + all API calls
│   │   ├── components/             # Reusable UI components
│   │   ├── context/                # Auth context
│   │   ├── pages/
│   │   │   ├── auth/               # Login, Register
│   │   │   ├── home/               # Home page
│   │   │   ├── property/           # List, Detail
│   │   │   ├── booking/            # Booking form
│   │   │   ├── payment/            # Payment + Success
│   │   │   ├── user/               # User dashboard
│   │   │   ├── shared/             # Settings
│   │   │   └── admin/
│   │   │       ├── superadmin/     # Super admin pages
│   │   │       ├── subadmin/       # Sub-admin pages
│   │   │       └── owner/          # Owner pages
│   │   └── utils/                  # Helpers, formatters
│   └── vite.config.js              # Vite + proxy config
├── start.sh                        # One-command startup
└── README.md
```

---

## 🌍 Ethiopian Payment Methods

1. Telebirr
2. CBE Birr
3. Awash Birr
4. Dashen Birr
5. Bank Transfer
6. Chapa
7. Cash

Payment verification is done **manually by admins** — tenants upload a screenshot of their transaction.

---

## 📝 License

MIT License — Free to use for educational and personal projects.
