#!/bin/sh
# nginx entrypoint hook: generates app-config.json from environment variables
# (single image for every environment). A missing variable = feature off.
#
# Variables:
#   SENTRY_ENABLED                       "true" to enable Sentry (default off)
#   SENTRY_DSN                           Sentry project DSN (empty = Sentry off)
#   SENTRY_ENVIRONMENT                   canonical env name (develop, staging, …)
#   SENTRY_TRACES_SAMPLE_RATE            default 0.5
#   SENTRY_REPLAYS_SESSION_SAMPLE_RATE   default 0.1
#   SENTRY_SEND_DEFAULT_PII              "false" to disable (default true)
#   GTM_ID                               Google Tag Manager id (empty = off)
#   TARTEAUCITRON_URL                    tarteaucitron loader URL (empty = off)
#   MAGIC_LINK_ENABLED                   "true" to show the magic link login (default off)
#   ZENDESK_KEY                          Zendesk widget key (empty = widget off)
#   HEALTH_TOKEN                         bearer token of the nginx /health probe
#   CSP_ENFORCE                          "true" to enforce the CSP (default Report-Only)
#   CSP_REPORT_URI                       CSP violation report endpoint (empty = no report)
# =============================================================================
set -eu

CONFIG_FILE=/usr/share/nginx/html/app-config.json

sentry_enabled=false
if [ "${SENTRY_ENABLED:-}" = "true" ]; then
  sentry_enabled=true
fi

send_default_pii=true
if [ "${SENTRY_SEND_DEFAULT_PII:-}" = "false" ]; then
  send_default_pii=false
fi

magic_link_enabled=false
if [ "${MAGIC_LINK_ENABLED:-}" = "true" ]; then
  magic_link_enabled=true
fi

cat > "$CONFIG_FILE" <<EOF
{
  "sentry": {
    "enabled": ${sentry_enabled},
    "dsn": "${SENTRY_DSN:-}",
    "environment": "${SENTRY_ENVIRONMENT:-unknown}",
    "tracesSampleRate": ${SENTRY_TRACES_SAMPLE_RATE:-0.5},
    "replaysSessionSampleRate": ${SENTRY_REPLAYS_SESSION_SAMPLE_RATE:-0.1},
    "sendDefaultPii": ${send_default_pii}
  },
  "gtmId": "${GTM_ID:-}",
  "tarteaucitronUrl": "${TARTEAUCITRON_URL:-}",
  "magicLinkEnabled": ${magic_link_enabled},
  "zendeskKey": "${ZENDESK_KEY:-}"
}
EOF

echo "runtime-config: generated $CONFIG_FILE (sentry=${sentry_enabled}, env=${SENTRY_ENVIRONMENT:-unknown})"

SECURITY_HEADERS_FILE=/etc/nginx/snippets/security-headers.conf

csp_header=Content-Security-Policy-Report-Only
if [ "${CSP_ENFORCE:-}" = "true" ]; then
  csp_header=Content-Security-Policy
fi

csp_report_uri=""
if [ -n "${CSP_REPORT_URI:-}" ]; then
  csp_report_uri=" report-uri $(printf '%s' "$CSP_REPORT_URI" | sed 's/[\\|&]/\\&/g');"
fi

sed -e "s|__CSP_HEADER__|${csp_header}|" -e "s|__CSP_REPORT_URI__|${csp_report_uri}|" \
  "${SECURITY_HEADERS_FILE}.template" > "$SECURITY_HEADERS_FILE"

echo "runtime-config: CSP served as ${csp_header}"

if [ -n "${HEALTH_TOKEN:-}" ]; then
  sed -i "s/__HEALTH_TOKEN__/${HEALTH_TOKEN}/g" /etc/nginx/conf.d/default.conf
fi
