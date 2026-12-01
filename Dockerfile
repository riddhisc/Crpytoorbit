FROM node:20-alpine AS web
WORKDIR /web
COPY web/package.json web/package-lock.json* ./
RUN npm install
COPY web/ ./
RUN npm run build

FROM python:3.11-slim
LABEL org.opencontainers.image.title="Orbit Ledger" \
      org.opencontainers.image.description="Crypto reconciliation and India tax estimate"
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV DEMO_MODE=true
ENV PRICES_ONLINE=false
COPY pyproject.toml README.md LICENSE ./
COPY app ./app
COPY alembic ./alembic
COPY alembic.ini ./
COPY sample-data ./sample-data
RUN pip install --no-cache-dir .
COPY --from=web /web/dist ./web/dist
# Run as an unprivileged user. The SQLite file lives in /app/data, so that folder must be writable.
RUN useradd --create-home --uid 10001 orbit \
    && mkdir -p /app/data \
    && chown -R orbit:orbit /app/data
USER orbit
# Hosts such as Render inject PORT; fall back to 8000 for local Docker.
ENV PORT=8000
EXPOSE 8000
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
