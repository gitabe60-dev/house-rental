# 🏠 House / Apartment / Office Rental Management System

**Ethiopia's Premier Rental Platform** — Multi-city, multi-role, full-stack rental management system built for the Ethiopian market. Prices in ETB.

🌐 **GitHub:** https://github.com/gitabe60-dev/house-rental

---

## 🚀 Tech Stack

| Layer      | Technology                                    |
|------------|-----------------------------------------------|
| Backend    | Go 1.21 + Gin framework + PostgreSQL 18       |
| Frontend   | React 19 + Vite + Tailwind CSS                |
| Auth       | JWT (24h access + 30d refresh tokens)         |
| File Upload| Local storage (all image formats + PDF)        |
| Language   | English + Amharic (🇬🇧/🇪🇹 switcher in Navbar)|

---

## 👥 User Roles & Features

### 👑 Super Admin
- Manage all cities (add, edit, activate/deactivate, delete)
- Manage sub-admins (create with city assignment, edit, reset password, activate/deactivate, **delete**)
- View system-wide stats (properties, bookings, revenue, users)
- Full audit trail

### 🛡️ Sub-Admin (per city)
- **Properties** — Full CRUD for House / Apartment / Office / Other
  - Add images (upload from PC or online URL)
  - Set GPS coordinates (latitude/longitude)
  - Assign owner/landlord
  - Verify properties
  - Set status (Available / Maintenance / Unavailable)
- **Apartment Rooms** — Full CRUD with room images
  - Upload room photos (local PC or URL)
  - Set room status (Available / Booked / Maintenance / Unavailable)
  - Manage features (Furnished, Private Bath, Balcony)
- **Owners** — Full CRUD (create with login credentials, reset password, activate/deactivate, **delete**)

### 🏠 Owner/Landlord
- View all bookings for their properties
- **Verify payments** — See screenshot + national ID document
  - Approve ✅ → tenant notified + booking confirmed
  - Reject ❌ → tenant notified with reason
  - Flag 🚩 → mark for review
- Manage property status (Available / Maintenance / Unavailable)
- Notification bell with real-time booking/payment alerts

### 👤 User/Tenant
- Browse all property types grouped by category
- Search by city (popup dropdown) + property type
- Book properties (minimum 1 month)
- **Apartment rooms** — select specific room, choose dates, book
- **Upload National ID / Passport / Driving License** (required for booking)
- Choose from 7 Ethiopian payment methods
- Upload payment screenshot + transaction ID
- View booking history, payment status, notifications
- Support tickets with real-time replies
- Favorites/wishlist

---

## 🌍 Language Support

The app supports **English** and **Amharic (አማርኛ)** via the 🇬🇧/🇪🇹 switcher in the top-right of every page. Language preference is saved and persists across sessions.

---

## 💳 Ethiopian Payment Methods

1. 🟣 Telebirr
2. 🟢 CBE Birr
3. 🔵 Awash Birr
4. 🔴 Dashen Birr
5. 🏦 Bank Transfer
6. ⚡ Chapa
7. 💵 Cash

Payment screenshots are **manually verified** by the property owner — no AI image recognition.

---

## 🗄️ Database Schema (21 Tables)

| Table | Purpose |
|-------|---------|
| `users` | All roles (super_admin, sub_admin, owner, user) |
| `cities` | 10+ Ethiopian cities |
| `properties` | Houses, apartments, offices, others |
| `apartment_rooms` | Individual rooms inside apartments |
| `property_images` | Property photo gallery |
| `bookings` | All rental bookings with national_id_url |
| `payments` | Payments with screenshot + verification status |
| `payment_verifications` | Admin verification log |
| `price_settings` | Super admin ETB pricing per city/type |
| `notifications` | In-app notification system |
| `support_tickets` | User support with message threads |
| `reviews` | Property ratings and reviews |
| `favorites` | User wishlists |
| `sessions` | JWT refresh token sessions |
| `audit_logs` | Full admin action trail |
| `amenities` | Master amenity list |
| `property_amenities` | Many-to-many property ↔ amenity |
| `booking_status_history` | Booking status audit trail |
| `service_fees` | Configurable fees/taxes |
| `password_resets` | Password reset tokens |

---

## 🛠️ Quick Start

### Requirements
- Go 1.21+
- Node.js 20+ (via nvm)
- PostgreSQL 18

### 1. Clone
```bash
git clone https://github.com/gitabe60-dev/house-rental.git
cd house-rental
```

### 2. Create Database
```bash
sudo -u postgres psql -c "CREATE DATABASE house_rental;"
sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD '1212';"
```

### 3. Run Migrations
```bash
cd backend
for f in db/migrations/*.up.sql; do
  PGPASSWORD=1212 psql -h 127.0.0.1 -U postgres -d house_rental -f "$f"
done
```

### 4. Start Everything (One Command)
```bash
bash start.sh
```

Or manually:
```bash
# Backend
cd backend && go run cmd/server/main.go

# Frontend (new terminal)
cd frontend && npm run dev
```

### 5. Open Browser
```
http://localhost:5173
```

---

## 🔐 Default Login

| Role        | Email                       | Password    |
|-------------|------------------------------|-------------|
| Super Admin | `superadmin@houserent.et`   | `Admin@1212`|

---

## 📡 Key API Endpoints

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/v1/auth/login` | Public |
| POST | `/api/v1/auth/register` | Public |
| GET  | `/api/v1/properties/grouped` | Public |
| GET  | `/api/v1/properties/:id/rooms` | Public |
| POST | `/api/v1/bookings` | User |
| POST | `/api/v1/bookings/:id/national-id` | Authenticated |
| POST | `/api/v1/payments` (multipart) | User |
| PATCH | `/api/v1/payments/:id/verify` | Owner/Admin |
| PATCH | `/api/v1/properties/:id/status` | Owner/Admin |
| POST | `/api/v1/admin/sub-admins` | Super Admin |
| POST | `/api/v1/admin/owners` | Sub-Admin |
| POST | `/api/v1/properties/:id/rooms` | Sub-Admin |
| POST | `/api/v1/rooms/:roomId/image-url` | Sub-Admin |

---

## 📁 Project Structure

```
house-rental/
├── backend/
│   ├── cmd/server/main.go       # Entry point (all routes wired)
│   ├── config/                  # App config + .env
│   ├── db/migrations/           # 11 SQL migration files
│   ├── internal/
│   │   ├── auth/                # Login, JWT, refresh
│   │   ├── users/               # Sub-admin, owner CRUD
│   │   ├── cities/              # City management
│   │   ├── properties/          # Property CRUD + status + images
│   │   ├── rooms/               # Apartment rooms + images
│   │   ├── bookings/            # Booking lifecycle + national ID
│   │   ├── payments/            # Payment + screenshot verification
│   │   ├── pricing/             # ETB price settings
│   │   ├── notifications/       # In-app notifications
│   │   ├── support/             # Support tickets
│   │   ├── reviews/             # Reviews + favorites
│   │   └── audit/               # Dashboard stats
│   ├── middleware/              # JWT, RBAC, rate limiting
│   └── utils/                   # JWT, hash, upload, response
├── frontend/
│   └── src/
│       ├── api/                 # Axios + all API calls
│       ├── components/          # Reusable UI components
│       ├── context/             # Auth + Language context
│       ├── i18n/                # English/Amharic translations
│       ├── pages/
│       │   ├── auth/            # Login, Register
│       │   ├── home/            # Home page (grouped listings)
│       │   ├── property/        # List + Detail with rooms
│       │   ├── booking/         # Booking form + national ID
│       │   ├── payment/         # Payment + success page
│       │   ├── user/            # User dashboard (bookings/payments/notifs)
│       │   ├── shared/          # Settings (all roles)
│       │   └── admin/
│       │       ├── superadmin/  # Cities + Sub-Admins management
│       │       ├── subadmin/    # Properties + Owners + Rooms
│       │       └── owner/       # Bookings + Payments + Status
│       └── utils/               # Helpers + Form validators
├── start.sh                     # One-command startup script
└── README.md
```

---

## ✅ All Features Completed

- [x] Multi-city architecture with Super Admin → Sub-Admin → Owner → User hierarchy
- [x] Full CRUD for Cities, Sub-Admins, Owners, Properties, Apartment Rooms
- [x] Property types: House, Apartment (with rooms), Office, Other
- [x] Apartment rooms with individual images, pricing, status management
- [x] Property images: upload from PC (all formats) or online URL
- [x] Booking flow with minimum 1-month rental period
- [x] National ID / Passport / Driving License upload (required for booking)
- [x] 7 Ethiopian payment methods with screenshot upload
- [x] Owner verifies payments: Approve / Reject / Flag with tenant notification
- [x] Property status management: Available / Maintenance / Unavailable
- [x] In-app notification system (bell icon + dropdown)
- [x] English / Amharic language switcher (🇬🇧/🇪🇹)
- [x] Smart booking redirect: saves intent before login, restores after
- [x] Form validation on all forms (name, email, Ethiopian phone, password strength)
- [x] GPS coordinates (lat/lng) on properties with Google Maps link
- [x] Support tickets with threaded messages
- [x] Reviews and favorites
- [x] JWT authentication with 24h access + 30d refresh tokens
- [x] Rate limiting, audit logs, session management
- [x] Fully connected to PostgreSQL with 21 tables
