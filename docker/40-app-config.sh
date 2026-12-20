#!/bin/sh
# Writes the runtime configuration used by the Angular app, so the same image
# can be deployed against different API URLs without rebuilding.
set -e

CONFIG_FILE=/usr/share/nginx/html/config.js

cat > "$CONFIG_FILE" <<EOF
window.__APP_CONFIG__ = { apiBaseUrl: '${API_BASE_URL:-/api/v1}' };
EOF
