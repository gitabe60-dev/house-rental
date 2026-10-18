# House / Apartment Rental Management System

Full-stack rental management platform built with **Go + PostgreSQL** (backend) and **React + Vite + Tailwind** (frontend).

---

## Quick Start

### 1. Database Setup (PostgreSQL)
```bash
# Create the database
psql -U postgres -c "CREATE DATABASE house_rental;"
```

### 2. Backend
```bash
cd backend

# Copy env (already configured for postgres password 1212)
# Edit .env if needed

# Run server (migrations run automatically on start)
go run cmd/server/main.go
```
Backend runs on **http://localhost:8080**

### 3. Frontend
```bash
cd frontend
npm run dev
```
Frontend runs on **http://localhost:5173**

---

## Default Login

| Role        | Email                       | Password    |
|-------------|----------------------------|-------------|
| Super Admin | superadmin@houserent.et    | Admin@1212  |

---

## API Base URL
`http://localhost:8080/api/v1`

## Key Endpoints

| Method | Endpoint                        | Access          |
|--------|---------------------------------|-----------------|
| POST   | /auth/register                  | Public          |
| POST   | /auth/login                     | Public          |
| GET    | /properties/grouped             | Public          |
| GET    | /properties?city_id=&type=      | Public          |
| POST   | /bookings                       | User            |
| POST   | /payments (multipart)           | User            |
| PATCH  | /payments/:id/verify            | Admin           |
| POST   | /admin/sub-admins               | Super Admin     |
| POST   | /admin/owners                   | Sub-Admin       |
| POST   | /admin/pricing                  | Super Admin     |

---

## Architecture
- **Backend:** Go 1.21, Gin, PostgreSQL 15, JWT auth, role-based access control
- **Frontend:** React 19, Vite, Tailwind CSS, React Router, Axios
- **Database:** 20 tables with full audit trail, triggers, views
- **Roles:** Super Admin → Sub-Admin (per city) → Owner → User
