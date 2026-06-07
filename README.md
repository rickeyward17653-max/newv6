# Multi Panel Pro Website v6

Production-oriented VPS website management panel focused on one mission: create websites from GitHub templates with a real deploy pipeline.

## Core guarantees

- Admin panel is available only at `/adminpanel/`.
- `/` returns 404 and includes noindex headers.
- Backend listens on `127.0.0.1:3000` by default.
- Website source/runtime data stay in `/opt/multi-panel-pro/sites`.
- Persistent application data stay in `/opt/multi-panel-pro/data`.
- Updates must not delete `data`, `sites`, or `backups`.

## Create Website A-Z

The important workflow is now:

1. Ask for site name, GitHub template/source URL, branch, runtime, deploy engine, domain and database mode.
2. Clone GitHub source.
3. Detect runtime.
4. Auto-create a matched database for Laravel/WordPress/WooCommerce, or when the user chooses auto DB.
5. Write `.env` into the site source and runtime folder.
6. Deploy with Docker or CyberPanel.
7. Save job logs, deployment record, database record and website metadata.

## Deploy engines

### Docker Engine

Builds and runs an isolated container. Static and Laravel images expose port 80 inside the container. Node/Next apps expose 8080. The panel maps them to 127.0.0.1 ports starting at 4100 and creates Nginx reverse proxies when a domain is provided.

### CyberPanel Engine

CyberPanel integration is optional. The panel checks CyberPanel status and deploys GitHub source to the CyberPanel document root. Database metadata and env injection are still managed by Multi Panel Pro.

## Database behavior

- Static/React landing: no database by default.
- Node/Next: user chooses no database or auto database.
- Laravel/WordPress/WooCommerce: auto MySQL by default.

Secrets are stored in `/opt/multi-panel-pro/data/secrets.json` with chmod 600.

## Installation

```bash
export REPO_URL="https://github.com/rickeyward17653-max/ddd.git"; export RAW_INSTALL_URL="https://raw.githubusercontent.com/rickeyward17653-max/ddd/main/install.sh"; apt-get update -y && apt-get install -y curl ca-certificates git sudo && rm -f /tmp/multi-panel-install.sh && curl -fsSL "$RAW_INSTALL_URL" -o /tmp/multi-panel-install.sh && chmod +x /tmp/multi-panel-install.sh && bash /tmp/multi-panel-install.sh
```

## Update

```bash
sudo REPO_URL="https://github.com/rickeyward17653-max/ddd.git" multi-panel-update
```
