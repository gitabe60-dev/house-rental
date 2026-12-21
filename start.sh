#!/bin/bash
# ============================================================
# House Rental Management System - One Command Startup
# ============================================================
# Usage: bash start.sh
# Then open: http://localhost:5173
# Login:  superadmin@houserent.et / Admin@1212
# ============================================================

export PATH="$HOME/go-sdk/go/bin:$HOME/.nvm/versions/node/v20.20.2/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║   House / Apartment Rental Management System     ║"
echo "║   Ethiopia's #1 Property Platform 🇪🇹            ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""

# ── Step 1: Kill anything already on 8080 or 5173 ───────────
echo "🔄 Freeing ports 8080 and 5173..."

# Kill by port (most reliable)
PORT8080=$(ss -tlnp 2>/dev/null | grep ':8080 ' | grep -oP 'pid=\K[0-9]+')
PORT5173=$(ss -tlnp 2>/dev/null | grep ':5173 ' | grep -oP 'pid=\K[0-9]+')

[ -n "$PORT8080" ] && kill -9 $PORT8080 2>/dev/null && echo "   Killed old process on 8080 (PID $PORT8080)"
[ -n "$PORT5173" ] && kill -9 $PORT5173 2>/dev/null && echo "   Killed old process on 5173 (PID $PORT5173)"

# Also kill by name as fallback
pkill -9 -f "/tmp/hrs"   2>/dev/null || true
pkill -9 -f "vite"        2>/dev/null || true

sleep 2

# Confirm ports are free
ss -tlnp | grep -E '8080|5173' && echo "   ⚠️  Warning: ports still in use" || echo "   ✅ Ports 8080 and 5173 are free"

# ── Step 2: Unlock super admin account ──────────────────────
echo ""
echo "📋 Resetting account locks..."
PGPASSWORD=1212 psql -h 127.0.0.1 -U postgres -d house_rental \
  -c "UPDATE users SET failed_login_count=0, locked_until=NULL;" \
  2>/dev/null && echo "   ✅ Done" || echo "   ⚠️  DB not reachable (check PostgreSQL)"

# ── Step 3: Build backend ────────────────────────────────────
echo ""
echo "🔨 Building backend (Go)..."
cd "$BACKEND_DIR"
if go build -o /tmp/hrs ./cmd/server/ 2>&1; then
  echo "   ✅ Backend built successfully"
else
  echo "   ❌ Backend build FAILED — fix errors above and re-run"
  exit 1
fi

# ── Step 4: Start backend ────────────────────────────────────
echo "🚀 Starting backend on port 8080..."
/tmp/hrs &
BACKEND_PID=$!

# Wait up to 15s for backend to become ready
echo "   Waiting for backend..."
for i in $(seq 1 15); do
  sleep 1
  if curl -s http://localhost:8080/health > /dev/null 2>&1; then
    echo "   ✅ Backend is running! (PID: $BACKEND_PID)"
    break
  fi
  if [ $i -eq 15 ]; then
    echo "   ❌ Backend failed to start. Check /tmp/hrs.log"
    kill $BACKEND_PID 2>/dev/null
    exit 1
  fi
done

# ── Step 5: Start frontend ───────────────────────────────────
echo ""
echo "🌐 Starting frontend on port 5173..."
cd "$FRONTEND_DIR"
npm run dev &
FRONTEND_PID=$!
sleep 3
echo "   ✅ Frontend starting... (PID: $FRONTEND_PID)"

# ── Step 6: Done ─────────────────────────────────────────────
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

# Trap Ctrl+C to cleanly shut down both servers
trap "echo ''; echo '🛑 Stopping servers...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM

# Keep running until both die
wait $BACKEND_PID $FRONTEND_PID
