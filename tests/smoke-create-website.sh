#!/usr/bin/env bash
set -Eeuo pipefail
BASE=${BASE:-http://127.0.0.1:3000}
curl -fsS "$BASE/health"
echo "Smoke API OK. Use UI or authenticated session to run create website jobs."
