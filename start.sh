#!/bin/bash
# ============================================================
# House Rental Management System - Start Script
# ============================================================
# Run this file once: bash start.sh
# Then open browser: http://localhost:5173
# Login: superadmin@houserent.et / Admin@1212
# ============================================================

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"

echo "=================================================="
echo " House Rental Management System"
echo "=================================================="

# ── Step 1: Unlock super admin (in case it got locked) ──
echo ""
echo "📋 Unlocking super admin account..."
PGPASSWORD=1212 psql -h 127.0.0.1 -U postgres -d house_rental -c \
  "UPDATE users SET failed_login_count=0, locked_until=NULL WHERE email='superadmin@houserent.et';" \
  2>/dev/null && echo "   ✅ Super admin unlocked" || echo "   ⚠️  Could not connect to DB"

# ── Step 2: Kill any old processes ──
echo ""
echo "🔄 Clearing old processes..."
pkill -f "house-rental" 2>/dev/null
pkill -f "go run cmd" 2>/dev/null
fuser -k 8080/tcp 2>/dev/null
fuser -k 5173/tcp 2>/dev/null
sleep 2
echo "   ✅ Ports 8080 and 5173 cleared"

# ── Step 3: Start backend ──
echo ""
echo "🚀 Starting backend (Go) on port 8080..."
cd "$BACKEND_DIR"
go run cmd/server/main.go &
BACKEND_PID=$!
echo "   Backend PID: $BACKEND_PID"

# Wait for backend to be ready
echo "   Waiting for backend..."
for i in {1..15}; do
  sleep 1
  if curl -s http://localhost:8080/health > /dev/null 2>&1; then
    echo "   ✅ Backend is running!"
    break
  fi
  if [ $i -eq 15 ]; then
    echo "   ❌ Backend failed to start. Check errors above."
    exit 1
  fi
done

# ── Step 4: Start frontend ──
echo ""
echo "🌐 Starting frontend (React) on port 5173..."
cd "$FRONTEND_DIR"
npm run dev &
FRONTEND_PID=$!
echo "   Frontend PID: $FRONTEND_PID"

sleep 4
echo "   ✅ Frontend is running!"

# ── Step 5: Done ──
echo ""
echo "=================================================="
echo " ✅ SYSTEM IS READY!"
echo "=================================================="
echo ""
echo " 🌍 Open browser:   http://localhost:5173"
echo ""
echo " 🔐 Login credentials:"
echo "    Email:    superadmin@houserent.et"
echo "    Password: Admin@1212"
echo ""
echo " 📡 Backend API:    http://localhost:8080"
echo " 🏥 Health check:   http://localhost:8080/health"
echo ""
echo " Press Ctrl+C to stop all servers"
echo "=================================================="

# Keep script running so Ctrl+C stops everything
wait $BACKEND_PID $FRONTEND_PID
