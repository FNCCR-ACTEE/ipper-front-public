import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The script only decides which docker/compose commands to run: it is exercised
// against stubs on PATH, which record every invocation instead of reaching a
// daemon, a registry or a backend image.
const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'setup-local-e2e.sh');

const DOCKER_STUB = `#!/usr/bin/env bash
# the GHCR login reads its token from stdin
[[ " $* " == *" --password-stdin "* ]] && cat > /dev/null
printf '%s\\n' "$*" >> "$DOCKER_LOG"
exit 0
`;

const NODE_STUB = `#!/usr/bin/env bash
exit 0
`;

/** One combination of the `--skip-*` flags, and what the script must do with it. */
interface Scenario {
  /** Flags handed to the script. */
  flags: string[];
  /** Image pulls, in order: the backend image serves the seed, the tokens and the backend. */
  pulls: string[];
  seeds: boolean;
  startsPostgres: boolean;
  startsBackend: boolean;
  generatesTokens: boolean;
}

const SCENARIOS: Scenario[] = [
  {
    flags: [],
    pulls: ['pull postgres', 'pull backend'],
    seeds: true,
    startsPostgres: true,
    startsBackend: true,
    generatesTokens: true,
  },
  {
    flags: ['--skip-seed'],
    pulls: ['pull postgres', 'pull backend'],
    seeds: false,
    startsPostgres: true,
    startsBackend: true,
    generatesTokens: true,
  },
  {
    flags: ['--skip-backend'],
    pulls: ['pull postgres', 'pull backend'],
    seeds: true,
    startsPostgres: true,
    startsBackend: false,
    generatesTokens: true,
  },
  {
    flags: ['--skip-postgres'],
    pulls: ['pull backend'],
    seeds: true,
    startsPostgres: false,
    startsBackend: true,
    generatesTokens: true,
  },
  {
    flags: ['--skip-postgres', '--skip-seed'],
    pulls: ['pull backend'],
    seeds: false,
    startsPostgres: false,
    startsBackend: true,
    generatesTokens: true,
  },
  {
    // the seed and the tokens still run in the backend image
    flags: ['--skip-postgres', '--skip-backend'],
    pulls: ['pull backend'],
    seeds: true,
    startsPostgres: false,
    startsBackend: false,
    generatesTokens: true,
  },
  {
    // the tokens still run in the backend image
    flags: ['--skip-seed', '--skip-backend'],
    pulls: ['pull postgres', 'pull backend'],
    seeds: false,
    startsPostgres: true,
    startsBackend: false,
    generatesTokens: true,
  },
  {
    flags: ['--skip-postgres', '--skip-seed', '--skip-backend'],
    pulls: ['pull backend'],
    seeds: false,
    startsPostgres: false,
    startsBackend: false,
    generatesTokens: true,
  },
  {
    // every run step is skipped: nothing needs an image
    flags: ['--skip-postgres', '--skip-seed', '--skip-backend', '--skip-tokens'],
    pulls: [],
    seeds: false,
    startsPostgres: false,
    startsBackend: false,
    generatesTokens: false,
  },
  {
    flags: ['--skip-seed', '--skip-tokens'],
    pulls: ['pull postgres', 'pull backend'],
    seeds: false,
    startsPostgres: true,
    startsBackend: true,
    generatesTokens: false,
  },
];

interface Run {
  status: number | null;
  stderr: string;
  /** `docker compose` invocations, without the leading `-f <compose file>`. */
  compose: string[];
}

let workDir = '';

function runSetup(...flags: string[]): Run {
  workDir = mkdtempSync(join(tmpdir(), 'setup-local-e2e-'));
  const binDir = join(workDir, 'bin');
  mkdirSync(binDir);

  const docker = join(binDir, 'docker');
  writeFileSync(docker, DOCKER_STUB);
  chmodSync(docker, 0o755);
  const node = join(binDir, 'node');
  writeFileSync(node, NODE_STUB);
  chmodSync(node, 0o755);

  const dockerLog = join(workDir, 'docker.log');
  writeFileSync(dockerLog, '');

  const result = spawnSync('bash', [SCRIPT, ...flags], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      PATH: `${binDir}:${process.env.PATH ?? ''}`,
      DOCKER_LOG: dockerLog,
      GHCR_USER: 'e2e-runner',
      GHCR_TOKEN: 'ghcr-token',
    },
  });

  return {
    status: result.status,
    stderr: result.stderr,
    compose: readFileSync(dockerLog, 'utf8')
      .split('\n')
      .filter((line) => line.startsWith('compose '))
      .map((line) => line.replace(/^compose -f \S+ /, '')),
  };
}

/** Index of the invocation running `command` in the backend image, or -1. */
function indexOfRun(run: Run, command: string): number {
  return run.compose.findIndex(
    (invocation) =>
      invocation.startsWith('run --rm -T --no-deps ') &&
      invocation.includes(` backend ${command}`),
  );
}

function indexOfFirstUseOf(run: Run, service: string): number {
  return run.compose.findIndex(
    (invocation) => !invocation.startsWith('pull ') && invocation.includes(service),
  );
}

describe('setup-local-e2e.sh', () => {
  afterEach(() => {
    if (workDir) {
      rmSync(workDir, { recursive: true, force: true });
      workDir = '';
    }
  });

  for (const scenario of SCENARIOS) {
    const label = scenario.flags.length > 0 ? scenario.flags.join(' ') : 'no flag';

    it(`pulls and starts what it uses with ${label}`, () => {
      const run = runSetup(...scenario.flags);

      expect(run.status, run.stderr).toBe(0);
      expect(run.compose.filter((call) => call.startsWith('pull '))).toEqual(
        scenario.pulls,
      );

      const migrate = indexOfRun(run, 'uv run alembic upgrade head');
      const seed = indexOfRun(run, 'uv run python -m app.cli.load_e2e_data --force');
      const postgres = run.compose.indexOf('up -d --force-recreate --wait postgres');
      const backend = run.compose.indexOf('up -d --force-recreate --no-deps backend');
      const tokens = indexOfRun(run, 'uv run python -m app.cli.generate_token');

      expect(migrate >= 0, 'alembic').toBe(scenario.seeds);
      expect(seed >= 0, 'load_e2e_data').toBe(scenario.seeds);
      expect(postgres >= 0, 'postgres start').toBe(scenario.startsPostgres);
      expect(backend >= 0, 'backend start').toBe(scenario.startsBackend);
      expect(tokens >= 0, 'generate_token').toBe(scenario.generatesTokens);

      // An image is always pulled before the first step that runs in it
      if (scenario.pulls.includes('pull postgres')) {
        expect(run.compose.indexOf('pull postgres')).toBeLessThan(postgres);
      }
      if (scenario.pulls.includes('pull backend')) {
        const firstUse = indexOfFirstUseOf(run, 'backend');
        expect(firstUse, 'backend image use').toBeGreaterThanOrEqual(0);
        expect(run.compose.indexOf('pull backend')).toBeLessThan(firstUse);
      }

      // The seed reads a live database, in the backend image, before the API starts
      if (scenario.seeds) {
        expect(migrate).toBeLessThan(seed);
        if (scenario.startsBackend) {
          expect(seed).toBeLessThan(backend);
        }
        if (scenario.startsPostgres) {
          expect(postgres).toBeLessThan(migrate);
        }
      }
    });
  }

  it('seeds with the single consolidated command', () => {
    const run = runSetup('--skip-tokens');
    const invocations = run.compose.join('\n');

    expect(run.status, run.stderr).toBe(0);
    expect(invocations).not.toContain('load_dev_data');
    expect(invocations).not.toContain('app.fixtures.load_users');
  });
});
