#!/usr/bin/env bash
# =============================================================================
# setup-local-e2e.sh
# Lance l'environnement backend E2E en local via docker-compose
# (équivalent du job CI teste2e)
#
# ⚠️  Le client ProConnect de cet environnement est factice (CLIENT_ID=test) :
# l'auth se fait par tokens générés, le vrai login ProConnect ne marche PAS.
# Pour du dev interactif avec login réel : npm run local:backend
# (backend du repo ipper voisin, secrets dans son .env)
#
# Usage:
#   ./e2e/scripts/setup-local-e2e.sh [OPTIONS]
#
# Options:
#   --skip-postgres     Ne pas (re)démarrer le service PostgreSQL
#   --skip-backend      Ne pas (re)démarrer le service backend
#   --skip-seed         Ne pas seeder la base de données
#   --skip-tokens       Ne pas générer les tokens auth
#   --teardown          Arrêter et supprimer les conteneurs puis quitter
#   -h, --help          Afficher cette aide
#
# Un `--skip-*` ne saute que le service visé : l'image backend est quand même
# récupérée tant que le seed ou les tokens s'en servent.
#
# Variables d'environnement (via .env.e2e) :
#   GHCR_USER           Nom d'utilisateur GitHub pour GHCR
#   GHCR_TOKEN          GitHub Personal Access Token (scope: read:packages)
#   SECRET_KEY          Clé privée age déchiffrant les secrets SOPS du backend
#                       (équivalent du secret CI E2E_SECRET_KEY)
#   E2E_TEST_OP_ID      ID de l'OP à utiliser (défaut: 219400801)
# =============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
COMPOSE_FILE="$PROJECT_ROOT/docker-compose.backend.yml"
COMPOSE="docker compose -f $COMPOSE_FILE"
BACKEND_SERVICE="backend"
# `run` et non `exec` : l'entrypoint de l'image déchiffre les secrets SOPS
# (dont le SECRET_KEY de signature JWT) ; `exec` le court-circuite, et les
# tokens seraient alors signés avec une autre clé que celle de gunicorn.
BACKEND_RUN="$COMPOSE run --rm -T --no-deps $BACKEND_SERVICE"

# ── Couleurs ──────────────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log()    { echo -e "${BLUE}[e2e-setup]${NC} $*"; }
success(){ echo -e "${GREEN}[e2e-setup]${NC} ✅ $*"; }
warn()   { echo -e "${YELLOW}[e2e-setup]${NC} ⚠️  $*"; }
error()  { echo -e "${RED}[e2e-setup]${NC} ❌ $*" >&2; exit 1; }

# ── Chargement de .env.e2e ───────────────────────────────────────────────────
ENV_FILE="$PROJECT_ROOT/e2e/.env.e2e"
if [[ -f "$ENV_FILE" ]]; then
  log "Chargement de .env.e2e..."
  set -a
  # shellcheck source=/dev/null
  source "$ENV_FILE"
  set +a
else
  warn ".env.e2e introuvable. Copiez .env.e2e.example en .env.e2e et remplissez les valeurs."
fi

# ── Valeurs par défaut ────────────────────────────────────────────────────────
SKIP_POSTGRES=false
SKIP_BACKEND=false
SKIP_SEED=false
SKIP_TOKENS=false
TEARDOWN=false
GHCR_USER="${GHCR_USER:-}"
GHCR_TOKEN="${GHCR_TOKEN:-}"

# ── Parsing des arguments ─────────────────────────────────────────────────────
while [[ $# -gt 0 ]]; do
  case $1 in
    --skip-postgres) SKIP_POSTGRES=true ;;
    --skip-backend)  SKIP_BACKEND=true ;;
    --skip-seed)     SKIP_SEED=true ;;
    --skip-tokens)   SKIP_TOKENS=true ;;
    --teardown)      TEARDOWN=true ;;
    -h|--help)
      head -35 "$0" | grep '^#' | sed 's/^# \?//'
      exit 0
      ;;
    *) error "Option inconnue: $1. Utilisez --help." ;;
  esac
  shift
done

# ── Teardown ──────────────────────────────────────────────────────────────────
if $TEARDOWN; then
  log "Arrêt et suppression des conteneurs..."
  $COMPOSE down --remove-orphans
  success "Conteneurs supprimés."
  exit 0
fi

# ── Vérification des prérequis ────────────────────────────────────────────────
command -v docker &>/dev/null || error "Docker n'est pas installé ou pas dans le PATH."
command -v node   &>/dev/null || error "Node.js n'est pas installé ou pas dans le PATH."

# ── Authentification GHCR ─────────────────────────────────────────────────────
if [[ -z "$GHCR_USER" ]]; then
  read -rp "GitHub username (pour GHCR): " GHCR_USER
fi
if [[ -z "$GHCR_TOKEN" ]]; then
  read -rsp "GitHub Personal Access Token (scope: read:packages): " GHCR_TOKEN
  echo
fi

log "Connexion à ghcr.io..."
echo "$GHCR_TOKEN" | docker login ghcr.io -u "$GHCR_USER" --password-stdin \
  || error "Échec de connexion à GHCR. Vérifiez votre token (scope: read:packages)."
success "Connecté à ghcr.io"

# ── Pull des images ───────────────────────────────────────────────────────────
# Une étape à part, avant le premier service qui s'en sert : le seed, la
# génération des tokens et le backend tournent tous dans l'image backend, donc
# son pull ne dépend d'aucun des trois `--skip-*` pris isolément.
if ! $SKIP_POSTGRES; then
  log "Pull de l'image postgres..."
  $COMPOSE pull postgres
fi
if ! $SKIP_SEED || ! $SKIP_BACKEND || ! $SKIP_TOKENS; then
  log "Pull de l'image backend..."
  $COMPOSE pull backend
fi

# ── Démarrage de postgres ─────────────────────────────────────────────────────
if ! $SKIP_POSTGRES; then
  log "Démarrage de postgres..."
  # `--wait` : le seed se connecte juste après, et une base recréée n'est pas
  # encore à l'écoute quand `up -d` rend la main.
  $COMPOSE up -d --force-recreate --wait postgres
else
  warn "Postgres ignoré (--skip-postgres)"
fi

# ── Seed de la base de données ────────────────────────────────────────────────
# Avant le backend : en backend `db`, le processus refuse de démarrer quand les
# tables referentiel_* sont vides. `run --no-deps` n'a pas besoin du service
# backend, seulement de son image.
if ! $SKIP_SEED; then
  log "Migration Alembic..."
  $BACKEND_RUN uv run alembic upgrade head

  log "Chargement des données e2e (fixtures, utilisateurs, référentiel)..."
  $BACKEND_RUN uv run python -m app.cli.load_e2e_data --force

  success "Base de données seedée"
else
  warn "Seed ignoré (--skip-seed)"
fi

# ── Démarrage du backend ──────────────────────────────────────────────────────
if ! $SKIP_BACKEND; then
  log "Démarrage du backend..."
  $COMPOSE up -d --force-recreate --no-deps backend
else
  warn "Backend ignoré (--skip-backend)"
fi

# ── Attente du backend ────────────────────────────────────────────────────────
log "Attente que le backend soit prêt..."
node "$SCRIPT_DIR/wait-for-backend.js"

# ── Génération des tokens d'authentification ──────────────────────────────────
if ! $SKIP_TOKENS; then
  log "Génération des tokens auth..."
  $COMPOSE run --rm -T --no-deps -e ENVIRONMENT=e2e "$BACKEND_SERVICE" \
    uv run python -m app.cli.generate_token \
      --email e2e-user@example.org \
      --duration-hours 24 \
    | E2E_TEST_OP_ID="${E2E_TEST_OP_ID:-219400801}" node "$SCRIPT_DIR/generate-auth-tokens.js"

  success "Tokens écrits dans e2e/localStorage.config.json"
else
  warn "Génération des tokens ignorée (--skip-tokens)"
fi

# ── Résumé ────────────────────────────────────────────────────────────────────
echo ""
success "Environnement E2E prêt !"
echo ""
echo -e "  Backend:    ${GREEN}http://localhost:8000${NC}"
echo -e "  PostgreSQL: ${GREEN}localhost:5432${NC} (db: ipper_test, user: ipper)"
echo ""
echo "  Lancer les tests E2E :"
echo "    npm run ci:test:e2e"
echo "    npm run e2e:headed"
echo "    npm run e2e:ui"
echo ""
echo "  Pour tout arrêter :"
echo "    npm run local:teardown:e2e"
echo ""
