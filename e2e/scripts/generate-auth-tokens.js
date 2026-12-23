// Token generation script - reads JSON from stdin and writes to localStorage.config.json
const fs = require('fs');
const path = require('path');

async function main() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }

  const output = Buffer.concat(chunks).toString('utf-8').trim();
  if (!output) { console.error('No output from backend CLI'); process.exit(1); }

  let tokens;
  try {
    tokens = JSON.parse(output);
  } catch (err) {
    console.error('Invalid JSON from backend CLI:', output);
    process.exit(1);
  }

  const { accessToken, refreshToken, expiresIn } = tokens;
  const expiresAt = Date.now() + (expiresIn * 1000);

  const config = {
    app_token: accessToken,
    app_refresh_token: refreshToken,
    app_token_expires_at: expiresAt.toString(),
    nonce: crypto.randomUUID(),
    preferredOp: process.env.E2E_TEST_OP_ID || '219400801',
  };

  const outputPath = path.resolve(__dirname, '..', 'localStorage.config.json');
  fs.writeFileSync(outputPath, JSON.stringify(config, null, 2));
  console.log('✅ Tokens written to localStorage.config.json');
}

main().catch((err) => { console.error(err); process.exit(1); });
