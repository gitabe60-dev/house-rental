#!/bin/bash
# ============================================================
# House Rental Management System - One Command Startup
# ============================================================
# Usage: bash start.sh
# Then open: http://localhost:5173
# Login:  superadmin@houserent.et / Admin@1212
# ============================================================

set -e
export PATH="$HOME/.nvm/versions/node/v20.20.2/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║   House / Apartment Rental Management System     ║"
echo "║   Ethiopia's #1 Property Platform 🇪🇹            ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""

# ── Step 1: Unlock super admin ───────────────────────────────
echo "📋 Resetting account locks..."
PGPASSWORD=1212 psql -h 127.0.0.1 -U postgres -d house_rental \
  -c "UPDATE users SET failed_login_count=0, locked_until=NULL;" \
  2>/dev/null && echo "   ✅ Done" || echo "   ⚠️  DB not reachable"

# ── Step 2: Clear old processes ──────────────────────────────
echo "🔄 Clearing old processes..."
pkill -f "house-rental\|/tmp/hrs" 2>/dev/null || true
fuser -k 8080/tcp 2>/dev/null || true
fuser -k 5173/tcp 2>/dev/null || true
sleep 2
echo "   ✅ Ports 8080 and 5173 cleared"

# ── Step 3: Build and start backend ──────────────────────────
echo ""
echo "🔨 Building backend (Go)..."
cd "$BACKEND_DIR"
go build -o /tmp/hrs ./cmd/server/ 2>&1
echo "   ✅ Backend built"

echo "🚀 Starting backend on port 8080..."
/tmp/hrs &
BACKEND_PID=$!

# Wait for backend
echo "   Waiting for backend to start..."
for i in $(seq 1 15); do
  sleep 1
  if curl -s http://localhost:8080/health > /dev/null 2>&1; then
    echo "   ✅ Backend is running! (PID: $BACKEND_PID)"
    break
  fi
  if [ $i -eq 15 ]; then
    echo "   ❌ Backend failed to start"
    exit 1
  fi
done

# ── Step 4: Start frontend ────────────────────────────────────
echo ""
echo "🌐 Starting frontend on port 5173..."
cd "$FRONTEND_DIR"
npm run dev &
FRONTEND_PID=$!
sleep 3
echo "   ✅ Frontend starting... (PID: $FRONTEND_PID)"

# ── Step 5: Done ─────────────────────────────────────────────
echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║   ✅ SYSTEM IS READY!                            ║"
echo "╠══════════════════════════════════════════════════╣"
echo "║                                                  ║"
echo "║   🌍 Open browser:  http://localhost:5173        ║"
echo "║   📡 Backend API:   http://localhost:8080        ║"
echo "║                                                  ║"
echo "║   🔐 Super Admin Login:                         ║"
echo "║      Email:    superadmin@houserent.et           ║"
echo "║      Password: Admin@1212                        ║"
echo "║                                                  ║"
echo "║   Press Ctrl+C to stop all servers               ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""

# Keep running
wait $BACKEND_PID $FRONTEND_PID
