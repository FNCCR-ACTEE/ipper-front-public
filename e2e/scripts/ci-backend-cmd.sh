#!/usr/bin/env bash
# =============================================================================
# ci-backend-cmd.sh
# Wraps "docker run" for backend CLI commands in CI.
# Goes through the backend's entrypoint so env variables are properly set up,
# unlike "docker exec" which skips the entrypoint.
#
# Usage:
#   # One-off command (--rm by default):
#   ./ci-backend-cmd.sh uv run alembic upgrade head
#
#   # Long-running container:
#   DOCKER_RUN_OPTS="-d --name backend" ./ci-backend-cmd.sh gunicorn ...
#
# Required env variables:
#   SECRET_KEY          – JWT signing secret
#
# Optional env variables:
#   DOCKER_RUN_OPTS     – extra "docker run" flags (default: --rm)
#   BACKEND_IMAGE       – default: ghcr.io/fnccr-actee/ipper-back:develop
#   DB_USER             – default: ipper
#   DB_PASSWORD         – default: ipper_test
#   DB_HOST             – default: localhost
#   DB_PORT             – default: 5432
#   DB_NAME             – default: ipper_test
# =============================================================================

set -euo pipefail

exec docker run ${DOCKER_RUN_OPTS:---rm} --network host \
  -e ENVIRONMENT=e2e \
  -e SECRET_KEY="${SECRET_KEY:?}" \
  -e DATABASE_USER="${DB_USER:-ipper}" \
  -e DATABASE_PASSWORD="${DB_PASSWORD:-ipper_test}" \
  -e DATABASE_HOST="${DB_HOST:-localhost}" \
  -e DATABASE_PORT="${DB_PORT:-5432}" \
  -e DATABASE_NAME="${DB_NAME:-ipper_test}" \
  "${BACKEND_IMAGE:-ghcr.io/fnccr-actee/ipper-back:develop}" \
  "$@"
