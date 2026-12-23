// Same-origin local dev: ng serve forwards /api to the local backend so the
// browser only ever talks to localhost:4200 (mirrors the deployed Traefik
// PathPrefix rule). API_PROXY_TARGET overrides the target when the dev server
// runs inside a container (e.g. http://backend:8000 from docker compose) or to
// point at a deployed backend (e.g. https://dev.ipper.fr). An https target
// needs changeOrigin so the Host header matches the remote Traefik rule.
const target = process.env['API_PROXY_TARGET'] || 'http://localhost:8000';
const remote = target.startsWith('https://');

console.log(`[proxy] /api -> ${target}/api`);

module.exports = {
  '/api': {
    target,
    secure: remote,
    changeOrigin: remote,
  },
};
