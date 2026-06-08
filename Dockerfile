# ── Stage 1: Build frontend ─────────────────────────────
FROM node:22-alpine AS frontend-builder

WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ── Stage 2: Python backend + serve frontend ────────────
FROM python:3.11-slim

WORKDIR /app

# Install backend dependencies
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend source
COPY backend/ ./

# Ensure data directory exists
RUN mkdir -p /app/data

# Copy built frontend to static directory
COPY --from=frontend-builder /app/frontend/dist ./static

# Ensure the static dir flag works
RUN test -d ./static && echo "Frontend static files ready" || echo "WARNING: no static dir"

EXPOSE 8000

ENV DEEPSEEK_API_KEY=""

CMD ["python", "-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
