// Health check script - polls /health endpoint until backend is ready
const http = require('http');

const MAX_ATTEMPTS = 60;
const INTERVAL_MS = 1000;
const BACKEND_URL = process.env.API_BASE_URL || 'http://localhost:8000';

function checkHealth(attempt) {
  return new Promise((resolve) => {
    const url = `${BACKEND_URL}/health`;
    const req = http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        console.log(`  Attempt ${attempt}: GET ${url} -> ${res.statusCode} ${data ? '(' + data.substring(0, 50) + '...)' : ''}`);
        resolve(res.statusCode === 200);
      });
    });
    req.on('error', (err) => {
      console.log(`  Attempt ${attempt}: GET ${url} -> ERROR: ${err.code || 'unknown'} ${err.message || ''}`);
      resolve(false);
    });
    req.setTimeout(5000, () => {
      req.destroy();
      console.log(`  Attempt ${attempt}: GET ${url} -> TIMEOUT`);
      resolve(false);
    });
  });
}

async function waitForBackend() {
  console.log(`Waiting for backend at ${BACKEND_URL}/health...`);
  
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const healthy = await checkHealth(attempt);
    if (healthy) {
      console.log(`✅ Backend healthy after ${attempt} attempt(s)`);
      process.exit(0);
    }
    if (attempt < MAX_ATTEMPTS) {
      await new Promise((r) => setTimeout(r, INTERVAL_MS));
    }
  }
  console.error('❌ Backend health check failed after 60s');
  console.error(`Backend URL: ${BACKEND_URL}`);
  process.exit(1);
}

waitForBackend();
