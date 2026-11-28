#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/var/www/book-reading-dashboard"
APP_NAME="book-reading-dashboard"
PORT="3005"

echo "==> [$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Starting auto-deploy for $APP_NAME"
cd "$APP_DIR"

git fetch origin main
git reset --hard origin/main

npm ci --no-audit --no-fund
npm run build

if pm2 describe "$APP_NAME" > /dev/null 2>&1; then
  pm2 reload "$APP_NAME" --update-env
else
  PORT="$PORT" pm2 start npm --name "$APP_NAME" -- start -- -p "$PORT"
fi

pm2 save
echo "==> Deployed $APP_NAME live on port $PORT (https://bookreading.64.247.186.26.sslip.io)"
