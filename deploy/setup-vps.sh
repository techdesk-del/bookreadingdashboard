#!/usr/bin/env bash
set -euo pipefail

# One-time setup for UrbanGaon Book Reading Dashboard on BigRock VPS (64.247.186.26)
# Usage:
#   REPO_URL="https://<PAT>@github.com/Akashxofficial/Book-Reading-Dashboard.git" \
#   MONGODB_URI="mongodb+srv://..." \
#   bash setup-vps.sh

APP_DIR="/var/www/book-reading-dashboard"
APP_NAME="book-reading-dashboard"
DOMAIN="bookreading.64.247.186.26.sslip.io"
PORT="3005"

if [ -z "${MONGODB_URI:-}" ]; then
  echo "ERROR: Please pass MONGODB_URI environment variable."
  exit 1
fi

REPO_URL="${REPO_URL:-https://github.com/techdesk-del/bookreadingdashboard.git}"

echo "==> 1. Cloning / updating repository in $APP_DIR"
mkdir -p /var/www
if [ -d "$APP_DIR/.git" ]; then
  cd "$APP_DIR"
  git remote set-url origin "$REPO_URL"
  git fetch origin main
  git reset --hard origin/main
else
  git clone "$REPO_URL" "$APP_DIR"
  cd "$APP_DIR"
fi
//

echo "==> 2. Writing .env.local"
cat > "$APP_DIR/.env.local" <<EOF
MONGODB_URI=${MONGODB_URI}
EOF
chmod 600 "$APP_DIR/.env.local"

echo "==> 3. Installing dependencies & building Next.js"
npm ci --no-audit --no-fund
npm run build

echo "==> 4. Starting app with PM2 on port $PORT"
if ! command -v pm2 >/dev/null 2>&1; then
  npm install -g pm2
fi

if pm2 describe "$APP_NAME" > /dev/null 2>&1; then
  pm2 delete "$APP_NAME"
fi
PORT="$PORT" pm2 start npm --name "$APP_NAME" -- start -- -p "$PORT"
pm2 save

echo "==> 5. Configuring Nginx reverse proxy for $DOMAIN"
if [ -d "/etc/nginx/sites-available" ] && [ -d "/etc/nginx/sites-enabled" ]; then
  cp "$APP_DIR/deploy/nginx-bookreading.conf" "/etc/nginx/sites-available/$DOMAIN"
  ln -sf "/etc/nginx/sites-available/$DOMAIN" "/etc/nginx/sites-enabled/$DOMAIN"
else
  mkdir -p /etc/nginx/conf.d
  cp "$APP_DIR/deploy/nginx-bookreading.conf" "/etc/nginx/conf.d/$DOMAIN.conf"
fi
nginx -t
systemctl reload nginx

echo "==> 6. Issuing Let's Encrypt HTTPS certificate for $DOMAIN"
if command -v certbot >/dev/null 2>&1; then
  certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email --redirect || true
else
  echo "Certbot not installed; site is live over HTTP at http://$DOMAIN"
fi

chmod +x "$APP_DIR/deploy/redeploy.sh"
echo "==> Done! Live at: https://$DOMAIN"
