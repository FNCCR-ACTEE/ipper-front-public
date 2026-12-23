const { mkdirSync, readFileSync, existsSync } = require('fs');
const { spawnSync } = require('child_process');

const reportPath = 'reports/lint-report.json';
const ngBin = require.resolve('@angular/cli/bin/ng');

mkdirSync('reports', { recursive: true });

const result = spawnSync(
  process.execPath,
  [ngBin, 'lint', '--format', 'json', '--output-file', reportPath],
  { stdio: 'inherit' },
);

if (result.status !== 0) {
  printLintErrors(reportPath, result);
  process.exit(result.status ?? 1);
}

function printLintErrors(path, lintResult) {
  if (lintResult.error) {
    console.error('\nFailed to run ng lint:', lintResult.error.message);
  }

  if (!existsSync(path)) {
    console.error(`\nLint failed but report file was not generated: ${path}`);
    if (lintResult.error) {
      console.error(lintResult.error.message);
    }
    return;
  }

  try {
    const report = JSON.parse(readFileSync(path, 'utf8'));
    let errorCount = 0;

    console.error('\n--- ESLint errors ---');
    for (const file of report) {
      for (const msg of file.messages ?? []) {
        if (msg.severity === 2) {
          errorCount++;
          console.error(
            `${file.filePath}:${msg.line}:${msg.column}  error  ${msg.message}  ${msg.ruleId ?? ''}`.trim(),
          );
        }
      }
    }

    if (errorCount === 0) {
      const warningCount = report.reduce(
        (total, file) => total + (file.warningCount ?? 0),
        0,
      );
      console.error(
        `No ESLint errors in report. Warnings: ${warningCount}. Exit code: ${lintResult.status}`,
      );
    } else {
      console.error(`\n${errorCount} error(s) total`);
    }
  } catch (error) {
    console.error('Failed to parse lint report:', error.message);
  }
}
