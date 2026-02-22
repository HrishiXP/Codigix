#!/bin/bash

# Kill any existing processes
pkill -f "node server.js"
pkill -f "uvicorn main:app"
pkill -f "vite"

echo "Starting Backend (Node.js)..."
cd backend
npm install
node server.js &
NODE_PID=$!
cd ..

echo "Starting AI Engine (Python FastAPI)..."
cd ai_engine
source venv/bin/activate
pip install fastapi uvicorn ortools pydantic
uvicorn main:app --reload --port 8000 &
PYTHON_PID=$!
cd ..

echo "Starting Frontend (React/Vite)..."
cd frontend
npm install
npm run dev -- --open &
FRONTEND_PID=$!
cd ..

echo "All services started!"
echo "Backend: http://localhost:5000"
echo "AI Engine: http://localhost:8000"
echo "Frontend: http://localhost:5173"
echo "Press Ctrl+C to stop all services."

# Wait for all background processes
wait $NODE_PID $PYTHON_PID $FRONTEND_PID
