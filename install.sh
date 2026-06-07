#!/usr/bin/env bash
set -Eeuo pipefail
trap 'echo "[INSTALL ERROR] line=$LINENO command=$BASH_COMMAND"; journalctl -u multi-panel-pro -n 120 --no-pager 2>/dev/null || true' ERR
APP=/opt/multi-panel-pro
REPO_URL=${REPO_URL:-}
TS=$(date +%Y%m%d%H%M%S)
IP=$(curl -fsS4 ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')
if [ "$(id -u)" != "0" ]; then echo "Run as root"; exit 1; fi
if [ -z "$REPO_URL" ]; then echo "REPO_URL required"; exit 1; fi
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl git rsync openssl jq expect unzip tar ca-certificates gnupg lsb-release nginx ufw
if ! command -v node >/dev/null || ! node -v | grep -q '^v20'; then curl -fsSL https://deb.nodesource.com/setup_20.x | bash -; apt-get install -y nodejs; fi
if ! command -v docker >/dev/null; then install -m 0755 -d /etc/apt/keyrings; curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc; chmod a+r /etc/apt/keyrings/docker.asc; . /etc/os-release; echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" >/etc/apt/sources.list.d/docker.list; apt-get update -y; apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin || { apt-get remove -y docker.io containerd runc || true; apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin; }; fi
systemctl enable --now docker nginx
mkdir -p "$APP"/data/logs "$APP"/sites "$APP"/backups "$APP"/releases
REL="$APP/releases/src-$TS"; git clone "$REPO_URL" "$REL"
rsync -a --delete "$REL/backend" "$APP/"
rsync -a --delete "$REL/frontend" "$APP/"
rsync -a --delete "$REL/templates" "$APP/" || true
rsync -a "$REL/scripts" "$APP/" || true
rsync -a "$REL/systemd" "$APP/" || true
cd "$APP/backend"; npm install --omit=dev; node --check src/server.js
if [ ! -f "$APP/data/env" ]; then
 ADMIN_PASS=$(openssl rand -base64 36 | tr -dc 'A-Za-z0-9@#%+=' | head -c 20)
 SESSION_SECRET=$(openssl rand -base64 64 | tr -dc 'A-Za-z0-9' | head -c 64)
 cat >"$APP/data/env" <<EOF
ADMIN_USER=admin
ADMIN_PASS=$ADMIN_PASS
SESSION_SECRET=$SESSION_SECRET
PORT=3000
HOST=127.0.0.1
NODE_ENV=production
ADMIN_PATH=/adminpanel/
APP_ROOT=$APP
PUBLIC_IP=$IP
EOF
 chmod 600 "$APP/data/env"
else
 ADMIN_PASS=$(grep '^ADMIN_PASS=' "$APP/data/env" | cut -d= -f2-)
fi
set -a; . "$APP/data/env"; set +a
node - <<NODE
const fs=require('fs'),bcrypt=require('bcryptjs'); const f='$APP/data/users.json'; const pass='$ADMIN_PASS'; let users=[]; try{users=JSON.parse(fs.readFileSync(f,'utf8'))}catch{}; if(!users.find(u=>u.username==='admin')){users.unshift({id:'admin',username:'admin',role:'Owner',passwordHash:bcrypt.hashSync(pass,12),createdAt:new Date().toISOString()}); fs.writeFileSync(f,JSON.stringify(users,null,2));}
NODE
for f in sites.json databases.json deployments.json jobs.json audit.json; do [ -f "$APP/data/$f" ] || echo '[]' > "$APP/data/$f"; done
[ -f "$APP/data/security.json" ] || echo '{"adminPath":"/adminpanel/","allowedIps":[],"blockDirectPort":true,"hideIndex":true,"robotsNoIndex":true}' > "$APP/data/security.json"
[ -f "$APP/data/secrets.json" ] || echo '{}' > "$APP/data/secrets.json"; chmod 600 "$APP/data/secrets.json"
cd "$APP/frontend"; npm install; npm run build; rm -rf "$APP/backend/public"; mkdir -p "$APP/backend/public"; rsync -a dist/ "$APP/backend/public/"
cat > /etc/systemd/system/multi-panel-pro.service < "$APP/systemd/multi-panel-pro.service"
cat >/etc/nginx/sites-available/multi-panel-pro.conf <<'EOF'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;
    add_header X-Robots-Tag "noindex, nofollow, noarchive, nosnippet" always;
    location = / { return 404; }
    location = /robots.txt { default_type text/plain; return 200 "User-agent: *\nDisallow: /\n"; }
    location /adminpanel/ { proxy_pass http://127.0.0.1:3000; proxy_http_version 1.1; proxy_set_header Host $host; proxy_set_header X-Real-IP $remote_addr; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto $scheme; proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection "upgrade"; }
    location /api/ { proxy_pass http://127.0.0.1:3000; proxy_http_version 1.1; proxy_set_header Host $host; proxy_set_header X-Real-IP $remote_addr; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto $scheme; }
    location /health { proxy_pass http://127.0.0.1:3000/health; proxy_http_version 1.1; proxy_set_header Host $host; }
}
EOF
rm -f /etc/nginx/sites-enabled/default; ln -sf /etc/nginx/sites-available/multi-panel-pro.conf /etc/nginx/sites-enabled/multi-panel-pro.conf; nginx -t
ufw allow 22/tcp; ufw allow 80/tcp; ufw allow 443/tcp; ufw --force enable
systemctl daemon-reload; systemctl enable --now multi-panel-pro; systemctl restart multi-panel-pro; systemctl reload nginx
mkdir -p /usr/local/bin
for x in multi-panel-update multi-panel-status cpanel-update; do ln -sf "$APP/scripts/$x" "/usr/local/bin/$x"; done
sleep 2
curl -fsS http://127.0.0.1:3000/health >/dev/null
curl -fsS http://127.0.0.1/health >/dev/null
curl -I http://127.0.0.1/adminpanel/ | grep -E '200|302|304' >/dev/null
cat >"$APP/data/login-info.txt" <<EOF
Multi Panel Pro Website v5
Admin URL: http://$IP/adminpanel/
Username: admin
Password: $ADMIN_PASS
Commands:
multi-panel-status
multi-panel-update
journalctl -u multi-panel-pro -n 120 --no-pager
EOF
cat "$APP/data/login-info.txt"
(sleep 30; rm -f "$APP/data/login-info.txt") >/dev/null 2>&1 &
