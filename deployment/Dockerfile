# =============================================================================
# Single frontend image for every environment.
#
# The Angular build carries no environment-specific configuration: it is
# generated at container start by deployment/runtime-config.sh (nginx
# entrypoint hook) from environment variables. See public/app-config.json
# and src/app/core/config/runtime-config.ts.
#
# No secret is a build arg: build args end up in `docker history` and in the
# provenance attestation. Plain Dockerfile syntax only: the ADEME GitLab
# template builds with DOCKER_BUILDKIT=0 (legacy builder, no RUN --mount).
#
# Sentry: the build stage only injects debug IDs into the bundles (no token
# needed), with a pinned @sentry/cli fetched by npx (not a project dependency:
# its FSL licence is not open source). The hidden sourcemaps ship in the image;
# the GitHub build uploads them from the pushed image, outside Docker
# (.github/workflows/_build.yml), so SENTRY_AUTH_TOKEN never reaches the build.
#
# HEALTH_TOKEN is substituted into the nginx /health check at container start
# by the entrypoint hook, from the container environment.
# =============================================================================
FROM node:26.15.1-alpine AS build

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY ./ .

# Force clean build without cache
RUN npm run build -- --delete-output-path && \
    npx --yes @sentry/cli@3.8.2 sourcemaps inject ./dist/ipper-new

FROM nginx:alpine
COPY --from=build /app/dist/ipper-new/browser /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY deployment/security-headers.conf.template /etc/nginx/snippets/security-headers.conf.template
COPY deployment/runtime-config.sh /docker-entrypoint.d/40-runtime-config.sh
RUN chmod +x /docker-entrypoint.d/40-runtime-config.sh
