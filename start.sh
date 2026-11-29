#!/bin/bash
# GridGuard – Start all services
set -e

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "⚡ Starting GridGuard..."
echo ""

# Backend
echo "🐍 Starting FastAPI backend..."
cd "$PROJECT_DIR/backend"
uvicorn app.main:app --reload --port 8000 --host 0.0.0.0 &
BACKEND_PID=$!
echo "   Backend PID: $BACKEND_PID"
sleep 2

# Frontend
echo "⚛️  Starting React frontend..."
cd "$PROJECT_DIR/frontend"
npm run dev &
FRONTEND_PID=$!
echo "   Frontend PID: $FRONTEND_PID"

echo ""
echo "✅ GridGuard is running!"
echo "   Frontend: http://localhost:5173"
echo "   Backend:  http://localhost:8000"
echo "   API Docs: http://localhost:8000/docs"
echo ""
echo "Demo logins:"
echo "   Basic:      basic@gridguard.demo / demo1234"
echo "   Pro:        pro@gridguard.demo / demo1234"
echo "   Enterprise: enterprise@gridguard.demo / demo1234"
echo ""
echo "Press Ctrl+C to stop all services"

cleanup() {
  echo ""
  echo "🛑 Stopping GridGuard..."
  kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
  exit 0
}
trap cleanup SIGINT SIGTERM

wait
