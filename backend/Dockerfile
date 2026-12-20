FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    FLASK_APP=run.py \
    FLASK_ENV=production \
    HOST=0.0.0.0 \
    PORT=5001

WORKDIR /app

# Install Python dependencies first for better layer caching
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy only application code, entrypoint, and migrations (no .env, venv, or local DB)
COPY app ./app
COPY migrations ./migrations
COPY run.py .

# Create non-root user and writable instance directory for persistent SQLite volume
RUN groupadd -g 1000 appgroup \
    && useradd -u 1000 -g appgroup -m -s /bin/sh appuser \
    && mkdir -p /app/instance \
    && chown -R appuser:appgroup /app

USER appuser

EXPOSE 5001

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
    CMD python -c "import urllib.request, sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:5001/api/health', timeout=3).status == 200 else 1)"

CMD ["sh", "-c", "flask db upgrade && exec gunicorn --bind 0.0.0.0:${PORT:-5001} --workers 1 --threads 4 --timeout 60 --access-logfile - --error-logfile - run:app"]
