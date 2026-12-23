// Same-origin dev-server against the deployed dev environment: `npm start`
// (configuration "development") historically pointed the browser straight at
// api.dev.ipper.fr; with relative URLs the dev server now forwards /api to the
// deployed dev domain instead. changeOrigin rewrites the Host header so the
// Traefik PathPrefix rule routes the request to the API container.
console.log('[proxy] /api -> https://dev.ipper.fr/api');

module.exports = {
  '/api': {
    target: 'https://dev.ipper.fr',
    secure: true,
    changeOrigin: true,
  },
};
