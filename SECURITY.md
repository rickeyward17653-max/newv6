# Security

- Admin route: `/adminpanel/` only.
- Root `/` returns 404 and noindex.
- Backend binds `127.0.0.1:3000`.
- Session cookie is httpOnly and SameSite=Lax.
- Login rate limiting is enabled.
- Audit log: `/opt/multi-panel-pro/data/audit.json`.
- Optional IP allowlist is stored in `/opt/multi-panel-pro/data/security.json`.
- CyberPanel is optional and can use self-signed HTTPS on `https://IP:8090`.
