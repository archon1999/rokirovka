FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 STOCKFISH_PATH=/usr/games/stockfish
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends stockfish && rm -rf /var/lib/apt/lists/*
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ /app/
COPY content/ /content/
COPY frontend/dist/index.html /frontend/index.html
ENV FRONTEND_INDEX_PATH=/frontend/index.html
RUN python manage.py collectstatic --noinput && useradd --create-home --uid 10001 chess && chown -R chess:chess /app
USER chess
EXPOSE 8000
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "2", "--threads", "4", "--timeout", "40", "--access-logfile", "-"]
