#!/bin/bash
# ============================================================
# House Rental - Stop All Servers
# Usage: bash stop.sh
# ============================================================

echo "🛑 Stopping House Rental servers..."

# Kill by port
PORT8080=$(ss -tlnp 2>/dev/null | grep ':8080 ' | grep -oP 'pid=\K[0-9]+')
PORT5173=$(ss -tlnp 2>/dev/null | grep ':5173 ' | grep -oP 'pid=\K[0-9]+')

[ -n "$PORT8080" ] && kill -9 $PORT8080 2>/dev/null && echo "   ✅ Killed backend  (port 8080, PID $PORT8080)"
[ -n "$PORT5173" ] && kill -9 $PORT5173 2>/dev/null && echo "   ✅ Killed frontend (port 5173, PID $PORT5173)"

# Kill by process name as fallback
pkill -9 -f "/tmp/hrs" 2>/dev/null && echo "   ✅ Killed hrs binary" || true
pkill -9 -f "vite"      2>/dev/null && echo "   ✅ Killed Vite"       || true
pkill -9 -f "go run cmd/server" 2>/dev/null || true

sleep 1
ss -tlnp | grep -E '8080|5173' \
  && echo "   ⚠️  Warning: some ports still in use — try again" \
  || echo ""
echo "✅ All servers stopped. Ports 8080 and 5173 are free."
echo ""
echo "   To restart: bash start.sh"
