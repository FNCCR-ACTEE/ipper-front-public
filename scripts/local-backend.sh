#!/usr/bin/env bash
# =============================================================================
# local-backend.sh
# Démarre le backend local depuis le repo ipper voisin (make up-back) pour le
# dev interactif avec un vrai login ProConnect — les secrets (CLIENT_ID /
# CLIENT_SECRET) restent dans le .env du repo backend, rien n'est copié ici.
#
# Pour un backend e2e autonome (image GHCR, auth par tokens générés, client
# ProConnect factice) : npm run local:backend:e2e
#
# Variables d'environnement :
#   IPPER_BACK_DIR    Chemin du repo backend (défaut: ../ipper)
# =============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACK_DIR="${IPPER_BACK_DIR:-$SCRIPT_DIR/../../ipper}"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

if [[ ! -f "$BACK_DIR/Makefile" ]]; then
  echo -e "${RED}[local-backend]${NC} ❌ Repo backend introuvable: $BACK_DIR" >&2
  echo "  Clonez ipper-back à côté d'ipper-front, ou définissez IPPER_BACK_DIR." >&2
  exit 1
fi

if [[ "${1:-}" == "--teardown" ]]; then
  echo -e "${GREEN}[local-backend]${NC} Arrêt du backend via make -C $BACK_DIR down..."
  make -C "$BACK_DIR" down
  exit 0
fi

if ! grep -qE '^CLIENT_ID=.+' "$BACK_DIR/.env" 2>/dev/null; then
  echo -e "${YELLOW}[local-backend]${NC} ⚠️  CLIENT_ID absent de $BACK_DIR/.env" >&2
  echo "  Le login ProConnect échouera (401). Lancez d'abord: make -C $BACK_DIR setup-env" >&2
fi

# Rebuild automatique quand l'image backend est plus vieille que le dernier
# commit touchant ses dépendances (sinon uv réinstalle à la volée dans le
# conteneur → OOM/exit 137, ou le backend crash-loop sur un import manquant).
DEP_FILES=(pyproject.toml uv.lock Dockerfile)
image_name="$(cd "$BACK_DIR" && docker compose config --images 2>/dev/null | grep -- '-backend$' | head -n1 || true)"
image_created=""
if [[ -n "$image_name" ]]; then
  image_created="$(docker image inspect --format '{{.Created}}' "$image_name" 2>/dev/null || true)"
fi

needs_build=false
if [[ -z "$image_created" ]]; then
  echo -e "${YELLOW}[local-backend]${NC} Image backend absente → build initial..."
  needs_build=true
elif [[ -n "$(git -C "$BACK_DIR" log -1 --oneline --since="${image_created%%.*}Z" -- "${DEP_FILES[@]}")" ]]; then
  echo -e "${YELLOW}[local-backend]${NC} Dépendances backend plus récentes que l'image → rebuild..."
  needs_build=true
fi

if [[ "$needs_build" == true ]]; then
  echo -e "${GREEN}[local-backend]${NC} Démarrage avec build (docker compose up -d --build backend)..."
  (cd "$BACK_DIR" && docker compose up -d --build backend)
else
  echo -e "${GREEN}[local-backend]${NC} Image à jour — démarrage via make -C $BACK_DIR up-back..."
  make -C "$BACK_DIR" up-back
fi

# Après un make clean-all le volume est vierge (aucune table) et le backend
# répond 500 sur le login : on ne seed que dans ce cas, jamais par-dessus des
# données existantes.
if ! docker exec -e PGPASSWORD=docker ipper-db psql -h localhost -U docker -d gis -tAc \
  "SELECT 1 FROM information_schema.tables WHERE table_name='users'" 2>/dev/null | grep -q 1; then
  echo -e "${YELLOW}[local-backend]${NC} ⚠️  Base vierge détectée → make setup-db (restore + migrations + users)"
  make -C "$BACK_DIR" setup-db
fi

echo ""
echo -e "${GREEN}[local-backend]${NC} ✅ Backend prêt sur http://localhost:8000"
echo "  Front same-origin :  npm run start:local   (proxy /api -> localhost:8000)"
echo "  Arrêter le backend : npm run local:teardown"
